// Yongdam Dam Water Culture Centre, 747 Anyong-ro, Jinan, on the shoulder above the
// dam. The plan is the mapped 626 m2 outline: a 35.7 x 15.5 m bar with an entrance
// pavilion on the road side. The ground floor holds gardens and a film room, the
// upper floor a book cafe, lounge and observation deck, with a sculpture park
// outside. Roof, cladding, water-wave fins, openings and sculptures are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, paving, shade, startModel } from './lib/honam-kit.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2001), id = 'dam-yongdam';
const F = 2.5, F2 = 6.7, X0 = -17.8, X1 = 17.9, Z0 = -7.7, Z1 = 7.8, DX = -8.6;   // floors, plan, inner end of the deck
const STONE = 0x8d877b, WHITE = 0xc3c5c1, DARK = 0x39424a, GLASS = 0x42626f, LITG = 0x78919a, TEAL = 0x3f7486, STEEL = 0x8c9498, WOOD = 0x86664a, METAL = 0x7f8d94;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / l, uz = (q[1] - p[1]) / l; return Object.assign((u, y, d = 0) => [p[0] + ux * u - uz * d, y, p[1] + uz * u + ux * d], { l }); };
const ring = p => p.map((v, i) => edge(v, p[(i + 1) % p.length]));
function cover(p, y, hex, down) { for (const t0 of ShapeUtils.triangulateShape(p.map(q => new Vector2(...q)), [])) { const t = t0.map(m => [p[m][0], y, p[m][1]]), n = (t[1][2] - t[0][2]) * (t[2][0] - t[0][0]) - (t[1][0] - t[0][0]) * (t[2][2] - t[0][2]); addTri(b, ...((n > 0) !== !!down ? t : t.reverse()), hex); } }
function clad(g, u0, u1, y0, y1, hex, { w = 1.5, h = .75, d = 0, vary = .06 } = {}) { panel(b, g, u0, u1, y0, y1, d, shade(hex, .55)); const nx = Math.max(1, Math.round((u1 - u0) / w)), ny = Math.max(1, Math.round((y1 - y0) / h)), a = (u1 - u0) / nx, c = (y1 - y0) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) panel(b, g, u0 + i * a + .012, u0 + (i + 1) * a - .012, y0 + j * c + .012, y0 + (j + 1) * c - .012, d + .012, jitter(b, hex, vary)); }
const roofY = x => { const t = (X1 + 1 - x) / (X1 - X0 + 4); return F + 8.2 + 2.9 * t * t; };
const glaze = (g, u0, u1, y0, y1, cols, rows, lit = .45, d = .03) => { curtainWall(b, g, u0, u1, y0, y1, { cols, rows, glass: GLASS, frame: DARK, lit, d, bar: .06, depth: .12 }); bar(b, g, u0 - .08, u1 + .08, y0 - .12, y0 - .02, .02, .2, WHITE); };

// Ground floor in split stone on a base that follows the slope.
const [f, r, k, l] = ring([[X0, Z1], [X1, Z1], [X1, Z0], [X0, Z0]]);
addBox(b, X0 + .2, X1 - .2, 0, F2 - .2, Z0 + .2, Z1 - .2, DARK);
for (const g of [f, r, k, l]) { clad(g, 0, g.l, -1, F, shade(STONE, .8), { w: 2.2, h: .9, d: .08, vary: .1 }); clad(g, 0, g.l, F, F2 - .4, STONE, { w: 1.15, h: .53, vary: .13 }); bar(b, g, -.12, g.l + .12, F2 - .42, F2 + .06, -.1, .24, WHITE); }
glaze(f, 1.6, 11.8, F + .7, F + 3.2, 9, 1, .6); for (const u of [22.6, 29.2]) glaze(f, u, u + 4.6, F + 1.3, F + 3.2, 4, 1, .5);
glaze(l, 1.8, 13.6, F + .7, F + 3.2, 9, 1, .5); for (const u of [3, 10.4, 17.8, 25.2]) glaze(k, u, u + 5, F + .9, F + 3.1, 5, 1, .45); glaze(r, 2, 6.4, F + 1.3, F + 3.1, 4, 1, .4);
bar(b, r, 10.4, 12.2, F, F + 2.5, .02, .12, DARK); for (const s of [0, 1]) panel(b, r, 10.5 + s * .82, 11.28 + s * .82, F + .04, F + 2.4, .13, 0x6e777b); slab(X1, X1 + 1.5, F + 2.7, F + 2.86, -4.9, -2.3, WHITE);

// Upper floor: glass behind vertical fins whose lengths draw a wave.
const top = x => roofY(x) - .3, wallTop = (g, x0, s, u0, u1, y0, n, hexOf) => { const w = (u1 - u0) / n; for (let i = 0; i < n; i++) { const u = u0 + i * w, v = u + w, a = top(x0 + s * u), c = top(x0 + s * v), [hex, kb] = hexOf(i); addQuad(b, g(u, y0, 0), g(v, y0, 0), g(v, c, 0), g(u, a, 0), hex, kb); } };
for (const [g, x0, s, u0, u1, ph] of [[f, X0, 1, DX - X0, f.l, 0], [k, X1, -1, 0, X1 - DX, 2.1]]) { const n = 22, w = (u1 - u0) / n;
  wallTop(g, x0, s, u0, u1, F2 + .06, n, () => b.rng() < .42 ? [shade(LITG, .85 + b.rng() * .3), GLOW] : [jitter(b, GLASS, .2), 0]);
  for (const y of [F2 + .12, F2 + 1.1, F2 + 2.9]) bar(b, g, u0, u1, y - .04, y + .04, 0, .1, DARK);
  for (let i = 0; i <= n * 2; i++) { const u = u0 + i * w / 2, t = i / (n * 2), y1 = top(x0 + s * u), m = F2 + 1.75 + Math.sin(t * Math.PI * 3.2 + ph) * .95, c = i % 2 ? TEAL : 0x6d95a0; if (i % 2 === 0) bar(b, g, u - .035, u + .035, F2 + .06, y1, 0, .1, DARK); bar(b, g, u - .05, u + .05, m, y1, .12, .46, shade(c, .8 + .4 * t)); }
  bar(b, g, u0 - .1, u1 + .1, F2 - .02, F2 + .12, .1, .5, WHITE); }
{ const u1 = r.l; panel(b, r, 0, u1, F2 + .06, top(X1), 0, WHITE); clad(r, 0, u1, F2 + .06, top(X1), WHITE, { w: 2.2, h: 1.1 }); glaze(r, 5, 10.5, F2 + 1, F2 + 2.9, 5, 1, .4); }
// Glazed inner wall of the lounge on the observation deck.
{ const g = edge([DX, Z0], [DX, Z1]), n = 10, w = g.l / n; for (let i = 0; i < n; i++) { const on = b.rng() < .55; panel(b, g, i * w, (i + 1) * w, F2, top(DX), 0, on ? LITG : jitter(b, GLASS, .15), on ? GLOW : 0); bar(b, g, i * w - .035, i * w + .035, F2, top(DX), 0, .12, DARK); } for (const y of [F2 + .05, F2 + 2.5]) bar(b, g, 0, g.l, y - .05, y + .05, 0, .12, DARK); bar(b, g, 6.6, 6.72, F2, F2 + 2.5, .1, .16, STEEL); bar(b, g, 8.78, 8.9, F2, F2 + 2.5, .1, .16, STEEL); }
for (let i = 0, n = 26, w = (DX - X0) / n; i < n; i++) addQuad(b, [X0 + i * w, F2 + .08, Z1], [X0 + (i + 1) * w - .03, F2 + .08, Z1], [X0 + (i + 1) * w - .03, F2 + .08, Z0], [X0 + i * w, F2 + .08, Z0], jitter(b, WOOD, .15));
for (const [p, q] of [[[DX, Z1], [X0, Z1]], [[X0, Z1], [X0, Z0]], [[X0, Z0], [DX, Z0]]]) { handrail(b, [[p[0], F2 + .08, p[1]], [q[0], F2 + .08, q[1]]], { step: 1.6, rails: 2, r: .03, h: 1.15, hex: STEEL }); }
for (const [x, z] of [[X0 + .7, Z1 - .8], [X0 + .7, Z0 + .8], [-13, Z1 - .8], [-13, Z0 + .8]]) addPolyFrustum(b, { cx: x, cz: z, y0: F2, y1: roofY(x) - .28, r0: .17, r1: .13, sides: 10, hex: WHITE, capTop: false });
for (const z of [-3.6, 0, 3.6]) { addPolyFrustum(b, { cx: X0 + 1, cz: z, y0: F2 + .08, y1: F2 + 1.2, r0: .15, r1: .07, sides: 8, hex: STEEL }); addStrut(b, [X0 + 1.3, F2 + 1.3, z], [X0 + .6, F2 + 1.4, z], .12, TEAL); }
for (const z of [-4.6, 2.6]) { slab(-13.1, -12.5, F2 + .48, F2 + .58, z - 1, z + 1, WOOD); for (const s of BOTH) addBox(b, -13, -12.6, F2 + .08, F2 + .48, z + s * .75 - .06, z + s * .75 + .06, DARK); }

// One thin roof that sweeps up over the deck towards the reservoir.
{ const N = 20, xa = X0 - 3, xb = X1 + 1, za = Z0 - 1.5, ze = Z1 + 1.7, w = (xb - xa) / N; for (let i = 0; i < N; i++) { const p = xa + i * w, q = p + w, yp = roofY(p), yq = roofY(q); addQuad(b, [p, yp, ze], [q, yq, ze], [q, yq, za], [p, yp, za], jitter(b, METAL, .05)); addQuad(b, [p, yp - .3, za], [q, yq - .3, za], [q, yq - .3, ze], [p, yp - .3, ze], jitter(b, p < DX ? 0x99785a : 0xa9a79f, .05)); addQuad(b, [p, yp - .3, ze], [q, yq - .3, ze], [q, yq + .06, ze], [p, yp + .06, ze], WHITE); addQuad(b, [q, yq - .3, za], [p, yp - .3, za], [p, yp + .06, za], [q, yq + .06, za], WHITE); addStrut(b, [p, yp + .02, za], [p, yp + .02, ze], .035, shade(METAL, .75)); }
  addQuad(b, [xa, roofY(xa) - .3, za], [xa, roofY(xa) - .3, ze], [xa, roofY(xa) + .06, ze], [xa, roofY(xa) + .06, za], WHITE); addQuad(b, [xb, roofY(xb) - .3, ze], [xb, roofY(xb) - .3, za], [xb, roofY(xb) + .06, za], [xb, roofY(xb) + .06, ze], WHITE);
  for (let i = 0; i < 4; i++) slab(-16 + i * 2, -15.7 + i * 2, roofY(-16 + i * 2) - .36, roofY(-16 + i * 2) - .28, -.15, .15, 0xffe9c6, GLOW); slab(6, 9, roofY(9) - .1, roofY(9) + .9, -3, 0, 0x9fa4a3); }

// Entrance pavilion on the mapped bay: glass, white frame and the name.
{ const A = -4.7, B = 2.6, ZE = 17.6, T = F + 4.3, [g, e, , w] = ring([[A, ZE], [B, ZE], [B, Z1], [A, Z1]]); addBox(b, A + .1, B - .1, 0, F, Z1, ZE - .1, 0x8b867b);
  for (const h of [g, e, w]) { clad(h, 0, h.l, -1, F, shade(STONE, .8), { w: 2.2, h: .9, d: .06, vary: .1 }); curtainWall(b, h, .2, h.l - .2, F + .03, T - .9, { cols: h === g ? 6 : 7, rows: 2, glass: GLASS, frame: DARK, lit: .65, d: -.05, bar: .06, depth: .12 }); for (const u of [0, h.l - .25]) bar(b, h, u, u + .25, F, T - .9, -.1, .08, WHITE); }
  slab(A - .7, B + .7, T - .9, T, Z1, ZE + 2.3, WHITE); for (const s of BOTH) addPolyFrustum(b, { cx: (A + B) / 2 + s * 3.8, cz: ZE + 1.8, y0: F - .3, y1: T - .9, r0: .14, r1: .14, sides: 10, hex: STEEL, capTop: false }); for (const x of [-3, -1.05, .9]) slab(x - .2, x + .2, T - .95, T - .9, ZE + .8, ZE + 1.2, 0xffe9c6, GLOW);
  const s = edge([A - .7, ZE + 2.3], [B + .7, ZE + 2.3]); panel(b, s, .15, s.l - .15, T - .84, T - .06, .015, 0x2c5868); signText(b, s, '용담댐 물문화관', s.l / 2, T - .72, .58, { d: .03, hex: 0xe6e8e2, bucket: GLOW, gap: .22 });
  bar(b, g, 2.3, 5, F, F + 2.7, -.05, .16, DARK); for (const q of BOTH) { panel(b, g, 3.65 + (q < 0 ? -1.22 : .04), 3.65 + (q < 0 ? -.04 : 1.22), F + .06, F + 2.58, .17, LITG, GLOW); bar(b, g, 3.65 + q * .18 - .025, 3.65 + q * .18 + .025, F + .9, F + 1.6, .17, .25, 0xb9bcb8); }
  paving(b, A - .6, B + .6, ZE + .06, ZE + 4.6, F + .02, { size: 1, hex: 0x938e84 }); addBox(b, A - .6, B + .6, 0, F - .01, ZE, ZE + 4.6, 0x7f796f); }

// Garden with abstract steel and stone pieces, hedges and benches. Ground rises to the east.
const GX = [-26, -18, -9, 0, 9, 18, 26], GZ = [8, 14, 20, 26], GH = [[-1.1, -.7, -.1, .7, 1.4, 1.7, 1.6], [-1.4, -.9, 0, .9, 1.9, 2.3, 2], [-1.5, -.8, .1, 1, 1.9, 2.4, 2.2], [-1.7, -.8, .2, .9, 1.9, 2.6, 2.3]];
const ground = (x, z) => { const h = (a, v) => { let i = 0; while (i < a.length - 2 && v > a[i + 1]) i++; return [i, Math.min(1, Math.max(0, (v - a[i]) / (a[i + 1] - a[i])))]; }, [i, u] = h(GX, x), [j, t] = h(GZ, z), m = q => q[i] + (q[i + 1] - q[i]) * u; return 1.5 + m(GH[j]) + (m(GH[j + 1]) - m(GH[j])) * t; };
const plinth = (x, z, s) => { const y = ground(x, z); addBox(b, x - s, x + s, y - .8, y + .4, z - s, z + s, 0x8f8a80); return y + .4; };
{ let y = plinth(-9, 14.5, .8); for (let i = 0; i < 18; i++) { const a = i / 18 * 2 * Math.PI, c = (i + 1) / 18 * 2 * Math.PI, p = t => [-9 + Math.cos(t) * 1.15, y + 1.25 + Math.sin(t) * 1.15, 14.5 + Math.sin(t) * .3]; addStrut(b, p(a), p(c), .1 + .05 * Math.sin(a / 2), 0x9a6a45); } addPolyFrustum(b, { cx: -9, cz: 14.5, y0: y, y1: y + .3, r0: .3, r1: .2, sides: 8, hex: DARK });
  y = plinth(-14.5, 12.5, .7); for (let i = 0; i < 5; i++) addPolyFrustum(b, { cx: -14.5 + Math.sin(i * 1.7) * .16, cz: 12.5, y0: y + i * .52, y1: y + .5 + i * .52, r0: .5 - i * .07, r1: .44 - i * .07, sides: 7, hex: jitter(b, 0x8b8378, .12), capBot: true });
  y = plinth(8, 14, .8); for (let i = 0; i < 9; i++) { const t = i / 8, a = t * 2.4; addStrut(b, [8 - .5 + t, y, 14], [8 + Math.cos(a) * .9, y + 1.4 + Math.sin(a) * 1.3, 14 + .5 * (t - .5)], .05, i % 2 ? TEAL : STEEL); }
  y = plinth(13.5, 16, .75); for (const s of BOTH) { addStrut(b, [13.5 + s * .5, y, 16], [13.5 - s * .12, y + 2.5, 16 + s * .25], .13, 0x8a4a34); } addPolyFrustum(b, { cx: 13.5, cz: 16, y0: y + 2.4, y1: y + 2.62, r0: .7, r1: .7, sides: 14, hex: 0x8a4a34, capBot: true });
  y = plinth(17, 12, .6); for (let i = 0; i < 3; i++) addBox(b, 17 - .4 + i * .12, 17 + .4 - i * .12, y + i * .62, y + .6 + i * .62, 12 - .3 + (i % 2) * .15, 12 + .3 - (i % 2) * .1, jitter(b, 0x6f7a80, .12)); }
for (let i = 0; i < 9; i++) { const x = i < 4 ? -16 + i * 2.7 : 4.3 + (i - 4) * 2.9, z = 9.3; addBlob(b, { x, y: ground(x, z) + .28, z, rx: 1.05, ry: .62, rz: .6, hex: i % 3 ? 0x4a5638 : 0x6a5a3c, seed: 40 + i, sub: 1 }); }
for (const x of [6, 11]) { const y = ground(x, 19); slab(x - .95, x + .95, y + .4, y + .5, 18.8, 19.25, WOOD); for (const s of BOTH) addBox(b, x + s * .65 - .07, x + s * .65 + .07, y - .5, y + .4, 18.85, 19.2, DARK); }
await finishModel(b, id, { fine: .8 });
