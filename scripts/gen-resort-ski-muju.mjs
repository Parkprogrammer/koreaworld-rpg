// Manseon House, the ski house of the Manseon base at Deogyusan Resort, Muju.
// The mapped 4,161 m2 outline gives a 58 m centre range between two splayed wings,
// about 134 m end to end, with the runs to the south (+Z). The resort is built in a
// Tyrolean manner; storeys, roof pitch, balconies, clock, colours and the ski
// terrace are estimated.
import { BOTH, GLOW, addBox, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1990), id = 'resort-ski-muju';
const PLASTER = 0xc9c1ae, WOOD = 0x6b4a31, PALEW = 0x8a6444, DARK = 0x3f2d22, STONE = 0x827a6e, ROOF = 0x6d3f33, GLASS = 0x43555c, LITG = 0x8a8c78, GREEN = 0x3d5a48, TRIM = 0xd2cab8;
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d], { l }); };
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });

// Rubble plinth, window with shutters, segmental arch bay and boarded balcony.
function rubble(g, u0, u1, y0, y1, d = .08, w = 2.8) { panel(b, g, u0, u1, y0, y1, d - .02, shade(STONE, .55)); const ny = Math.max(1, Math.round((y1 - y0) / .95)), h = (y1 - y0) / ny; for (let j = 0; j < ny; j++) { const n = Math.max(1, Math.round((u1 - u0) / w) + (j % 2)), a = (u1 - u0) / n; for (let i = 0; i < n; i++) panel(b, g, u0 + i * a + .025, u0 + (i + 1) * a - .025, y0 + j * h + .025, y0 + (j + 1) * h, d, jitter(b, STONE, .16)); } }
function casement(g, c, y0, y1, w = 1.3, { lit = .4, shut = true, d = .02 } = {}) {
  const on = b.rng() < lit, h = w / 2; panel(b, g, c - h - .09, c + h + .09, y0 - .09, y1 + .09, d, TRIM);
  for (const s of BOTH) panel(b, g, s < 0 ? c - h : c + .03, s < 0 ? c - .03 : c + h, y0, y1, d + .015, on ? LITG : jitter(b, GLASS, .2), on ? GLOW : 0);
  panel(b, g, c - h, c + h, y0 + (y1 - y0) * .64, y0 + (y1 - y0) * .64 + .05, d + .025, TRIM); panel(b, g, c - h - .15, c + h + .15, y0 - .22, y0 - .09, d + .02, DARK);
  if (shut) for (const s of BOTH) panel(b, g, c + s * (h + .36) - .24, c + s * (h + .36) + .24, y0 - .05, y1 + .05, d + .02, GREEN);
}
function archBay(g, u0, u1, y0, spring, top, lit = .7) { // glazed recess behind a segmental arch
  const r = (u1 - u0) / 2 - .32, c = (u0 + u1) / 2, rise = top - spring - .35, n = 6, on = b.rng() < lit;
  for (const [p, q] of [[-r, -.04], [.04, r]]) panel(b, g, c + p, c + q, y0, spring, -.28, on ? LITG : jitter(b, GLASS, .2), on ? GLOW : 0); panel(b, g, c - r, c + r, spring, top, -.29, GLASS);
  bar(b, g, c - r, c + r, spring - .06, spring + .06, -.28, -.16, DARK); bar(b, g, c - .05, c + .05, y0, top - .3, -.28, -.18, DARK);
  for (const s of BOTH) { const u = c + s * r; panel(b, g, s < 0 ? u0 : u, s < 0 ? u : u1, y0, top, 0, PLASTER); addQuad(b, ...(s < 0 ? [g(u, y0, 0), g(u, y0, -.28), g(u, spring, -.28), g(u, spring, 0)] : [g(u, y0, -.28), g(u, y0, 0), g(u, spring, 0), g(u, spring, -.28)]), shade(PLASTER, .75)); }
  for (let i = 0; i < n; i++) { const p = i / n * 2 - 1, q = (i + 1) / n * 2 - 1, Y = t => spring + rise * Math.sqrt(1 - t * t); addQuad(b, g(c + p * r, Y(p)), g(c + q * r, Y(q)), g(c + q * r, top), g(c + p * r, top), PLASTER); addQuad(b, g(c + p * r, Y(p), -.28), g(c + q * r, Y(q), -.28), g(c + q * r, Y(q)), g(c + p * r, Y(p)), shade(PLASTER, .6)); }
}
function balcony(g, u0, u1, y, out = 1.3) {
  bar(b, g, u0, u1, y - .22, y, 0, out, WOOD); addQuad(b, g(u1, y - .22, 0), g(u0, y - .22, 0), g(u0, y - .22, out), g(u1, y - .22, out), DARK);
  const n = Math.round((u1 - u0) / 1.08), w = (u1 - u0) / n; for (let i = 0; i < n; i++) panel(b, g, u0 + i * w + .05, u0 + (i + 1) * w - .05, y + .1, y + .86, out - .02, jitter(b, i % 2 ? PALEW : 0x7c5839, .1)); panel(b, g, u0, u1, y, y + .9, out - .06, DARK);
  bar(b, g, u0 - .06, u1 + .06, y + .88, y + 1.02, out - .16, out + .06, WOOD);
  for (const u of [u0, u1]) { const v = [g(u, y, 0), g(u, y, out), g(u, y + .95, out), g(u, y + .95, 0)]; addQuad(b, ...v, PALEW); addQuad(b, ...v.slice().reverse(), PALEW); }
  for (let u = u0 + .8; u < u1; u += 6) addStrut(b, g(u, y - .2, out - .15), g(u, y - 1.1, .05), .08, WOOD);
}

// Gabled range. Local x runs along the ridge, +z is the long front.
function range({ cx, cz, a, X, Z, F, eave, ridge, base, over = 1.7, ends }) {
  const ca = Math.cos(a), sa = Math.sin(a), at = (x, y, z) => [cx + x * ca + z * sa, y, cz - x * sa + z * ca], p2 = (x, z) => { const v = at(x, 0, z); return [v[0], v[2]]; };
  const c = [p2(-X, Z), p2(X, Z), p2(X, -Z), p2(-X, -Z)], g = c.map((p, i) => edge(p, c[(i + 1) % 4])), k = (ridge - eave) / Z, ye = eave - over * k;
  for (const e of g) { rubble(e, 0, e.l, base, F + .35); }
  // Roof: shingle strips, underside, bargeboards and ridge.
  const n = Math.round((2 * X + 2 * over) / 2.7), w = (2 * X + 2 * over) / n, xo = -X - over;
  for (const s of BOTH) for (let i = 0; i < n; i++) { const p = xo + i * w, q = p + w; for (let j = 0; j < 2; j++) { const z0 = (Z + over) * (1 - j / 2), z1 = (Z + over) * (1 - (j + 1) / 2), h = z => ridge - z * k + .3, lift = .06; const v = [at(p, h(z0) + lift, s * z0), at(q, h(z0) + lift, s * z0), at(q, h(z1), s * z1), at(p, h(z1), s * z1)]; addQuad(b, ...(s > 0 ? v : v.reverse()), jitter(b, ROOF, .1)); } 
    const u = [at(p, ye, s * (Z + over)), at(q, ye, s * (Z + over)), at(q, eave, s * Z), at(p, eave, s * Z)]; addQuad(b, ...(s > 0 ? u.reverse() : u), PALEW); }
  for (const s of BOTH) { const e = s > 0 ? edge(p2(xo, Z + over), p2(-xo, Z + over)) : edge(p2(-xo, -Z - over), p2(xo, -Z - over)); bar(b, e, 0, e.l, ye - .05, ye + .38, -.1, .04, WOOD); }
  for (const s of BOTH) for (const t of BOTH) { const x = s * (X + over), A = at(x, ye, t * (Z + over)), B = at(x, ridge, 0), A1 = [A[0], A[1] + .42, A[2]], B1 = [B[0], B[1] + .42, B[2]], v = [A, B, B1, A1]; addQuad(b, ...(s * t > 0 ? v : v.reverse()), TRIM); const I = at(s * X, eave, t * Z), J = at(s * X, ridge, 0), m = [A, I, J, B]; addQuad(b, ...(s * t > 0 ? m : m.reverse()), PALEW); }
  addStrut(b, at(xo, ridge + .4, 0), at(-xo, ridge + .4, 0), .16, shade(ROOF, .7));
  // Boarded gable triangles with a timber truss.
  for (const [i, s] of [[1, 1], [3, -1]]) { if (!ends.includes(i)) continue; const e = g[i], m = 14, q = e.l / m, H = u => eave + (Z - Math.abs(u - Z)) * k;
    for (let j = 0; j < m; j++) { const u = j * q; addQuad(b, e(u, eave), e(u + q, eave), e(u + q, H(u + q)), e(u, H(u)), jitter(b, PALEW, .13)); }
    const o = over - .08; addStrut(b, e(Z * .45, eave + Z * .45 * k, o), e(Z * 1.55, eave + Z * .45 * k, o), .13, WOOD); addStrut(b, e(Z, eave + Z * .45 * k, o), e(Z, ridge, o), .13, WOOD); for (const v of BOTH) addStrut(b, e(Z, eave + Z * .48 * k, o), e(Z + v * Z * .28, ridge - Z * .28 * k, o), .1, WOOD); }
  return { at, p2, g, k };
}
const wallBand = (g, u0, u1, y0, y1, hex = PLASTER) => panel(b, g, u0, u1, y0, y1, 0, hex);
const boards = (g, u0, u1, y0, y1) => { const n = Math.round((u1 - u0) / 1.7), w = (u1 - u0) / n; for (let i = 0; i < n; i++) panel(b, g, u0 + i * w + .012, u0 + (i + 1) * w - .012, y0, y1, .01, jitter(b, PALEW, .13)); panel(b, g, u0, u1, y0, y1, 0, DARK); };

// Centre range with arcade, balcony floor and dormers.
const F = 1.8, C = range({ cx: -4.5, cz: 2.4, a: 0, X: 30, Z: 13.2, F, eave: 9.7, ridge: 18.4, base: -2.4, ends: [1, 3] });
{ const [f, r, k, l] = C.g, n = 14, w = f.l / n;
  for (let i = 0; i < n; i++) if (i < 5 || i > 8) archBay(f, i * w, (i + 1) * w, F + .02, 4.1, 5.6, .75);
  boards(f, 0, f.l, 5.6, 9.7); balcony(f, 1, 5 * w - .4, 6); balcony(f, 9 * w + .4, f.l - 1, 6);
  for (let i = 0; i < n; i++) if (i < 5 || i > 8) casement(f, (i + .5) * w, 6.35, 8.4, 1.5, { shut: true, d: .03 });
  wallBand(k, 0, k.l, F, 5.6); boards(k, 0, k.l, 5.6, 9.7); for (let i = 0; i < n; i++) { casement(k, (i + .5) * w, 2.9, 4.5, 1.4, { shut: false }); casement(k, (i + .5) * w, 6.6, 8.4, 1.3, { shut: i % 2 === 0, d: .03 }); }
  for (const g of [r, l]) { wallBand(g, 0, g.l, F, 5.6); boards(g, 0, g.l, 5.6, 9.7); for (const u of [3.4, 9, 17.4, 23]) { casement(g, u, 2.9, 4.5, 1.4, { shut: false }); casement(g, u, 6.6, 8.4, 1.3, { d: .03 }); } for (const u of [9, 13.2, 17.4]) casement(g, u, 10.4, 12.1, 1.3, { shut: false, d: .03 }); }
  // North door under a small roof, towards the road.
  bar(b, k, 27.2, 32.8, F, 5, .02, .3, WOOD); for (let i = 0; i < 4; i++) panel(b, k, 27.5 + i * 1.26, 28.68 + i * 1.26, F + .05, 4.2, .31, LITG, GLOW); bar(b, k, 26.4, 33.6, 5, 5.25, 0, 2.6, ROOF); for (const u of [26.9, 33.1]) bar(b, k, u - .14, u + .14, -1.5, 5, 2.1, 2.38, WOOD); bar(b, k, 26, 34, -2.4, F, 0, 2.6, STONE); for (let i = 0; i < 6; i++) bar(b, k, 26.6, 33.4, -2.4, F - (i + 1) * .3, 2.6 + i * .34, 2.94 + i * .34, i % 2 ? 0x8d867a : 0x857e72);
  // Dormers with their own gables and lit panes.
  for (const s of BOTH) for (const x of s > 0 ? [-24, -17.5, 17.5, 24] : [-24, -14.4, -4.8, 4.8, 14.4, 24]) { const z = 9.4, y = 18.4 - z * C.k, hw = 1.7, yt = y + 2.1, yr = yt + 1.5, at = (u, h, d) => C.at(x + u * s, h, s * (z + d)), zi = h => (18.4 + .3 - h) / C.k - z, on = b.rng() < .5;
    addQuad(b, at(-hw, y - .2, 0), at(hw, y - .2, 0), at(hw, yt, 0), at(-hw, yt, 0), PALEW); addTri(b, at(-hw, yt, 0), at(hw, yt, 0), at(0, yr, 0), PALEW);
    for (const v of BOTH) { const q = [at(v * .78 - .68, y + .45, .03), at(v * .78 + .68, y + .45, .03), at(v * .78 + .68, y + 1.95, .03), at(v * .78 - .68, y + 1.95, .03)]; addQuad(b, ...q, on ? LITG : GLASS, on ? GLOW : 0);
      const ch = [at(v * hw, y, 0), at(v * hw, yt, 0), at(v * hw, yt, zi(yt))]; addTri(b, ...(v > 0 ? [ch[0], ch[2], ch[1]] : ch), WOOD);
      const e = v * (hw + .45), ey = yt - .4, ro = [at(e, ey, .6), at(0, yr + .1, .6), at(0, yr + .1, zi(yr + .1)), at(e, ey, zi(ey))]; addQuad(b, ...(v > 0 ? ro : ro.slice().reverse()), jitter(b, ROOF, .06)); addQuad(b, ...(v > 0 ? ro.slice().reverse() : ro).map(p => [p[0], p[1] - .14, p[2]]), PALEW);
      const bg = [at(e, ey - .16, .62), at(0, yr - .06, .62), at(0, yr + .14, .62), at(e, ey + .04, .62)]; addQuad(b, ...(v > 0 ? bg : bg.reverse()), TRIM); } } }

// Central cross gable: hall doors, name, clock.
{ const Zf = 18.2, H = 8.6, xc = -4.5, e = edge([xc - H, Zf], [xc + H, Zf]), eave = 10.6, k = .92, ridge = eave + H * k, o = 1.6;
  const L = edge([xc - H, 14], [xc - H, Zf]), R = edge([xc + H, Zf], [xc + H, 14]); for (const g of [L, R]) { rubble(g, 0, g.l, -2.4, F + .35); wallBand(g, 0, g.l, F, 5.6); boards(g, 0, g.l, 5.6, eave + .3); }
  rubble(e, 0, 2 * H, -2.4, F + .02); for (let i = 0; i < 4; i++) archBay(e, i * 4.3, (i + 1) * 4.3, F + .02, 4.1, 5.6, 1);
  for (const i of [1, 2]) bar(b, e, i * 4.3 + 2.15 + .1, i * 4.3 + 2.15 + .16, F + .9, F + 1.7, -.2, -.1, 0xb0a99a);
  panel(b, e, 0, 2 * H, 5.6, 7.7, 0, PLASTER); bar(b, e, .5, 2 * H - .5, 5.78, 7.5, .01, .16, WOOD); signText(b, e, '만선하우스', H, 5.98, 1.3, { d: .18, hex: 0xe2d7b8, bucket: GLOW, w: .13, gap: .4 });
  const m = 14, q = 2 * H / m, top = u => eave + (H - Math.abs(u - H)) * k; panel(b, e, 0, 2 * H, 7.7, eave, 0, PLASTER); for (let j = 0; j < m; j++) addQuad(b, e(j * q, eave), e(j * q + q, eave), e(j * q + q, top(j * q + q)), e(j * q, top(j * q)), jitter(b, PALEW, .13));
  for (const u of [2.5, 6.2, 11, 14.7]) casement(e, u, 8.2, 10, 1.4, { lit: .6 }); balcony(e, 4.2, 13, 11.3, 1.1); for (const u of [6.4, 10.8]) casement(e, u, 11.6, 13.4, 1.3, { shut: false, lit: .7 });
  // Clock face.
  { const cy = 15.4, r = 1.05, N = 16, P = (i, s, d) => { const t = i / N * 2 * Math.PI; return e(H + Math.cos(t) * s, cy + Math.sin(t) * s, d); }; for (let i = 0; i < N; i++) { addTri(b, e(H, cy, .14), P(i, r, .14), P(i + 1, r, .14), 0xd6cfbc, GLOW); addQuad(b, P(i, r, .18), P(i, r + .2, .18), P(i + 1, r + .2, .18), P(i + 1, r, .18), DARK); addQuad(b, P(i, r + .2, .18), P(i, r + .2, 0), P(i + 1, r + .2, 0), P(i + 1, r + .2, .18), WOOD); }
    for (let i = 0; i < 12; i++) { const t = i / 12 * 2 * Math.PI; addStrut(b, e(H + Math.cos(t) * .82, cy + Math.sin(t) * .82, .16), e(H + Math.cos(t) * .96, cy + Math.sin(t) * .96, .16), .025, DARK); } addStrut(b, e(H, cy, .18), e(H - .38, cy + .36, .18), .04, DARK); addStrut(b, e(H, cy, .18), e(H + .42, cy + .66, .18), .03, DARK); }
  // Roof running back into the main ridge.
  const x = v => xc + v * (H + o), ey = eave - o * k, z0 = Zf + 1.5, zin = y => 2.4 + (18.7 - y) / C.k;
  for (const v of BOTH) { const n = 8; for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, X0 = xc + v * (H + o) * (1 - t0), X1 = xc + v * (H + o) * (1 - t1), y0 = ey + (ridge - ey) * t0 + .3, y1 = ey + (ridge - ey) * t1 + .3, r = [[X0, y0, z0], [X1, y1, z0], [X1, y1, Math.max(2.4, zin(y1))], [X0, y0, Math.max(2.4, zin(y0))]]; addQuad(b, ...(v > 0 ? r : r.slice().reverse()), jitter(b, ROOF, .1)); addQuad(b, ...(v > 0 ? r.slice().reverse() : r).map(p => [p[0], p[1] - .3, p[2]]), PALEW); }
    const bg = [[x(v), ey - .05, z0 + .02], [xc, ridge - .05, z0 + .02], [xc, ridge + .4, z0 + .02], [x(v), ey + .4, z0 + .02]]; addQuad(b, ...(v > 0 ? bg : bg.reverse()), TRIM); const fs = [[x(v), ey - .05, z0], [x(v), ey - .05, 14], [x(v), ey + .36, 14], [x(v), ey + .36, z0]]; addQuad(b, ...(v > 0 ? fs : fs.reverse()), WOOD); }
  addStrut(b, [xc, ridge + .36, z0], [xc, ridge + .36, 3], .15, shade(ROOF, .7)); for (const v of BOTH) addStrut(b, [xc + v * 3.6, ridge - 3.6 * k - .1, z0 - .1], [xc, ridge - 3.6 * k - .1, z0 - .1], .12, WOOD); addStrut(b, [xc, ridge - 3.6 * k, z0 - .1], [xc, ridge, z0 - .1], .12, WOOD); }

// Splayed wings: broad chalet gables turned to the south-west and south-east.
function wing(o, end, F, y1, y2) { const W = range(o), n = Math.round(2 * o.X / 5), eave = o.eave;
  W.g.forEach((g, i) => { const long = i % 2 === 0, m = long ? n : 6, w = g.l / m, front = i === end; if (!front) wallBand(g, 0, g.l, F, y1); boards(g, 0, g.l, y1, eave);
    if (front) { for (let j = 0; j < m; j++) archBay(g, j * w, (j + 1) * w, F + .02, F + 2.2, y1, .8); balcony(g, .5, g.l - .5, y1 + .35); balcony(g, g.l * .2, g.l * .8, eave + .4); for (let j = 0; j < m; j++) casement(g, (j + .5) * w, y1 + .7, y1 + 2.6, 1.5, { d: .03, lit: .5 }); for (const v of [-1.5, 0, 1.5]) casement(g, g.l / 2 + v * 2.1, eave + .7, eave + 2.5, 1.35, { shut: false, d: .03, lit: .5 }); casement(g, g.l / 2, eave + 4.6, eave + 5.9, 1.1, { shut: false, d: .03 }); }
    else for (let j = 0; j < m; j++) { const c = (j + .5) * w; casement(g, c, F + 1, F + 2.6, 1.3, { shut: false }); casement(g, c, y1 + .8, y1 + 2.5, 1.3, { shut: j % 2 === 0, d: .03 }); if (!long && (j === 2 || j === 3)) casement(g, c, eave + .9, eave + 2.6, 1.3, { shut: false, d: .03 }); } }); return W; }
wing({ cx: -48.2, cz: -5.6, a: Math.PI / 4, X: 14, Z: 11, F: 4.4, eave: 11.7, ridge: 18.6, base: -.6, ends: [1, 3] }, 3, 4.4, 8.1);
wing({ cx: 46.8, cz: -1.6, a: -.816, X: 16, Z: 13, F: 1.8, eave: 9.7, ridge: 17.8, base: -4, ends: [1, 3] }, 1, 1.8, 5.6);

// Ski terrace: boarded deck, steps, rails, racks with skis, tables and lamps.
const TZ = 27.4, TX0 = -26.6, TX1 = 24, DY = F - .04; addBox(b, TX0, TX1, -2.4, DY - .04, 15.5, TZ, 0x6f675c); for (let i = 0, n = 16, w = (TZ - 15.6) / n; i < n; i++) for (const [p, q] of [[TX0, -14], [-14, 5], [5, TX1]]) addQuad(b, [p, DY, 15.6 + (i + 1) * w - .03], [q, DY, 15.6 + (i + 1) * w - .03], [q, DY, 15.6 + i * w], [p, DY, 15.6 + i * w], jitter(b, PALEW, .16));
for (let i = 0; i < 7; i++) slab(-13, 4, -2.4, DY - (i + 1) * .16, TZ + i * .36, TZ + (i + 1) * .36, i % 2 ? 0x8d867a : 0x857e72);
handrail(b, [[-13.2, DY, TZ - .1], [TX0 + .1, DY, TZ - .1], [TX0 + .1, DY, 16.5]], { step: 2.4, rails: 2, r: .035, hex: WOOD }); handrail(b, [[4.2, DY, TZ - .1], [TX1 - .1, DY, TZ - .1], [TX1 - .1, DY, 16.5]], { step: 2.4, rails: 2, r: .035, hex: WOOD });
const SKI = [0x8d3a32, 0x2f5674, 0xb8a13f, 0x3d6a55, 0xb9b6ac, 0x5a4470];
for (const x of [-21.5, -16, 11, 18]) { addStrut(b, [x - 1.8, DY + 1.1, 25.6], [x + 1.8, DY + 1.1, 25.6], .06, DARK); for (const s of BOTH) { addStrut(b, [x + s * 1.8, DY, 25.2], [x + s * 1.8, DY + 1.1, 25.6], .05, DARK); addStrut(b, [x + s * 1.8, DY, 26], [x + s * 1.8, DY + 1.1, 25.6], .05, DARK); } for (let i = 0; i < 5; i++) addQuad(b, [x - 1.6 + i * .5, DY + .03, 26.05], [x - 1.48 + i * .5, DY + .03, 26.05], [x - 1.48 + i * .5, DY + 1.72, 25.42], [x - 1.6 + i * .5, DY + 1.72, 25.42], SKI[(i * 5 + x + 40) % 6]); for (let i = 0; i < 5; i++) addQuad(b, [x - 1.48 + i * .5, DY + .03, 26], [x - 1.6 + i * .5, DY + .03, 26], [x - 1.6 + i * .5, DY + 1.72, 25.37], [x - 1.48 + i * .5, DY + 1.72, 25.37], 0x4a4a4a); }
for (const x of [-24, -19, 9, 15.5]) { slab(x - .95, x + .95, DY + .7, DY + .78, 20.6, 21.5, PALEW); for (const s of BOTH) { slab(x - .95, x + .95, DY + .4, DY + .46, 21.05 + s * .8 - .16, 21.05 + s * .8 + .16, PALEW); addStrut(b, [x + s * .7, DY + .7, 21.05], [x + s * .7, DY, 20.4], .05, DARK); addStrut(b, [x + s * .7, DY + .7, 21.05], [x + s * .7, DY, 21.7], .05, DARK); } }
for (const x of [-26, -14, 5, 23]) { addStrut(b, [x, DY, 27], [x, DY + 3.6, 27], .07, DARK); slab(x - .2, x + .2, DY + 3.6, DY + 4.1, 26.8, 27.2, 0xd8c79c, GLOW); slab(x - .3, x + .3, DY + 4.1, DY + 4.2, 26.7, 27.3, DARK); }
await finishModel(b, id, { quantum: .004, fine: 1 });
