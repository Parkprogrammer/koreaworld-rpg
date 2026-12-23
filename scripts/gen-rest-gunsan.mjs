// Gunsan service area on the Seohaean Expressway, Seoul bound side. The model
// stands on the 78 by 32 m building mapped at 36.01889 N, 126.79770 E, next to
// the map point of the service area's pharmacy, and faces the parking lot. The
// long hall and the two pavilions that step forward follow the mapped outline;
// roofs, storey heights, materials, shop order and signs are estimates. The
// pivot ground is y = 3; the ground climbs 4 m towards the left front.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(15, [.62, .52, .36]), id = 'rest-gunsan';
const F = 6, FL = 7.7, ZB = -13.4, ZF = 11.6, XL = -22.4, XR = 30.5, EV = F + 5.4;
const white = 0xc2c0b6, brick = 0x7b5747, frame = 0x4b545a, metal = 0x6f7f8a, glass = 0x4a6470, grey = 0x85888a, stone = 0x98938a;
const f = wallFrame('front', ZF), r = wallFrame('back', -ZB);
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });

// Hall: body, back wall with service doors and strip windows.
addBox(b, XL, XR, 0, EV, ZB, ZF - .3, white);
panel(b, r, -XR, -XL, 0, F + .1, .02, stone);
for (let i = 0; i < 9; i++) { const u = -XR + 3 + i * 5.85; if (i % 3 === 1) { bar(b, r, u - 1.1, u + 1.1, F, F + 2.4, 0, .06, 0x66706f); bar(b, r, u - 1.3, u + 1.3, F + 2.6, F + 2.72, 0, 1, grey); slab(-u - 1.3, -u + 1.3, 1, F, ZB - 1.4, ZB, stone); } else curtainWall(b, r, u - 1.9, u + 1.9, F + 2.5, F + 4, { cols: 4, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); }
// Vaulted metal roof over the hall, seams every bay, deep glazed gable ends.
const N = 18, W = (XR - XL + 1.2) / N, R = z => EV + .35 + 3.1 * (1 - ((z + .9) / 14) ** 2) ** .9, zs = [-14.4, -11.5, -8, -4, 0, 4, 8, 11, 12.6];
for (let k = 0; k < zs.length - 1; k++) for (let i = 0; i < N; i++) { const a = XL - .6 + i * W, c = a + W, z0 = zs[k], z1 = zs[k + 1]; addQuad(b, [a, R(z1), z1], [c, R(z1), z1], [c, R(z0), z0], [a, R(z0), z0], jitter(b, metal, .05)); addStrut(b, [c, R(z1) + .03, z1], [c, R(z0) + .03, z0], .045, 0x596771); }
for (const [z, s] of [[12.6, 1], [-14.4, -1]]) { const g = wallFrame(s > 0 ? 'front' : 'back', Math.abs(z)), a = s > 0 ? XL - .6 : -XR - .6, c = s > 0 ? XR + .6 : -XL + .6; bar(b, g, a, c, R(z) - .42, R(z) + .06, -.12, .04, frame); addQuad(b, g(a, R(z) - .4, -.1), g(a, EV - .05, -1.4), g(c, EV - .05, -1.4), g(c, R(z) - .4, -.1), 0x9b9789); }
for (const s of BOTH) { const x = s > 0 ? XR + .3 : XL - .3, q = []; for (let k = 0; k < zs.length - 1; k++) { const z0 = zs[k], z1 = zs[k + 1], p = [[x, EV - .1, z1], [x, EV - .1, z0], [x, R(z0), z0], [x, R(z1), z1]]; addQuad(b, ...(s > 0 ? p : p.reverse()), k % 7 ? glass : white); if (k) addStrut(b, [x + s * .03, EV, z0], [x + s * .03, R(z0), z0], .06, white); } }
for (let i = 0; i < 4; i++) { const x = -14 + i * 12.4; for (const z of [-3]) { addPolyFrustum(b, { cx: x, cz: z, y0: R(z) - .2, y1: R(z) + .75, r0: .55, r1: .5, sides: 8, hex: 0x8f9697 }); addPolyFrustum(b, { cx: x, cz: z, y0: R(z) + .75, y1: R(z) + 1.05, r0: .8, r1: .15, sides: 8, hex: 0x7b8587 }); } }

// Front of the hall: glass between slim piers, trade signs above each shop.
const bays = 9, w = (XR - XL) / bays, trade = ['식당', '식당', '우동', '간식', '', '호두과자', '커피', '편의점', '약국'], tone = [0x7b4a38, 0x7b4a38, 0x3d5a66, 0x8a6a34, 0, 0x6b4f3a, 0x4a4640, 0x3e5c74, 0x3f6b4e];
panel(b, f, XL, XR, F, EV, -.02, grey);
for (let i = 0; i < bays; i++) {
  const a = XL + i * w, c = a + w, m = (a + c) / 2;
  bar(b, f, a - .22, a + .22, F, EV, -.02, .3, white);
  if (i === 4) continue;
  curtainWall(b, f, a + .3, c - .3, F + .04, F + 2.75, { cols: 4, rows: 1, glass, frame, lit: .65, d: .02, bar: .07, depth: .12 });
  bar(b, f, a + .28, c - .28, F, F + .35, .02, .12, shade(tone[i], .7));
  bar(b, f, a + .3, c - .3, F + 2.85, F + 3.7, .02, .2, tone[i]); signText(b, f, trade[i], m, F + 3, .5, { d: .22, bucket: GLOW, gap: .4, hex: 0xefe6d0, w: .11 });
  curtainWall(b, f, a + .3, c - .3, F + 3.85, EV - .15, { cols: 3, rows: 1, glass, frame, lit: .25, d: .02, bar: .06, depth: .1 });
  if (i % 2) { bar(b, f, m - .95, m + .95, F, F + 2.45, .06, .18, frame); for (const s of BOTH) { panel(b, f, m + (s < 0 ? -.86 : .03), m + (s < 0 ? -.03 : .86), F + .06, F + 2.35, .19, 0x87999d, GLOW); bar(b, f, m + s * .14 - .02, m + s * .14 + .02, F + .9, F + 1.5, .19, .25, white); } }
}
// Main entrance: tall glass porch under its own gable, with the name.
{ const m = (XL + XR) / 2, h = 3.6, d = 2.3, top = EV + 1.5, g = wallFrame('front', ZF + d);
  curtainWall(b, g, m - h, m + h, F + 2.8, EV + .55, { cols: 6, rows: 2, glass, frame, lit: .4, bar: .07, depth: .12 }); curtainWall(b, g, m - h, m + h, F + .04, F + 2.8, { cols: 6, rows: 1, glass, frame, lit: .8, bar: .07, depth: .12 });
  for (const s of BOTH) { const e = s < 0 ? 'left' : 'right', k = wallFrame(e, h, m, ZF + d / 2); curtainWall(b, k, -d / 2, d / 2, F, EV + .55, { cols: 2, rows: 3, glass, frame, lit: .3, bar: .07, depth: .08 }); bar(b, g, m + s * (h + .2) - .32, m + s * (h + .2) + .32, F - 1, EV + .6, -.5, .28, brick); }
  for (const s of BOTH) { panel(b, g, m + (s < 0 ? -1.7 : .04), m + (s < 0 ? -.04 : 1.7), F + .08, F + 2.65, .14, 0x8fa2a4, GLOW); bar(b, g, m + s * .2 - .03, m + s * .2 + .03, F + .9, F + 1.6, .14, .22, white); }
  const H = h + .75, y = EV + .6, z0 = ZF + d + .7, z1 = 6; // gable roof running back into the vault
  for (const s of BOTH) { const p = [[m, top + .9, z0], [m, top + .9, z1], [m + s * H, y, z1], [m + s * H, y, z0]]; addQuad(b, ...(s < 0 ? p : p.reverse()), jitter(b, metal, .05)); const q = [[m, top + .62, z0], [m + s * H, y - .28, z0], [m + s * H, y, z0], [m, top + .9, z0]]; addQuad(b, ...(s > 0 ? q : q.reverse()), brick); const l = [[m, top + .62, z0], [m, top + .62, ZF], [m + s * H, y - .28, ZF], [m + s * H, y - .28, z0]]; addQuad(b, ...(s > 0 ? l : l.reverse()), 0x9b9789); }
  addTri(b, [m - h, EV + .55, ZF + d], [m + h, EV + .55, ZF + d], [m, top + .62, ZF + d], glass); }
// Name of the place in standing letters on the front canopy.
const zc = 16.4, yc = F + 3.95;
for (const [a, c] of [[XL + .2, 0], [8.1, XR - .2]]) {
  slab(a, c, yc, yc + .3, ZF, zc, white); bar(b, wallFrame('front', zc), a, c, yc - .06, yc + .42, 0, .08, frame);
  for (let x = a + .6, n = Math.round((c - a - 1.2) / 5.2), s = (c - a - 1.2) / n; x < c; x += s) { addPolyFrustum(b, { cx: x, cz: zc - .7, y0: F, y1: yc, r0: .15, r1: .15, sides: 8, hex: white, capTop: false }); addPolyFrustum(b, { cx: x, cz: zc - .7, y0: F, y1: F + .5, r0: .3, r1: .26, sides: 8, hex: stone }); slab(x + s / 2 - .6, x + s / 2 + .6, yc - .05, yc, ZF + 2, ZF + 2.4, 0xf0dcb4, GLOW); }
}
{ const g = wallFrame('front', zc - .16), y0 = yc + .3, y1 = yc + 2.2; panel(b, g, -16.6, -5.8, y0, y1, 0, 0x3a4c58); panel(b, (u, y, d = 0) => g(-u, y, -d - .04), 5.8, 16.6, y0, y1, 0, 0x5b686b); bar(b, g, -16.65, -5.75, y1 - .04, y1 + .06, -.04, .1, white); }
signText(b, wallFrame('front', zc - .1), '군산휴게소', -11.2, yc + .5, 1.5, { d: .1, bucket: GLOW, gap: .4, w: .125, hex: 0xe9e2cf }); for (let u = -16.5; u < -5; u += 2.6) addStrut(b, [u, yc + .3, zc - .4], [u, yc + 1.9, zc - .08], .04, frame);

// Pavilions at both ends: brick walls, hipped metal roofs; toilets left, travel shop right.
const pav = (x0, x1, z1, base, name, hex) => {
  const c = (x0 + x1) / 2, h = (x1 - x0) / 2, top = base + 4.6, z0 = ZB + .4, cz = (z0 + z1) / 2, l = (z1 - z0) / 2;
  addBox(b, x0, x1, base - .2, top, z0, z1, brick); addBox(b, x0 - .05, x1 + .05, 0, base - .05, z0 - .05, z1 + .05, stone);
  for (const [side, d, k] of [['front', l, h], ['left', h, l], ['right', h, l], ['back', l, h]]) {
    const g = wallFrame(side, d, c, cz), n = Math.max(3, Math.round(k * 2 / 3.6)), e = 2 * k / n;
    bar(b, g, -k - .05, k + .05, base - .1, base + .5, 0, .1, stone); bar(b, g, -k - .1, k + .1, top - .35, top + .05, 0, .16, white);
    for (let y = base + .75; y < top - .5; y += .38) bar(b, g, -k, k, y, y + .03, 0, .012, shade(brick, .72));
    for (let i = 0; i < n; i++) { const u = -k + (i + .5) * e; if (side === 'front' && i === (n >> 1)) continue; if (side === 'front' || i % 2 === 0) { curtainWall(b, g, u - .75, u + .75, base + 1.5, top - .75, { cols: 2, rows: 2, glass, frame, lit: .5, d: .04, bar: .06, depth: .08 }); bar(b, g, u - .95, u + .95, base + 1.34, base + 1.5, 0, .16, white); bar(b, g, u - .95, u + .95, top - .75, top - .58, 0, .16, white); } }
  }
  const g = wallFrame('front', l, c, cz); panel(b, g, -1.25, 1.25, base + .02, base + 2.6, .11, 0x33383a); panel(b, g, -1.05, 1.05, base + .05, base + 2.45, .12, 0x9aa8a4, GLOW); bar(b, g, -.03, .03, base, base + 2.5, .11, .17, frame);
  bar(b, g, -1.9, 1.9, base + 2.75, base + 2.92, 0, 1.3, white); bar(b, g, -1.6, 1.6, base + 3.02, base + 3.72, .1, .24, hex); signText(b, g, name, 0, base + 3.13, .46, { d: .26, bucket: GLOW, gap: .35, hex: 0xefe6d0 });
  const o = .8, A = [x0 - o, top, z1 + o], B = [x1 + o, top, z1 + o], C = [x1 + o, top, z0 - o], D = [x0 - o, top, z0 - o], P = [c, top + 2.7, z1 - h], Q = [c, top + 2.7, z0 + h], mt = shade(0x5d6a72, 1);
  addTri(b, A, B, P, mt); addTri(b, C, D, Q, mt); addQuad(b, B, C, Q, P, shade(0x5d6a72, 1.06)); addQuad(b, D, A, P, Q, shade(0x5d6a72, .94)); addQuad(b, D, C, B, A, white);
  addStrut(b, P, Q, .1, frame); for (const [p, q] of [[A, P], [B, P], [C, Q], [D, Q]]) addStrut(b, p, q, .09, frame);
  for (let z = z0 + 1.5; z < z1; z += 2.5) for (const s of BOTH) { const t = z > z1 - h ? (z1 + o - z) / (h + o) : z < z0 + h ? (z - z0 + o) / (h + o) : 1, x = c + s * (h + o); addStrut(b, [x, top + .05, z], [x + (c - x) * t, top + .05 + 2.7 * t, z], .035, 0x4f5a61); }
};
pav(-36.6, XL, 16.4, FL, '화장실', 0x3f5f78); pav(XR, 38.6, 17.6, F, '여행 안내', 0x4d6b52);

// Terrace, steps down to the right, retaining wall and planting to the left.
const Z1 = 18.6;
addBox(b, XL, XR, 0, F - .02, ZF - .2, Z1, stone); paving(b, XL + .05, XR, ZF, Z1 - .35, F, { size: 1.5, hex: 0x99948a, bed: false }); addBox(b, XL, XR, F - .2, F + .012, Z1 - .35, Z1 + .05, 0xaba69b);
addBox(b, XL + 6, XR, F, F + .015, Z1 - .95, Z1 - .65, 0x9a8040);
for (let k = 0; k < 8; k++) addBox(b, -10, 38.6, 0, F - (k + 1) * .16, Z1 + k * .34, Z1 + (k + 1) * .34 + .02, shade(0x98938a, k % 2 ? 1.05 : .95));
addBox(b, XR, 38.6, 0, F, 17.5, Z1 + .05, 0xaba69b);
addBox(b, XL + .1, -9.8, 0, F + .9, Z1, Z1 + .4, brick); addBox(b, XL + .1, -9.75, F + .9, F + 1.02, Z1 - .06, Z1 + .46, white);
addBox(b, -36.8, XL + .1, 0, FL, 16.3, Z1 + .4, stone); paving(b, -36.7, XL, 16.4, Z1 + .3, FL + .012, { size: 1.4, hex: 0x99948a, bed: false }); for (let k = 0; k < 8; k++) addBox(b, XL + k * .34, XL + (k + 1) * .34 + .02, F - .1, FL - (k + 1) * .19, 16.6, Z1, shade(0x98938a, k % 2 ? 1.05 : .95));
handrail(b, [[XL + .2, FL, 16.7], [XL + 2.8, F, 16.7]], { h: .95, rails: 2 });
for (const x of [2, 14, 26, 37]) handrail(b, [[x, F, Z1 - .1], [x, F - 1.28, Z1 + 2.7]], { h: .95, rails: 2, step: 1.6 });
let seed = 3; for (let i = 0; i < 6; i++) addBlob(b, { x: XL + .8 + i * 1.9, y: F + .35, z: Z1 - .85, rx: 1, ry: .7, rz: .55, midHex: i % 2 ? 0x46523a : 0x3c4833, jit: .3, sub: 0, seed: seed += 7 });
// Tables with fixed benches, vending machines, bins.
for (const x of [-4.5, 11.5, 17, 22.5]) { slab(x - .9, x + .9, F + .7, F + .76, 13.2, 14, 0x7e5f43); addBox(b, x - .1, x + .1, F, F + .7, 13.4, 13.8, frame); for (const s of BOTH) { slab(x - .9, x + .9, F + .42, F + .47, 13.6 + s * .75 - .15, 13.6 + s * .75 + .15, 0x7e5f43); addBox(b, x - .5, x + .5, F, F + .42, 13.6 + s * .75 - .04, 13.6 + s * .75 + .04, frame); } }
for (let i = 0; i < 3; i++) { const x = 27.2 + i * 1.05; addBox(b, x, x + .95, F, F + 1.85, ZF + .35, ZF + 1.1, [0x7d3b34, 0x3f5f78, 0x5c6266][i]); panel(b, f, x + .08, x + .87, F + .85, F + 1.7, 1.12, 0xb8c0ba, GLOW); for (let k = 1; k < 3; k++) panel(b, f, x + .08, x + .87, F + .85 + k * .28, F + .88 + k * .28, 1.13, frame); }
await finishModel(b, id, { fine: 1, quantum: .002 });
