// Gwangalli beach front: seat steps facing the bridge, wave paving, membrane sails, place name, light column, lookout.
import { createLeveled, ribbon, tube, GLOW } from '../leveled-kit.mjs';
import { frame, prism } from './frame.mjs';
import { letters, sail, lamp, lookout, board, WHITE, STEEL, WOOD, STONE } from './shore.mjs';

const { sin, PI } = Math;
// u runs along the coast road to the north east, w towards the sea and the bridge.
const F = frame([0, 0], [.813, -.582], [.582, .813]);
const GWANG = [[.4, 8.8, 4.6, 9.7], [3.7, 6.6, 4.6, 8.8], [2, 5.3, 2.9, 7.2], [.2, 4.4, 5, 5.3], [6, 3.6, 7, 10], [7, 6.3, 8.6, 7.2], [4.6, 1.7, 1.7]];
const AN = [[2.4, 7.3, 2.2], [5.8, 3.6, 6.8, 10], [6.8, 6.4, 8.4, 7.3], [1.4, 1.1, 2.3, 3], [1.4, .2, 7.8, 1.1]];
const RI = [[.3, 8.6, 4.9, 9.5], [4, 5.8, 4.9, 8.6], [.3, 4.9, 4.9, 5.8], [.3, 1.8, 1.2, 4.9], [.3, .9, 5, 1.8], [7, .2, 8, 10]];

export function gwangalli() {
  const L = createLeveled({ emissive: [1, .84, .6], matte: { rough: .7, metal: .03 }, seed: 41, flat: true }), { b, d } = L;
  const N = 26, U = i => -21 + 42 * i / N, front = u => 6.5 - u * u / 75, ring = (k, grow = 0) => [[21 + grow, -8], ...Array.from({ length: N + 1 }, (_, i) => { const u = -U(i) * (21 + grow) / 21; return [u, front(u) + k]; }), [-21 - grow, -8]];
  // Four seat steps down to the sand, pale nosing on each.
  [[0, .3], [.95, -.12], [1.9, -.54], [2.85, -.96]].forEach(([k, y], i) => {
    F.prism(b, ring(k, i * .01), i === 3 ? -5 : y - .42, y, i % 2 ? 0xa79f92 : STONE, { top: i ? 0xbdb6a9 : false });
    const p = Array.from({ length: N + 1 }, (_, j) => F.at(U(j), y - .05, front(U(j)) + k + .015)); ribbon(d, p, .1, 0xd6d1c5);
  });
  F.box(b, -21, 21, -5, .3, -8.02, -8, STONE);
  // Wave paving: the beach is known for it at night, here as three stone tones.
  const line = (j, u) => j === 0 ? -8 : j === 5 ? front(u) : -8 + j * 2.7 + .75 * sin(u * .42 + j * .5);
  for (let j = 0; j < 5; j++) for (let i = 0; i < N; i++) { const p = (k, m) => F.at(U(k), .3, Math.min(line(m, U(k)), front(U(k)))); b.pushQuad(0, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), [0xb9b1a3, 0x8fa3ab, 0xc6c0b3, 0x7f98a3, 0xb9b1a3][j], [0, 1, 0]); }
  // Three sails over timber benches.
  for (const [u, s, h] of [[-15.5, 1, 0], [-8.6, -1, .5], [-1.7, 1, 0]]) {
    const hi = 5.6 + h, lo = 3.1; const c = [[u - 3.2, s > 0 ? hi : lo, -7], [u + 3.2, s > 0 ? lo : hi, -7], [u + 3.2, s > 0 ? hi : lo, -.4], [u - 3.2, s > 0 ? lo : hi, -.4]];
    sail(L, F, c, { mast: s > 0 ? [0, 2] : [1, 3], base: .3, pinch: .13, n: 7 });
    for (const w of [-5, -2.4]) { F.box(b, u - 1.7, u + 1.7, .62, .74, w - .28, w + .28, WOOD, 0, { bottom: 0x7b6350 }); for (const k of [-1.3, 1.3]) F.box(b, u + k - .1, u + k + .1, .3, .62, w - .22, w + .22, 0x8c9092); for (const k of [-.09, .1]) ribbon(d, [F.at(u - 1.7, .745, w + k), F.at(u + 1.7, .745, w + k)], .02, 0x6f5945, { across: [0, 0, 1] }); }
  }
  // Place name on a low plinth, read from the town with the sea behind.
  F.box(b, 4.2, 13.4, .3, .72, .6, 2.1, 0xc6c0b3);
  F.box(b, 4.35, 13.25, .5, .6, .54, .6, 0xf2dcae, GLOW);
  letters(b, F, [GWANG, AN, RI], { u: 13, y: .72, w0: 1, w1: 1.65, size: 2.7, pitch: 1.08, hex: 0x3c7fa4, side: 0xd2d0c8 });
  for (const u of [11.75, 11.2, 8.85, 8.3, 7.6, 5.95, 5]) F.box(b, u - .04, u + .04, .72, 3.2, 1.65, 1.72, 0x9aa3a8);
  // Slim light column, a nod to the light art set along this beach.
  F.box(b, 16.6, 17.5, .3, .7, -4.95, -4.05, 0x8c9092);
  F.box(b, 16.8, 17.3, .7, 8.4, -4.75, -4.25, 0x59646b);
  for (const [u0, u1, w0, w1] of [[16.93, 17.17, -4.78, -4.75], [16.93, 17.17, -4.25, -4.22], [16.77, 16.8, -4.62, -4.38], [17.3, 17.33, -4.62, -4.38]]) for (let k = 0; k < 6; k++) F.box(b, u0, u1, 1 + k * 1.2, 1.95 + k * 1.2, w0, w1, 0xe6dfcc, GLOW);
  // Foot wash, bin and board at the edge.
  F.box(b, 9.4, 11, .3, 2.5, -7.3, -7.1, 0x44707f); F.box(b, 9.55, 10.85, 1.1, 2.35, -7.34, -7.3, WHITE); F.box(b, 9.2, 11.2, 2.5, 2.62, -7.6, -6.8, STEEL);
  F.box(b, 13, 15.2, .3, .5, -7.4, -6, 0x9aa09f); for (const u of [13.6, 14.6]) { F.line(b, [[u, .5, -6.9], [u, 1.6, -6.9], [u, 1.62, -6.6]], .045, STEEL); }
  // Paddle boards on a rack: the west half of the beach is the board hire area.
  for (const y of [-.1, .75]) F.line(b, [[-18.6, y, 12.3], [-10.4, y, 12.3]], .05, WOOD);
  for (const u of [-18.6, -14.5, -10.4]) { F.line(b, [[u, -3, 12.3], [u, .9, 12.3]], .06, WOOD); F.line(b, [[u, -3, 14], [u, .75, 12.3]], .045, WOOD); }
  [0xd9d6cd, 0x4d9db4, 0xd0a04c, 0xd9d6cd, 0xc0624a, 0x4d9db4, 0xd9d6cd, 0x6fa57c].forEach((c, i) => board(b, F, -18 + i, -1, 11.6, { len: 3.2, lean: .42, hex: c, band: c === 0xd9d6cd ? 0x3f86a8 : 0xd9d6cd }));
  lookout(L, F, 13.8, 14, { y: -1 });
  for (const u of [-19.5, -5.2, 5.6, 19]) lamp(L, F, u, -7.2, { y: .3 });
  // Low bollard lights along the top step.
  for (let i = 1; i < 12; i++) { const u = -20 + i * 40 / 12, w = front(u) - .7; if (Math.abs(u - 8.8) < 5) continue; F.box(b, u - .09, u + .09, .3, .95, w - .09, w + .09, 0x7c8488); F.box(b, u - .1, u + .1, .95, 1.08, w - .1, w + .1, 0xf2dcae, GLOW); }
  const f1 = r => r.map(p => p.map(v => +v.toFixed(1))), q = (a, c, e, g) => f1(F.flat([[a, e], [c, e], [c, g], [a, g]]));
  return { L, coll: [{ pts: q(4.2, 13.4, .6, 2.1), h: 3 }, { pts: q(16.6, 17.5, -4.95, -4.05), h: 8 }, { pts: q(9.4, 11, -7.4, -7), h: 2.6 }, { pts: q(12.4, 15.2, 12.6, 15.4), h: 6 }], plan: f1(F.flat(ring(2.85))).filter((_, i) => i % 3 === 0) };
}
