// The sand sculptures of Haeundae from the middle of May to the middle of June. Sources: calendar.js; the theme of 2026 was the history of Busan.
// ESTIMATED: the works themselves are made up here: no real sculpture is copied. 3 to 4 m high on a base of 5 by 3 m, behind a rope.
import { hash, tint } from '../../nature/kit.js';
import { ropeFence } from './dune.js';

const { PI, cos, sin } = Math;
const SAND = [.72, .63, .47];
export const KINDS = ['harbour', 'whale', 'hill', 'bridge'];

function base(S) {
  const L = [];
  for (let i = 0; i < 12; i++) L.push([cos(i / 12 * 2 * PI) * 2.9, sin(i / 12 * 2 * PI) * 1.8]);
  S.slab(L, -.2, .5, tint(SAND, .9), { top: SAND });
}
const tone = (seed, i) => tint(SAND, .86 + .2 * hash(seed, i, 9));

const WORK = {
  /** ship with its waves before a warehouse front */
  harbour(S, N, seed) {
    S.box(.2, .5, -.7, 4, 2.3, .8, tone(seed, 1));
    for (let i = 0; i < 6; i++) N.box(-1.45 + i * .66, 1, -.28, .34, .8, .08, tone(seed, 2 + i));
    S.tri([-1.8, 2.8, -.28], [2.2, 2.8, -.28], [.2, 3.6, -.5], tone(seed, 3)).tri([2.2, 2.8, -1.1], [-1.8, 2.8, -1.1], [.2, 3.6, -.9], tone(seed, 4));
    S.quad([-1.8, 2.8, -1.1], [-1.8, 2.8, -.28], [.2, 3.6, -.5], [.2, 3.6, -.9], tone(seed, 5)).quad([2.2, 2.8, -.28], [2.2, 2.8, -1.1], [.2, 3.6, -.9], [.2, 3.6, -.5], tone(seed, 6));
    S.slab([[-1.6, .9], [-1, .35], [1.1, .35], [1.7, .9], [1.1, 1.35], [-1, 1.35]], .5, 1.25, tone(seed, 7));
    S.box(-.2, 1.25, .85, 1.3, .55, .5, tone(seed, 8)).bar([.2, 1.8, .85], [.2, 2.35, .85], .16, .14, 7, tone(seed, 9), 1);
  },
  /** whale that comes up out of the waves */
  whale(S, N, seed) {
    S.rock(-.3, 1.2, 0, 1.7, 1.05, .85, tone(seed, 1), { rough: .05, sunk: .3, sides: 10, rows: 5, smooth: true });
    S.bar([1, 1.1, 0], [2, 2.2, 0], .5, .16, 8, tone(seed, 2));
    for (const e of [-1, 1]) S.tri([1.9, 2.1, 0], [2.3, 2.9, e * .8], [2.15, 2.5, 0], tone(seed, 3)).tri([1.9, 2.1, 0], [2.15, 2.5, 0], [2.3, 2.9, e * .8], tone(seed, 4));
    for (let i = 0; i < 7; i++) N.rock(-2 + i * .66, .5, .95 + .2 * sin(i * 2), .42, .5, .36, tone(seed, 5 + i), { seed: seed + i, rough: .3, sides: 6, rows: 2, sunk: .2 });
    N.rock(-1.35, 1.45, .62, .09, .09, .07, tint(SAND, .5), { sides: 5, rows: 1, rough: 0 });
  },
  /** houses that climb a hill */
  hill(S, N, seed) {
    for (let k = 0; k < 4; k++) {
      const n = 5 - k;
      for (let i = 0; i < n; i++) {
        const x = (i - (n - 1) / 2) * .92 + .1 * hash(seed, k, i);
        S.box(x, .4, .9 - k * .62, .84, .75 + k * .68 + .2 * hash(seed, i, k), .7, tone(seed, k * 5 + i));
        N.box(x - .15, .55 + k * .68, 1.24 - k * .62, .16, .26, .05, tint(SAND, .62)).box(x + .2, .55 + k * .68, 1.24 - k * .62, .16, .26, .05, tint(SAND, .62));
      }
    }
  },
  /** suspension bridge over waves, tall houses behind it */
  bridge(S, N, seed) {
    for (const x of [-1.1, 1.1]) for (const z of [.35, .85]) S.box(x, .5, z, .2, 2.4, .2, tone(seed, x > 0 ? 1 : 2), { taper: .8 });
    S.box(0, 1.35, .6, 5, .16, .7, tone(seed, 3));
    for (const z of [.35, .85]) for (let i = 0; i < 10; i++) {
      const y = t => (Math.abs(t) > 1.1 ? 2.85 - (Math.abs(t) - 1.1) * 1.05 : 1.65 + t * t);
      const [a, c] = [-2.4 + i * .48, -1.92 + i * .48];
      N.bar([a, y(a), z], [c, y(c), z], .05, .05, 4, tone(seed, 4));
    }
    for (let i = 0; i < 6; i++) S.box(-2 + i * .78, .5, -.85, .58, 1.5 + 1.5 * hash(seed, i, 2), .6, tone(seed, 5 + i));
  },
};

export function sculpture(h, { seed, kind }) {
  base(h.far);
  WORK[kind](h.far, h.near, seed);
  h.solid(0, 0, 2.4, 3);
}
/** Rope round the works, towards the promenade */
export const barrier = h => ropeFence(h, 38);
