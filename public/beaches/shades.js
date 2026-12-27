// The rows of parasols in the open season, as a theme of the countryside with a mesh of its own (OWN: one draw call near an open beach, none in the other ten
// months), so that a long row can be seen from its end. Kinds and prices: shapes/rent.js, days: calendar.js.
import { across } from './ground.js';
import { createHand } from './hand.js';
import { nowOf } from './now.js';
import { near } from './places.js';
import { HALF, middleOf, shadesOf } from './plan.js';
import { shade } from './shapes/rent.js';
import { around, pointOf } from './theme.js';

export const id = 'beach-shades';
export const R = 260;
export const FINE = 40;
export const OWN = true;
export const follows = 'at:';
const ROOM = HALF + 14;
const LEVELS = 4; // steps in which the sand fills

export { load } from './places.js';

export function sites(list, x, z, r, env) {
  const out = [];
  for (const b of near(list, x, z, r + ROOM)) {
    if (!b.season || b.has('pebble')) continue;
    const { state, people } = nowOf(b, env);
    if (state.phase !== 'summer' || state.night) continue;
    const full = Math.ceil(people.sand * LEVELS) / LEVELS;
    for (const i of around(b, x, z, r)) {
      const [px, pz] = b.L[pointOf(b, i)];
      out.push({ k: `${follows}${b.id},${i},${state.let ? full : 'shut'}`, x: px, z: pz, r: ROOM, b, i, full, open: state.let });
    }
  }
  return out;
}

export function* build({ b, i, full, open }, env, out) {
  const g = across(env, b, middleOf(b, i));
  if (!g) return;
  const h = createHand(env, out, b, g);
  let n = 0;
  for (const p of shadesOf(b, i, g.deep, full, open)) {
    if (h.at(p.a, p.d, { r: .4, rough: .3 })) shade(h, p);
    if (++n % 4 === 0) yield;
  }
}
