// Gukdong Port, Yeosu: the quayside auction hall. Gukdong is a national fishing
// port since 1979 where boats land and sell their catch by auction. The plan is
// the 105 by 40 m record on the quay of the port, on the Bongsan-dong side.
// Row of cross gables, office block, heights, materials and yard are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1979, [.62, .55, .42]), id = 'fport-yeosu-gukdong', rnd = (a, c) => a + (c - a) * b.rng();
const F = 2.25, U = 52.5, V = 20, W = 15, XO = 37.5, IN = 12.5, H = F + 4.7, EAVE = F + 7.6, RIDGE = F + 10.7, OT = F + 12.2, AP = V + 6;
const white = 0xb7b8b1, pale = 0x9fa8a6, grey = 0x7f8788, dark = 0x3b4448, frame = 0x58636a, glass = 0x45606c, stone = 0x86817a, blue = 0x2f5f80, roofC = 0x5f7a86, conc = 0x8f8c84;
const f = wallFrame('front', V), r = wallFrame('back', V), L = wallFrame('left', U), R = wallFrame('right', U), n = wallFrame('front', IN);
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
function sheet(g, u0, u1, y0, y1, d, hex, w = 1.9) { const m = Math.max(1, Math.round((u1 - u0) / w)), a = (u1 - u0) / m; for (let i = 0; i < m; i++) { panel(b, g, u0 + i * a, u0 + (i + .84) * a, y0, y1, d + .03, jitter(b, hex, .035)); panel(b, g, u0 + (i + .84) * a, u0 + (i + 1) * a, y0, y1, d, shade(hex, .72)); } }
function shutter(g, u0, u1, y0, y1, d) { for (let y = y0; y < y1 - .05; y += .68) { const t = Math.min(y1, y + .68); addQuad(b, g(u0, y, d + .06), g(u1, y, d + .06), g(u1, t, d), g(u0, t, d), jitter(b, 0x838d8f, .05)); } bar(b, g, u0 - .14, u0, y0, y1 + .14, d - .05, d + .1, frame); bar(b, g, u1, u1 + .14, y0, y1 + .14, d - .05, d + .1, frame); bar(b, g, u0 - .14, u1 + .14, y1, y1 + .35, d - .05, d + .22, frame); }

// Raised floor and the dock along the quay, with tyre fenders and ramps.
addBox(b, -U, U, 0, F, -V, IN, stone); addBox(b, -U, U, 0, F, IN, AP, conc);
for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) { const a = -U + i * 7.5; addQuad(b, [a + .02, F + .012, IN + (j + 1) * 3.37 - .02], [a + 7.48, F + .012, IN + (j + 1) * 3.37 - .02], [a + 7.48, F + .012, IN + j * 3.37 + .02], [a + .02, F + .012, IN + j * 3.37 + .02], jitter(b, j < 2 ? 0x75797a : 0x8b8982, .07)); }
bar(b, wallFrame('front', AP), -U, U, F - .22, F + .04, 0, .06, 0xa38a3c); for (let i = 0; i < 15; i++) { const x = -U + 3 + i * 7; if (Math.abs(x + 30) > 4.2 && Math.abs(x - 14) > 4.2) { const c = wallFrame('front', AP, x), q = k => c(Math.cos(k * Math.PI / 3) * .42, F - .75 + Math.sin(k * Math.PI / 3) * .42, .17); for (let k = 0; k < 6; k++) { addTri(b, c(0, F - .75, .1), q(k), q(k + 1), 0x2f3335); const p = q(k), s = q(k + 1); addQuad(b, s, p, [p[0], p[1], AP], [s[0], s[1], AP], 0x3c4042); } } }
for (const x of [-30, 14]) { const z1 = AP + 9; addQuad(b, [x - 3, F, AP], [x - 3, .5, z1], [x + 3, .5, z1], [x + 3, F, AP], 0x99958b); addTri(b, [x + 3, F, AP], [x + 3, .5, z1], [x + 3, 0, AP], stone); addTri(b, [x - 3, 0, AP], [x - 3, .5, z1], [x - 3, F, AP], stone); addTri(b, [x + 3, 0, AP], [x + 3, .5, z1], [x + 3, 0, z1], stone); addTri(b, [x - 3, 0, AP], [x - 3, 0, z1], [x - 3, .5, z1], stone); addQuad(b, [x - 3, 0, z1], [x + 3, 0, z1], [x + 3, .5, z1], [x - 3, .5, z1], stone); for (const s of BOTH) handrail(b, [[x + s * 3, F, AP], [x + s * 3, .5, z1]], { h: .95, step: 3, rails: 2 }); }

// Six gables over the open sale floor. Two lanes to each gable.
const lane = ['선어', '활어', '갈치', '병어', '장어', '문어', '서대', '민어', '참조기', '삼치', '패류', '새우'];
for (let g = 0; g < 6; g++) {
  const x0 = -U + g * W, x1 = x0 + W, c = x0 + W / 2;
  // Inner wall behind the sale floor: cold room doors and a lit band.
  sheet(n, x0, x1, F, H, 0, 0xb4bab6, 3.75); for (const s of BOTH) { const u = c + s * 3.75; bar(b, n, u - 1.35, u + 1.35, F, F + 3, .03, .16, 0xa9b1b1); panel(b, n, u - 1.2, u + 1.2, F + .05, F + 2.88, .17, 0x7c898c); bar(b, n, u - 1.4, u + 1.4, F + 3, F + 3.16, .03, .24, 0x4d585c); bar(b, n, u + .9, u + .98, F + 1.1, F + 1.7, .17, .3, 0xb5b8b4); }
  slab(x0, x1, H, H + .12, IN, V, 0x6d7576); for (const z of [IN + 1.6, IN + 4.6]) for (const s of BOTH) slab(c + s * 3.75 - 1.9, c + s * 3.75 + 1.9, H - .34, H - .22, z - .13, z + .13, 0xfff0d2, GLOW);
  // Columns with yellow guards.
  for (const x of [x0, c]) { const a = Math.max(-U, x - .28), e = x + .28; addBox(b, a, e, F, H, V - .55, V, white); addBox(b, a - (a > -U ? .06 : 0), e + .06, F, F + 1.1, V - .6, V + .05, 0xa08434); }
  // Fascia and gable of ribbed sheet, with a window strip under the slopes.
  bar(b, f, x0 + .1, x1, H, H + .75, 0, .16, 0x4a555a); for (const s of BOTH) signText(b, f, lane[g * 2 + (s > 0)], c + s * 3.75, H + .1, .56, { d: .18, bucket: GLOW, gap: .3, hex: 0xe9e3d2 });
  sheet(f, x0, x1, H + .75, EAVE, 0, white);
  const m = 8, a = W / m, top = u => EAVE + (RIDGE - EAVE) * (1 - Math.abs(u) / (W / 2)); for (let i = 0; i < m; i++) for (const [q, s] of [[f, 1], [r, -1]]) { const u = -W / 2 + i * a, o = s * c; addQuad(b, q(o + u, EAVE, .03), q(o + u + a * .86, EAVE, .03), q(o + u + a * .86, top(u + a * .86), .03), q(o + u, top(u), .03), jitter(b, white, .04)); addQuad(b, q(o + u + a * .86, EAVE, 0), q(o + u + a, EAVE, 0), q(o + u + a, top(u + a), 0), q(o + u + a * .86, top(u + a * .86), 0), shade(white, .7)); }
  curtainWall(b, f, c - 2.4, c + 2.4, EAVE + .35, EAVE + 1.45, { cols: 3, rows: 1, glass, frame, lit: .5, d: .05, bar: .08, depth: .1 });
  // Roof slopes in long sheets, ridge ventilator, verge and gutters.
  const Z = V + 1.1, K = 8, w = 2 * Z / K, rise = .08; for (const s of BOTH) for (let i = 0; i < K; i++) { const z0 = -Z + i * w, z1 = z0 + w, X = c + s * W / 2, q = [[X, EAVE + rise, z1], [c, RIDGE + rise, z1], [c, RIDGE + rise, z0], [X, EAVE + rise, z0]]; addQuad(b, ...(s < 0 ? [q[0], q[3], q[2], q[1]].reverse() : q.reverse()), jitter(b, roofC, .06)); }
  for (const s of BOTH) for (const e of BOTH) { const z = e * Z, q = [[c + s * W / 2, EAVE - .3, z], [c, RIDGE - .3, z], [c, RIDGE + .14, z], [c + s * W / 2, EAVE + .14, z]]; addQuad(b, ...(s * e > 0 ? q : q.reverse()), blue); const t = [[c + s * W / 2, EAVE - .05, e * V], [c, RIDGE - .05, e * V], [c, RIDGE - .05, z], [c + s * W / 2, EAVE - .05, z]]; addQuad(b, ...(s * e > 0 ? t : t.reverse()), 0x767e80); }
  slab(c - .8, c + .8, RIDGE + .55, RIDGE + .68, -14, 14, roofC); for (const s of BOTH) { const g2 = wallFrame(s > 0 ? 'right' : 'left', .62, c); panel(b, g2, -13.7, 13.7, RIDGE - .3, RIDGE + .56, 0, 0x4d565a); for (let k = 0; k < 2; k++) panel(b, g2, -13.7, 13.7, RIDGE + .06 + k * .24, RIDGE + .2 + k * .24, .04, 0x929a9b); } for (const e of BOTH) { const g2 = wallFrame(e > 0 ? 'front' : 'back', 13.7, c); panel(b, g2, -.62, .62, RIDGE - .3, RIDGE + .56, 0, pale); }
  for (const q of [f, r]) { const s = q === f ? 1 : -1; if (g) { bar(b, q, s * x0 - .16, s * x0 + .16, H + .9, EAVE + .1, .04, .22, grey); } }
}
// Fish boxes in rows on the sale floor, a scale, pallet trucks.
const tone = [0x3a6280, 0x9a8e74, 0x3a6280, 0x7d4b3b]; for (let g = 0; g < 12; g++) { const c = -U + (g + .5) * 7.5, h = tone[g % 4]; if (g % 4 === 3) continue; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = c - 1.5 + i * 1.02, z = IN + 3 + j * 1.5, k = 1 + (g * 3 + i * 5 + j) % 3; addBox(b, x - .4, x + .4, F, F + .2 * k, z - .27, z + .27, jitter(b, h, .1)); if (k < 3) addQuad(b, [x - .35, F + .2 * k + .01, z + .22], [x + .35, F + .2 * k + .01, z + .22], [x + .35, F + .2 * k + .01, z - .22], [x - .35, F + .2 * k + .01, z - .22], jitter(b, 0x9fb0b4, .1)); } }
for (const [x, z, k] of [[-22, 23.6, 5], [-20.9, 23.7, 4], [2, 23.4, 6], [3.1, 23.5, 3], [27.6, 23.5, 5], [28.7, 23.4, 5], [-44, 23.4, 4]]) for (let j = 0; j < k; j++) { addBox(b, x - .42, x + .42, F + .1 + j * .29, F + .37 + j * .29, z - .3, z + .3, jitter(b, tone[k % 4], .09)); addBox(b, x - .45, x + .45, F + .32 + j * .29, F + .37 + j * .29, z - .33, z + .33, shade(tone[k % 4], .8)); }
for (const [x, z] of [[-13, 22.6], [21, 23]]) { // forklift
  addBox(b, x - .55, x + .55, F + .25, F + .95, z - .9, z + .8, 0xa9803a); addBox(b, x - .5, x + .5, F + .95, F + 1.25, z + .2, z + .8, 0x3a4043); addBox(b, x - .35, x + .35, F + .95, F + 1.15, z - .4, z + .1, 0x2f3437); for (const s of BOTH) { addStrut(b, [x + s * .5, F + .95, z - .8], [x + s * .45, F + 2.1, z - .5], .035, dark); addStrut(b, [x + s * .5, F + .95, z + .75], [x + s * .45, F + 2.1, z + .4], .035, dark); addStrut(b, [x + s * .32, F + .05, z - 1.02], [x + s * .32, F + 2.4, z - 1.02], .05, dark); addBox(b, x + s * .3 - .06, x + s * .3 + .06, F + .06, F + .12, z - 2, z - 1, 0x4b5154); for (const e of [-.6, .5]) { const g = wallFrame(s > 0 ? 'right' : 'left', .57, x, z); for (let k = 0; k < 8; k++) addTri(b, g(-s * e, F + .28, .06), g(-s * e + Math.cos(k * Math.PI / 4) * .27, F + .28 + Math.sin(k * Math.PI / 4) * .27, .06), g(-s * e + Math.cos((k + 1) * Math.PI / 4) * .27, F + .28 + Math.sin((k + 1) * Math.PI / 4) * .27, .06), 0x25292b); } } slab(x - .5, x + .5, F + 2.1, F + 2.16, z - .55, z + .45, dark); }

// Office block at the right end: three floors, stair glass, name of the port.
{ const c = (XO + U) / 2, h = (U - XO) / 2, g = wallFrame('front', V + 1.2, c);
  addBox(b, XO, U, F, OT, -V, V + 1.2, white); addBox(b, XO - .15, U + .15, OT, OT + .25, -V - .15, V + 1.35, pale); addBox(b, XO - .02, U + .04, F, F + .9, -V - .04, V + 1.24, stone);
  curtainWall(b, g, 3.6, 6.6, F + 3, OT - .8, { cols: 3, rows: 6, glass, frame, lit: .6, d: .04, bar: .07, depth: .12 });
  for (let k = 0; k < 3; k++) { const y = F + 1.05 + k * 3.85; curtainWall(b, g, -6.6, k ? 2.6 : -1.6, y, y + 1.9, { cols: k ? 6 : 3, rows: 1, glass, frame, lit: .4, d: .04, bar: .07, depth: .12 }); bar(b, g, -6.8, k ? 2.8 : -1.4, y + 1.95, y + 2.07, .02, .6, blue); }
  bar(b, g, -7.5, 7.5, OT - .7, OT - .55, 0, .06, blue);
  bar(b, g, 3.4, 6.8, F, F + 2.6, .02, .1, frame); panel(b, g, 3.5, 6.7, F + .05, F + 2.5, .11, 0x86a0a6, GLOW); for (const u of [4.35, 5.06, 5.85]) bar(b, g, u, u + .08, F, F + 2.55, .11, .18, frame); bar(b, g, 3, 7.1, F + 2.65, F + 2.85, 0, 1.9, blue);
  // Yard side of the block and its end wall.
  const q = wallFrame('right', U); for (let k = 0; k < 3; k++) for (let j = 0; j < 3; j++) { const u = -13.6 + j * 13.6, y = F + 1.05 + k * 3.85; curtainWall(b, q, u - 2.6, u + 2.6, y, y + 1.8, { cols: 3, rows: 1, glass, frame, lit: .35, d: .04, bar: .07, depth: .1 }); }
  signText(b, q, '여수 국동항', 0, OT - 1.75, 1.3, { d: .05, gap: .3, hex: 0x28536f, w: .13 });
  const e = wallFrame('back', V, c); for (let k = 1; k < 3; k++) curtainWall(b, e, -5.5, 5.5, F + 1.05 + k * 3.85, F + 2.9 + k * 3.85, { cols: 5, rows: 1, glass, frame, lit: .3, d: .04, bar: .07, depth: .1 });
  for (let k = 0; k < 2; k++) curtainWall(b, wallFrame('left', -XO), -10 + k * 12 - 1.6, -10 + k * 12 + 1.6, RIDGE - .4, RIDGE + .9, { cols: 2, rows: 1, glass, frame, lit: .3, d: .04, bar: .07, depth: .08 });
  // Ice tower and tanks on the roof.
  addBox(b, XO + 2, XO + 7, OT + .25, OT + 2.5, -14, -8, pale); sheet(wallFrame('front', -8, XO + 4.5), -2.5, 2.5, OT + .25, OT + 2.5, 0, pale); for (const z of [-3, 1]) { addPolyFrustum(b, { cx: XO + 10, cz: z, y0: OT + .5, y1: OT + 2.2, r0: 1.1, r1: 1.1, sides: 12, hex: 0x5a7f90 }); addPolyFrustum(b, { cx: XO + 10, cz: z, y0: OT + 2.2, y1: OT + 2.5, r0: 1.1, r1: .3, sides: 12, hex: 0x5a7f90 }); addBox(b, XO + 9.2, XO + 10.8, OT + .25, OT + .5, z - .8, z + .8, grey); }
}
// The name, in letters over four gables.
{ bar(b, f, -22.5, 7.5, EAVE - 2.1, EAVE - .02, .05, .3, blue); signText(b, f, '여수 국동항 수산물 위판장', -7.5, EAVE - 1.86, 1.62, { d: .32, bucket: GLOW, gap: .42, hex: 0xeee9db, w: .15 }); }

// Road side: high windows, shutters where the ground is low, pipes.
for (let g = 0; g < 6; g++) { const c = -(-U + (g + .5) * W); sheet(r, c - 7.5, c + 7.5, F + 3.6, EAVE, 0, white); panel(b, r, c - 7.5, c + 7.5, F, F + 3.6, 0, stone); for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) panel(b, r, c - 7.5 + i * 5 + .015, c - 2.5 + i * 5 - .015, F + j * 1.2 + .015, F + 1.2 + j * 1.2 - .015, .02, jitter(b, stone, .07));
  curtainWall(b, r, c - 5.4, c + 5.4, F + 5, F + 6.5, { cols: 3, rows: 1, glass, frame, lit: .3, d: .04, bar: .07, depth: .1 }); if (g > 2) for (const s of BOTH) { shutter(r, c + s * 3.4 - 1.8, c + s * 3.4 + 1.8, F, F + 3.4, .08); bar(b, r, c + s * 3.4 - 2.3, c + s * 3.4 + 2.3, F + 3.9, F + 4.05, .02, 1.6, blue); } }
// Left end wall.
sheet(L, -V, IN, F + 1.8, EAVE, 0, white); for (let j = 0; j < 2; j++) for (let i = 0; i < 13; i++) panel(b, L, -V + i * 2.5 + .015, -V + i * 2.5 + 2.485, F + j * .9 + .015, F + (j + 1) * .9 - .015, .02, jitter(b, stone, .07)); panel(b, L, -V, IN, F, F + 1.8, 0, shade(stone, .6)); sheet(L, IN, V, H, EAVE, 0, white); for (const u of [-14, -6, 2]) curtainWall(b, L, u - 2.6, u + 2.6, F + 4.4, F + 6, { cols: 4, rows: 1, glass, frame, lit: .3, d: .04, bar: .07, depth: .1 }); signText(b, L, '국동항', -6, F + 2.2, 1.6, { d: .06, hex: 0x28536f, gap: .4, w: .13 });
// Dock lamps, bollards with rope and net piles.
for (const x of [-44, -16, 6, 30, 48]) { addPolyFrustum(b, { cx: x, cz: AP - .4, y0: F, y1: F + 6, r0: .1, r1: .06, sides: 8, hex: grey }); addStrut(b, [x, F + 5.9, AP - .4], [x, F + 6.1, AP - 1.6], .05, grey); slab(x - .15, x + .15, F + 6.02, F + 6.14, AP - 2.1, AP - 1.5, 0xffeccb, GLOW); }
for (const [x, hex] of [[-37, 0x3b6158], [8.4, 0x35566c], [44, 0x3b6158]]) { for (let k = 0; k < 3; k++) addPolyFrustum(b, { cx: x + k * .7 - .7, cz: AP - 1.3 + (k % 2) * .25, y0: F, y1: F + .6 + (k % 2) * .25, r0: 1, r1: .35, sides: 7, hex: jitter(b, hex, .1) }); for (let k = 0; k < 5; k++) addPolyFrustum(b, { cx: x + Math.cos(k * .9) * 1.25, cz: AP - 1.2 + Math.sin(k * .9) * .7, y0: F + .02, y1: F + .26, r0: .11, r1: .11, sides: 6, hex: k % 3 ? 0xa39c86 : 0x96562f }); }
await finishModel(b, id, { fine: 1, quantum: .002 });
