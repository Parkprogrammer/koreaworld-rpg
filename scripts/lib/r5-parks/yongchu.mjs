// Yongchu falls (first falls) of Juwangsan: a stream that drops through a tight slot of tuff cliffs in three
// steps, with a boardwalk and viewing deck beside it. A narrow gorge shut in by rock on every side:
// https://www.koreatriptips.com/tourist-attractions/126060.html . Trail line: OpenStreetMap (ODbL).
// Estimated: the exact spot (the narrowest place of the valley in the terrain data), cliff and fall heights,
// pool sizes, deck and colours. The rock is a free sculpture of the gorge, not a scan.
import { createLeveled, tube, ribbon, addBox, addStrut, addBlob, surface, mulberry32 } from '../leveled-kit.mjs';
import { rail, plate, north, south, gable } from './common.mjs';

const ROCK = [0x645c53, 0x6c645a, 0x5c554e, 0x726a60, 0x685f54], MOSS = [0x5c5b41, 0x636046, 0x55543b];
const WATER = 0x6d8480, DEEP = 0x586f6b, FOAM = 0xd3d9d6, DECK = 0x8d7357, POST = 0x6d5843;

/** Faceted rock skin over a grid of points. Steep facets are rock, flat ones carry soil and moss. */
function rock(b, P, seed, moss = .72) {
  const rnd = mulberry32(seed);
  for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[0].length; j++) {
    const q = [P[i][j], P[i + 1][j], P[i + 1][j + 1], P[i][j + 1]], tone = (i * 2 + (rnd() * 2 | 0)) % 5;
    for (const [m, n, o] of (i + j) % 2 ? [[0, 1, 2], [0, 2, 3]] : [[0, 1, 3], [1, 2, 3]]) {
      const [A, B, C] = [q[m], q[n], q[o]], u = B.map((v, k) => v - A[k]), w = C.map((v, k) => v - A[k]);
      let N = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const l = Math.hypot(...N); if (l < 1e-5) continue;
      N = N.map(v => v / l);
      b.pushTri(0, A, B, C, Math.abs(N[1]) > moss ? MOSS[(i + j) % 3] : ROCK[tone], N);
    }
  }
}

/** Ridge of jointed rock along z. sec = [[x, y], ...] over the hump, foot to foot. */
function ridge(b, { z0, z1, nu, sec, seed, joint, ends = [.35, .35], cut = () => 1, moss }) {
  const rnd = mulberry32(seed), P = [];
  let off = 0, up = 1, wob = 0;
  for (let i = 0; i <= nu; i++) {
    const t = i / nu, z = z0 + (z1 - z0) * t, end = Math.min(1, t / ends[0], (1 - t) / ends[1]), e = Math.sqrt(Math.max(0, Math.sin(end * Math.PI / 2)));
    if (i % 2 === 0) { off = (rnd() - .5) * joint; up = .86 + rnd() * .22; wob = rnd() * 6; }
    const mid = sec.reduce((s, p) => s + p[0], 0) / sec.length;
    P.push(sec.map(([x, y], j) => {
      const edge = j === 0 || j === sec.length - 1, k = edge ? 0 : Math.sin(j * 1.9 + wob) * joint * .22;
      const Y = edge ? y : -1 + (y + 1) * up * e * cut(t);
      return [mid + (x - mid) * (.55 + .45 * e) + (edge ? off * .4 : off + k), Y, z + (edge ? 0 : (rnd() - .5) * .5)];
    }));
  }
  rock(b, P, seed + 7, moss);
}

function boulder(b, x, y, z, r, seed) {
  addBlob(b, { x, y, z, rx: r * 1.15, ry: r * .75, rz: r, hex: ROCK[seed % 5], shadeHex: 0x544d46, sunHex: 0x7a7167, jit: .2, sub: 0, flattenBottom: 1, skyBias: .1, seed });
}

export function yongchu() {
  const L = createLeveled({ flat: true, matte: { rough: .9, metal: 0 } }), { b, d } = L, rnd = mulberry32(12);
  // East cliff leaning over the slot, dropping behind into the hillside.
  ridge(b, { z0: -29, z1: 25, nu: 32, seed: 5, joint: 1.7, ends: [.3, .34], sec: [[6.2, -5], [6, 1], [6.4, 4], [7.4, 6.2], [7.2, 10], [8.3, 13], [8.1, 17], [10, 20.5], [13.5, 23], [18, 21.5], [23, 15], [28, 8], [32, -4]] });
  // Lower west wall between the slot and the trail.
  ridge(b, { z0: -31, z1: 1.5, nu: 20, seed: 9, joint: .8, ends: [.4, .16], sec: [[-1.6, -5], [-2, 2], [-2.3, 5], [-2.2, 8.2], [-3.3, 10.6], [-5.6, 11.2], [-7.2, 8.4], [-7.6, 4.5], [-8.2, -4]] });
  // Bed with three drops: [z, level]. Rock lips stand proud of the water.
  const bed = [[-36, -2], [-31, 5.8], [-27, 8.6], [-17.6, 8.3], [-17, 6.2], [-15.5, 5.2], [-11.6, 5.2], [-11, 5.9], [-10.4, 3.9], [-9, 2.9], [-4.4, 2.9], [-3.6, 4.1], [-2.4, 3.9], [-1.6, .6], [-1, -3]];
  rock(b, bed.map(([z, y], i) => Array.from({ length: 8 }, (_, j) => { const x = -4 + j * 1.75, side = Math.abs(j - 3.3) / 3.7; return [x, y + side * side * 1.7 - .3 + (rnd() - .5) * .35, z + (rnd() - .5) * .5 * (i > 0 && i < 14)]; })), 21, .93);
  // Water: a channel, three falls and the pools they feed.
  const sheet = (q, pts, w, hex) => { for (let i = 0; i + 1 < pts.length; i++) { const [A, B] = [pts[i], pts[i + 1]], n = [0, B[2] - A[2], A[1] - B[1]].map(v => v / (Math.hypot(B[2] - A[2], B[1] - A[1]) || 1)); q.pushQuad(0, [A[0] - w(i) / 2, A[1], A[2]], [B[0] - w(i + 1) / 2, B[1], B[2]], [B[0] + w(i + 1) / 2, B[1], B[2]], [A[0] + w(i) / 2, A[1], A[2]], hex(i), n); } };
  const oval = (x, y, z, rx, rz, hex, n = 14, q = b) => { for (let i = 0; i < n; i++) { const [p, r] = [i / n * 6.283, (i + 1) / n * 6.283], m = s => 1 + .08 * Math.sin(s * 3 + rx); q.pushTri(0, [x, y, z], [x + Math.cos(p) * rx * m(p), y, z + Math.sin(p) * rz * m(p)], [x + Math.cos(r) * rx * m(r), y, z + Math.sin(r) * rz * m(r)], hex, [0, 1, 0]); } };
  sheet(b, [[1.6, 8.75, -28], [1.4, 8.72, -23], [1.7, 8.7, -18.1]], i => [2.2, 2.6, 1.7][i], () => WATER);
  sheet(b, [[1.7, 8.7, -18.1], [1.7, 8.3, -16.7], [1.8, 6.9, -16.3], [1.9, 5.5, -16.1]], i => [1.7, 1.5, 1.6, 2.1][i], i => i ? FOAM : 0xaebfbc);
  oval(1.8, 5.62, -13.6, 3.5, 2.8, WATER); oval(1.8, 5.64, -13.4, 2.2, 1.7, DEEP, 10);
  sheet(b, [[1.4, 5.63, -11.6], [1.4, 6.02, -11.2], [1.4, 6.0, -10.7], [1.3, 5.2, -10.1], [1.3, 3.2, -9.9]], i => [1.3, 1.2, 1.1, 1.3, 1.9][i], i => i < 2 ? WATER : FOAM);
  oval(1.4, 3.32, -6.8, 3.7, 3, WATER); oval(1.4, 3.34, -6.6, 2.3, 1.9, DEEP, 10);
  sheet(b, [[1.5, 3.33, -4.6], [1.5, 4.18, -3.7], [1.5, 4.14, -2.2], [1.5, 3.5, -1.5], [1.6, 1.9, -1.05], [1.7, .1, -.85]], i => [1.8, 1.7, 1.6, 1.8, 2.3, 3][i], i => i < 2 ? WATER : FOAM);
  // Streaks over the falls and foam where they land.
  for (const [x, y0, y1, z0, z1, w] of [[1.7, 8.2, 5.7, -16.6, -16, 1.4], [1.3, 5.9, 3.4, -10.5, -9.82, 1.1], [1.6, 4, .2, -2, -.76, 1.9]]) {
    for (let i = 0; i < 9; i++) { const s = x + (i / 8 - .5) * w * 1.15; ribbon(d, [[s, y0, z0 + .12], [s + .04, (y0 + y1) / 2 - .05, (z0 + z1) / 2 + .42], [s + (i - 4) * .05, y1, z1 + .1]], .06 + (i % 3) * .03, i % 2 ? 0xa9bcba : 0xe0e3e0, { across: [1, 0, 0] }); }
  }
  oval(1.8, 5.66, -15.6, 1.2, .5, FOAM, 9); oval(1.3, 3.36, -9.4, 1.1, .5, FOAM, 9);
  // Main pool with a gravel rim and boulders.
  rock(b, [[-3.9, 1], [-4.4, 5], [-4, 10], [-2.5, 14.5], [1, 16.5], [5, 15.8], [8.2, 12], [8.8, 6], [8, 1]].map(([x, z]) => { const [cx, cz] = [2.2, 6], f = (k, y) => [cx + (x - cx) * k, y, cz + (z - cz) * k]; return [f(1.35, -4), f(1.28, .3 + rnd() * .3), f(1.12, .75 + rnd() * .3), f(.9, .1)]; }), 33, 2);
  oval(2, .22, 6.4, 6.6, 8.4, WATER, 22); oval(1.9, .24, 5.4, 4.2, 5.2, DEEP, 16); oval(1.7, .26, .3, 2.6, 1.1, FOAM, 12);
  for (let i = 0; i < 5; i++) { const r = 1.8 + i * .9; ribbon(d, Array.from({ length: 9 }, (_, k) => { const a = .5 + k * .27; return [1.7 + Math.cos(a) * r, .27, .6 + Math.sin(a) * r]; }), .05, 0x8fa9a5, { across: [.4, 0, .9] }); }
  [[-3.6, .5, 11.5, 1.3], [-1.6, .5, 15.4, 1.5], [2.6, .4, 16.6, 1], [6.2, .6, 15, 1.7], [8.6, .7, 10.4, 1.4], [-4.2, .4, 7.8, .8], [.2, .4, 13.4, .7], [4.6, .3, 12.8, .9], [-3.2, .8, 1.4, 1.2], [6.6, .7, 1.2, 1.4], [3.8, 8.9, -22, .8], [-.6, 6, -11.4, .7], [4.2, 3.6, -5, .8]].forEach(([x, y, z, r], i) => boulder(b, x, y, z, r, i + 2));

  // Boardwalk along the trail side with a platform toward the falls.
  const run = [[20, 1.4], [15, 1.9], [9, 2.5], [1, 2.5], [-8, 2.5], [-17, 2.3], [-24, 2.1]], [X0, X1] = [-11.9, -9.5];
  for (let i = 0; i + 1 < run.length; i++) {
    const [[z, y], [w, v]] = [run[i], run[i + 1]], nl = Math.round(Math.abs(w - z) / .5);
    b.pushQuad(0, [X0, y, z], [X1, y, z], [X1, v, w], [X0, v, w], DECK, [0, 1, 0]);
    for (const x of [X0, X1]) b.pushQuad(0, [x, y - .26, z], [x, y, z], [x, v, w], [x, v - .26, w], POST, [Math.sign(x + 10.7), 0, 0]);
    b.pushQuad(0, [X0, y - .26, z], [X1, y - .26, z], [X1, v - .26, w], [X0, v - .26, w], POST, [0, -1, 0]);
    for (let k = 0; k < nl; k++) { const t = k / nl, q = [y + (v - y) * t + .008, z + (w - z) * t]; ribbon(d, [[X0, ...q], [X1, ...q]], .03, 0x5f4c39, { across: [0, 0, 1] }); }
    for (const x of [X0 + .15, X1 - .15]) addStrut(b, [x, -3, w], [x, v - .2, w], .09, POST);
  }
  addBox(b, X0, X1, -2, 1.4, 20, 20.4, 0x8f897e); plate(b, X0, X1, -1, 1.15, 20.4, 21, 0x8f897e);
  plate(b, X1, -4.6, 2.24, 2.5, 2.2, 8.6, DECK);
  for (let z = 2.7; z < 8.6; z += .5) ribbon(d, [[X1, 2.508, z], [-4.6, 2.508, z]], .03, 0x5f4c39, { across: [0, 0, 1] });
  for (const z of [2.5, 5.4, 8.3]) for (const x of [-7.2, -4.8]) { addStrut(b, [x, -3, z], [x, 2.3, z], .11, POST); addStrut(d, [x, 1.1, z], [x + (x < -6 ? 1 : -1), 2.24, z], .05, POST); }
  const R = { hex: POST, gap: 1.7, mid: 2, wide: .09, post: .1 };
  rail(L, run.map(([z, y]) => [X0 + .08, y, z]), R);
  rail(L, [[X1 - .08, 1.4, 20], [X1 - .08, 1.9, 15], [X1 - .08, 2.5, 9], [X1 - .08, 2.5, 8.52], [-4.68, 2.5, 8.52], [-4.68, 2.5, 2.28], [X1 - .08, 2.5, 2.28], [X1 - .08, 2.5, -8], [X1 - .08, 2.3, -17], [X1 - .08, 2.1, -24]], R);
  // Blank guide board on the platform.
  for (const z of [6.4, 7.8]) addStrut(b, [-8.9, 2.5, z], [-8.9, 3.9, z], .05, POST);
  addBox(b, -8.96, -8.84, 3.1, 3.95, 6.3, 7.9, 0x6b5a45, 0, { bottom: true }); for (const s of [-1, 1]) b.pushQuad(0, [-8.9 + s * .07, 3.18, 6.4], [-8.9 + s * .07, 3.18, 7.8], [-8.9 + s * .07, 3.87, 7.8], [-8.9 + s * .07, 3.87, 6.4], 0xc6c0aa, [s, 0, 0]);
  // Pines holding on to the cliff tops.
  for (const [x, y, z, h, s] of [[12.5, 21, -6, 5, 3], [14.5, 21.5, 3.5, 6, 8], [15, 18.5, -13, 4.5, 11], [-5.2, 10, -15, 4, 15], [17, 15, 12, 5, 19]]) {
    tube(b, [[x, y - 1, z], [x - .4, y + h * .5, z + .2], [x + .3, y + h, z]], t => .2 - .13 * t, 0x79573f, { sides: 5 });
    for (const [a, v, c, r] of [[-1.1, .62, .5, 1.3], [1.1, .78, -.4, 1.4], [.2, 1, .1, 1.5]]) addBlob(b, { x: x + a, y: y + h * v, z: z + c, rx: r, ry: r * .42, rz: r * .95, hex: 0x4a5d3f, shadeHex: 0x33442f, sunHex: 0x5f7150, sub: 0, jit: .2, seed: s });
  }
  return L;
}
