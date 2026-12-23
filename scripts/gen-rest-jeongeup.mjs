// Jeongeup Nokdu Janggun service area on the Honam Expressway, Suncheon bound
// side. The model stands on the angular building of about 2,650 m2 mapped at
// 35.60149 N, 126.86203 E, next to the map point of the southbound service
// area: a straight hall and a wing that swings forward by 29 degrees, with
// kitchens behind. Folded roofs, the round entrance hall in the joint, storey
// heights, materials, shops and signs are estimates. The pivot ground is y = 5.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1894, [.62, .52, .36]), id = 'rest-jeongeup';
const F = 5.15, FW = 6.45, plaster = 0xb9ab90, wood = 0x70543f, frame = 0x40484a, roof = 0x4f5d58, glass = 0x4a626b, stone = 0x928c80, grey = 0x83857f, white = 0xc4bfb0;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
// One shop bay in a wall frame: glazing, double door, lit trade sign.
function shop(f, a, c, y, name, hex, door) {
  const m = (a + c) / 2;
  curtainWall(b, f, a + .3, c - .3, y + .04, y + 2.7, { cols: 4, rows: 1, glass, frame, lit: .65, d: .03, bar: .07, depth: .12 }); bar(b, f, a + .28, c - .28, y, y + .3, .03, .13, shade(hex, .7));
  bar(b, f, a + .25, c - .25, y + 2.8, y + 3.6, .03, .2, hex); signText(b, f, name, m, y + 2.95, .48, { d: .22, bucket: GLOW, gap: .35, hex: 0xefe6d0, w: .11 });
  if (door) { bar(b, f, m - .95, m + .95, y, y + 2.42, .06, .18, frame); for (const s of BOTH) { panel(b, f, m + (s < 0 ? -.86 : .03), m + (s < 0 ? -.03 : .86), y + .06, y + 2.33, .19, 0x87999d, GLOW); bar(b, f, m + s * .14 - .02, m + s * .14 + .02, y + .9, y + 1.5, .19, .25, white); } }
}

// Straight hall, five folds of roof with glazed gables to the lot.
const X0 = -7.4, X1 = 49.6, ZA = 12, ZK = -10.7, n = 5, w = (X1 - X0) / n, EV = F + 4.3, PK = F + 7.5;
addBox(b, X0, X1, 0, EV, ZK, ZA - .4, plaster); addBox(b, X0, X1 + .04, 0, F - .1, ZK - .05, ZA - .3, stone);
const f = wallFrame('front', ZA), back = wallFrame('back', -ZK), names = [['우동', 0x3d5a66], ['한식', 0x7b4a38], ['간식', 0x8a6a34], ['쌍화차', 0x5f4636], ['편의점', 0x3e5c74], ['특산품', 0x4d6b52]];
panel(b, f, X0, X1, F, EV, -.03, 0x6a6a62);
for (let i = 0; i < n; i++) {
  const a = X0 + i * w, c = a + w, m = (a + c) / 2, z0 = ZK - .6, z1 = ZA + 2.4;
  for (const s of BOTH) {
    const e = s < 0 ? a : c, k = 4;
    for (let j = 0; j < k; j++) { const p = j / k, q = (j + 1) / k, x = t => m + (e - m) * t, y = t => PK + .3 + (EV + .15 - PK - .3) * t, v = [[x(p), y(p), z1], [x(p), y(p), z0], [x(q), y(q), z0], [x(q), y(q), z1]]; addQuad(b, ...(s < 0 ? v : v.reverse()), jitter(b, roof, .07)); addStrut(b, [x(q), y(q) + .03, z1], [x(q), y(q) + .03, z0], .04, 0x3f4b47);
      const g = [[x(p), y(p) - .32, z1], [x(p), y(p) - .32, ZA - .4], [x(q), y(q) - .32, ZA - .4], [x(q), y(q) - .32, z1]]; addQuad(b, ...(s > 0 ? g : g.reverse()), wood); }
    const r = [[m, PK - .1, z1 + .02], [e, EV - .27, z1 + .02], [e, EV + .2, z1 + .02], [m, PK + .36, z1 + .02]]; addQuad(b, ...(s > 0 ? r : r.reverse()), wood); const q = [[m, PK, z0], [e, EV - .2, z0], [e, EV + .17, z0], [m, PK + .32, z0]]; addQuad(b, ...(s < 0 ? q : q.reverse()), frame);
    // gable glass between slanted mullions
    const g = [[m, EV + .1, ZA - .35], [e - s * .2, EV + .1, ZA - .35], [m, PK - .15, ZA - .35]]; addTri(b, ...(s > 0 ? g : [g[1], g[0], g[2]]), i % 2 ? glass : 0x6c858d, i === 2 ? GLOW : 0);
    const h = [[m, EV - .1, ZK], [e, EV - .1, ZK], [m, PK, ZK]]; addTri(b, ...(s < 0 ? h : [h[1], h[0], h[2]]), plaster);
    addStrut(b, [m + s * w * .22, EV + .05, ZA - .28], [m + s * w * .22, EV + .3 + (PK - EV) * .5, ZA - .28], .05, frame);
  }
  addStrut(b, [m, EV, ZA - .28], [m, PK - .15, ZA - .28], .07, frame); bar(b, f, a, c, EV - .28, EV + .1, -.35, .05, wood); addStrut(b, [m, PK + .36, z1], [m, PK + .36, z0], .09, frame);
  // slender forked posts under every valley
  const x = Math.min(X1 - .4, c); addPolyFrustum(b, { cx: x, cz: ZA + 1.9, y0: F, y1: EV - 1.2, r0: .16, r1: .14, sides: 8, hex: wood, capTop: false }); addPolyFrustum(b, { cx: x, cz: ZA + 1.9, y0: F, y1: F + .55, r0: .32, r1: .28, sides: 8, hex: stone }); for (const s of BOTH) if (x + s * 1.9 < X1 + .3) addStrut(b, [x, EV - 1.25, ZA + 1.9], [x + s * 1.9, EV + .55, ZA + 1.9], .09, wood); slab(m - .7, m + .7, EV - .36, EV - .29, ZA - .1, ZA + .2, 0xf0dcb4, GLOW);
  for (const [k, u0, u1] of [[0, a, m], [1, m, c]]) { bar(b, f, u0 - .2, u0 + .2, F, EV - .28, -.03, .28, plaster); const j = i * 2 + k; if (j > 0 && j < 9) { const [t, h] = names[(j - 1) % 6]; if (j <= 6) { shop(f, u0, u1, F, t, h, j % 2 === 0); continue; } } curtainWall(b, f, u0 + .3, u1 - .3, F + .5, EV - .5, { cols: 4, rows: 2, glass, frame, lit: .5, d: .03, bar: .07, depth: .12 }); bar(b, f, u0 + .2, u1 - .2, F, F + .5, -.03, .16, stone); }
  if (i !== 1) { curtainWall(b, back, -c + 1.6, -a - 5.4, F + 2.4, F + 3.7, { cols: 4, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); bar(b, back, -a - 4, -a - 2.2, F - .1, F + 2.3, 0, .06, 0x616a66); bar(b, back, -a - 4.2, -a - 2, F + 2.45, F + 2.56, 0, .9, grey); }
}
{ const g = wallFrame('right', X1, 0, .5); for (const u of [-6.6, 0, 6.6]) { curtainWall(b, g, u - 2.2, u + 2.2, F + .9, F + 3.4, { cols: 4, rows: 2, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); bar(b, g, u - 2.4, u + 2.4, F + .74, F + .9, 0, .16, white); } bar(b, g, -11.2, 11.2, F - .12, F + .05, 0, .12, white); }
// Kitchens behind, link behind the entrance.
addBox(b, -3.9, 13.7, 0, F + 3.6, -21.4, ZK + .1, plaster); slab(-4.1, 13.9, F + 3.6, F + 3.85, -21.6, ZK, grey); addBox(b, -23, X0 + .1, 0, F + 4, -12.5, 9, plaster); slab(-23.2, X0, F + 4, F + 4.25, -12.7, 9, grey);
for (const x of [0, 5, 10]) { addBox(b, x - 1, x + 1, F + 3.85, F + 4.9, -18, -15.4, 0x8d9290); addPolyFrustum(b, { cx: x, cz: -16.7, y0: F + 4.9, y1: F + 5.15, r0: .7, r1: .7, sides: 10, hex: 0x5d6567 }); }
{ const g = wallFrame('back', 21.4); for (const u of [-10, -3.5, 1]) { bar(b, g, u - 1, u + 1, F - .1, F + 2.3, 0, .06, 0x616a66); } curtainWall(b, wallFrame('back', 12.5), 11, 21, F + 2, F + 3.3, { cols: 6, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); }

// Wing: local frame along the diagonal, u to the right, d outwards.
const D = [.8766, .4812], N = [-.4812, .8766], O = [-34.13, 13.77], at = (u, y, d) => [O[0] + D[0] * u + N[0] * d, y, O[1] + D[1] * u + N[1] * d];
const U0 = -21, U1 = 21, DP = 14, WE = FW + 4.2, WR = FW + 7;
const side = { front: (u, y, d = 0) => at(u, y, d), back: (u, y, d = 0) => at(-u, y, -DP - d), left: (u, y, d = 0) => at(U0 - d, y, -DP / 2 + u), right: (u, y, d = 0) => at(U1 + d, y, -DP / 2 - u) };
for (const [k, h] of [['front', 21], ['back', 21], ['left', 7], ['right', 7]]) { const g = side[k]; panel(b, g, -h, h, FW - .1, WE, 0, plaster); panel(b, g, -h - .04, h + .04, 0, FW - .1, .04, stone); bar(b, g, -h - .05, h + .05, FW - .12, FW + .06, 0, .12, white); bar(b, g, -h, h, WE - .3, WE, 0, .12, wood); }
for (const s of BOTH) { // long gable roof
  for (let i = 0; i < 14; i++) { const p = U0 - .9 + i * 43.8 / 14, q = p + 43.8 / 14, d0 = -DP / 2, d1 = s > 0 ? 1.5 : -DP - 1.1, e = s > 0 ? WE - .1 : WE + .05, v = [at(p, WR, d0), at(p, e, d1), at(q, e, d1), at(q, WR, d0)]; addQuad(b, ...(s > 0 ? v : v.reverse()), jitter(b, roof, .07)); addStrut(b, at(q, WR + .03, d0), at(q, e + .03, d1), .04, 0x3f4b47); if (i === 0 || i === 13) { const x = i ? U1 : U0, t = [at(x, WE - .1, -DP / 2), at(x, WE - .1, s > 0 ? 0 : -DP), at(x, WR - .25, -DP / 2)]; addTri(b, ...((s > 0) === (i === 0) ? t : [t[1], t[0], t[2]]), wood); } }
  const d = s > 0 ? 1.5 : -DP - 1.1, e = s > 0 ? WE - .1 : WE + .05, v = [at(U0 - .9, e - .3, d), at(U1 + .9, e - .3, d), at(U1 + .9, e + .04, d), at(U0 - .9, e + .04, d)]; addQuad(b, ...(s > 0 ? v : v.reverse()), wood); const l = [at(U0 - .9, e - .3, d), at(U1 + .9, e - .3, d), at(U1 + .9, WE - .05, s > 0 ? 0 : -DP), at(U0 - .9, WE - .05, s > 0 ? 0 : -DP)]; addQuad(b, ...(s < 0 ? l : l.reverse()), 0x9b8c74);
  for (const u of [U0 - .9, U1 + .9]) { const p = [at(u, WR - .3, -DP / 2), at(u, e - .3, d), at(u, e + .04, d), at(u, WR + .04, -DP / 2)]; addQuad(b, ...((s > 0) === (u > 0) ? p.reverse() : p), wood); }
}
addStrut(b, at(U0 - .9, WR + .06, -DP / 2), at(U1 + .9, WR + .06, -DP / 2), .1, frame);
{ const g = side.front, m = 6, e = 42 / m;
  for (let i = 0; i < m; i++) { const u = -21 + i * e, c = u + e / 2; bar(b, g, u - .16, u + .16, FW, WE - .3, 0, .22, wood);
    if (i === 1 || i === 3) { panel(b, g, c - 1.5, c + 1.5, FW + .03, FW + 2.6, .03, 0x2f3637); panel(b, g, c - 1.2, c + 1.2, FW + .06, FW + 2.45, .05, 0x93a3a0, GLOW); bar(b, g, c - .03, c + .03, FW, FW + 2.5, .05, .1, frame); bar(b, g, c - 1.9, c + 1.9, FW + 2.75, FW + 3.55, .02, .2, i === 1 ? 0x3f5f78 : 0x7a4b46); signText(b, g, i === 1 ? '남자 화장실' : '여자 화장실', c, FW + 2.94, .42, { d: .22, bucket: GLOW, gap: .22, hex: 0xefe6d0 }); for (const s of BOTH) for (let k = 0; k < 7; k++) bar(b, g, c + s * (1.75 + k * .22) - .05, c + s * (1.75 + k * .22) + .05, FW + .1, FW + 2.6, .02, .12, wood); }
    else if (i > 3) shop(g, u, u + e, FW, i === 4 ? '호두과자' : '커피', i === 4 ? 0x6b4f3a : 0x4a4640, i === 5);
    else for (const y of [FW + 2.2]) { curtainWall(b, g, u + .7, u + e - .7, y, y + 1.1, { cols: 5, rows: 1, glass, frame, lit: .5, d: .03, bar: .06, depth: .1 }); bar(b, g, u + .5, u + e - .5, y - .16, y, 0, .16, white); } }
  for (let i = 0; i < 5; i++) { const c = -16.8 + i * 8.4; curtainWall(b, side.back, c - 2.4, c + 2.4, FW + 2.2, FW + 3.3, { cols: 5, rows: 1, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 }); }
  curtainWall(b, side.left, -4.5, 4.5, FW + .9, FW + 3.4, { cols: 7, rows: 2, glass, frame, lit: .4, d: .03, bar: .06, depth: .1 });
  const sg = (u, y, d = 0) => g(u, y, 1.25 + d); signText(b, sg, '정읍녹두장군휴게소', 2, WE + .55, 1.45, { d: .1, bucket: GLOW, gap: .3, w: .125, hex: 0xe9e2cf }); bar(b, sg, -6.8, 10.8, WE + 1.1, WE + 1.17, 0, .06, frame);
  for (let u = -6; u < 11; u += 3.2) addStrut(b, sg(u, WE - .05), sg(u, WE + 1.9), .04, frame);
  { const e = side.right; bar(b, e, -5, 2.4, FW + .74, FW + .9, 0, .16, white); curtainWall(b, e, -4.8, 2.2, FW + .9, FW + 3.4, { cols: 5, rows: 2, glass, frame, lit: .5, d: .03, bar: .06, depth: .1 }); }
  // walk along the wing, with steps at its right end
  const A = [at(-21, FW, 0), at(-21, FW, 3.6), at(20, FW, 3.6), at(20, FW, 0)]; addQuad(b, ...A, 0x99948a); for (const [p, q] of [[1, 2], [0, 1], [2, 3]]) { const u = A[p], v = A[q]; addQuad(b, [u[0], 0, u[2]], [v[0], 0, v[2]], v, u, stone); }
  for (let k = 0; k < 8; k++) { const y = FW - (k + 1) * .16, u = 20 + k * .32, q = [at(u, y, 0), at(u, y, 3.6), at(u + .33, y, 3.6), at(u + .33, y, 0)]; addQuad(b, ...q, shade(stone, k % 2 ? 1.12 : 1)); addQuad(b, at(u + .33, y - .2, 3.6), at(u + .33, y - .2, 0), q[3], q[2], stone); addQuad(b, at(u, 0, 3.6), at(u + .33, 0, 3.6), q[2], q[1], stone); }
}
// Round entrance hall in the joint: glass drum, cone roof, name band.
{ const cx = -9.4, cz = 11.6, R = 6.4, S = 16, H = F + 6.6, p = (i, r, y) => { const a = i / S * 2 * Math.PI + Math.PI / S; return [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]; };
  addPolyFrustum(b, { cx, cz, y0: 0, y1: F + .02, r0: R + 1.4, r1: R + 1.4, sides: S, hex: 0x99948a });
  for (let i = 0; i < S; i++) { const j = i + 1; const mid = p(i + .5, R, 0); if (mid[2] < 6) { addQuad(b, p(j, R, F), p(i, R, F), p(i, R, H), p(j, R, H), plaster); continue; }
    for (const [y0, y1, k] of [[F + .05, F + 2.7, 1], [F + 2.8, F + 4.3, 0]]) addQuad(b, p(j, R, y0), p(i, R, y0), p(i, R, y1), p(j, R, y1), k ? 0x86999c : jitter(b, glass, .2), k ? GLOW : 0);
    addStrut(b, p(i, R, F), p(i, R, F + 4.4), .11, wood); for (const y of [F + 2.75, F + 1.3]) addStrut(b, p(i, R, y), p(j, R, y), .05, frame); addStrut(b, p(i + .5, R, F), p(i + .5, R, F + 4.4), .04, frame); }
  addPolyFrustum(b, { cx, cz, y0: F + 4.35, y1: H + .1, r0: R + .25, r1: R + .25, sides: S * 2, hex: 0x5a4334 }); addPolyFrustum(b, { cx, cz, y0: H + .1, y1: H + .32, r0: R + 1.1, r1: R + 1.15, sides: S * 2, hex: wood, capBot: true }); addPolyFrustum(b, { cx, cz, y0: H + .32, y1: H + 3.1, r0: R + 1.1, r1: .7, sides: S * 2, hex: roof, altHex: 0x57665f }); addPolyFrustum(b, { cx, cz, y0: H + 3.1, y1: H + 3.75, r0: .6, r1: .6, sides: 10, hex: 0xd9c69a, bucket: GLOW }); addPolyFrustum(b, { cx, cz, y0: H + 3.75, y1: H + 4.4, r0: .95, r1: .05, sides: 10, hex: roof });
  const T = R + .3, band = (u, y, d = 0) => { const a = Math.PI / 2 - .54 - u / T; return [cx + Math.cos(a) * (T + d), y, cz + Math.sin(a) * (T + d)]; };
  signText(b, band, '녹두장군휴게소', 0, F + 4.85, 1.25, { d: .06, bucket: GLOW, gap: .26, w: .125, hex: 0xeee5cf });
}
// Terrace, steps along the hall, tables, planting.
const Z1 = 17.6; addBox(b, -3.5, X1, 0, F - .02, ZA - .4, Z1, stone); paving(b, -3.4, X1, ZA, Z1 - .35, F, { size: 1.7, hex: 0x99948a, bed: false }); addBox(b, -3.5, X1, F - .2, F + .012, Z1 - .35, Z1 + .04, 0xaba69b); addBox(b, -3.5, X1, F, F + .015, Z1 - .95, Z1 - .65, 0x93793c);
for (let k = 0; k < 13; k++) addBox(b, -3.5, X1, 0, F - (k + 1) * .16, Z1 + k * .32, Z1 + (k + 1) * .32 + .02, shade(stone, k % 2 ? 1.1 : 1));
for (const x of [4, 18, 33, 49]) handrail(b, [[x, F, Z1 - .1], [x, F - 2.08, Z1 + 4.1]], { h: .95, rails: 2, step: 2 });
for (const x of [9, 21.5, 38, 44]) { slab(x - .9, x + .9, F + .7, F + .76, 14.6, 15.4, wood); addBox(b, x - .1, x + .1, F, F + .7, 14.8, 15.2, frame); for (const s of BOTH) { slab(x - .9, x + .9, F + .42, F + .47, 15 + s * .75 - .15, 15 + s * .75 + .15, wood); addBox(b, x - .5, x + .5, F, F + .42, 15 + s * .75 - .04, 15 + s * .75 + .04, frame); } }
let seed = 5; for (let i = 0; i < 7; i++) { const [x, , z] = at(-19.5 + i * 1.7, 0, 4.4); addBlob(b, { x, y: FW - .1, z, rx: 1, ry: .7, rz: .8, midHex: i % 2 ? 0x46523a : 0x3c4833, jit: .3, sub: 0, seed: seed += 7 }); }
await finishModel(b, id, { fine: 1, quantum: .002 });
