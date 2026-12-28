// Which roadside thing stands in a cell of the land. What the road itself asks for comes first: a county border, a bend, a slope of rock, a village, a blind
// junction. An ordinary piece of road gets something of the season by a fixed draw, or stays empty.
// ESTIMATED: the shares below. No survey says where these things stand.
import { hash } from '../../nature/kit.js';
import { createGrid } from '../grid.js';
import { CELL, inTown, survey } from './survey.js';
import { regionOf } from './regions.js';
import { openHour } from './calendar.js';
import * as bend from './bend.js';
import * as border from './border.js';
import * as flowers from './flowers.js';
import * as grit from './grit.js';
import * as mirror from './mirror.js';
import * as notices from './notices.js';
import * as rockfall from './rockfall.js';
import * as silver from './silver.js';
import * as stand from './stand.js';
import * as warning from './warning.js';

/** kind -> module with find(env, survey, region, draw) -> { x, z, r, ... } or null, and *build(site, env, out) */
export const KINDS = { border, bend, rockfall, silver, mirror, stand, flowers, grit, warning, notices };

const FIRST = ['border', 'bend', 'rockfall', 'silver', 'mirror'];
// share of the ordinary cells that try a kind; what is left of 1 stays empty
const SHARES = [['stand', .24], ['flowers', .22], ['grit', .16], ['warning', .16], ['notices', .05]];
const LOOKS = 3; // cells looked at in one call: each costs a fraction of a millisecond
const GATE = 30; // metres round the entrance of a village that belong to the village
// A 230 m scan touches at most 16 cells. Keep nine scans' worth, including
// the shared renderer's 350 m retention band, not 900 seasonal snapshots.
const KEPT = 144;

/** Draws of a cell: draw(n) is a fixed number from 0 to 1 */
const drawOf = (i, j) => n => hash(i, j, 700 + n);

function placed(kind, s, env, region, draw, keep) {
  const m = KINDS[kind];
  const find = keep && m.layout ? m.layout : m.find;
  const site = find(env, s, region, draw);
  if (!site || env.villages.near(site.x, site.z, 150).some(v => Math.hypot(v.gate.x - site.x, v.gate.z - site.z) < GATE)) return null;
  return { k: `${kind}${s.i}_${s.j}`, kind, ...site };
}

/** The site of a cell, or null */
export function choose(i, j, env) {
  return layout(i, j, env, false);
}

// Retain the roadside position, even when it is out of season. Repeating
// find while a hut is visible would reject it against its own colliders.
function layout(i, j, env, keep) {
  const s = survey(env, i, j);
  if (!s) return null;
  const [road] = s.roads;
  const mid = road.S[road.at[road.at.length >> 1]];
  if (inTown(env, mid.x, mid.z)) return null;
  const region = regionOf(env, mid.x, mid.z);
  const draw = drawOf(i, j);
  const attempt = kind => {
    const active = KINDS[kind].active;
    if (keep && active && !active(region, env.day, draw)) {
      // No dormant geometry or references to a road tile. At the first
      // eligible date this cell gets one more turn in the normal budget.
      return { kind, i, j, region, dormant: env.day, x: (i + .5) * CELL, z: (j + .5) * CELL, r: CELL };
    }
    return placed(kind, s, env, region, draw, keep);
  };
  for (const kind of FIRST) {
    const site = attempt(kind);
    if (site) return site;
  }
  let left = draw(0);
  for (const [kind, share] of SHARES) {
    if (left < share) return attempt(kind);
    left -= share;
  }
  return null;
}

// Use immutable snapshots: an in-progress build can span a clock change.
// The renderer replaces sites by key and version. An empty replacement
// retires geometry and colliders only if a shape could already exist.
function refresh(entry, day, open, retire) {
  if (entry.day === day && entry.open === open) return;
  entry.day = day;
  entry.open = open;
  const { site, current } = entry;
  const next = KINDS[site.kind].display(site, day, open);
  if (next) {
    if (!current || next.version !== current.version) entry.current = next;
  } else if (!retire) entry.current = null;
  else if (current && !current.hidden) entry.current = { ...site, version: 0, hidden: true };
}

/** known(x, z): whether the roads round a place are loaded. near(x, z, r, env) as in ../grid.js */
export function createPlaces(known, retire = false) {
  let looks = 0, pending = false, settled;
  function available(x, z) {
    if (looks && known(x, z, CELL * .75)) {
      looks--;
      return true;
    }
    pending = true;
    return false;
  }
  function activate(entry, day, env) {
    const { kind, i, j, region, x, z, dormant } = entry.site;
    if (dormant === day) return null;
    const draw = drawOf(i, j);
    if (!KINDS[kind].active(region, day, draw)) {
      entry.site.dormant = day;
      return null;
    }
    if (!available(x, z)) return null;
    const s = survey(env, i, j);
    const site = s && placed(kind, s, env, region, draw, true);
    entry.site = site;
    if (site) {
      entry.x = site.x;
      entry.z = site.z;
      entry.r = site.r;
    }
    return site;
  }

  const grid = createGrid({
    cell: CELL,
    pick(i, j, env) {
      if (!available((i + .5) * CELL, (j + .5) * CELL)) return undefined;
      const site = layout(i, j, env, true);
      if (!site || !KINDS[site.kind].display) return site;
      return { x: site.x, z: site.z, r: site.r, site };
    },
  });
  return {
    known: grid.known,
    near(x, z, r, env) {
      if (settled && x === settled.x && z === settled.z && r === settled.r &&
          (settled.day === undefined || settled.day === env.day) &&
          (settled.selling === undefined || settled.selling === openHour(env.hour))) return settled.list.slice();
      settled = null;
      pending = false;
      looks = LOOKS;
      const list = grid.near(x, z, r, env, Infinity);
      // Looping back along a road can bring the oldest entry into view just
      // as the cache fills. A live site must not be surveyed against itself.
      while (grid.known.size > KEPT) {
        const key = grid.known.keys().next().value;
        const old = grid.known.get(key);
        grid.known.delete(key);
        if (old && Math.hypot(old.x - x, old.z - z) < 350 + old.r) grid.known.set(key, old);
      }
      let kept = 0, day, selling;
      for (const entry of list) {
        let { site } = entry;
        if (site === null) continue;
        if (!site) {
          list[kept++] = entry;
          continue;
        }
        day ??= env.day;
        if (site.dormant !== undefined) {
          site = activate(entry, day, env);
          if (!site || Math.hypot(x - site.x, z - site.z) >= r + site.r) continue;
        }
        const open = site.kind === 'stand' && (selling ??= openHour(env.hour));
        refresh(entry, day, open, retire);
        if (entry.current) list[kept++] = entry.current;
      }
      list.length = kept;
      if (!pending) settled = { x, z, r, day, selling, list: list.slice() };
      return list;
    },
  };
}
