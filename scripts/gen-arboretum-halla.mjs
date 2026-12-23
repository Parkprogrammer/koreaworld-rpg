// Greenhouses and nature learning centre of Halla Arboretum, Yeon-dong, Jeju City
// (arboretum opened 1993, centre 2005). Published texts name greenhouses for
// subtropical and native plants, an orchid hall and the learning centre. The plan
// is the mapped pair south of the arboretum lane: a house of 64 by 14.5 m that
// climbs the slope and a hall of 57 by 10 m with a side block. Which mapped house
// holds the glass, the glazing, roofs, heights and signs are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1993, [.5, .5, .34]), id = 'arboretum-halla';
const G = 6, steel = 0xb8bdb7, steelDark = 0x7f8783, basalt = 0x55534f, conc = 0xa7a297, plaster = 0xc9c2b0, timber = 0x80613f, dark = 0x393f40, roofHex = 0x4d565a;
const mix = (a, c, t) => a + (c - a) * t;
const D = [[9, 8.4, 7.7, 7, 6.4, 6.4, 6.7, 7, 7.3, 7.7, 7.8, 7.4], [7.9, 7.2, 6.5, 5.7, 5.2, 5, 5.2, 5.6, 6, 6.4, 6.4, 6.3], [6.9, 6, 5.2, 4.5, 4, 3.9, 4, 4.3, 4.6, 4.9, 4.8, 4.8], [6, 5.1, 4.3, 3.6, 3.1, 2.9, 3, 3.3, 3.5, 3.7, 3.6, 3.3], [5, 4.3, 3.5, 2.8, 2.4, 2.3, 2.4, 2.6, 2.7, 2.7, 2.5, 2], [3.8, 3.3, 2.6, 2.2, 1.8, 1.8, 1.9, 2, 2.1, 1.7, 1.1, 0.6], [2.6, 2.3, 1.9, 1.5, 1.3, 1.3, 1.4, 1.4, 1.3, 0.4, -0.4, -0.8], [1.6, 1.4, 1.3, 0.9, 0.7, 0.8, 0.8, 0.6, 0.2, -0.8, -1.6, -2.1], [0.6, 0.7, 0.6, 0.3, 0, 0, 0, -0.2, -0.8, -1.8, -2.6, -3.2], [-0.4, -0.2, -0.1, -0.4, -0.7, -0.9, -0.9, -1, -1.7, -2.5, -3.3, -4], [-1.3, -1.1, -1, -1.1, -1.3, -1.6, -1.7, -1.8, -2.4, -3.2, -3.8, -4.4], [-1.8, -1.7, -1.5, -1.6, -2, -2.3, -2.5, -2.6, -3, -3.6, -4.1, -4.7], [-2.3, -2.2, -2, -2.2, -2.6, -2.9, -3.2, -3.3, -3.4, -3.8, -4.3, -4.9], [-2.5, -2.5, -2.6, -2.8, -3.1, -3.3, -3.4, -3.6, -3.8, -4.1, -4.7, -5.4], [-2.6, -2.8, -3, -3.2, -3.4, -3.6, -3.7, -4, -4.3, -4.7, -5.2, -5.8], [-2.9, -3.2, -3.3, -3.4, -3.6, -3.9, -4.2, -4.6, -5, -5.3, -5.8, -6.2]];
const ground = (x, z) => { const u = Math.min(10.99, Math.max(0, x / 8 + 5)), v = Math.min(14.99, Math.max(0, z / 8 + 8)), i = u | 0, j = v | 0; return Math.max(.05, G + mix(mix(D[j][i], D[j][i + 1], u - i), mix(D[j + 1][i], D[j + 1][i + 1], u - i), v - j)); };
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, z = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + x * u - z * d, y, p[1] + z * u + x * d], { l }); };
// Coursed basalt down into the slope.
function stone(f, u0, u1, y1, c = 1.3, h = .42) {
  panel(b, f, u0, u1, 0, y1, -.02, shade(basalt, .5)); const n = Math.max(1, Math.round((u1 - u0) / c / 1.5)), w = (u1 - u0) / n;
  for (let j = 0, y = y1; y > .3 && j < 14; j++, y -= h) for (let i = 0; i <= n; i++) { const o = j % 2 * w / 2, a = Math.max(u0, u0 + i * w - o), e = Math.min(u1, u0 + (i + 1) * w - o), p = f((a + e) / 2, 0); if (e - a < .15 || y < ground(p[0], p[2]) - .3) continue; panel(b, f, a + .012, e - .012, Math.max(0, y - h + .015), y - .012, .012, jitter(b, basalt, .24)); }
}

// Light window: panes with flat glazing bars and a raised sill.
function lite(f, u0, u1, y0, y1, cols, rows, d) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows;
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const on = b.rng() < .35; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + j * h, y0 + (j + 1) * h, d, on ? shade(0x7d8c86, .85 + b.rng() * .4) : jitter(b, 0x4b6468, .2), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) panel(b, f, u0 + i * w - .04, u0 + i * w + .04, y0, y1, d + .03, timber); for (let j = 1; j <= rows; j++) panel(b, f, u0, u1, y0 + j * h - .04, y0 + j * h + .04, d + .035, timber); bar(b, f, u0 - .06, u1 + .06, y0 - .06, y0 + .02, 0, .12, timber);
}

// Greenhouse: four gabled glass houses stepping up the hill.
const X0 = -25.2, X1 = -10.7, CX = (X0 + X1) / 2, W = (X1 - X0) / 2, LEN = 16, FLS = [.5, 1.9, 3.6, 5.6];
const wave = (x, y, z) => .5 + .24 * Math.sin(x * .5 + z * .33) + .18 * Math.sin(x * .9 - z * .6 + y * .5) + .1 * Math.sin(y * 1.2 + z * 1.6);
const leaf = [.07, .115, .065], sky = [.23, .32, .33];
function pane(q, h) { const m = [0, 1, 2].map(k => (q[0][k] + q[2][k]) / 2), k = Math.max(0, Math.min(1, h * 1.2 + (wave(...m) - .5) * .8)), t = k * k * (3 - 2 * k), g = .93 + b.rng() * .14; addQuad(b, ...q, leaf.map((v, i) => mix(v, sky[i], t) * g), b.rng() < .14 ? GLOW : 0); }
FLS.forEach((lv, n) => {
  const F = G + lv, z1 = 5.6 - n * LEN, z0 = z1 - LEN, SILL = F + .8, E = F + 3.5, R = F + 6.7, bays = 8, dz = LEN / bays, H = x => mix(R, E, Math.abs(x - CX) / W);
  for (const s of BOTH) {
    const f = s > 0 ? wallFrame('right', X1, 0, (z0 + z1) / 2) : wallFrame('left', -X0, 0, (z0 + z1) / 2), U = LEN / 2;
    stone(f, -U, U, SILL - .1, 1.6); bar(b, f, -U, U, SILL - .1, SILL, -.05, .1, conc);
    const sl = (u, t, d = 0) => { const x = s > 0 ? mix(X1, CX, t) : mix(X0, CX, t), z = (z0 + z1) / 2 - s * u; return [x + s * d * .4, H(x) + d * .9, z]; };
    for (let i = 0; i < bays; i++) {
      const a = -U + i * dz, c = a + dz;
      for (let h = 0; h < 2; h++) { const y = [SILL, mix(SILL, E, .52), E]; pane([f(a, y[h]), f(c, y[h]), f(c, y[h + 1]), f(a, y[h + 1])], h * .35); }
      for (let h = 0; h < 3; h++) pane([sl(a, h / 3), sl(c, h / 3), sl(c, (h + 1) / 3), sl(a, (h + 1) / 3)], .55 + h * .14);
      const m = (a + c) / 2; panel(b, f, m - .025, m + .025, SILL, E, .03, steel); addQuad(b, sl(m - .025, 0, .04), sl(m + .025, 0, .04), sl(m + .025, 1, .04), sl(m - .025, 1, .04), steel);
    }
    for (let i = 0; i <= bays; i++) { const u = Math.max(-U + .06, Math.min(U - .06, -U + i * dz)); bar(b, f, u - .06, u + .06, SILL, E, 0, .12, steel); addQuad(b, sl(u - .06, 0, .12), sl(u + .06, 0, .12), sl(u + .06, 1, .12), sl(u - .06, 1, .12), steel); addQuad(b, sl(u - .06, 1, 0), sl(u - .06, 0, 0), sl(u - .06, 0, .12), sl(u - .06, 1, .12), steelDark); }
    bar(b, f, -U, U, E - .1, E + .1, -.02, .24, steel); panel(b, f, -U, U, mix(SILL, E, .52) - .04, mix(SILL, E, .52) + .04, .05, steel); for (const t of [1 / 3, 2 / 3]) addQuad(b, sl(-U, t - .012, .07), sl(U, t - .012, .07), sl(U, t + .012, .07), sl(-U, t + .012, .07), steel);
    // Ridge vents, propped open on the sheltered side.
    const lift = s > 0 ? .55 : .05; for (let i = 0; i < 4; i++) { const a = -U + .2 + i * 4, c = a + 3.6, p = sl(a, .8, .12), q = sl(c, .8, .12); p[1] += lift; q[1] += lift; const k = [p, q, sl(c, 1, .14), sl(a, 1, .14)]; addQuad(b, ...k, 0x6f8587); addQuad(b, ...[...k].reverse(), 0x5a6a69); if (lift > .1) for (const v of [p, q]) addStrut(b, v, [v[0], v[1] - lift, v[2]], .02, steelDark); }
  }
  addBox(b, CX - .16, CX + .16, R - .05, R + .22, z0, z1, steelDark);
  // Gable towards the lane: full on the first house, the free upper part above.
  const f = wallFrame('front', z1), low = n ? mix(FLS[n - 1], lv, 1) + G : F; for (const g of n === 3 ? [1, -1] : [1]) {
    const k = g > 0 ? f : (u, y, d = 0) => [-u, y, z0 - d], uc = g > 0 ? CX : -CX, cells = 10, cw = 2 * W / cells;
    if (!n || g < 0) { stone(k, uc - W, uc + W, SILL - .1, 1.6); }
    else panel(b, k, uc - W, uc + W, G + FLS[n - 1], SILL, 0, conc);
    for (let i = 0; i < cells; i++) { const a = uc - W + i * cw, c = a + cw, ta = H(g > 0 ? a : -a), tc = H(g > 0 ? c : -c), door = !n && g > 0 && (i === 4 || i === 5); for (const [y0, y1] of [[door ? F + 2.6 : SILL, mix(SILL, E, .52)], [mix(SILL, E, .52), E]]) if (y1 > y0) pane([k(a, y0), k(c, y0), k(c, y1), k(a, y1)], (y0 - SILL) / 7 + .1); pane([k(a, E), k(c, E), k(c, tc), k(a, ta)], .6);
      panel(b, k, a - .035, a + .035, SILL, ta, .06, steel); }
    for (const y of [SILL, mix(SILL, E, .52), E]) panel(b, k, uc - W, uc + W, y - .05, y + .05, .07, steel);
    for (const s of BOTH) { const p = k(uc + s * W, E, .02), q = k(uc, R, .02), o = k(uc, R, .16), r = k(uc + s * W, E, .16), up = v => [v[0], v[1] + .2, v[2]]; addQuad(b, ...(s * 1 > 0 ? [r, up(r), up(o), o] : [o, up(o), up(r), r]), steel); addQuad(b, ...(s > 0 ? [up(p), up(q), up(o), up(r)] : [up(r), up(o), up(q), up(p)]), steelDark); }
  }
  // Planting that presses on the glass at eye height.
  for (let i = 0; i < 3; i++) for (const s of BOTH) { const z = z0 + 2.5 + i * 5.3, x = s > 0 ? X1 + .02 : X0 - .02, y = SILL + .1, h = 1 + b.rng() * 1.2; for (let j = 0; j < 6; j++) { const a = -.2 + j / 5 * (Math.PI + .4), l = .55 + b.rng() * .4, e = [x + s * .015, y + h + Math.sin(a) * l * .7, z + Math.cos(a) * l], m = [x + s * .015, y + h + Math.sin(a) * l * .5 + .14, z + Math.cos(a) * l * .5], c = [x + s * .015, y + h - .06, z]; addTri(b, ...(s > 0 === Math.cos(a) < 0 ? [c, e, m] : [c, m, e]), jitter(b, 0x3b5c3a, .25)); } }
});
{ // porch of the greenhouse
  const F = G + .5, f = wallFrame('front', 8.2, CX), h = F + 2.7; for (const [s, u0, u1] of [['front', -1.9, 1.9], ['left', -1.3, 1.3], ['right', -1.3, 1.3]]) curtainWall(b, wallFrame(s, s === 'front' ? 1.3 : 1.9, CX, 6.9), u0, u1, F, h, { cols: s === 'front' ? 4 : 2, rows: 2, glass: 0x5f7a72, frame: steelDark, lit: .5 });
  addBox(b, CX - 2.2, CX + 2.2, h, h + .22, 5.6, 8.6, steel, 0, { bottom: true }); addBox(b, CX - 2.6, CX + 2.6, 0, F, 5.6, 9.6, conc); for (let i = 0; i < 6; i++) addBox(b, CX - 2, CX + 2, 0, F - (i + 1) * .16, 9.6 + i * .34, 9.94 + i * .34, shade(0x8c887e, i % 2 ? 1.05 : .95));
  bar(b, f, -1.6, 1.6, h + .22, h + .95, -.1, .3, 0x4a5a42); signText(b, f, '온실', 0, h + .34, .48, { d: .32, hex: 0xe9e3d0, gap: .5, bucket: GLOW });
}

// Learning centre. hall(u, v): across and along the long hall, tilted 4.6 degrees.
const A = .08, hall = (u, v) => [27.7 + u * Math.cos(A) + v * Math.sin(A), -12.9 + v * Math.cos(A) - u * Math.sin(A)];
function gableHall(v0, v1, F, EH, RH, ends) {
  const P = [[-5, v1], [5, v1], [5, v0], [-5, v0]].map(p => hall(...p)), E = F + EH, R = F + RH, sides = [edge(P[0], P[1]), edge(P[1], P[2]), edge(P[2], P[3]), edge(P[3], P[0])];
  sides.forEach((f, i) => { if (i % 2 === 0 && !ends[i / 2]) return; const l = f.l, gable = i % 2 === 0; stone(f, 0, l, F + (gable ? .9 : 1.1), 1.5);
    const y0 = F + (gable ? .9 : 1.1); bar(b, f, 0, l, y0 - .06, y0 + .04, 0, .09, conc);
    if (!gable) { const n = Math.round(l / 4.1), w = l / n; for (let j = 0; j < n; j++) { const a = j * w; panel(b, f, a, a + .55, y0, E, 0, jitter(b, plaster, .04)); panel(b, f, a + w - .55, a + w, y0, E, 0, jitter(b, plaster, .04)); panel(b, f, a + .55, a + w - .55, E - .7, E, 0, plaster); const g = f(a + w / 2, 0); if (ground(g[0], g[2]) > y0 + .4) { panel(b, f, a + .55, a + w - .55, y0, E - .7, 0, plaster); continue; } lite(f, a + .55, a + w - .55, y0 + .04, E - .7, 3, 2, .03); } }
    else { const n = 6, w = l / n, top = u => mix(R, E, Math.abs(u / l * 2 - 1)); for (let j = 0; j < n; j++) { const a = j * w, c = a + w, on = j > 0 && j < n - 1; if (on) { lite(f, a + .05, c - .05, y0 + .04, F + EH - .5, 2, 3, .03); panel(b, f, a, c, F + EH - .5, E, 0, plaster); } else panel(b, f, a, c, y0, E, 0, plaster); addQuad(b, f(a, E, 0), f(c, E, 0), f(c, top(c), 0), f(a, top(a), 0), jitter(b, 0x96775a, .08)); for (let k = 1; k < 4; k++) { const u = a + k * w / 4; panel(b, f, u - .015, u + .015, E, top(u), .012, 0x634a35); } } bar(b, f, 0, l, E - .08, E + .08, 0, .08, timber); } });
  // Seamed metal roof on deep eaves with rafter tails.
  const O = 1.1, pit = (R - E) / 5, a = v0 - (ends[1] ? 1 : 0), c = v1 + 1, y = u => R - Math.abs(u) * pit + .18, Q = (u, v, d = 0) => { const p = hall(u, v); return [p[0], y(u) + d, p[1]]; }, m = Math.round((c - a) / 1.3);
  for (const s of BOTH) { const u1 = s * (5 + O); for (let i = 0; i < m; i++) { const p = mix(a, c, i / m), q = mix(a, c, (i + 1) / m), k = [Q(0, q), Q(u1, q), Q(u1, p), Q(0, p)]; addQuad(b, ...(s > 0 ? k.reverse() : k).reverse(), jitter(b, roofHex, .07)); const r = [Q(0, p + .04, .06), Q(u1, p + .04, .06), Q(u1, p - .04, .06), Q(0, p - .04, .06)]; addQuad(b, ...(s > 0 ? r : r.reverse()), shade(roofHex, 1.3)); if (i % 3 === 1) addStrut(b, Q(s * 4.9, p, -.32), Q(u1 - s * .08, p, -.32), .07, timber); }
    const k = [Q(s * 4.9, a, -.2), Q(u1, a, -.2), Q(u1, c, -.2), Q(s * 4.9, c, -.2)]; addQuad(b, ...(s > 0 ? k : k.reverse()), 0x8e7252); const e = [Q(u1, c, -.24), Q(u1, a, -.24), Q(u1, a, .03), Q(u1, c, .03)]; addQuad(b, ...(s > 0 ? e : e.reverse()), dark);
    for (const [v, g] of [[c, 1], [a, -1]]) { const t = [Q(0, v, -.24), Q(u1, v, -.24), Q(u1, v, .03), Q(0, v, .03)]; addQuad(b, ...(s * g > 0 ? t : t.reverse()), dark); } const t = [Q(0, v1 - .1, -.2), Q(0, c, -.2), Q(u1, c, -.2), Q(u1, v1 - .1, -.2)]; addQuad(b, ...(s > 0 ? t.reverse() : t), 0x8e7252); }
  addStrut(b, Q(0, a, .05), Q(0, c, .05), .12, dark);
}
gableHall(0, 29.5, G - .4, 4.4, 6.9, [1, 1]); gableHall(29.5, 58, G - 3.3, 4.6, 7.1, [1, 0]);
{ // lobby block with planted roof
  const F = G - 2.1, P = [[9.4, 26.4], [21.5, 25.4]], f = edge(...P), l = edge([9.1, -5.1], [9.4, 26.4]), k = edge([23, -5.3], [9.1, -5.1]), T = F + 4.3;
  stone(l, 0, l.l, F + 1.1, 1.5); stone(k, 0, k.l, F + 3.6, 1.6); panel(b, f, 0, f.l, 0, F, 0, basalt); panel(b, k, 0, k.l, F + 3.6, T, 0, plaster);
  for (let i = 0; i < 9; i++) { const w = l.l / 9, a = i * w, q = l(a + w / 2, 0); panel(b, l, a, a + w, F + 1.1, F + 1.5, 0, plaster); if (ground(q[0], q[2]) > F + 1.9) panel(b, l, a, a + w, F + 1.5, T, 0, jitter(b, plaster, .05)); else { panel(b, l, a, a + w, T - .8, T, 0, plaster); panel(b, l, a, a + .4, F + 1.5, T - .8, 0, plaster); panel(b, l, a + w - .4, a + w, F + 1.5, T - .8, 0, plaster); lite(l, a + .4, a + w - .4, F + 1.5, T - .8, 3, 1, .03); } }
  curtainWall(b, f, 0, f.l, F, T - .5, { cols: 9, rows: 3, glass: 0x55706f, frame: dark, lit: .6, depth: .13 }); panel(b, f, 0, f.l, T - .5, T, 0, plaster);
  for (const u of [5, 6.3]) { panel(b, f, u, u + 1.2, F + .05, F + 2.4, .16, 0x9db0a8, GLOW); for (const v of [u, u + 1.12]) bar(b, f, v, v + .08, F, F + 2.45, .13, .22, timber); }
  const C = [f(-.7, 0, 3.4), f(f.l + .2, 0, 3.4), f(f.l + .2, 0, 0), k(0, 0, .4), k(k.l + .6, 0, .4)].map(p => [p[0], p[2]]), poly = (y, hex, up) => { for (let i = 1; i < C.length - 1; i++) { const t = [C[0], C[i], C[i + 1]].map(([x, z]) => [x, y, z]); addTri(b, ...(up ? t : t.reverse()), hex); } };
  poly(T + .35, 0x67684a, true); poly(T, timber, false); C.forEach((p, i) => { const e = edge(p, C[(i + 1) % C.length]); panel(b, e, 0, e.l, T, T + .45, 0, conc); bar(b, e, 0, e.l, T + .36, T + .46, -.35, 0, shade(conc, 1.08)); });
  for (let i = 0; i < 4; i++) { const p = f(mix(-.3, f.l - .2, i / 3), 0, 3); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: 0, y1: T, r0: .15, r1: .15, sides: 8, hex: timber }); }
  bar(b, f, -.7, f.l + .2, 0, F, 0, 3.8, conc); for (let i = 0; i < 5; i++) bar(b, f, 2.2, f.l - 1.6, 0, F - (i + 1) * .16, 3.8 + i * .36, 4.16 + i * .36, shade(0x8c887e, i % 2 ? 1.05 : .95));
  signText(b, f, '자연생태체험학습관', f.l / 2, T + .52, .82, { d: 3.3, hex: 0x3a4a3a }); for (const g of [f, (u, y, d) => f(f.l - u, y, 6.3 - d)]) bar(b, g, .6, f.l - .6, T + .4, T + 1.5, 3.15, 3.24, g === f ? 0xcfc8b6 : timber);
  handrail(b, [[...f(2, F, 3.7)], [...f(-.6, F, 3.7)], [...f(-.6, F, .3)]], { h: 1, step: 2, rails: 2, hex: steelDark });
}
// Stone at the lane with the arboretum name, flag path and clipped evergreens.
{ const x = -2, z = 45, y = ground(x, z), pts = [[-3.1, -.9], [-3, 0], [-2.8, 1.3], [-1.5, 1.95], [.6, 1.75], [2.3, 2.05], [3, 1.1], [3.1, 0], [3, -.9], [-3.1, -.9]], f = wallFrame('front', z + .5, x), k = wallFrame('back', -z + .5, -x === 0 ? 0 : -x); for (let i = 0; i + 1 < pts.length; i++) { const [p, q] = [pts[i], pts[i + 1]]; for (const s of BOTH) { const c = [x, y + .8, z + s * .55], P = [x + p[0], y - .3 + p[1] * 1.15, z + s * .4], Q = [x + q[0], y - .3 + q[1] * 1.15, z + s * .4]; addTri(b, ...(s > 0 ? [c, Q, P] : [c, P, Q]), jitter(b, 0x6b6963, .08)); } addQuad(b, [x + p[0], y - .3 + p[1] * 1.15, z + .4], [x + q[0], y - .3 + q[1] * 1.15, z + .4], [x + q[0], y - .3 + q[1] * 1.15, z - .4], [x + p[0], y - .3 + p[1] * 1.15, z - .4], jitter(b, 0x7a7770, .1)); }
  signText(b, f, '한라수목원', 0, y + .55, .82, { d: .1, hex: 0xe8e2d0 }); }
for (let i = 0; i < 26; i++) { const t = i / 25, x = mix(1.5, 12.5, t ** 1.4), z = mix(50, 31.5, t), c = jitter(b, 0x7a766c, .13), q = (u, v) => [x + u, ground(x + u, z + v) + .06, z + v]; addQuad(b, q(-1.1, .36), q(1.1, .36), q(1.1, -.32), q(-1.1, -.32), c); }
for (let i = 0; i < 22; i++) { const t = i / 21, x = mix(1, CX, t), z = mix(40, 12.6, Math.min(1, t * 1.4)), q = (u, v) => [x + u, ground(x + u, z + v) + .06, z + v]; addQuad(b, q(-.75, .7), q(.75, .7), q(.75, -.7), q(-.75, -.7), jitter(b, 0x7a766c, .13)); }
for (const [x, z, r] of [[-7, 9, .9], [-5.6, 6.5, .7], [5, 27.5, .9], [-6, 43.5, .6], [2.4, 43.4, .6], [20, 33, .8]]) addBlob(b, { x, y: ground(x, z) + r * .55, z, rx: r, ry: r * .8, rz: r, midHex: 0x3a4f30, sunHex: 0x5d7040, seed: 60 + x, sub: 1 });
await finishModel(b, id, { fine: 1, quantum: .002 });
