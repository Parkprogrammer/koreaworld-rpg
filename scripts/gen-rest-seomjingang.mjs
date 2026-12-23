// Seomjingang service area on the Namhae Expressway, Busan bound side. The
// model stands on the 80.5 by 18.5 m building mapped at 34.98460 N,
// 127.77049 E, beside the map point of the service area's filling station: one
// long narrow block parallel to the road, its north east end towards the
// Seomjin River. The lookout storeys at that end, the thin raised roof, timber
// fins, storey heights, shops and signs are estimates. The pivot ground is y = 1.5.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(10, [.62, .54, .4]), id = 'rest-seomjingang';
const F = 2.4, U = 40.2, ZF = 6.2, ZB = -9.3, XT = -25.2, L2 = F + 4.1, HL = F + 6.1;
const white = 0xc0c2bd, dark = 0x3c454a, frame = 0x4a555b, glass = 0x486775, timber = 0x86684b, grey = 0x868b8b, stone = 0x96928a, river = 0x47707c;
const f = wallFrame('front', ZF), r = wallFrame('back', -ZB);
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });

// Long hall: shops below, clerestory above, thin roof tipped up to the front.
addBox(b, XT, U, 0, HL - .6, ZB, ZF - .3, white); addBox(b, XT, U + .04, 0, F - .05, ZB - .05, ZF - .25, stone);
const bays = 12, w = (U - XT) / bays, trade = ['화장실', '화장실', '식당', '식당', '재첩국', '', '간식', '우동', '커피', '편의점', '수유실', '여행 안내'], tone = [0x3f5f78, 0x3f5f78, 0x7b4a38, 0x7b4a38, 0x36606b, 0, 0x8a6a34, 0x5a4a62, 0x4a4640, 0x3e5c74, 0x80604f, 0x4d6b52];
panel(b, f, XT, U, F, HL - .4, -.02, 0x70767a);
for (let i = 0; i < bays; i++) {
  const a = XT + i * w, c = a + w, m = (a + c) / 2;
  bar(b, f, a - .15, a + .15, F, HL - .5, -.02, .2, white);
  curtainWall(b, f, a + .2, c - .2, F + 3.95, HL - .55, { cols: 3, rows: 1, glass, frame, lit: .35, d: .02, bar: .06, depth: .1 });
  if (i === 5) { // entrance porch box
    const g = wallFrame('front', ZF + 1.9); curtainWall(b, g, a + .1, c - .1, F + .04, F + 3.3, { cols: 4, rows: 1, glass, frame, lit: .8, bar: .07, depth: .1 }); for (const s of BOTH) { panel(b, g, m + (s < 0 ? -1.3 : .04), m + (s < 0 ? -.04 : 1.3), F + .06, F + 2.6, .13, 0x90a3a5, GLOW); bar(b, g, m + s * .18 - .03, m + s * .18 + .03, F + .9, F + 1.6, .13, .2, white); const k = wallFrame(s < 0 ? 'left' : 'right', w / 2 - .1, m, ZF + .95); curtainWall(b, k, -.95, .95, F, F + 3.3, { cols: 2, rows: 1, glass, frame, lit: .4, bar: .06, depth: .06 }); }
    slab(a - .2, c + .2, F + 3.3, F + 3.7, ZF, ZF + 2.3, river); continue; }
  if (i < 2) { bar(b, f, a + .2, c - .2, F, F + 2.9, -.02, .06, 0xa9a698); panel(b, f, m - 1.15, m + 1.15, F + .02, F + 2.55, .07, 0x2f3638); panel(b, f, m - .95, m + .95, F + .05, F + 2.42, .09, 0x93a3a0, GLOW); for (const s of BOTH) for (let k = 0; k < 4; k++) bar(b, f, m + s * (1.4 + k * .3) - .06, m + s * (1.4 + k * .3) + .06, F + .1, F + 2.8, .06, .18, timber); }
  else { curtainWall(b, f, a + .2, c - .2, F + .04, F + 2.85, { cols: 4, rows: 1, glass, frame, lit: .65, d: .02, bar: .07, depth: .12 }); bar(b, f, a + .2, c - .2, F, F + .3, .02, .13, shade(tone[i], .7)); if (i % 2 === 0) { bar(b, f, m - .95, m + .95, F, F + 2.45, .06, .18, frame); for (const s of BOTH) { panel(b, f, m + (s < 0 ? -.86 : .03), m + (s < 0 ? -.03 : .86), F + .06, F + 2.35, .19, 0x87999d, GLOW); bar(b, f, m + s * .14 - .02, m + s * .14 + .02, F + .9, F + 1.5, .19, .25, white); } } }
  bar(b, f, a + .2, c - .2, F + 2.95, F + 3.8, .02, .2, tone[i]); signText(b, f, i === 0 ? '남자 화장실' : i === 1 ? '여자 화장실' : trade[i], m, F + 3.13, .46, { d: .22, bucket: GLOW, gap: i < 2 ? .14 : .35, hex: 0xefe6d0, w: .11 });
}
// Roof plane: rises from the back to a deep front eave on raking struts.
const rz = [ZB - .8, -3, 3, ZF + 4.6], ry = z => HL + .1 + (z - ZB) * .072, X0 = XT - .2, X1 = U + 1.2, n = 15, W = (X1 - X0) / n;
for (let i = 0; i < n; i++) { const a = X0 + i * W, c = a + W; for (let k = 0; k < 3; k++) addQuad(b, [a, ry(rz[k + 1]) + .3, rz[k + 1]], [c, ry(rz[k + 1]) + .3, rz[k + 1]], [c, ry(rz[k]) + .3, rz[k]], [a, ry(rz[k]) + .3, rz[k]], jitter(b, 0x717d83, .05)); addStrut(b, [c, ry(rz[3]) + .33, rz[3]], [c, ry(rz[0]) + .33, rz[0]], .045, 0x5b676d);
  addQuad(b, [a, ry(ZF), ZF], [c, ry(ZF), ZF], [c, ry(rz[3]), rz[3]], [a, ry(rz[3]), rz[3]], shade(timber, i % 2 ? 1.05 : .95)); }
panel(b, f, XT, U, HL - .6, ry(ZF) + .02, -.03, 0x56646b); panel(b, r, -U, -XT, HL - .7, ry(ZB) + .02, .01, white);
{ const g = wallFrame('front', rz[3]), h = wallFrame('back', -rz[0]); bar(b, g, X0, X1, ry(rz[3]) - .02, ry(rz[3]) + .36, -.1, .04, white); bar(b, h, -X1, -X0, ry(rz[0]) - .02, ry(rz[0]) + .36, -.1, .04, white); const s = [[X1, ry(rz[3]), rz[3]], [X1, ry(rz[0]), rz[0]], [X1, ry(rz[0]) + .34, rz[0]], [X1, ry(rz[3]) + .34, rz[3]]]; addQuad(b, ...s, white); addQuad(b, [U, HL - .7, ZF - .3], [U, HL - .7, ZB], [U, ry(ZB), ZB], [U, ry(ZF), ZF - .3], glass); addQuad(b, [XT, ry(ZF) + .02, ZF], [X1, ry(ZF) + .02, ZF], [X1, ry(rz[0]) + .02, rz[0]], [XT, ry(rz[0]) + .02, rz[0]], 0x8f8f86); }
for (let i = 0; i <= bays; i += 2) { const x = Math.min(U - .3, XT + i * w + (i ? 0 : .6)), z = ZF + 3; addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + .6, r0: .32, r1: .28, sides: 8, hex: stone }); addStrut(b, [x, F + .6, z], [x, ry(z - .6), z - .6], .13, white); addStrut(b, [x, F + 3.2, z - .27], [x, ry(ZF + 4), ZF + 4], .08, white); addStrut(b, [x, F + 3.2, z - .27], [x, ry(ZF + .2), ZF + .2], .08, white); if (i < bays) slab(x + w - .8, x + w + .8, ry(ZF + 2.2) - .07, ry(ZF + 2.2) - .02, ZF + 2, ZF + 2.4, 0xf0dcb4, GLOW); }
// Back and end wall: service doors, high windows, ducts, sunk joints.
for (let i = 0; i < bays; i++) { const u = -U + (i + .5) * w; if (i % 4 === 1) { bar(b, r, u - 1.1, u + 1.1, F - .1, F + 2.4, 0, .06, 0x66706f); bar(b, r, u - 1.3, u + 1.3, F + 2.6, F + 2.72, 0, 1, grey); slab(-u - 1.4, -u + 1.4, 0, F - .1, ZB - 1.3, ZB, stone); } else curtainWall(b, r, u - 1.9, u + 1.9, F + 2.5, F + 3.7, { cols: 4, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); bar(b, r, u + w / 2 - .02, u + w / 2 + .02, F, HL - .7, 0, .015, grey); }
{ const g = wallFrame('right', U, 0, -1.6); for (const u of [-4.6, 0, 4.6]) { curtainWall(b, g, u - 1.7, u + 1.7, F + .9, F + 3.6, { cols: 3, rows: 2, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); bar(b, g, u - 1.9, u + 1.9, F + .74, F + .9, 0, .16, stone); } }

// Lookout block at the river end: cafe below, glass room and open deck above.
const XE = -U, ZT = 9.2, T2 = F + 4.4, T3 = F + 8.2, c0 = (XE + XT) / 2, h0 = (XT - XE) / 2, cz = (ZT + ZB) / 2, l0 = (ZT - ZB) / 2;
addBox(b, XE, XT, 0, T2, ZB, ZT, dark); addBox(b, XE - .05, XT, 0, F - .05, ZB - .05, ZT + .05, stone);
for (const [side, d, k] of [['front', l0, h0], ['left', h0, l0], ['back', l0, h0]]) {
  const g = wallFrame(side, d, c0, cz), N = Math.round(k * 2 / 1.55), u1 = k - .3;
  if (side !== 'back') { curtainWall(b, g, -u1, u1, F + .04, T2 - .7, { cols: N >> 1, rows: 1, glass, frame, lit: .7, d: .03, bar: .08, depth: .14 }); for (let i = 0; i <= N; i++) { const u = -k + i * 2 * k / N; bar(b, g, u - .05, u + .05, T2 - .7, T2, 0, .12, timber); } } else for (const u of [-4, 3]) curtainWall(b, g, u - 1.8, u + 1.8, F + 2, F + 3.4, { cols: 4, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 });
  bar(b, g, -k - .3, k + .3, T2, T2 + .4, -.4, .35, white);
}
slab(XE - .3, XT + .3, T2, T2 + .4, ZB - .3, ZT + .3, white); paving(b, XE, XT, ZB, ZT, T2 + .415, { size: 2.4, hex: 0x8a7a64, bed: false });
const gx0 = XE + 1.8, gx1 = XT - .2, gz0 = ZB + 3, gz1 = ZT - 3.6, gm = (gx0 + gx1) / 2, gn = (gz0 + gz1) / 2; // glass room set back behind the deck
for (const [side, d, k] of [['front', (gz1 - gz0) / 2, (gx1 - gx0) / 2], ['back', (gz1 - gz0) / 2, (gx1 - gx0) / 2], ['left', (gx1 - gx0) / 2, (gz1 - gz0) / 2], ['right', (gx1 - gx0) / 2, (gz1 - gz0) / 2]]) curtainWall(b, wallFrame(side, d, gm, gn), -k, k, T2 + .4, T3, { cols: Math.round(k), rows: 2, glass, frame, lit: .55, bar: .07, depth: .1 });
slab(XE - .9, XT + .6, T3, T3 + .42, ZB + .6, ZT + .7, white); addQuad(b, [XE - .6, T3 + .43, ZT + .4], [XT + .3, T3 + .43, ZT + .4], [XT + .3, T3 + .43, ZB + .9], [XE - .6, T3 + .43, ZB + .9], 0x7d8586);
{ const n2 = 14; for (let i = 0; i < n2; i++) { const x = XE - .6 + (i + .5) * (XT - XE + 1) / n2; slab(x - .09, x + .09, T3 - .12, T3, gz1, ZT + .6, timber); } }
for (const [x, z] of [[XE + .3, ZT - .3], [XT - .5, ZT - .3], [XE + .3, ZB + 1.2], [(XE + XT) / 2, ZT - .3]]) addPolyFrustum(b, { cx: x, cz: z, y0: T2 + .4, y1: T3, r0: .13, r1: .13, sides: 8, hex: white, capTop: false });
handrail(b, [[XT - .1, T2 + .4, ZT + .1], [XE - .1, T2 + .4, ZT + .1], [XE - .1, T2 + .4, ZB - .1], [XT - .1, T2 + .4, ZB - .1]], { h: 1.15, rails: 4, step: 2.2, r: .025 });
for (const x of [-37, -32.5, -28]) { addPolyFrustum(b, { cx: x, cz: ZT - 1.6, y0: T2 + .42, y1: T2 + 1.15, r0: .05, r1: .05, sides: 6, hex: frame }); addPolyFrustum(b, { cx: x, cz: ZT - 1.6, y0: T2 + 1.13, y1: T2 + 1.18, r0: .45, r1: .45, sides: 10, hex: timber, capBot: true }); for (const s of BOTH) addBox(b, x + s * .8 - .2, x + s * .8 + .2, T2 + .42, T2 + .87, ZT - 1.8, ZT - 1.4, 0x5d6b6f); }
{ const g = wallFrame('front', ZT, c0); bar(b, g, -1.2, 1.2, F, F + 2.6, .1, .25, frame); for (const s of BOTH) panel(b, g, s < 0 ? -1.08 : .04, s < 0 ? -.04 : 1.08, F + .06, F + 2.48, .26, 0x90a3a5, GLOW); bar(b, g, -3, 3, F + 2.75, F + 3.55, .1, .28, river); signText(b, g, '전망 카페', 0, F + 2.93, .46, { d: .3, bucket: GLOW, gap: .35, hex: 0xefe6d0 });
  const k = wallFrame('front', ZT + .2, c0); signText(b, k, '섬진강휴게소', 0, T3 + .62, 1.7, { d: .1, bucket: GLOW, gap: .34, w: .13, hex: 0xeae5d6 }); panel(b, k, -6.7, 6.7, T3 + .42, T3 + 2.55, .03, 0x33525c); panel(b, (u, y, d = 0) => k(-u, y, -d), -6.7, 6.7, T3 + .42, T3 + 2.55, 0, 0x5b686b); bar(b, k, -6.75, 6.75, T3 + 2.5, T3 + 2.6, 0, .09, white); for (let u = -6; u < 6.4; u += 3) { addStrut(b, k(u, T3 + .4), k(u, T3 + 2.4), .05, frame); addStrut(b, k(u, T3 + .4, -1.6), k(u, T3 + 2, -.05), .04, frame); } }
{ const g = wallFrame('back', -ZB + .3, c0); signText(b, g, '섬진강', 0, T2 - 1.9, 1.3, { d: .1, bucket: GLOW, gap: .4, w: .125, hex: 0xd8d8cc }); }

// Forecourt, steps, ramp, seats, planting, vending machines.
const Z1 = 13.4; addBox(b, XT, U, 0, F - .02, ZF - .3, Z1, stone); paving(b, XT, U - .02, ZF, Z1 - .35, F, { size: 1.65, hex: 0x9b968c, bed: false }); addBox(b, XT, U, F - .18, F + .012, Z1 - .35, Z1 + .04, 0xadaa9f); addBox(b, XT, U, F, F + .015, Z1 - .95, Z1 - .65, 0x93793c);
addBox(b, XE, XT, 0, F, ZT - .1, Z1 + .04, stone); for (let k = 0; k < 9; k++) addBox(b, XE, U, 0, F - (k + 1) * .16, Z1 + k * .34, Z1 + (k + 1) * .34 + .02, shade(stone, k % 2 ? 1.08 : .98));
for (const x of [-31, -14, 4.8, 22, 39.6]) handrail(b, [[x, F, Z1 - .1], [x, F - 1.44, Z1 + 3]], { h: .95, rails: 2, step: 1.7 });
for (const x of [-9, 14.6, 25.6, 31]) { slab(x - .9, x + .9, F + .7, F + .76, 10.6, 11.4, timber); addBox(b, x - .1, x + .1, F, F + .7, 10.8, 11.2, frame); for (const s of BOTH) { slab(x - .9, x + .9, F + .42, F + .47, 11 + s * .75 - .15, 11 + s * .75 + .15, timber); addBox(b, x - .5, x + .5, F, F + .42, 11 + s * .75 - .04, 11 + s * .75 + .04, frame); } }
let seed = 4; for (const x of [-39, -29, -21]) { addBox(b, x - .9, x + 2.6, F, F + .45, 11.2, 12.3, 0x7c7973); for (let k = 0; k < 3; k++) addBlob(b, { x: x - .1 + k, y: F + .65, z: 11.75, rx: .65, ry: .42, rz: .5, midHex: k % 2 ? 0x46523a : 0x3c4833, jit: .3, sub: 0, seed: seed += 7 }); }
for (let i = 0; i < 3; i++) { const x = 34.6 + i * 1.05, z = ZF + .35; addBox(b, x, x + .95, F, F + 1.85, z, z + .75, [0x3f5f78, 0x7d3b34, 0x5c6266][i]); panel(b, f, x + .08, x + .87, F + .85, F + 1.7, 1.12, 0xb8c0ba, GLOW); for (let k = 1; k < 3; k++) panel(b, f, x + .08, x + .87, F + .85 + k * .28, F + .88 + k * .28, 1.13, frame); }
await finishModel(b, id, { fine: 1, quantum: .002 });
