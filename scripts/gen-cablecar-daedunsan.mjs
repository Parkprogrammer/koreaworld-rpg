// Lower station of the Daedunsan cable car, Sanbuk-ri, Unju-myeon, Wanju.
// Published: 927 m line, five to six minutes. The plan is the mapped 25 x 28 m
// building at the top of the street of shops; its back wall squares up to the mapped upper station within one degree,
// so the ropes leave at -Z. Storeys, roof, stair, colours, berths and cabins are estimates. Ground is y = 4 at the pivot.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(927), id = 'cablecar-daedunsan', G = 4;
const F1 = G - .75, F2 = F1 + 4.6, F3 = F2 + 4.2, X = 12.5, ZF = 14, ZM = -1.5, ZB = -14, XR = 9;   // floors, plan, rear hall side
const PALE = 0xbdb8ab, STONE = 0x8d867a, DARK = 0x353c40, STEEL = 0x858d90, ROOF = 0x4c6670, TRIM = 0x8a4a33, WOOD = 0x86613f, CONC = 0x99958b;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const front = wallFrame('front', ZF), right = wallFrame('right', X), left = wallFrame('left', X), back = wallFrame('back', -ZB);
// Random granite facing with raised blocks.
function stone(f, u0, u1, y0, y1, w = 1.5, h = .62) {
  panel(b, f, u0, u1, y0, y1, .005, shade(STONE, .6));
  const m = Math.max(1, Math.round((y1 - y0) / h)), n = Math.max(1, Math.round((u1 - u0) / w)), H = (y1 - y0) / m, W = (u1 - u0) / n;
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const o = j % 2 ? W * .3 : 0; panel(b, f, u0 + i * W + (i ? o : 0) + .015, u0 + (i + 1) * W + (i < n - 1 ? o : 0) - .015, y0 + j * H + .015, y0 + (j + 1) * H - .015, .03, jitter(b, STONE, .16)); }
}
const win = (f, u0, u1, y0, y1, cols, rows = 1, lit = .4, d = .03) => { curtainWall(b, f, u0, u1, y0, y1, { cols, rows, lit, frame: DARK, glass: 0x435b64, d, bar: .06, depth: .1 }); bar(b, f, u0 - .12, u1 + .12, y0 - .16, y0 - .03, 0, d + .17, CONC); };

// Buried footing that follows the slope, then the two bodies.
addBox(b, -X - .15, X + .15, 0, F1 + .05, ZM, ZF + .15, CONC); addBox(b, -X - .15, XR + .15, 0, F2, ZB - .15, ZM, CONC);
addBox(b, -X, X, F1, F3, ZM, ZF, PALE); addBox(b, -X, XR, F2, F2 + 3, -4.2, ZM, PALE);
stone(front, -X, -7.2, F1 - 1.6, F2 - .35); stone(front, 7.6, X, F1 - 1.6, F2 - .35); stone(right, -ZF, -ZM, F1 - 1.6, F2 - .35); stone(left, ZM, ZF, F1 - 1, F2 - .35, 1.9);
for (const [f, a, c] of [[front, -X, X], [right, -ZF, -ZM], [left, ZM, ZF]]) { bar(b, f, a - .1, c + .1, F2 - .35, F2 + .12, 0, .16, PALE); for (let k = 1; k < 4; k++) panel(b, f, a, c, F2 + .12 + k * .98, F2 + .15 + k * .98, .012, shade(PALE, .7)); }

// Street floor: ticket windows, open entrance, shop shutters behind a row of round posts.
panel(b, front, -7.2, 7.6, F1, F2 - .35, .01, 0x494643);
for (let i = 0; i < 5; i++) { const u = -2.6 + i * 1.12; panel(b, front, u, u + 1.08, F1 + .05, F1 + 2.75, .05, i % 2 ? 0x6f8389 : 0x5d727a, GLOW); bar(b, front, u - .03, u + .05, F1, F1 + 2.8, .04, .13, DARK); bar(b, front, u + (i % 2 ? .15 : .88), u + (i % 2 ? .2 : .93), F1 + .95, F1 + 1.55, .08, .17, 0xb1b3ae); }
bar(b, front, 2.98, 3.06, F1, F1 + 2.8, .04, .13, DARK); bar(b, front, -2.7, 3.1, F1 + 2.8, F1 + 3.05, .03, .2, DARK);
stone(front, -7.2, -2.7, F1, F1 + 1.05, 1.1, .5); bar(b, front, -7.2, -2.7, F1 + 1.05, F1 + 1.17, 0, .42, 0xa49c8e);
for (let i = 0; i < 3; i++) { const u = -7 + i * 1.45; panel(b, front, u, u + 1.22, F1 + 1.17, F1 + 2.6, .04, 0x99968a, GLOW); for (const v of [u - .07, u + 1.22]) bar(b, front, v, v + .07, F1 + 1.17, F1 + 2.65, .03, .13, DARK); bar(b, front, u + .42, u + .8, F1 + 1.17, F1 + 1.42, .045, .08, DARK); }
bar(b, front, -7.2, -2.75, F1 + 2.68, F1 + 3.42, .02, .16, 0x31504e); signText(b, front, '매표소', -4.95, F1 + 2.8, .5, { d: .17, hex: 0xe2ddcf, bucket: GLOW, gap: .4 });
for (const [u, t, c] of [[3.4, '매점', 0x5b6b3c], [5.55, '특산품', 0x7c5a35]]) { bar(b, front, u, u + 1.95, F1, F1 + 2.65, 0, .1, DARK); for (let k = 0; k < 8; k++) panel(b, front, u + .08, u + 1.87, F1 + .06 + k * .32, F1 + .35 + k * .32, .11 + k % 2 * .012, 0x878d8c); bar(b, front, u - .03, u + 1.98, F1 + 2.68, F1 + 3.42, .02, .15, c); signText(b, front, t, u + .97, F1 + 2.84, .4, { d: .16, hex: 0xe2ddcf, gap: .25 }); }
for (let k = 0; k < 5; k++) addPolyFrustum(b, { cx: -9.4 + k * 4.7, cz: ZF + 2.2, y0: F1 - 2, y1: F2 - .3, r0: .19, r1: .19, sides: 10, hex: PALE, capTop: false });

// Terrace over the street with timber boards, reached by an outside stair on the left.
slab(-11.6, 11.6, F2 - .32, F2 + .06, ZF, ZF + 2.9, CONC); for (let i = 0; i < 8; i++) addQuad(b, [-11.5, F2 + .075, ZF + .36 + i * .35], [11.5, F2 + .075, ZF + .36 + i * .35], [11.5, F2 + .075, ZF + .03 + i * .35], [-11.5, F2 + .075, ZF + .03 + i * .35], jitter(b, WOOD, .14));
for (let i = 0; i < 6; i++) slab(-8.4 + i * 3.3, -8.1 + i * 3.3, F2 - .36, F2 - .32, ZF + 1.2, ZF + 1.5, 0xe6dcc2, GLOW);
handrail(b, [[-11.5, F2 + .06, ZF + 2.8], [11.5, F2 + .06, ZF + 2.8], [11.5, F2 + .06, ZF + .1]], { step: 1.6, r: .026, hex: STEEL });
{ const n = 24, x0 = -11.6, run = .3, h = (F2 - F1 + .75) / (n + 1), y = i => F2 + .06 - (i + 1) * h;
  for (let i = 0; i < n; i++) slab(x0 - .02 - (i + 1) * run, x0 - i * run, y(i) - .2, y(i), ZF + 1.1, ZF + 2.85, i % 2 ? 0x928d83 : 0x8a857b);
  for (const z of [ZF + 1.1, ZF + 2.85]) { const e = [x0 - n * run, F1 - .85, z]; addStrut(b, [x0, F2 - .2, z], e, .13, PALE); for (const [k, r] of [[1.12, .036], [.62, .02]]) addStrut(b, [x0, F2 + k, z], [e[0], e[1] + k + .1, z], r, STEEL); for (let i = 0; i <= 6; i++) { const t = i / 6, q = [x0 + (e[0] - x0) * t, F2 + (e[1] - F2) * t, z]; addStrut(b, q, [q[0], q[1] + 1.14, z], .024, STEEL); } }
  for (const z of [ZF + 1.3, ZF + 2.65]) addPolyFrustum(b, { cx: x0 - 3.4, cz: z, y0: 0, y1: F2 - 2.8, r0: .14, r1: .14, sides: 8, hex: PALE, capTop: false }); }

// Waiting hall: a wide glazed front between pale piers, under a deep sun shade and the name.
curtainWall(b, front, -8.4, 8.4, F2 + .1, F2 + 3.1, { cols: 12, rows: 2, lit: .5, frame: DARK, glass: 0x435b64, d: .03, bar: .06, depth: .12 });
for (const u of [-10.4, 10.4]) win(front, u - 1.1, u + 1.1, F2 + .95, F2 + 2.7, 2);
slab(-9, 9, F2 + 3.12, F2 + 3.26, ZF, ZF + 1.1, TRIM);
for (const u of [-9.6, -5.4, -1.2]) win(right, u, u + 2.8, F2 + .95, F2 + 2.7, 3, 1, .35); for (const u of [1, 5.2, 9.4]) win(left, u, u + 2.8, F2 + .95, F2 + 2.7, 3, 1, .35);
for (const u of [-10.8, -7, -3.2]) win(right, u, u + 1.8, F1 + 1.5, F1 + 2.9, 2, 1, .2, .07); for (const u of [2, 7]) win(left, u, u + 1.8, F1 + 1.5, F1 + 2.9, 2, 1, .2, .07);
for (const [x0, x1, z0, z1] of [[-X - .25, X + .25, ZF - .25, ZF + .3], [-X - .25, -X + .2, ZM, ZF], [X - .2, X + .25, ZM, ZF]]) slab(x0, x1, F3 - .25, F3 + .75, z0, z1, 0xb0aa9d);
addQuad(b, [-X, F3 + .06, ZF], [X, F3 + .06, ZF], [X, F3 + .06, ZM], [-X, F3 + .06, ZM], 0x7c7970);
// Letters stand free on the parapet, so the name reads from the street below.
for (const y of [F3 + 1, F3 + 1.95]) slab(-6.7, 6.7, y, y + .07, ZF - .02, ZF + .05, STEEL); for (let i = 0; i < 7; i++) addStrut(b, [-6.3 + i * 2.1, F3 + .5, ZF - .6], [-6.3 + i * 2.1, F3 + 2, ZF - .02], .045, STEEL);
signText(b, wallFrame('front', ZF + .1), '대둔산 케이블카', 0, F3 + .9, 1.35, { d: .06, hex: 0xb9542f, bucket: GLOW, w: .16, gap: .16 });

// Rope hall behind: steel frame, ribbed cladding and a gable roof that opens to the mountain.
const HX0 = -X, HX1 = XR, CX = (HX0 + HX1) / 2, EV = F2 + 7.1, RT = EV + 2.5, HF = ZM + 2.2, TR = 3.05, RY = F2 + 5.25;
const roofY = x => RT - Math.abs(x - CX) / (HX1 - CX + .7) * (RT - EV);
for (const [f, a, c] of [[wallFrame('right', HX1), -HF, -ZB], [wallFrame('left', X), ZB, HF], [wallFrame('front', HF, CX), HX0 - CX, HX1 - CX]]) {
  const y0 = a === HX0 - CX ? F3 : F2; panel(b, f, a, c, y0, EV + .1, 0, PALE); const n = Math.round((c - a) / .9); for (let i = 0; i < n; i++) bar(b, f, a + i * (c - a) / n, a + i * (c - a) / n + .1, y0, EV, 0, .05, shade(PALE, .85)); bar(b, f, a, c, EV - .25, EV + .15, 0, .1, TRIM); }
for (const u of [-1.6, 2.4, 6.4]) win(wallFrame('left', X), u - 8.6, u - 6, F2 + 4, F2 + 5.6, 3, 1, .3, .06); win(wallFrame('right', HX1), 3, 11, F2 + 4, F2 + 5.6, 7, 1, .3, .06);
for (const [z, open] of [[HF, 0], [ZB, 1]]) { const s = open ? -1 : 1, P = [[HX0, EV], [CX, RT - .12], [HX1, EV]]; addQuad(b, [HX0, EV, z], [HX1, EV, z], [CX + .01, RT - .1, z], [CX - .01, RT - .1, z], open ? shade(PALE, .8) : PALE); for (let i = 0; i < 2; i++) addStrut(b, [P[i][0], P[i][1], z + s * .05], [P[i + 1][0], P[i + 1][1], z + s * .05], .1, TRIM);
  if (!open) win(wallFrame('front', HF, CX), -2.2, 2.2, EV + .25, EV + 1.05, 4, 1, .5); }
const ZR = ZB - 2.6; for (const s of BOTH) { const xe = CX + s * (HX1 - CX + .7), n = 24, L = HF + .5 - ZR; for (let i = 0; i < n; i++) { const z0 = ZR + i * L / n, z1 = z0 + L / n, q = [[CX, RT, z1], [xe, EV, z1], [xe, EV, z0], [CX, RT, z0]]; if (s < 0) q.reverse(); addQuad(b, ...q, jitter(b, ROOF, .06)); if (i) addStrut(b, [CX, RT + .02, z0], [xe, EV + .02, z0], .035, shade(ROOF, .75)); }
  slab(Math.min(xe, xe - s * .12), Math.max(xe, xe - s * .12), EV - .3, EV + .05, ZR, HF + .5, DARK); addQuad(b, [CX, RT - .1, ZR + .02], [xe, EV - .1, ZR + .02], [xe, EV - .1, HF], [CX, RT - .1, HF], 0x8b8a82);
  for (const z of [ZR, HF + .5]) addStrut(b, [CX, RT - .02, z], [xe, EV - .02, z], .11, DARK); addPolyFrustum(b, { cx: xe - s * .2, cz: ZB + .6, y0: F2 - .2, y1: EV, r0: .07, r1: .07, sides: 6, hex: DARK, capTop: false }); }
slab(CX - .16, CX + .16, RT - .05, RT + .14, ZR, HF + .5, DARK);

// Berths, saddle beams and the four rope lines.
const slope = .31, rope = z => RY + (z > -11 ? 0 : (-11 - z) * slope), O = -12.6;
addBox(b, HX0 + .2, HX1 - .2, F2, F2 + 6.6, -4.2, -4, 0x5b5d5a); addQuad(b, [HX0, F2 + .03, -4], [HX1, F2 + .03, -4], [HX1, F2 + .03, ZB], [HX0, F2 + .03, ZB], 0x6d6c66);
for (const [p, q] of [[HX0, CX - TR - 1.5], [CX - TR + 1.5, CX + TR - 1.5], [CX + TR + 1.5, HX1]]) { slab(p + .02, q, F2 - .35, F2 + .08, ZB - 2.2, ZB, 0x979289); handrail(b, [[p + .1, F2 + .08, ZB - 2.1], [q - .1, F2 + .08, ZB - 2.1]], { step: 1.3, r: .025, hex: 0xa88336 }); }
panel(b, back, -HX1, -HX0, F2 - 3, F2 - .35, .16, CONC); slab(HX0 + .05, HX1 - .05, RY - .55, RY - .2, O - .25, O + .25, TRIM); for (const x of [HX0 + .35, CX, HX1 - .35]) slab(x - .22, x + .22, F2, RY - .2, O - .22, O + .22, PALE);
for (const s of BOTH) { const x = CX + s * TR; slab(x - .55, x + .55, RY - .2, RY - .04, O - 1.4, O + 1.4, STEEL);
  for (const e of BOTH) { addStrut(b, [x + e * .32, rope(-4), -4], [x + e * .32, rope(-11), -11], .035, 0x2d3032); addStrut(b, [x + e * .32, rope(-11), -11], [x + e * .32, rope(-64), -64], .035, 0x2d3032); }
  addStrut(b, [x, rope(-11) - .28, -11], [x, rope(-64) - .28, -64], .022, 0x2d3032); addPolyFrustum(b, { cx: x, cz: -4.7, y0: RY - 1.6, y1: RY - 1.4, r0: 1, r1: 1, sides: 16, hex: 0xb08a3a }); }

// Cabins: one in its berth, its twin already climbing out over the trees.
const cabin = (x, z, hex, y = rope(z) - 5.15) => { const h = 2.5, wx = 1.3, wz = 2, S = [[-wx, wz], [wx, wz], [wx, -wz], [-wx, -wz]];
  slab(x - wx, x + wx, y - .16, y + .02, z - wz, z + wz, DARK); addBox(b, x - wx, x + wx, y, y + h, z - wz, z + wz, hex); slab(x - wx - .05, x + wx + .05, y + h, y + h + .18, z - wz - .05, z + wz + .05, 0xbdb8ab);
  for (let i = 0; i < 4; i++) { const p = S[i], q = S[(i + 1) % 4], l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l, g = (u, v, d = 0) => [x + p[0] + ux * u - uz * d, v, z + p[1] + uz * u + ux * d];
    curtainWall(b, g, .1, l - .1, y + .95, y + 2.25, { cols: i % 2 ? 4 : 3, rows: 1, lit: .5, frame: DARK, glass: 0x4d656e, d: .02, bar: .05, depth: .04 }); bar(b, g, 0, l, y + .4, y + .62, 0, .04, 0xc6c1b3); if (i % 2) bar(b, g, l / 2 - .02, l / 2 + .02, y + .05, y + 2.25, .02, .05, DARK); }
  const r = rope(z); for (const s of BOTH) addStrut(b, [x, y + h + .1, z + s * .9], [x, r - .6, z], .08, STEEL); slab(x - .22, x + .22, r - .75, r - .45, z - 1.3, z + 1.3, STEEL); for (let i = 0; i < 4; i++) for (const e of BOTH) { const w = z - 1.05 + i * .7; slab(x + e * .32 - .05, x + e * .32 + .05, rope(w) - .02, rope(w) + .22, w - .13, w + .13, DARK); } };
cabin(CX + TR, -14.9, 0x9a3a2b, F2 + .05); cabin(CX - TR, -46, 0x35587a);

// Forecourt with queue rails, benches, a trail map and winter shrubs.
const Y = F1 - .02; addBox(b, -X, X, 0, Y - .02, ZF, ZF + 5.4, 0x7a756c); paving(b, -X, X, ZF + .2, ZF + 5.4, Y, { size: 1.4, hex: 0x8c867b }); for (let i = 0; i < 6; i++) slab(-6.5, 6.5, Y - .16 * (i + 1) - .5, Y - .16 * (i + 1), ZF + 5.4 + i * .34, ZF + 5.74 + i * .34, i % 2 ? 0x969085 : 0x8c867b);
for (const x of [-6.6, -5.1, -3.6]) handrail(b, [[x, Y, ZF + .8], [x, Y, ZF + 3]], { step: 2.2, rails: 2, r: .022, h: 1 });
for (const x of [2.6, 6.2]) { slab(x - 1, x + 1, Y + .4, Y + .48, ZF + 4, ZF + 4.45, WOOD); for (const s of BOTH) addBox(b, x + s * .7 - .06, x + s * .7 + .06, Y, Y + .4, ZF + 4.05, ZF + 4.4, DARK); }
{ const z = ZF + 4.6, f = wallFrame('front', z), c = -9.7; for (const s of BOTH) addBox(b, c + s * 1.35 - .07, c + s * 1.35 + .07, Y, Y + 2.6, z - .07, z + .07, 0x5b4330); slab(c - 1.7, c + 1.7, Y + 2.55, Y + 2.72, z - .3, z + .3, 0x5b4330); bar(b, f, c - 1.28, c + 1.28, Y + .8, Y + 2.4, -.04, .05, 0x455347); panel(b, f, c - 1.15, c + 1.15, Y + .95, Y + 1.95, .06, 0xa89f87); signText(b, f, '등산안내도', c, Y + 2.05, .25, { d: .06, hex: 0xddd7c6, gap: .3 });
  let p = [c - 1, Y + 1.05]; for (const q of [[c - .5, Y + 1.25], [c - .1, Y + 1.2], [c + .35, Y + 1.6], [c + .9, Y + 1.82]]) { addStrut(b, f(p[0], p[1], .075), f(q[0], q[1], .075), .02, TRIM); p = q; } }
for (const x of [9.7, 11.6]) { addBox(b, x - .85, x + .85, Y, Y + .45, ZF + 3.4, ZF + 4.6, STONE); addBlob(b, { x, y: Y + .7, z: ZF + 4, rx: .75, ry: .45, rz: .5, hex: 0x4c4b35, seed: 5 + x, sub: 1 }); }
// Outdoor units and a tank on the flat roof.
for (const x of [-9, -6.8]) { slab(x, x + 1.4, F3 + .1, F3 + 1.2, 6, 6.8, 0xa6a8a3); panel(b, wallFrame('front', 6.8), x + .25, x + 1.15, F3 + .25, F3 + 1.05, .02, DARK); } addPolyFrustum(b, { cx: 8.6, cz: 6.5, y0: F3 + .06, y1: F3 + 2, r0: 1.05, r1: .95, sides: 12, hex: 0x5d7680 });
await finishModel(b, id, { quantum: .002, fine: .8 });
