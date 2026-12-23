// Clayarch Gimhae Museum, 275-51 Jillye-ro, Jillye-myeon, Gimhae: the round Dome House.
// Published (knnews.co.kr idxno=595350): a cylinder clad with more than 5,500 hand painted fired tiles, 48 cm
// square on aluminium rails, a ring shaped hall inside and a transparent glass dome over its middle; plaza and
// paths of old stone slabs. Plan: the round OpenStreetMap outline (ODbL), about 43 m across.
// Estimated: wall height (tile count against the outline length gives about 9 m), tile colours, glass dome size,
// entrance side and canopy, roof plant. The tower on the hill behind is not modelled, its place is not published.
// y = 0 at the plaza; x east, z south.
import { createLeveled, addBox, addPolyFrustum, lathe, ribbon, surface, mulberry32, GLASS, GLOW } from '../leveled-kit.mjs';
import { tone, noise } from './timber.mjs';

export const R = 21.4;
const STONE = 0xa9a59b, METAL = 0xb4b7b6, WHITE = 0xd3d1ca;
const Y0 = .95, ROW = .98, ROWS = 9, N = 132, TOP = Y0 + ROW * ROWS;
const DOOR = 7, FRONT = -Math.PI / 2;                              // entrance on the north side, estimated
const PAL = [0xc9c2b0, 0xb9b09a, 0x9f9a8e, 0xd0c7b4, 0x3f5f86, 0x5f86a3, 0xa8473a, 0xc06a45, 0xd0a347, 0x5a7a5c, 0x454348, 0x7f5d49, 0x86a0a0];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .55, metal: .04 }, emissive: [1, .86, .62], seed: 3 }), { b, d } = L;
  const rng = mulberry32(17), n1 = noise(5), n2 = noise(11), n3 = noise(23);
  const P = (a, y, r) => [Math.cos(a) * r, y, Math.sin(a) * r];
  const ang = i => FRONT + (i + .5 - N / 2) / N * Math.PI * 2 + Math.PI;
  const face = (k, i, y0, y1, r, hex, bucket = 0, f0 = 0, f1 = 1) => { const a0 = ang(i - .5 + f0), a1 = ang(i - .5 + f1), m = (a0 + a1) / 2; k.pushQuad(bucket, P(a0, y0, r), P(a0, y1, r), P(a1, y1, r), P(a1, y0, r), hex, [Math.cos(m), 0, Math.sin(m)]); };
  // Broad painted fields that run over many tiles, each tile a little different.
  const paint = (i, r) => {
    const a = i / N * Math.PI * 2, x = Math.cos(a) * 5, z = Math.sin(a) * 5, y = r * .42;
    const f = n1(x * .8, y, z * .8) + .55 * n2(x * 2.1, y * 1.8, z * 2.1), g = n3(x * 1.7, y * 1.4, z * 1.7) + (rng() - .5) * .7;
    let c = f > .42 ? (g > .15 ? 0xa8473a : g > -.25 ? 0xc06a45 : 0xd0a347) : f < -.45 ? (g > 0 ? 0x3f5f86 : 0x5f86a3) : g > .5 ? 0x454348 : g < -.52 ? 0x5a7a5c : PAL[Math.floor(rng() * 4)];
    if (rng() < .1) c = PAL[Math.floor(rng() * PAL.length)];
    const k = .86 + rng() * .2, g0 = [16, 8, 0].map(s => c >> s & 255), m = (g0[0] + g0[1] + g0[2]) / 3;
    return g0.reduce((v, q) => v << 8 | Math.min(255, Math.round((q * .82 + m * .18) * k)), 0);
  };
  const mid = N / 2, door = i => Math.abs(i + .5 - 0) < DOOR || Math.abs(i + .5 - N) < DOOR;
  for (let i = 0; i < N; i++) {
    const open = door(i);
    for (let r = 0; r < ROWS; r++) {
      if (open && r < 5) continue;
      const y = Y0 + r * ROW, c = paint(i, r); face(b, i, y, y + ROW, R, c);
      // Two by two tiles in each field: one or two differ, and the open joints show between them.
      if (rng() < .75) { const q = Math.floor(rng() * 4); face(d, i, y + (q > 1 ? .5 : .02) * ROW, y + (q > 1 ? .98 : .48) * ROW, R + .02, paint(i + 40, r), 0, q % 2 ? .52 : .03, q % 2 ? .97 : .48); }
    }
    if (i % 2) face(d, i, open ? Y0 + 5 * ROW : Y0, TOP, R + .03, 0x6b6c6a, 0, -.02, .02);
  }
  for (let r = 1; r < ROWS; r += 1) for (let i = 0; i < N; i += 2) { if (door(i) && r < 5) continue; const y = Y0 + r * ROW, a = [ang(i - .5), ang(i + 1.5)]; ribbon(d, a.map(t => P(t, y, R + .035)), .035, 0x6b6c6a); }
  // Stone foot, cap and flat roof.
  const seg = { sides: 66 };
  lathe(b, 0, 0, [[R + .5, -3], [R + .5, .12], [R + .12, .12], [R + .12, Y0]], STONE, { sides: 48, hard: false });
  lathe(b, 0, 0, [[R + .1, TOP - .04], [R + .22, TOP], [R + .22, TOP + .55], [R - .35, TOP + .55], [R - .35, TOP + .1]], METAL, { sides: 66 });
  lathe(b, 0, 0, [[R - .3, TOP + .12], [9.2, TOP + .3]], 0x8d8f8a, { sides: 48 });
  // Drum and glass dome over the central hall.
  const D0 = TOP + .3, rd = 8.8, hd = 5.2, rib = 24, rings = 5;
  lathe(b, 0, 0, [[rd + .35, D0 - .3], [rd + .35, D0 + .9], [rd, D0 + 1]], WHITE, { sides: rib * 2 });
  const dome = (u, v) => { const a = u * Math.PI * 2, t = v * Math.PI / 2; return P(a, D0 + 1 + Math.sin(t) * hd, Math.cos(t) * rd); };
  surface(b, (u, v) => dome(-u, v), rib, rings, (u, v) => tone(0x7f9aa3, .92 + .12 * v + .05 * Math.sin(u * 63)), GLASS);
  for (let i = 0; i < rib; i++) { const pts = Array.from({ length: rings + 1 }, (_, k) => dome(i / rib, Math.min(.985, k / rings)).map((v, m) => m === 1 ? v + .05 : v * 1.004)), a = i / rib * Math.PI * 2; ribbon(b, pts, .13, WHITE, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
  for (let k = 1; k < rings; k++) ribbon(k % 2 ? d : b, Array.from({ length: rib + 1 }, (_, i) => dome(i / rib, k / rings).map((v, m) => m === 1 ? v + .06 : v * 1.006)), .11, WHITE);
  // Entrance: set back glass hall, steel portal and stone steps.
  const a0 = FRONT - DOOR / N * Math.PI * 2, a1 = FRONT + DOOR / N * Math.PI * 2, H = Y0 + 5 * ROW, X = Math.sin(DOOR / N * Math.PI * 2) * R, zf = -R * Math.cos(DOOR / N * Math.PI * 2), zi = zf + 1.1;
  for (const s of [-1, 1]) b.pushQuad(0, [s * X, .1, zf], [s * X, H, zf], [s * X, H, zi], [s * X, .1, zi], STONE, [-s, 0, 0]);
  b.pushQuad(0, [-X, H, zf], [X, H, zf], [X, H, zi], [-X, H, zi], WHITE, [0, -1, 0]); { const m = 8; for (let i = 0; i < m; i++) { const [p, q] = [i, i + 1].map(k => a0 + (a1 - a0) * k / m); b.pushTri(0, P(p, H, R), P(q, H, R), [0, H, zf], WHITE, [0, -1, 0]); } }
  b.pushQuad(GLASS, [-X, .95, zi], [X, .95, zi], [X, H, zi], [-X, H, zi], 0x567079, [0, 0, -1]);
  for (let k = 0; k <= 10; k++) { const x = -X + X * k / 5; addBox(k % 2 ? d : b, x - .05, x + .05, .95, H, zi - .12, zi, 0xc4c6c4); }
  for (const y of [.95, 3.25]) addBox(b, -X, X, y, y + .12, zi - .13, zi, 0xc4c6c4);
  for (const i of [-4, -3, -1, 0, 2, 3]) b.pushQuad(GLOW, [X * i / 5 + .1, 3.45, zi - .02], [X * (i + 1) / 5 - .1, 3.45, zi - .02], [X * (i + 1) / 5 - .1, H - .15, zi - .02], [X * i / 5 + .1, H - .15, zi - .02], 0x66757a, [0, 0, -1]);
  for (let i = 0; i < rib; i++) { const [p, q] = [i, i + 1].map(k => k / rib * Math.PI * 2), r = rd + .37; b.pushQuad(GLOW, P(p, D0 + .62, r), P(p, D0 + .74, r), P(q, D0 + .74, r), P(q, D0 + .62, r), 0xb9ad92, [Math.cos(p), 0, Math.sin(p)]); }
  for (const x of [-1.1, 1.1]) { addBox(b, x - .95, x + .95, .97, 3.2, zi - .2, zi - .1, 0x7d8384); b.pushQuad(GLASS, [x - .85, 1.05, zi - .21], [x + .85, 1.05, zi - .21], [x + .85, 3.1, zi - .21], [x - .85, 3.1, zi - .21], 0x6f8890, [0, 0, -1]); for (const s of [-1, 1]) addBox(d, x + s * .12 - .02, x + s * .12 + .02, 1.7, 2.5, zi - .28, zi - .24, 0xd6d8d6); }
  const zo = -R - 2.2; addBox(b, -X - .4, X + .4, 4.35, 4.72, zo, zf + .3, METAL, 0, { bottom: true });
  for (const x of [-X + .3, X - .3]) { addPolyFrustum(b, { cx: x, cz: zo + .5, y0: .1, y1: 4.4, r0: .16, r1: .16, sides: 8, hex: 0x8f9596 }); }
  for (let k = 0; k < 4; k++) b.pushQuad(GLOW, [-5 + k * 3 + .3, 4.34, zo + 1.4], [-5 + k * 3 + .7, 4.34, zo + 1.4], [-5 + k * 3 + .7, 4.34, zo + 1.8], [-5 + k * 3 + .3, 4.34, zo + 1.8], 0xe8d9b0, [0, -1, 0]);
  addBox(b, -X - .6, X + .6, -2.5, .95, zf - 2.6, zi, 0xb0aca2); for (let i = 0; i < 5; i++) addBox(b, -X - .6 + i * .12, X + .6 - i * .12, -.6, .95 - .16 * (i + 1), zf - 2.6 - .36 * (i + 1), zf - 2.6 - .36 * i, tone(0xb0aca2, i % 2 ? .95 : 1.02));
  for (const s of [-1, 1]) for (const h of [.5, .95]) ribbon(d, [[s * X, .95 + h, zf - 2.5], [s * X, .05 + h, zf - 4.4]], .05, 0x9da3a4);
  // Side doors and roof plant.
  for (const [a, w] of [[.35, 1.1], [2.75, 1.1], [Math.PI / 2 + .2, 1.5]]) { const c = Math.cos(a), s = Math.sin(a), q = (u, y, o) => [c * (R + o) - s * u, y, s * (R + o) + c * u]; b.pushQuad(0, q(-w, .1, .16), q(w, .1, .16), q(w, 2.6, .16), q(-w, 2.6, .16), 0x73787a, [c, 0, s]); d.pushQuad(0, q(-.02, .1, .18), q(.02, .1, .18), q(.02, 2.5, .18), q(-.02, 2.5, .18), 0x4d5254, [c, 0, s]); b.pushQuad(0, q(-w - .3, 2.75, .1), q(w + .3, 2.75, .1), q(w + .3, 2.75, 1.2), q(-w - .3, 2.75, 1.2), METAL, [0, 1, 0]); }
  for (const [x, z, w, l] of [[13, 9, 2.6, 1.4], [14.6, 5.4, 1.6, 1.2], [-13.5, 9, 3, 1.6]]) { addBox(b, x - w / 2, x + w / 2, TOP + .1, TOP + 1.5, z - l / 2, z + l / 2, 0xa7aaa8); }
  return L;
}
