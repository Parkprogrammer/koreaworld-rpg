// Run from the repository root with node scripts/regional-services/audit-roadside-seasons.mjs.
// Count possible changes on actual roads, land cover, building footprints and villages.
// Like the placement tests, isolate the calendar from terrain. A flat height omits
// steep roads, actual game colliders and terrain exclusions. These are candidates.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import { cellOf, segD } from '../lib/korea-cells.mjs';
import { clear } from '../lib/country/ground.mjs';
import { landAt } from '../bake-salt-pans.mjs';
import { regionAt } from '../../public/nature/farmland-plan.js';
import { createVillages } from '../../public/countryside/villages.js';
import { date } from '../../public/countryside/roadside/calendar.js';
import { choose, createPlaces } from '../../public/countryside/roadside/places.js';
import { CELL } from '../../public/countryside/roadside/survey.js';

const COUNTRY = 'public/data/country/';
const json = path => JSON.parse(readFileSync(path));
const farms = json('public/data/nature/farmland.json');
const villages = createVillages(async file => file.endsWith('.json')
  ? json(COUNTRY + file) : new Uint8Array(readFileSync(COUNTRY + file)));
const ways = new Map();
function roads(i, j) {
  const k = i + ',' + j;
  if (!ways.has(k)) ways.set(k, cellOf(i, j).r.map(([half, p, c, bridge]) => ({
    w: 2 * half, c, bridge, pts: Array.from({ length: p.length / 2 }, (_, n) => [p[n * 2], p[n * 2 + 1]]),
  })));
  return ways.get(k);
}

// Match the nearest mapped edge and iteration order of the nature renderer.
let probes = 0;
const chunk = x => Math.floor(x / 500);
function road(x, z, r) {
  probes++;
  let best = null, d = r;
  for (let j = chunk(z - r - 20); j <= chunk(z + r + 20); j++) {
    for (let i = chunk(x - r - 20); i <= chunk(x + r + 20); i++) {
      for (const way of roads(i, j)) {
        for (let k = 1; k < way.pts.length; k++) {
          const a = way.pts[k - 1], b = way.pts[k];
          const edge = segD(x, z, a[0], a[1], b[0], b[1]) - way.w / 2;
          if (edge < d) {
            d = edge;
            best = { way, d };
          }
        }
      }
    }
  }
  return best;
}

const winter = date(1, 1), summer = date(6, 20);
const env = {
  H: () => 4, cover: (x, z) => landAt(x, z)?.cover, county: (x, z) => regionAt(farms, x, z),
  villages, free: clear, road, day: winter, hour: 11,
};
const seen = new Set(), towns = new Set(), provinces = new Set();
const changed = { flowers: 0, stand: 0, notices: 0 };
let open = 0;
villages.near(0, 0, 10);
await setImmediate();

function compare(i, j, town) {
  const key = i + ',' + j;
  if (seen.has(key)) return;
  seen.add(key);
  env.day = summer;
  const expected = choose(i, j, env);
  if (!expected || !Object.hasOwn(changed, expected.kind)) return;
  // Isolate this tile, as if the adjacent ground had not arrived yet.
  const x = (i + .5) * CELL, z = (j + .5) * CELL;
  const grid = createPlaces((a, b) => a === x && b === z, true);
  const at = () => grid.near(x, z, CELL, env)[0];
  env.day = winter;
  const before = at();
  const cold = probes;
  env.day = summer;
  assert.deepEqual(at(), expected, key);
  assert.equal(probes - cold, before ? 0 : 25, 'one initial placement per dormant cell');
  const held = probes;
  if (expected.sold) {
    env.hour = 20;
    assert.notEqual(at().version, expected.version);
    env.hour = 11;
    open++;
  }
  env.day = winter;
  const back = at();
  if (!before) assert(back.hidden, key);
  else assert.deepEqual(back, before, key);
  assert.equal(held, probes, 'calendar change repeated a road search');
  if (before && before.version === expected.version) return;
  changed[expected.kind]++;
  towns.add(town);
  provinces.add(town.split('|')[0]);
}

for (const [town, x, z] of json(COUNTRY + 'towns.json').towns) {
  if (Math.hypot(x, z) < 22000) continue;
  ways.clear();
  villages.near(x, z, 3200);
  await setImmediate();
  const ci = Math.floor(x / CELL), cj = Math.floor(z / CELL);
  for (let i = ci - 5; i <= ci + 5; i++) {
    for (let j = cj - 5; j <= cj + 5; j++) compare(i, j, town);
  }
}
assert(changed.flowers && changed.stand && changed.notices && open);
console.log({ cells: seen.size, towns: towns.size, provinces: provinces.size, changed, open });
