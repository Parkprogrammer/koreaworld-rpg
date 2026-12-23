// Nokdong New Port ferry terminal, Goheung. The new port was built from 1995 to
// 2001 and sends ferries to Jeju and Geomundo. The plan is the only large mapped
// building on its quay, 88 by 23 m. Its use as the passenger terminal, the wave
// roof, storeys, heights, materials, gates and yard are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2001, [.62, .56, .44]), id = 'ferry-goheung-nokdong';
const F = 3.3, U = 44, V = 11.5, A = -27, C = 13, D = 28.5, L2 = F + 4.4;
const white = 0xbabcb8, silver = 0x9ba4a6, grey = 0x7d8688, dark = 0x3a454b, frame = 0x5c686e, glass = 0x46636f, sea = 0x2e6478, stone = 0x8a857b, roofC = 0x64808c, paver = 0x8b8880;
const f = wallFrame('front', V), r = wallFrame('back', V), L = wallFrame('left', U), R = wallFrame('right', U), mid = (A + C) / 2;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
// Crest over the concourse, trough, and a second swell over the service end.
const top = x => F + 8 + 4.3 * Math.exp(-(((x + 9) / 15) ** 2)) + 2.6 * Math.exp(-(((x - 37) / 11) ** 2));
function tiles(g, u0, u1, y0, y1, d, hex, w = 1.6, h = 1) { const nx = Math.max(1, Math.round((u1 - u0) / w)), ny = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / nx, c = (y1 - y0) / ny; panel(b, g, u0, u1, y0, y1, d, shade(hex, .55)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) panel(b, g, u0 + i * a + .015, u0 + (i + 1) * a - .015, y0 + j * c + .015, y0 + (j + 1) * c - .015, d + .02, jitter(b, hex, .05)); }
// Cladding from y0 up to the curved eave.
function crown(g, s, u0, u1, y0, hex, w = 2) { const n = Math.max(1, Math.round((u1 - u0) / w)), a = (u1 - u0) / n; for (let i = 0; i < n; i++) { const p = u0 + i * a, q = p + a; addQuad(b, g(p + .02, y0, .02), g(q - .02, y0, .02), g(q - .02, top(s * q) - .1, .02), g(p + .02, top(s * p) - .1, .02), jitter(b, hex, .045)); addQuad(b, g(p, y0, 0), g(q, y0, 0), g(q, top(s * q) - .1, 0), g(p, top(s * p) - .1, 0), shade(hex, .55)); } }

// Base, forecourt and quay walk. The ground climbs to the right.
addBox(b, -U, U, 0, F, -V, V, stone); addBox(b, -U - .4, D, 0, F - .02, V, V + 6, stone); paving(b, -U - .3, D - .1, V + .1, V + 5.8, F + .01, { size: 2.9, hex: paver, bed: false }); addBox(b, -U - .4, D, F - .1, F + .05, V + 5.7, V + 6, 0xa39f95); addBox(b, -U, D + 4, 0, F - .02, -V - 5, -V, stone); paving(b, -U + .1, D + 3.9, -V - 4.8, -V - .1, F + .01, { size: 3.2, hex: 0x86847d, bed: false }); addBox(b, -U, D + 4, F - .1, F + .05, -V - 5, -V - 4.75, 0x9f843f);
tiles(wallFrame('front', V + 6), -U - .4, D, .8, F - .12, .01, stone, 2.4, .8); tiles(wallFrame('back', V + 5), -D - 4, U, .8, F - .12, .01, stone, 3, .8); tiles(L, -V - 5, V + 6, .8, F - .12, .42, stone, 2.4, .8);
steps(b, { u: mid, w: 15, edge: V + 6, y0: 2.1, y1: F, n: 7, tread: .34, hex: 0x99958b });
{ const x0 = mid + 9, x1 = x0 + 12, z = V + 7.6; addQuad(b, [x0, 2.55, z], [x1, F, z], [x1, F, V + 6], [x0, 2.55, V + 6], 0x9a968c); addQuad(b, [x0, 1.5, z], [x1, 1.5, z], [x1, F, z], [x0, 2.55, z], stone); addQuad(b, [x1, 1.5, z], [x1, 1.5, V + 6], [x1, F, V + 6], [x1, F, z], stone); addQuad(b, [x0, 1.5, V + 6], [x0, 1.5, z], [x0, 2.55, z], [x0, 2.55, V + 6], stone); handrail(b, [[x0, 2.55, z - .08], [x1, F, z - .08]], { h: .95, step: 2, rails: 2 }); }
handrail(b, [[-U - .3, F, V + 5.85], [mid - 8, F, V + 5.85]], { h: 1.05, step: 2.4, rails: 2 }); handrail(b, [[-U + .15, F, -V - 4.85], [-20, F, -V - 4.85]], { h: 1.05, step: 2.4, rails: 2 }); handrail(b, [[8, F, -V - 4.85], [D + 3.8, F, -V - 4.85]], { h: 1.05, step: 2.4, rails: 2 });

// Concourse: tall glass on both long sides under the crest.
for (const [g, s, u0, u1] of [[f, 1, A, C], [r, -1, -C, -A]]) {
  const n = 16, a = (u1 - u0) / n; curtainWall(b, g, u0, u1, F, F + 2.9, { cols: n, rows: 1, glass, frame, lit: .65, d: 0, bar: .08, depth: .16 }); bar(b, g, u0, u1, F + 2.9, F + 3.25, 0, .24, white);
  for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) { const y0 = F + 3.25 + j * 2.35, on = b.rng() < .5; panel(b, g, u0 + i * a, u0 + (i + 1) * a, y0, y0 + 2.35, 0, on ? shade(0x7795a0, .85 + b.rng() * .3) : jitter(b, glass, .16), on ? GLOW : 0); }
  for (let i = 0; i < n; i++) { const p = u0 + i * a, q = p + a, y0 = F + 7.95; addQuad(b, g(p, y0, 0), g(q, y0, 0), g(q, top(s * q) - .1, 0), g(p, top(s * p) - .1, 0), jitter(b, 0x54727e, .12)); }
  for (const y of [F + 5.6, F + 7.95]) bar(b, g, u0, u1, y - .05, y + .05, 0, .13, frame); for (let i = 0; i <= n; i++) { const u = u0 + i * a; bar(b, g, u - .045, u + .045, F + 3.25, top(s * u) - .1, 0, .15, frame); }
  for (let i = 0; i <= 5; i++) { const u = u0 + i * (u1 - u0) / 5, w = g(u, 0, 1.55), y = top(s * u) - .35; addPolyFrustum(b, { cx: w[0], cz: w[2], y0: F, y1: y, r0: .24, r1: .17, sides: 10, hex: white }); addPolyFrustum(b, { cx: w[0], cz: w[2], y0: F, y1: F + .35, r0: .36, r1: .3, sides: 10, hex: stone }); }
}
// Wings: ticket and cargo offices on the left, plant and stores on the right.
for (const [g, s] of [[f, 1], [r, -1]]) for (const [x0, x1, low] of [[-U, A, 0], [C, D, 0], [D, U, 1]]) {
  const u0 = s > 0 ? x0 : -x1, u1 = s > 0 ? x1 : -x0; if (low) { tiles(g, u0, u1, F, F + 5.6, 0, stone, 2.6, .94); crown(g, s, u0, u1, F + 5.6, white); curtainWall(b, g, u0 + 2.2, u1 - 2.2, F + 6.6, F + 8.2, { cols: 5, rows: 1, glass, frame, lit: .3, d: .05, bar: .07, depth: .12 }); continue; }
  tiles(g, u0, u1, F, F + .95, .0, stone, 1.9, .5); panel(b, g, u0, u1, F + .95, L2 + 1, 0, white); crown(g, s, u0, u1, L2 + 1, white); curtainWall(b, g, u0 + .5, u1 - .5, F + .95, F + 3, { cols: 7, rows: 1, glass, frame, lit: .5, d: .02, bar: .07, depth: .12 }); curtainWall(b, g, u0 + .5, u1 - .5, L2 + .9, L2 + 2.6, { cols: 7, rows: 1, glass, frame, lit: .35, d: .04, bar: .07, depth: .12 }); bar(b, g, u0, u1, L2 - .1, L2 + .12, 0, .5, sea);
}
for (const x of [A, C, D]) for (const [g, s] of [[f, 1], [r, -1]]) bar(b, g, s * x - .3, s * x + .3, F, top(x) - .15, 0, .42, white);

// Entrance: white frame with the name, two sliding door sets.
{ const g = wallFrame('front', V + 3.6, mid), h = 9.2, y0 = F + 3.5, y1 = F + 5.9; slab(mid - h, mid + h, y0, y0 + .35, V, V + 3.6, white); slab(mid - h, mid + h, y0 + .35, y1, V + 3.1, V + 3.6, sea); bar(b, g, -h, h, y1, y1 + .16, -.5, .06, white); bar(b, g, -h, h, y0, y0 + .35, 0, .06, white);
  for (const s of BOTH) { addBox(b, mid + s * (h - .4) - .35, mid + s * (h - .4) + .35, F, y0, V + 2.9, V + 3.6, white); addBox(b, mid + s * (h - .4) - .4, mid + s * (h - .4) + .4, F, F + .8, V + 2.85, V + 3.65, stone); }
  signText(b, g, '녹동신항 여객선터미널', 0, y0 + .72, 1.32, { d: .03, bucket: GLOW, gap: .2, hex: 0xeee9da, w: .14 }); for (let k = 0; k < 6; k++) slab(mid - 7 + k * 2.8 - .35, mid - 7 + k * 2.8 + .35, y0 - .04, y0, V + 1.3, V + 1.6, 0xfff0d2, GLOW);
  const q = wallFrame('front', V + .17, mid); for (const c of [-3.1, 3.1]) { bar(b, q, c - 2.1, c + 2.1, F, F + 2.75, 0, .14, white); panel(b, q, c - 1.95, c + 1.95, F + .04, F + 2.6, .15, 0x86a2a9, GLOW); for (const u of [-1.95, -1, 0, 1, 1.95]) bar(b, q, c + u - .04, c + u + .04, F, F + 2.6, .15, .2, frame); panel(b, q, c - 1.95, c + 1.95, F + 1.15, F + 1.23, .165, sea); } }
// Quay side: boarding gates and a covered walk to the berth.
{ const g = wallFrame('back', V + .17), c = -mid; for (const [u, t] of [[c - 11, '제주'], [c, '거문도'], [c + 11, '도착']]) { bar(b, g, u - 1.7, u + 1.7, F, F + 2.75, 0, .14, white); panel(b, g, u - 1.55, u + 1.55, F + .04, F + 2.6, .15, 0x86a2a9, GLOW); for (const e of [-1.55, 0, 1.55]) bar(b, g, u + e - .04, u + e + .04, F, F + 2.6, .15, .2, frame); bar(b, g, u - 2, u + 2, F + 3.35, F + 4.35, .1, .3, sea); signText(b, g, t, u, F + 3.53, .64, { d: .32, bucket: GLOW, gap: .3, hex: 0xeee9da }); }
  slab(-30, 18, F + 4.7, F + 4.95, -V - 4.3, -V - .1, silver); bar(b, wallFrame('back', V + 4.3), -18, 30, F + 4.6, F + 5.05, 0, .07, sea); for (let i = 0; i < 6; i++) addPolyFrustum(b, { cx: -29.5 + i * 9.4, cz: -V - 3.9, y0: F, y1: F + 4.7, r0: .12, r1: .12, sides: 8, hex: white }); for (let i = 0; i < 5; i++) slab(-26 + i * 9.4, -23 + i * 9.4, F + 4.62, F + 4.7, -V - 2.2, -V - 2, 0xfff0d2, GLOW); }
// Ends.
for (const [g, x, k] of [[L, -U, 0], [R, U, 1]]) { const y = top(x) - .1; tiles(g, -V, V, F, F + (k ? 5.6 : .95), 0, stone, 2.3, k ? .94 : .5); tiles(g, -V, V, F + (k ? 5.6 : .95), y, 0, white, 2.3, 2.2); if (k) curtainWall(b, g, -6, 6, F + 6.6, F + 8.2, { cols: 6, rows: 1, glass, frame, lit: .3, d: .05, bar: .07, depth: .12 }); else { for (const u of [-6.6, 0]) curtainWall(b, g, u - 2.3, u + 2.3, F + 1.1, F + 3, { cols: 3, rows: 1, glass, frame, lit: .4, d: .05, bar: .07, depth: .12 }); bar(b, g, 5, 7, F, F + 2.5, .03, .16, frame); panel(b, g, 5.12, 6.88, F + .04, F + 2.38, .17, 0x6f7f85); signText(b, g, '녹동신항', 0, F + 5.1, 1.5, { d: .05, hex: 0x2c5566, gap: .35, w: .13 }); } }

// Wave roof: standing seams, white edge, boarded soffit.
{ const X = U + 1.3, Z = V + 2.6, n = 40, a = 2 * X / n; for (let i = 0; i < n; i++) { const x0 = -X + i * a, x1 = x0 + a, y0 = top(x0) + .32, y1 = top(x1) + .32; for (let j = 0; j < 3; j++) { const z0 = Z - j * 2 * Z / 3, z1 = z0 - 2 * Z / 3; addQuad(b, [x0, y0, z0], [x1, y1, z0], [x1, y1, z1], [x0, y0, z1], jitter(b, roofC, .06)); }
    for (const s of BOTH) { const q = [[x0, y0 - .5, s * Z], [x1, y1 - .5, s * Z], [x1, y1 + .06, s * Z], [x0, y0 + .06, s * Z]]; addQuad(b, ...(s > 0 ? q : q.reverse()), white); const t = [[x0, y0 - .45, s * (V - .1)], [x1, y1 - .45, s * (V - .1)], [x1, y1 - .5, s * Z], [x0, y0 - .5, s * Z]]; addQuad(b, ...(s > 0 ? t : t.reverse()), jitter(b, 0x94866f, .07)); } if (i % 2 === 0) addStrut(b, [x0, y0 + .03, Z - .1], [x0, y0 + .03, -Z + .1], .05, shade(roofC, .8)); }
  for (const s of BOTH) { const g = wallFrame(s < 0 ? 'left' : 'right', X), y = top(X * s) + .32; bar(b, g, -Z, Z, y - .5, y + .06, -.1, .02, white); const q = [[s * U, y - .45, Z], [s * U, y - .45, -Z], [s * X, y - .5, -Z], [s * X, y - .5, Z]]; addQuad(b, ...(s > 0 ? q.reverse() : q), 0x94866f); }
  for (const x of [-9, 37]) { const y = top(x); addBox(b, x - 4, x + 4, y - .1, y + 1.1, -1.4, 1.4, 0x55707c); slab(x - 4.3, x + 4.3, y + 1.1, y + 1.25, -1.7, 1.7, silver); } }
// Yard: benches, planters, information board, bus stop post, flag poles, lamps.
for (const x of [-38, -32, 19, 24]) { slab(x - 1, x + 1, F + .4, F + .47, V + 2.2, V + 2.7, 0x7b5d43); for (const s of BOTH) addBox(b, x + s * .75 - .05, x + s * .75 + .05, F, F + .4, V + 2.25, V + 2.65, dark); bar(b, wallFrame('front', V + 2.2, x), -1, 1, F + .55, F + .85, -.05, 0, 0x7b5d43); }
{ const x = 17, z = V + 4.6, g = wallFrame('front', z, x); for (const s of BOTH) addStrut(b, [x + s * 1.5, F, z - .05], [x + s * 1.5, F + 2.6, z - .05], .06, dark); bar(b, g, -1.7, 1.7, F + .8, F + 2.5, -.1, 0, white); panel(b, g, -1.6, 1.6, F + 2.05, F + 2.42, .01, sea); signText(b, g, '운항 안내', 0, F + 2.12, .24, { d: .02, hex: 0xeee9da, w: .035 }); for (let k = 0; k < 4; k++) { panel(b, g, -1.5, -.4, F + 1 + k * .25, F + 1.12 + k * .25, .01, 0x6d8894); panel(b, g, -.25, 1.4, F + 1 + k * .25, F + 1.12 + k * .25, .01, 0x8b9599); } }
for (let k = 0; k < 3; k++) { const x = -40 + k * 1.5; addPolyFrustum(b, { cx: x, cz: V + 5, y0: F, y1: F + 7.6, r0: .07, r1: .04, sides: 7, hex: silver }); addPolyFrustum(b, { cx: x, cz: V + 5, y0: F, y1: F + .25, r0: .25, r1: .2, sides: 7, hex: stone }); }
for (const x of [-30, -16.5, 6, 26.5]) { addPolyFrustum(b, { cx: x, cz: V + 5.3, y0: F, y1: F + 5.4, r0: .09, r1: .06, sides: 7, hex: grey }); addStrut(b, [x, F + 5.3, V + 5.3], [x, F + 5.5, V + 4.2], .045, grey); slab(x - .14, x + .14, F + 5.42, F + 5.54, V + 3.7, V + 4.25, 0xffeccb, GLOW); }
await finishModel(b, id, { fine: 1, quantum: .002 });
