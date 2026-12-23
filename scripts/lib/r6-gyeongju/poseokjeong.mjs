// Poseokjeong: the winding stone cup channel of Silla beside its old zelkova.
// Published: abalone-shaped loop 6.53 m by 4.76 m, channel about 22 m long, 30 cm wide and 20 cm deep,
// falling 5.9 cm, inlet lifted by the roots of a zelkova (encykorea.aks.ac.kr E0060155); about 63 stones.
// Place: coordinates in en.wikipedia.org/wiki/Poseokjeong, on the open flat ground there.
// Estimated: exact place, bends of the channel, stone shapes, fence, board, tree sizes.
import { createLeveled, addBox, addBlob, addStrut, addPolyFrustum, ribbon, mulberry32, GLOW } from '../leveled-kit.mjs';
import { tone } from './hanok.mjs';
import { stone } from './parts.mjs';

// Centre line of the water groove, narrow head at -x, outlet at +x.
const line = t => { const a = t * Math.PI * 2, r = 1 + .035 * Math.cos(3 * a + 2.6) + .085 * Math.cos(4 * a + 1.9) + .05 * Math.sin(6 * a + .8); return [Math.cos(a) * 2.95 * r, Math.sin(a) * (2.05 + .22 * Math.cos(a)) * r]; };
const N = 72;
const nrm = t => { const [a, c] = [line(t - .002), line(t + .002)], l = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; };
const STONES = [0xa69e8f, 0x978f80, 0xb0a899, 0x8f8879, 0x9d9484];

function ringStones(b, d, count, inner, r) {
  const cuts = Array.from({ length: count }, (_, i) => (i + (r() - .5) * .45) / count);
  for (let i = 0; i < count; i++) {
    const t0 = cuts[i] + .0022, t1 = (i + 1 < count ? cuts[i + 1] : cuts[0] + 1) - .0022, w = (inner ? .38 : .5) + r() * .16, top = .3 + r() * .07 - (inner ? .03 : 0), hex = tone(STONES[Math.floor(r() * 5)], .94 + r() * .12), n = 2;
    const P = (t, o, y) => { const [x, z] = line(t), [u, v] = nrm(t); return [x + u * o, y, z + v * o]; }, s = inner ? -1 : 1;
    for (let k = 0; k < n; k++) { const a = t0 + (t1 - t0) * k / n, e = t0 + (t1 - t0) * (k + 1) / n;
      const bulge = q => w * (1 + .1 * Math.sin((q - t0) / (t1 - t0) * Math.PI));
      b.pushQuad(0, P(a, s * .17, top - .015), P(e, s * .17, top - .015), P(e, s * bulge(e), top), P(a, s * bulge(a), top), hex, [0, 1, 0]);
      b.pushQuad(0, P(a, s * .15, .06), P(e, s * .15, .06), P(e, s * .17, top - .015), P(a, s * .17, top - .015), tone(hex, .78));
      b.pushQuad(0, P(a, s * bulge(a), -.3), P(e, s * bulge(e), -.3), P(e, s * bulge(e), top), P(a, s * bulge(a), top), tone(hex, .86)); }
    for (const t of [t0, t1]) d.pushQuad(0, P(t, s * .15, .02), P(t, s * w, .02), P(t, s * w, top), P(t, s * .17, top - .015), tone(hex, .7));
  }
}
/** Old leafless zelkova: forked trunk and fine twig sprays. */
function zelkova({ b, d }, x, z, H, seed) {
  const r = mulberry32(seed), bark = 0x6f655a, limb = (p, dir, len, rad, lv) => {
    const q = p.map((v, k) => v + dir[k] * len), l2 = Math.hypot(...dir), D = dir.map(v => v / l2), side = Math.abs(D[1]) > .9 ? [1, 0, 0] : [-D[2], 0, D[0]], n = lv > 1 ? 5 : lv ? 4 : 3;
    const up = [D[1] * side[2] - D[2] * side[1], D[2] * side[0] - D[0] * side[2], D[0] * side[1] - D[1] * side[0]], ring = (c, R) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2; return c.map((v, k) => v + (side[k] * Math.cos(a) + up[k] * Math.sin(a)) * R); });
    const A = ring(p, rad), B = ring(q, rad * .66), t = lv > 0 ? b : d;
    for (let i = 0; i < n; i++) t.pushQuad(0, A[i], A[(i + 1) % n], B[(i + 1) % n], B[i], tone(bark, .92 + (i % 2) * .12));
    if (lv === 0) return;
    const m = lv > 2 ? 4 : 3, base = r() * 6.28;
    for (let i = 0; i < m; i++) { const a = base + i / m * 6.28 + (r() - .5) * .7, tilt = .42 + r() * .3; const v = [D[0] + Math.cos(a) * tilt, D[1] * .92 + .12, D[2] + Math.sin(a) * tilt], l = Math.hypot(...v); limb(q, v.map(c => c / l), len * (.66 + r() * .18), rad * .6, lv - 1); }
    if (lv <= 2) for (let i = 0; i < 3; i++) { // twig haze: thin crossing leaves of brown
      const a = r() * 6.28, w = H * .13, c = q.map((v, k) => v + D[k] * len * .5), u = [Math.cos(a) * w, 0, Math.sin(a) * w]; b.pushTri(0, q, c.map((v, k) => v + u[k] + (k === 1 ? w * .7 : 0)), c.map((v, k) => v + u[k] * .55 + (k === 1 ? w * 1.05 : 0)), i ? 0x7d7264 : 0x72685b); }
  };
  limb([x, -.4, z], [.04, 1, .03], H * .24, H * .045, 4);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + .4, R = H * .13; addStrut(b, [x + Math.cos(a) * R, -.2, z + Math.sin(a) * R], [x + Math.cos(a) * H * .02, H * .05, z + Math.sin(a) * H * .02], H * .017, bark); }
}
function pine({ b }, x, z, H, seed) {
  const r = mulberry32(seed), lean = [(r() - .5) * .25, (r() - .5) * .25], at = t => [x + lean[0] * H * t + Math.sin(t * 3 + seed) * .25, H * t - .3, z + lean[1] * H * t];
  for (let i = 0; i < 4; i++) addStrut(b, at(i / 4), at((i + 1) / 4), .2 - i * .035, i > 1 ? 0x9a5f3e : 0x6b5040);
  for (let i = 0; i < 6; i++) { const a = i * 2.4 + seed, q = at(.62 + i * .075), R = 1.5 * (1 - i * .09), p = [q[0] + Math.cos(a) * R * (i < 5 ? 1 : .1), q[1], q[2] + Math.sin(a) * R * (i < 5 ? 1 : .1)]; addStrut(b, q, p, .06, 0x8a5a3d); addBlob(b, { x: p[0], y: p[1] + .25, z: p[2], rx: 1.45 - i * .08, ry: .48, rz: 1.25 - i * .06, hex: 0x4d5f41, shadeHex: 0x38482f, sunHex: 0x64754e, jit: .22, sub: 1, seed: seed * 7 + i }); }
}

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .84, .6], matte: { rough: .95, metal: 0 } }), { b, d } = L, r = mulberry32(63);
  // Groove floor, damp and dark, then the two rows of stones.
  for (let i = 0; i < N; i++) { const [t, u] = [i / N, (i + 1) / N], P = (q, o) => { const [x, z] = line(q), n = nrm(q); return [x + n[0] * o, .085, z + n[1] * o]; }; b.pushQuad(0, P(t, -.17), P(t, .17), P(u, .17), P(u, -.17), i % 9 < 4 ? 0x5d564b : 0x676053, [0, 1, 0]); }
  ringStones(b, d, 34, false, r); ringStones(b, d, 22, true, r);
  // Inlet: two long stones and a boulder lifted by the roots, then the outlet run.
  for (const s of [-1, 1]) { stone(b, -4.05, s * .42, -.2, .5, .72, .24, STONES[1 + s], { sides: 6, seed: 9 + s, turn: s * .1 }); stone(b, 3.95, s * .4 + .05, -.3, .24, .6, .22, STONES[2 + s], { sides: 6, seed: 19 + s }); }
  b.pushQuad(0, [-4.7, .3, -.17], [-4.7, .3, .17], [-3.2, .09, .17], [-3.2, .09, -.17], 0x625b4f, [0, 1, 0]); b.pushQuad(0, [3.1, .085, -.14], [3.1, .085, .2], [4.6, .05, .2], [4.6, .05, -.14], 0x625b4f, [0, 1, 0]);
  stone(b, -5.05, .1, -.3, .75, .5, .62, 0x968e80, { seed: 41, taper: .7 });
  // Trodden earth around and inside the loop, just over the ground.
  const M = 28, earth = (R, y, hex, k) => { for (let i = 0; i < M; i++) { const p = i => { const a = i / M * 6.2832, q = 1 + .04 * Math.sin(a * 5); return [Math.cos(a) * R[0] * q, y, Math.sin(a) * R[1] * q]; }; b.pushTri(0, [0, y, 0], p(i + 1), p(i), hex, [0, 1, 0]); if (k) b.pushQuad(0, p(i), p(i + 1), p(i + 1).map((v, j) => j === 1 ? -1 : v * 1.05), p(i).map((v, j) => j === 1 ? -1 : v * 1.05), tone(hex, .9), [0, 1, 0]); } };
  earth([7.4, 5.7], .05, 0xa39678, true); earth([2.2, 1.45], .16, 0x8f8a63, false);
  // Low rail on timber posts around the channel, one side open for the path.
  const F = 22, post = i => { const a = (i + .5) / F * 6.2832 + .1; return [Math.cos(a) * 6.5, 0, Math.sin(a) * 4.95]; };
  for (let i = 0; i < F; i++) { const p = post(i), q = post(i + 1); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: -.6, y1: .78, r0: .07, r1: .06, sides: 5, hex: 0x6f5a45 }); for (const h of [.38, .66]) ribbon(h > .5 ? b : d, [[p[0], h, p[2]], [q[0], h, q[2]]], h > .5 ? .07 : .05, 0x80694f); }
  // Site board and a carved name stone at the path side (south).
  for (const x of [-1.05, 1.05]) addBox(b, x - .06, x + .06, -.6, 1.6, 7.0, 7.12, 0x5a4a3b); addBox(b, -1.1, 1.1, .75, 1.55, 6.98, 7.14, 0x6d5c4a); b.pushQuad(0, [-1, .83, 7.15], [1, .83, 7.15], [1, 1.47, 7.15], [-1, 1.47, 7.15], 0xd3cdbe, [0, 0, 1]);
  for (let i = 0; i < 5; i++) d.pushQuad(0, [-.9, 1.36 - i * .1, 7.16], [.1 + (i % 2) * .3, 1.36 - i * .1, 7.16], [.1 + (i % 2) * .3, 1.4 - i * .1, 7.16], [-.9, 1.4 - i * .1, 7.16], 0x6a645a, [0, 0, 1]);
  addBox(b, 4.2, 4.95, -.5, .22, 6.9, 7.4, 0x9b9486); addBox(b, 4.38, 4.77, .22, 1.95, 7.02, 7.28, 0xaea698); d.pushQuad(0, [4.46, .5, 7.29], [4.69, .5, 7.29], [4.69, 1.75, 7.29], [4.46, 1.75, 7.29], 0x8b8476, [0, 0, 1]);
  // Ground lamps toward the stones.
  for (const [x, z] of [[-3.4, -4.3], [3.4, -4.3], [-3.4, 4.3], [3.4, 4.3]]) { addBox(b, x - .1, x + .1, -.3, .26, z - .1, z + .1, 0x4a4c4a); addBox(b, x - .07, x + .07, .26, .33, z - .07, z + .07, 0xeadcb8, GLOW); }
  zelkova(L, -7.6, -1.8, 13, 5); zelkova(L, 6.5, -9.2, 11, 8);
  pine(L, -12, 6.2, 9.5, 2); pine(L, 11.2, 4.4, 8.6, 4); pine(L, -4.6, -10.6, 10, 6);
  return L;
}
export const coll = [
  [-8.2, -7, -2.4, -1.2, 9], [6, 7, -9.7, -8.7, 8], [-12.3, -11.7, 5.9, 6.5, 8], [10.9, 11.5, 4.1, 4.7, 8], [-4.9, -4.3, -10.9, -10.3, 8], [-1.15, 1.15, 6.95, 7.2, 1.6], [4.2, 4.95, 6.9, 7.4, 1.95], [-5.5, -4.6, -.5, .7, .75],
];
