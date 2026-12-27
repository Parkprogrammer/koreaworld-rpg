// The rows of parasols in the open season, as a theme of the countryside with a mesh of its own (OWN: one draw call near an open beach, none in the other ten
// months), so that a long row can be seen from its end. Kinds and prices: shapes/rent.js, days: calendar.js.
import { measure } from './ground.js';
import { createHand } from './hand.js';
import { nowOf } from './now.js';
import { near } from './places.js';
import { HALF, shadesOf } from './plan.js';
import { SOFT } from './shapes/colours.js';
import { shade } from './shapes/rent.js';
import { note } from './stands.js';
import { LOOKS, around, pointOf } from './theme.js';

export const id = 'beach-shades';
export const R = 130; // the mesh has room for the rows of some 320 m of beach and what lies under those round the player
export const FINE = 4;
export const OWN = true;
export const follows = 'at:';
const ROOM = HALF + 14;
const LEVELS = 4; // steps in which the sand fills

export { load } from './places.js';

export function sites(list, x, z, r, env) {
  const out = [];
  const left = { n: LOOKS };
  for (const b of near(list, x, z, r + ROOM)) {
    if (!b.season || b.has('pebble') || b.has('straw')) continue; // straw: parasols of straw stand there all year (props-ext/busan-beach-gwangalli.js)
    const { state, people } = nowOf(b, env);
    if (state.phase !== 'summer' || state.night) continue;
    const full = Math.ceil(people.sand * LEVELS) / LEVELS;
    for (const i of around(b, x, z, r)) {
      const g = measure(env, b, i, left);
      if (!g) continue;
      const [px, pz] = b.L[pointOf(b, i)];
      out.push({ k: `${follows}${b.id},${i},${g.mark},${state.let ? full : 'shut'}`, x: px, z: pz, r: ROOM, b, i, g, full, open: state.let });
    }
  }
  return out;
}

export function* build({ k, b, i, g, full, open }, env, out) {
  const h = createHand(env, out, b, g);
  out.far.mark(0, SOFT);
  out.near.mark(0, SOFT);
  const rows = new Set();
  let n = 0;
  for (const p of shadesOf(b, i, g.deep, full, open)) {
    if (h.at(p.a, p.d, { r: .4, rough: .3 })) {
      shade(h, p);
      rows.add(p.seed);
    }
    if (++n % 4 === 0) yield;
  }
  note(b, 'shade', i, `${id}:${k}`, g, rows);
}
