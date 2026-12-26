// Low trees for the groves of this theme: a bare one for the end of winter and a round one with leaves.
import { hash, tint } from '../../nature/kit.js';

/** Trunk that forks into a few limbs. The origin is at its foot. h: height, r: radius of the trunk at breast height */
export function bareTree(S, h, r, seed, colour, limbs = 5) {
  const fork = h * .42;
  const lean = [(hash(seed, 1, 861) - .5) * .5, (hash(seed, 2, 861) - .5) * .5];
  const top = [lean[0], h * .8, lean[1]];
  S.bar([0, -.2, 0], [lean[0] * .4, fork, lean[1] * .4], r * 1.15, r * .8, 6, colour);
  S.bar([lean[0] * .4, fork, lean[1] * .4], top, r * .78, r * .25, 5, colour);
  for (let k = 0; k < limbs; k++) {
    const t = .02 + .75 * k / limbs;
    const from = [0, 1, 2].map(e => [lean[0] * .4, fork, lean[1] * .4][e] * (1 - t) + top[e] * t);
    const a = k * 2.4 + 6 * hash(seed, 3, 861);
    const l = h * (.34 - .16 * t) * (.8 + .4 * hash(seed, k, 862));
    S.bar(from, [from[0] + Math.sin(a) * l * .75, from[1] + l * .8, from[2] + Math.cos(a) * l * .75], r * .45, r * .1, 3, tint(colour, 1.08));
  }
  return S;
}

/** Short trunk under a round crown */
export function roundTree(S, h, wide, seed, bark, leaves) {
  S.bar([0, -.2, 0], [0, h * .5, 0], .17, .12, 5, bark);
  return S.rock(0, h * .28, 0, wide, h * .37, wide, tint(leaves, .92 + .16 * hash(seed, 4, 861)), { seed: seed % 83, sides: 7, rows: 3, rough: .22, sunk: 0, smooth: true });
}
