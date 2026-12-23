// Export industry tower at the Gwangpyeong rotary, Gumi. Published: 40 m tall,
// 18 m across, 1976, a pointed spire over a hexagonal turtle shaped base of red
// brick, a shaft in three parts. The curve of the fins, bands, colours of the
// shaft, plaza and fittings are estimated.
import { createLeveled, addPolyFrustum, lathe, ribbon, tube, slab } from '../leveled-kit.mjs';
import { flood, island, prism, turned } from './parts.mjs';

const TAU = Math.PI * 2, CON = 0xcfccc2, CON2 = 0xbab6ab, BRICK = 0x855041, BRICK2 = 0x744437, STONE = 0xb4b0a5;
const hex6 = (r, off = 0) => Array.from({ length: 6 }, (_, i) => [Math.cos(off + i * TAU / 6) * r, Math.sin(off + i * TAU / 6) * r]);

export function gumi() {
  const L = createLeveled({ flat: true, emissive: [1, .84, .6], matte: { rough: .82, metal: 0 } }), { b, d } = L;
  island(b, 10.4, { paved: 9.4 });
  // Shell: six sloping brick faces with stone ribs, resting on a stone foot.
  const off = 0;
  const foot = hex6(9, off), low = hex6(8.5, off), mid = hex6(7.1, off), top = hex6(4.2, off);
  prism(b, foot, -3, .55, STONE);
  const face = (r0, r1, y0, y1, hex) => r0.forEach((p, i) => { const j = (i + 1) % 6; b.pushQuad(0, [p[0], y0, p[1]], [r1[i][0], y1, r1[i][1]], [r1[j][0], y1, r1[j][1]], [r0[j][0], y0, r0[j][1]], hex); });
  face(low, mid, .55, 2.1, BRICK); face(mid, top, 2.1, 3.5, BRICK2);
  slab(b, top, 3.5, STONE);
  for (let i = 0; i < 6; i++) {
    tube(b, [[low[i][0], .5, low[i][1]], [mid[i][0], 2.12, mid[i][1]], [top[i][0], 3.55, top[i][1]]], .17, STONE, { sides: 4 });
    const j = (i + 1) % 6;
    tube(b, [[mid[i][0], 2.12, mid[i][1]], [mid[j][0], 2.12, mid[j][1]]], .13, STONE, { sides: 4 });
    // Brick courses and staggered joints on the lower faces.
    const at = (s, t) => { const p = low[i], q = low[j], m = mid[i], n = mid[j]; return [0, 1].map(k => (p[k] + (q[k] - p[k]) * s) * (1 - t) + (m[k] + (n[k] - m[k]) * s) * t); };
    const nx = Math.cos(off + (i + .5) * TAU / 6) * .015, nz = Math.sin(off + (i + .5) * TAU / 6) * .015;
    for (let c = 1; c < 9; c++) {
      const t = c / 9, y = .55 + t * 1.55 + .012, [p, q] = [at(.02, t), at(.98, t)];
      ribbon(d, [[p[0] + nx, y, p[1] + nz], [q[0] + nx, y, q[1] + nz]], .02, 0x9c7f70);
      for (let k = 0; k < 6; k++) {
        const s = (k + (c % 2 ? .3 : .75)) / 6.2, [u, w] = [at(s, t), at(s, t + 1 / 9 - .01)];
        ribbon(d, [[u[0] + nx, y, u[1] + nz], [w[0] + nx, y + 1.55 / 9, w[1] + nz]], .02, 0x9c7f70, { across: [-Math.sin(off + (i + .5) * TAU / 6), 0, Math.cos(off + (i + .5) * TAU / 6)] });
      }
    }
    // Shell plate on each upper face.
    const e = (s, t) => { const p = mid[i], q = mid[j], m = top[i], n = top[j]; const v = [0, 1].map(k => (p[k] + (q[k] - p[k]) * s) * (1 - t) + (m[k] + (n[k] - m[k]) * s) * t); return [v[0], 2.1 + 1.4 * t + .04, v[1]]; };
    const ring = [e(.2, .15), e(.8, .15), e(.72, .5), e(.62, .82), e(.38, .82), e(.28, .5), e(.2, .15)];
    for (let k = 0; k < 6; k++) ribbon(d, [ring[k], ring[k + 1]], .09, STONE);
  }
  // Head and tail of the turtle on the south to north line.
  const nub = (z0, z1, w, h, sz) => { // neck and rounded head, or tail, as a sloping wedge
    const q = (x, y, z) => [x, y, z * sz], m = (z0 + z1) / 2;
    b.pushQuad(0, q(-w, h, z0), q(w, h, z0), q(w * .9, h * .92, m), q(-w * .9, h * .92, m), STONE, [0, 1, 0]);
    b.pushQuad(0, q(-w * .9, h * .92, m), q(w * .9, h * .92, m), q(w * .45, h * .6, z1), q(-w * .45, h * .6, z1), STONE, [0, 1, .4 * sz]);
    b.pushQuad(0, q(-w * .45, h * .6, z1), q(w * .45, h * .6, z1), q(w * .45, .1, z1), q(-w * .45, .1, z1), BRICK, [0, 0, sz]);
    for (const k of [-1, 1]) {
      b.pushQuad(0, q(k * w, .1, z0), q(k * w, h, z0), q(k * w * .9, h * .92, m), q(k * w * .9, .1, m), BRICK, [k, 0, 0]);
      b.pushQuad(0, q(k * w * .9, .1, m), q(k * w * .9, h * .92, m), q(k * w * .45, h * .6, z1), q(k * w * .45, .1, z1), BRICK, [k, 0, .5 * sz]);
    }
  };
  nub(7, 9.25, .8, 1.3, 1); nub(7, 8.7, .4, .85, -1);

  // Shaft: three concave fins that lean into one needle.
  const Y0 = 3.5, Y1 = 33, out = t => .42 + 3.35 * (1 - t) ** 2.1, wide = t => .42 + .8 * (1 - t) ** 1.3;
  const N = 12, parts = [0, .33, .64, 1];
  for (let k = 0; k < 3; k++) {
    const a = Math.PI / 2 + k * TAU / 3, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]];
    const p = (t, r, s) => [u[0] * r + v[0] * s, Y0 + (Y1 - Y0) * t, u[1] * r + v[1] * s];
    for (let i = 0; i < N; i++) {
      const t0 = i / N, t1 = (i + 1) / N, R0 = out(t0), R1 = out(t1), w0 = wide(t0) / 2, w1 = wide(t1) / 2;
      const in0 = Math.max(.05, R0 * .42), in1 = Math.max(.05, R1 * .42), n = [u[0], .1, u[1]];
      b.pushQuad(0, p(t0, R0, -w0), p(t1, R1, -w1), p(t1, R1, w1), p(t0, R0, w0), CON, n);
      b.pushQuad(0, p(t0, in0, -w0 * .7), p(t1, in1, -w1 * .7), p(t1, in1, w1 * .7), p(t0, in0, w0 * .7), CON2, [-u[0], 0, -u[1]]);
      for (const s of [-1, 1]) b.pushQuad(0, p(t0, in0, s * w0 * .7), p(t1, in1, s * w1 * .7), p(t1, R1, s * w1), p(t0, R0, s * w0), CON, [v[0] * s, 0, v[1] * s]);
      // Sunk groove down the outer face.
      d.pushQuad(0, p(t0, R0 + .012, -w0 * .22), p(t1, R1 + .012, -w1 * .22), p(t1, R1 + .012, w1 * .22), p(t0, R0 + .012, w0 * .22), 0xa7a398, n);
    }
  }
  // Rings divide the shaft into its three parts.
  for (const [i, t] of parts.entries()) {
    if (!i || i === 3) continue;
    const y = Y0 + (Y1 - Y0) * t, r = out(t) + .28;
    const tri = Array.from({ length: 6 }, (_, k) => { const a = Math.PI / 2 + Math.floor((k + 1) / 2) * TAU / 3 + (k % 2 ? -1 : 1) * .28; return [Math.cos(a) * r, Math.sin(a) * r]; });
    prism(b, tri, y - .45, y + .45, CON2, { bottom: true });
    prism(d, tri.map(p => p.map(v => v * 1.05)), y + .45, y + .57, STONE, { bottom: true });
  }
  // Core column and needle.
  tube(b, [[0, 3.4, 0], [0, 33.4, 0]], t => .95 - t * .6, 0xa9a59a, { sides: 8 });
  lathe(b, 0, 0, [[.75, 32.7], [.75, 33.3], [.4, 33.9], [.3, 36], [.05, 40]], CON, { sides: 10 });
  lathe(d, 0, 0, [[.5, 34.4], [.5, 34.55]], CON2, { sides: 10 });
  // Name plate with its frame. The lettering is left out.
  turned(b, 0, 4.25, 0, 1.5, .24, 3.5, 8.6, 0x4a4744);
  for (const s of [-1, 1]) turned(d, s * .68, 4.4, 0, .1, .1, 3.6, 8.5, 0xc2a35c);
  for (const y of [3.6, 8.42]) turned(d, 0, 4.4, 0, 1.3, .1, y, y + .1, 0xc2a35c, { bottom: true });
  // Small memorial stone of 2023 beside the front walk.
  turned(b, 3.4, 9, -.35, 1.5, .5, .1, .5, STONE); turned(b, 3.4, 9, -.35, 1.15, .24, .5, 1.45, 0x55524e);
  for (let i = 0; i < 6; i++) { const a = (i + .5) * TAU / 6 + off; flood(b, Math.cos(a) * 8.9, Math.sin(a) * 8.9, .26); }
  // Paving joints round the foot.
  for (let i = 0; i < 24; i++) { const a = i * TAU / 24; const p = r => [Math.cos(a) * r, .275, Math.sin(a) * r]; ribbon(d, [p(8.2), p(9.35)], .04, 0x8b877d, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
  return { L };
}
