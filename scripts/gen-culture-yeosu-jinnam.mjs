// Jinnam Culture and Arts Hall, Yeosu: the small theatre and gallery opened in 1993 beside the Citizens' Hall.
// Mapped: a plain block of 21.5 by 30.5 m, short side to Jwasuyeong-ro. The portico, storeys, stage tower,
// cladding and colours are estimates for a civic hall of its date. Ground is y = 4 at the pivot and falls away on all sides.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1993, [.7, .6, .44]), id = 'culture-yeosu-jinnam', F = 4.5, X = 10.7, ZB = -15.2, ZF = 12.2, ZP = 15.2, EV = F + 8.1, TW = F + 11.6;
const granite = 0xaaa396, tile = 0x957460, pale = 0xcac3b2, dark = 0x343b3e, frame = 0x5b5247, glass = 0x4b636d;
const f = wallFrame('front', ZF), pf = wallFrame('front', ZP), back = wallFrame('back', -ZB), R = wallFrame('right', X), L = wallFrame('left', X);
const box = (g, u, y, w, h, d0, d1, hex, k) => bar(b, g, u - w / 2, u + w / 2, y, y + h, d0, d1, hex, k);
const pane = (g, u0, u1, y0, y1, d, on) => panel(b, g, u0, u1, y0, y1, d, on ? 0xb8a273 : jitter(b, glass, .13), on ? GLOW : 0);
// Large facing tiles in stretcher bond, a little proud of a darker joint.
const clad = (g, u0, u1, y0, y1, w, h, hex, d = .015) => { panel(b, g, u0, u1, y0, y1, 0, shade(hex, .62)); const n = Math.round((y1 - y0) / h), H = (y1 - y0) / n; for (let j = 0; j < n; j++) for (let u = u0 - (j % 2 ? w / 2 : 0); u < u1 - .03; u += w) { const p = Math.max(u0, u) + .014, q = Math.min(u1, u + w) - .014; if (q - p > .06) panel(b, g, p, q, y0 + j * H + .014, y0 + (j + 1) * H - .014, d, jitter(b, hex, .1)); } };

// Body, auditorium roof and the stage tower at the rear.
addBox(b, -X, X, 0, F, ZB, ZP, 0x8b8579); addBox(b, -X + .02, X - .02, F - .1, EV, ZB + .02, ZF - .02, pale); addBox(b, -8.4, 8.4, EV, TW, ZB + .02, -6.2, 0xb8b1a1); addBox(b, -8.6, 8.6, TW, TW + .28, ZB - .15, -6, 0x958f83);
for (const g of [wallFrame('front', -6.2), wallFrame('back', -ZB - .02)]) for (let i = 0; i < 7; i++) box(g, -7.2 + i * 2.4, EV + .5, .22, TW - EV - .5, 0, .09, 0xa29b8b);
for (const g of [wallFrame('right', 8.4, 0, -10.7), wallFrame('left', 8.4, 0, -10.7)]) { for (let i = 0; i < 4; i++) box(g, -3.3 + i * 2.2, EV + .5, .22, TW - EV - .5, 0, .09, 0xa29b8b); box(g, 0, EV + 1.5, 1.7, 1, 0, .08, 0x5e666a); for (let k = 0; k < 5; k++) panel(b, g, -.8, .8, EV + 1.6 + k * .18, EV + 1.68 + k * .18, .09, 0x8b9294); }
const curb = (x0, x1, z0, z1) => { for (const s of BOTH) { addBox(b, s * X - (s > 0 ? .3 : 0), s * X + (s > 0 ? 0 : .3), EV, EV + .75, z0, z1, 0xb5ad9c); } addBox(b, x0, x1, EV, EV + .75, z1 - .3, z1, 0xb5ad9c); addBox(b, x0, x1, EV, EV + .75, z0, z0 + .3, 0xb5ad9c); }; curb(-X, X, ZB, ZF);
for (const [x, z, w, d, h] of [[-5, 1, 2.4, 1.6, 1.2], [-1.6, 1, 2.4, 1.6, 1.2], [6, -2.6, 1.6, 1.6, .9]]) { addBox(b, x - w / 2, x + w / 2, EV, EV + h, z - d / 2, z + d / 2, 0x969d9c); addPolyFrustum(b, { cx: x, cz: z, y0: EV + h, y1: EV + h + .15, r0: .55, r1: .5, sides: 10, hex: 0x596063 }); }

// Side walls: a stone plinth, brown tile bays between pale piers, gallery windows below and slots above.
for (const g of [L, R]) { const s = g === R ? -1 : 1, z = v => s * v, span = (a, c) => [Math.min(z(a), z(c)), Math.max(z(a), z(c))]; panel(b, g, ...span(ZB, ZP), 0, F + .55, .03, 0x958e81); for (let k = 0; k < 7; k++) panel(b, g, ...span(ZB, ZP), F + .5 - k * .62, F + .53 - k * .62, .04, 0x756f64); box(g, z((ZB + ZF) / 2), F + .55, ZF - ZB, .1, 0, .08, 0xb8b2a5);
  for (let i = 0; i < 6; i++) { const w = (ZF - ZB) / 6, c = z(ZB + (i + .5) * w); clad(g, c - w / 2 + .25, c + w / 2 - .25, F + .65, EV - .75, .72, .36, tile); box(g, c - w / 2 + (i === 0 && s > 0 || i === 5 && s < 0 ? .25 : 0), F + .65, .5, EV - F - 1.4, 0, .16, pale);
    if (i > 2) { box(g, c, F + 1.2, 2.7, 1.9, .02, .09, frame); for (let k = 0; k < 3; k++) pane(g, c - 1.26 + k * .85, c - .44 + k * .85, F + 1.29, F + 3.01, .1, (i + k) % 5 === 0); box(g, c, F + 1.05, 2.9, .14, .02, .2, pale); box(g, c, F + 5, 2.7, 1.3, .02, .09, frame); for (let k = 0; k < 3; k++) pane(g, c - 1.26 + k * .85, c - .44 + k * .85, F + 5.09, F + 6.21, .1, (i * 2 + k) % 7 === 0); }
    else for (const e of BOTH) { box(g, c + e * .85, F + 4.7, .5, 1.7, .02, .09, frame); pane(g, c + e * .85 - .18, c + e * .85 + .18, F + 4.78, F + 6.32, .1, 0); } }
  box(g, z((ZB + ZF) / 2), EV - .75, ZF - ZB, .9, 0, .22, pale); box(g, z((ZB + ZF) / 2), EV + .15, ZF - ZB, .62, 0, .08, 0xb5ad9c); box(g, z((ZB + ZF) / 2), EV + .75, ZF - ZB, .1, -.3, .16, 0x8f887b);
  const q = z(-3.6), d0 = s > 0 ? 3 : 3.7; box(g, q, d0, 1.6, 2.3, .03, .1, 0x55605f); box(g, q, d0 + 2.45, 2.2, .12, 0, 1.1, 0x9c968a); panel(b, g, q - .4, q + .4, d0 + 2.4, d0 + 2.44, .6, 0xffe5b4, GLOW); for (const v of [-10.63, 7.63]) { const p = g(z(v), 0, .23); addStrut(b, [p[0], 0, p[2]], [p[0], EV, p[2]], .06, 0x8b8c86); } }

// Rear: scenery door above the falling yard, reached by a dock, and an escape stair.
clad(back, -X + .3, X - .3, F + .65, EV - .75, .96, .48, tile); panel(b, back, -X, X, 0, F + .6, .03, 0x958e81); box(back, 0, EV - .75, 2 * X, .9, 0, .22, pale); box(back, 0, EV + .15, 2 * X, .62, 0, .08, 0xb5ad9c); box(back, 3.2, F, 3.6, 3.5, .02, .12, 0x6c777a); for (let k = 1; k < 7; k++) panel(b, back, 1.4, 5, F + k * .5, F + k * .5 + .05, .13, 0x4f595c); box(back, 3.2, F + 3.6, 4.2, .14, 0, 1.3, 0x9c968a); addBox(b, -5.6, -.8, 0, F - .02, ZB - 2.2, ZB, 0x8f897d); handrail(b, [[-5.5, F, ZB - .1], [-5.5, F, ZB - 2.1], [-.9, F, ZB - 2.1]], { h: 1, step: 1.2, rails: 2 });
box(back, -5.6, F, 1.1, 2.2, .02, .1, 0x55605f); for (let k = 0; k < 2; k++) { box(back, -5.6 + k * -2.2, F + 4.7, 1.2, 1.1, .02, .09, frame); pane(back, -6.1 - k * 2.2, -5.1 - k * 2.2, F + 4.8, F + 5.7, .1, k === 0); } for (let k = 0; k < 9; k++) addBox(b, 5 + k * .3, 5.3 + k * .3, 0, F - .05 - k * .2, ZB - 1.3, ZB, k % 2 ? 0x9b9588 : 0x928c80); addBox(b, .8 + 3.4, 5, 0, F - .02, ZB - 1.3, ZB, 0x968f83);

// Lobby front behind the portico: two storeys of glass between granite end piers.
clad(f, -X, -7.7, F, EV - .4, 1, .56, granite); clad(f, 7.7, X, F, EV - .4, 1, .56, granite);
for (let i = 0; i < 9; i++) { const w = 15.4 / 9, u = -7.7 + (i + .5) * w, door = i > 2 && i < 6; if (door) { pane(f, u - w / 2, u + w / 2, F + .02, F + 2.55, .02, i === 4 || i === 3); for (const e of BOTH) box(f, u + e * .12, F + .9, .035, .8, .08, .14, 0xb5b8b4); box(f, u, F + .03, .05, 2.5, .02, .09, dark); } else { panel(b, f, u - w / 2, u + w / 2, F, F + .5, .02, 0x7a7468); pane(f, u - w / 2, u + w / 2, F + .5, F + 2.55, .02, i % 3 === 1); } pane(f, u - w / 2, u + w / 2, F + 2.65, F + 3.6, .02, 0); panel(b, f, u - w / 2, u + w / 2, F + 3.6, F + 4.5, .03, 0x6e6052); pane(f, u - w / 2, u + w / 2, F + 4.5, EV - .4, .02, i % 4 === 2); box(f, u - w / 2, F, .09, EV - F - .4, .02, .14, dark); }
box(f, 7.7, F, .09, EV - F - .4, .02, .14, dark); for (const y of [2.55, 3.55, 4.45, 6.1]) box(f, 0, F + y, 15.4, .09, .02, .14, dark);
// Portico: four square granite columns, a deep beam with the name, and a boarded soffit with lamps.
addBox(b, -X, X, EV - .45, EV - .3, ZF, ZP + 1.4, 0x9d9482, 0, { bottom: true }); addBox(b, -X - .25, X + .25, EV - .3, EV + 1.35, ZF - .1, ZP + 1.65, pale); addBox(b, -X - .4, X + .4, EV + 1.35, EV + 1.6, ZF - .2, ZP + 1.8, 0xa29b8d); addBox(b, -X - .33, X + .33, EV - .32, EV - .14, ZF - .1, ZP + 1.73, 0x8d8678);
const ps = wallFrame('front', ZP + 1.65); signText(b, ps, '진남문예회관', 0, EV + .16, 1, { d: .05, hex: 0x3a3630, w: .135, gap: .9 });
for (const u of [-9.7, -4.2, 4.2, 9.7]) { const z = ZP + .75; addBox(b, u - .62, u + .62, F - .05, F + .55, z - .62, z + .62, 0x8f887b); addBox(b, u - .45, u + .45, F + .55, EV - .45, z - .45, z + .45, granite); for (let k = 1; k < 8; k++) for (const g of [wallFrame('front', .45, u, z), wallFrame('left', .45, u, z), wallFrame('right', .45, u, z)]) panel(b, g, -.45, .45, F + .55 + k * .86, F + .58 + k * .86, .012, 0x7d766a); addBox(b, u - .58, u + .58, EV - .75, EV - .45, z - .58, z + .58, 0xb7b0a2); }
for (let i = 0; i < 5; i++) { const u = -7.6 + i * 3.8; addPolyFrustum(b, { cx: u, cz: ZP - .9, y0: EV - .5, y1: EV - .44, r0: .26, r1: .26, sides: 10, hex: 0xffe6b6, bucket: GLOW, capBot: true, capTop: false }); }
// Poster cases on the end piers: a play, a concert and an exhibition, words only.
for (const [s, word, hex] of [[-1, '전시', 0x46606a], [1, '공연', 0x7a4436]]) { box(f, s * 9.2, F + .9, 1.9, 2.7, .02, .14, dark); panel(b, f, s * 9.2 - .84, s * 9.2 + .84, F + 1, F + 3.5, .15, hex); panel(b, f, s * 9.2 - .84, s * 9.2 + .84, F + 1, F + 1.85, .155, shade(hex, 1.5)); signText(b, f, word, s * 9.2, F + 2.5, .58, { d: .165, hex: 0xefe6d0, bucket: GLOW, w: .13 }); }

// Broad granite stair down to the forecourt, planters, handrails and a stone with the name.
paving(b, -X, X, ZF + .1, ZP + 1.7, F + .012, { size: 1.55, hex: 0xa59e91 }); addBox(b, -X, X, 0, F, ZP, ZP + 1.7, 0x9a9386);
for (let k = 0; k < 10; k++) addBox(b, -8.6, 8.6, 0, F - (k + 1) * .155, ZP + 1.7 + k * .32, ZP + 2.02 + k * .32, k % 2 ? 0xa8a194 : 0x9b9487);
for (const s of BOTH) { addBox(b, s > 0 ? 8.6 : -X, s > 0 ? X : -8.6, 0, F + .35, ZP + 1.7, ZP + 4.9, 0x938c7f); addBox(b, s > 0 ? 8.75 : -X + .15, s > 0 ? X - .15 : -8.75, F + .3, F + .4, ZP + 1.85, ZP + 4.75, 0x6a5c48); for (let k = 0; k < 4; k++) addPolyFrustum(b, { cx: s * 9.65, cz: ZP + 2.2 + k * .73, y0: F + .35, y1: F + 1 + (k % 2) * .12, r0: .52, r1: .3, sides: 7, hex: jitter(b, 0x4a5a3a, .16) }); }
for (const u of [-3, 3]) { const y = F - 1.55, z = ZP + 4.9; addStrut(b, [u, F + .88, ZP + 1.6], [u, y + .9, z], .035, 0x9aa0a0); addStrut(b, [u, F + .5, ZP + 1.6], [u, y + .5, z], .02, 0x9aa0a0); for (let k = 0; k <= 3; k++) { const t = k / 3; addStrut(b, [u, F - 1.55 * t - .05, ZP + 1.6 + 3.3 * t], [u, F - 1.55 * t + .88, ZP + 1.6 + 3.3 * t], .028, 0x9aa0a0); } }
await finishModel(b, id, { indoors: 3, fine: 1 });
