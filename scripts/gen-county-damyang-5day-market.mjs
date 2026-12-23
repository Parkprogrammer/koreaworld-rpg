// Damyang Market ("Rooftop Garden Damyang Market"), Damyang-eup: the three storey market rebuilt from 2021.
// Published: 6,213 sq m on three floors, 50 shops below, food court on the second floor, garden on the roof.
// The bent plan is the mapped outline. Facades, louvres, stair, storey heights and garden are estimates. Real ground is y = 1.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(2722, [.74, .6, .4]), id = 'county-damyang-5day-market', G = 1, F2 = G + 4.9, RF = G + 9.3, PT = RF + 1.1;
const plan = [[37.4, -9.5], [34.6, -4.6], [-.5, -16.4], [-43.8, -16.1], [-47.1, -15], [-55.7, -3.2], [-30, 6.8], [-11.9, 4.4], [-4.4, 9.2], [3.2, 18.7], [14.4, 23.1], [29.7, 20.4], [38.6, 13.5], [49.5, -3.7]];
const bamboo = 0xa98d57, pale = 0xcdc7b8, stone = 0x8d877c, dark = 0x3c4140, cream = 0xf1e9d4;
// Wall frame of one edge, u from its left end as seen from outside.
const edge = (pl, i) => { const [x0, z0] = pl[i], [x1, z1] = pl[(i + 1) % pl.length], l = Math.hypot(x1 - x0, z1 - z0), a = (x1 - x0) / l, c = (z1 - z0) / l, f = (u, y, d = 0) => [x0 + a * u - c * d, y, z0 + c * u + a * d]; f.l = l; f.n = [-c, a]; return f; };
const inset = (pl, k) => pl.map((p, i) => { const e = edge(pl, (i + pl.length - 1) % pl.length).n, f = edge(pl, i).n, q = 1 + e[0] * f[0] + e[1] * f[1]; return [p[0] - (e[0] + f[0]) * k / q, p[1] - (e[1] + f[1]) * k / q]; });
const cap = (pl, y, hex, up = true) => { const v = pl.map(p => new Vector2(...p)); for (const t of ShapeUtils.triangulateShape(v, [])) { const q = t.map(i => [pl[i][0], y, pl[i][1]]), n = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]); addTri(b, ...((n > 0) === up ? q : q.reverse()), hex); } };
const walls = (pl, y0, y1, hex, d = 0) => pl.forEach((_, i) => { const f = edge(pl, i); panel(b, f, 0, f.l, y0, y1, d, hex); });
const box = (g, u, y, w, h, d0, d1, hex, k) => bar(b, g, u - w / 2, u + w / 2, y, y + h, d0, d1, hex, k);
const text = (g, s, u, y, size, o) => signText(b, g, s, u, y, size, { gap: .2, hex: cream, ...o });
const both = (q, hex) => { addQuad(b, ...q, hex); addQuad(b, ...q.slice().reverse(), hex); };

const shop = inset(plan, 2.2), up = inset(plan, .35), n = plan.length, front = i => i >= 5 && i <= 12;
walls(plan, 0, G + .12, stone); cap(plan, G + .12, 0x9a9488); walls(shop, G, F2 - .5, 0x6b6458);
cap(plan, F2 - .55, 0xb9ae98, false); walls(plan, F2 - .55, F2 + .1, pale); walls(up, F2, RF, 0x4a4f4d); cap(plan, RF - .45, 0xb9b3a4, false); walls(plan, RF - .45, RF, pale); const lenOf = i => edge(plan, i).l - (i === 6 ? 2 : 0); // a gap in the parapet where the stair arrives
plan.forEach((_, i) => panel(b, edge(plan, i), 0, lenOf(i), RF, PT, 0, pale));
const inner = inset(plan, .3); inner.forEach((_, i) => { const f = edge(inner, i), g = edge(plan, i); const k = i === 6 ? f.l - 2 : f.l; addQuad(b, f(k, RF, 0), f(0, RF, 0), f(0, PT, 0), f(k, PT, 0), shade(pale, .85)); addQuad(b, g(0, PT, 0), g(lenOf(i), PT, 0), f(k, PT, 0), f(0, PT, 0), 0xb5ad9b); });
cap(inner, RF + .02, 0x9b8a6c);

// Ground floor: shops behind a colonnade, signs over each opening.
const trades = ['채소', '떡', '과일', '국수', '죽세공', '딸기', '건어물', '정육', '반찬', '쌀', '참기름', '생선', '꽃', '옷', '한과', '그릇'], hues = [0x4e6846, 0x7a4a37, 0x3f5f62, 0x87683a, 0x5d5346], goods = [0x71854f, 0x9a4231, 0xbb7a34, 0xc9c0a2, 0x8c6d48];
let s = 0;
shop.forEach((_, i) => { const g = edge(shop, i), m = Math.max(1, Math.round(g.l / 5.1)), w = g.l / m; if (g.l < 3) return;
  for (let j = 0; j < m; j++) { const u = (j + .5) * w, y = G + .12, t = y + 2.7, k = s++, rich = front(i), name = trades[k * 5 % 16];
    box(g, j * w, y, .3, F2 - .55 - y, 0, .14, 0x9c9180); panel(b, g, j * w + .2, (j + 1) * w - .2, t + .15, t + 1, .1, hues[k % 5]); if (rich || k % 2) text(g, name, u, t + .33, .52, { d: .115, bucket: GLOW, gap: .4 });
    if (k % 5 === 3) { panel(b, g, u - w / 2 + .15, u + w / 2 - .15, y, t, .03, 0x8c918d); for (let q = 1; q < 5; q++) panel(b, g, u - w / 2 + .15, u + w / 2 - .15, y + q * .54, y + q * .54 + .04, .045, 0x6d7471); continue; }
    if (k % 2) { for (let q = 0; q < 4; q++) { const a = u - w / 2 + .15 + q * (w - .3) / 4, on = q === k % 3; panel(b, g, a, a + (w - .3) / 4, y, t, .03, on ? 0xb59d6b : jitter(b, 0x536a6c, .14), on ? GLOW : 0); panel(b, g, a - .035, a + .035, y, t, .05, dark); } panel(b, g, u - w / 2 + .15, u + w / 2 - .15, y, y + .4, .06, 0x5b4c3b); }
    else { panel(b, g, u - w / 2 + .15, u + w / 2 - .15, y + .9, t, .03, 0xa28b60, GLOW); for (let q = 0; q < 2; q++) panel(b, g, u - w / 2 + .15, u + w / 2 - .15, y + 1.3 + q * .55, y + 1.36 + q * .55, .06, 0x6c5a44); for (let q = 0; q < 6; q++) panel(b, g, u - w * .42 + q * w * .14, u - w * .42 + q * w * .14 + .42, y + 1.36 + (q % 2) * .55, y + 1.68 + (q % 2) * .55, .08, jitter(b, goods[(q + k) % 5], .15)); }
    if (rich && k % 4 !== 1) for (let q = 0; q < 3; q++) { const a = u + (q - 1) * 1.2, c = goods[(q * 2 + k) % 5]; box(g, a, y, 1.1, .55, .25, 1.05, 0x79664f); for (const e of BOTH) for (const r of [.45, .82]) { const p = g(a + e * .27, 0, r); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: y + .53, y1: y + .82, r0: .27, r1: 0, sides: 4, hex: jitter(b, c, .15) }); } }
  } });
// Colonnade under the upper floor.
plan.forEach((_, i) => { const g = edge(plan, i), m = Math.max(1, Math.round(g.l / 7)); for (let j = 0; j < m; j++) { const p = g((j + (i === 6 ? .5 : .5)) * g.l / m, 0, -.55); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: G + .1, y1: F2 - .5, r0: .26, r1: .26, sides: 6, hex: 0xa59e90, capTop: false }); } });

// Upper floor: ribbon glazing behind upright bamboo coloured louvres that open out at the food court.
up.forEach((_, i) => { const g = edge(up, i), y0 = F2 + .9, y1 = RF - .6, m = Math.max(1, Math.round(g.l / 2.6)), w = g.l / m; if (g.l < 3) return;
  for (let j = 0; j < m; j++) { const on = (j * 5 + i * 3) % 7 < 2; panel(b, g, j * w + .04, (j + 1) * w - .04, y0, y1, .03, on ? 0xb09a6e : jitter(b, 0x4d656b, .16), on ? GLOW : 0); }
  panel(b, g, 0, g.l, F2 + .1, y0, .02, 0xaaa08a);
  const e = edge(plan, i), c = Math.round(e.l / (front(i) ? .9 : 1.7)); for (let j = 0; j < c; j++) { const u = (j + .5) * e.l / c, open = front(i) && Math.floor(j / 7) % 3 === 1; if (open && j % 7 > 0) continue; const y0 = F2 + .1, y1 = RF - .45, c1 = jitter(b, bamboo, .12), p = u - .08, q = u + .08; panel(b, e, p, q, y0, y1, .02, c1); addQuad(b, e(p, y0, -.3), e(p, y0, .02), e(p, y1, .02), e(p, y1, -.3), c1); addQuad(b, e(q, y0, .02), e(q, y0, -.3), e(q, y1, -.3), e(q, y1, .02), c1); } });

// Outside stair from the yard to the food court and on to the roof garden.
{ const g = edge(plan, 6), t0 = .1, run = 7.3, st = (u0, y0, y1, c) => { const m = 12; for (let i = 0; i < m; i++) { const u = u0 + i * run / m, y = y0 + (i + 1) * (y1 - y0) / m; bar(b, g, u, u + run / m, i ? y - (y1 - y0) / m - .22 : y0 - .1, y, .1, 2.5, i % 2 ? 0x9f988a : 0xaaa394); } for (const d of [.12, 2.48]) { const p = g(u0, y0 + .9, d), q = g(u0 + run, y1 + 1, d), r = g(u0, y0 - .2, d), v = g(u0 + run, y1 - .25, d); both([r, v, [v[0], y1 + .02, v[2]], [r[0], y0 + .35, r[2]]], c); addStrut(b, p, q, .035, dark); for (let k = 0; k <= 5; k++) { const w = k / 5, a = g(u0 + run * w, y0 + (y1 - y0) * w + .1, d); addStrut(b, a, [a[0], a[1] + .85, a[2]], .025, dark); } } };
  st(t0, G + .12, F2 + .1, bamboo); box(g, t0 + run + .75, F2 - .3, 1.5, .4, 0, 2.55, 0xaaa394); st(t0 + run + 1.5, F2 + .1, RF, bamboo); box(g, 17.2, RF - .3, 2, .31, 0, 2.55, 0xaaa394); addStrut(b, g(16.2, RF + 1, 2.48), g(18.2, RF + 1, 2.48), .035, dark); addStrut(b, g(18.2, RF + 1, 0), g(18.2, RF + 1, 2.48), .035, dark); for (const [u, d] of [[17.2, 2.48], [18.2, 2.48], [18.2, 1.2]]) addStrut(b, g(u, RF, d), g(u, RF + 1, d), .025, dark);
  for (const u of [t0 + run + .75, 17.9]) { const p = g(u, 0, 2.3); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: 0, y1: u > 15 ? RF - .3 : F2 - .3, r0: .2, r1: .2, sides: 8, hex: 0xa59e90, capTop: false }); } }

// Name boards: over the main entrance on the yard side and towards the river road.
for (const [i, u, w] of [[9, 6, 10.6], [2, 21.6, 10.6]]) { const g = edge(plan, i); box(g, u, F2 + .5, w, 2.6, 0, .3, 0x34503f); panel(b, g, u - w / 2 + .12, u + w / 2 - .12, F2 + .62, F2 + .7, .31, bamboo); panel(b, g, u - w / 2 + .12, u + w / 2 - .12, F2 + 2.9, F2 + 2.98, .31, bamboo); text(g, '담양시장', u, F2 + .98, 1.4, { d: .32, bucket: GLOW, w: .12, gap: .3 }); text(g, '루프탑 가든', u, RF + .12, .62, { d: .03, hex: 0x46543e, w: .14, gap: .3 });
  box(g, u, F2 - .75, w, .2, 0, 2.2, 0x6c5a40); box(g, u, F2 - .78, w - 1, .04, .3, 1.9, 0xffe8bd, GLOW); for (const k of BOTH) { const p = g(u + k * (w / 2 - .3), 0, 1.9); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: 0, y1: F2 - .7, r0: .15, r1: .15, sides: 8, hex: bamboo, capTop: false }); } }

// Third floor pavilion and roof garden: deck, winter grass beds, bamboo clumps, pergola and benches.
const pav = [[8, 3], [8, 14], [15.5, 17.2], [28, 14.8], [34.5, 9.6], [39, 2.6], [31, -.6]].reverse(), PV = RF + 4.1; { const orient = pav.reduce((a, p, i) => { const q = pav[(i + 1) % pav.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0); if (orient < 0) pav.reverse(); }
walls(pav, RF, RF + .4, 0x7d7566); pav.forEach((_, i) => { const g = edge(pav, i), m = Math.max(1, Math.round(g.l / 2)), w = g.l / m; for (let j = 0; j < m; j++) { const on = (i * 2 + j) % 5 === 1; panel(b, g, j * w, (j + 1) * w, RF + .4, PV, 0, on ? 0xb09a6e : jitter(b, 0x56706f, .14), on ? GLOW : 0); bar(b, g, j * w - .05, j * w + .05, RF, PV, 0, .12, dark); } panel(b, g, 0, g.l, RF + 2.5, RF + 2.58, .04, dark); });
const lid = inset(pav, -1.5); cap(lid, PV, 0x9a7f52, false); walls(lid, PV, PV + .45, bamboo); cap(lid, PV + .45, 0x6f7670); for (const [x, z] of [[17, 8], [25, 8]]) addBox(b, x - 1.4, x + 1.4, PV + .45, PV + 1.5, z - .9, z + .9, 0x8f9692);
const bed = (x0, x1, z0, z1, hex = 0x8d8556) => { addBox(b, x0, x1, RF, RF + .5, z0, z1, 0x7c6a50); addQuad(b, [x0 + .12, RF + .52, z1 - .12], [x1 - .12, RF + .52, z1 - .12], [x1 - .12, RF + .52, z0 + .12], [x0 + .12, RF + .52, z0 + .12], hex); };
const clump = (x, z, y, m = 7, h = 3.6) => { for (let i = 0; i < m; i++) { const a = i * 2.4, r = .18 + (i % 3) * .22, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, H = h * (.75 + (i % 4) * .1), e = [X + Math.cos(a) * .35, y + H, Z + Math.sin(a) * .35]; addStrut(b, [X, y, Z], e, .035, 0x71804c); for (let k = 0; k < 4; k++) { const q = a + k * 1.7, v = y + H * (.5 + k * .155), c = Math.cos(q), d = Math.sin(q); both([[X, v, Z], [X + c * .3 - d * .1, v + .22, Z + d * .3 + c * .1], [X + c * .7, v + .02, Z + d * .7], [X + c * .3 + d * .1, v + .16, Z + d * .3 - c * .1]], jitter(b, 0x72864f, .2)); } } };
for (const [x0, x1, z0, z1, h] of [[-46, -38, -12.6, -8.4], [-34, -22, -13.6, -10.6, 0x7a7d50], [-34, -26, 1, 3.4], [-18, -8, -13.6, -9.6], [-8, 1, -1, 3.4, 0x7a7d50], [41, 45, -4, -.5]]) bed(x0, x1, z0, z1, h);
for (const [x, z] of [[-44, -10.4], [-40, -10.4], [-24, -12], [-31, 2.2], [-10, -11.6], [-15, -11.6], [-5.5, 1.2], [-1.2, 1.6], [43, -2.2]]) clump(x, z, RF + .5, 4, 3);
for (let i = 0; i < 9; i++) { const x = -34 + i * 1.5; for (const z of [-7.6, -3.4]) if (i % 4 === 0) addBox(b, x - .1, x + .1, RF, RF + 2.8, z - .1, z + .1, 0x7a6243); }
for (let i = 0; i < 9; i++) { const g = -34 + i * 1.5; addBox(b, g - .06, g + .06, RF + 2.95, RF + 3.12, -8.2, -2.8, bamboo, 0, { bottom: true }); } for (const z of [-7.6, -3.4]) addBox(b, -34.4, -21.6, RF + 2.78, RF + 2.96, z - .08, z + .08, 0x7a6243, 0, { bottom: true });
for (const x of [-31, -25]) for (const z of [-6.8, -4.2]) addBox(b, x - 1, x + 1, RF + .38, RF + .48, z - .25, z + .25, 0x8b6f49, 0, { bottom: true });
for (const [x, z] of [[-24, 9.6], [6.2, 23], [20, 25.4]]) { addPolyFrustum(b, { cx: x, cz: z, y0: G - .4, y1: G + .7, r0: .62, r1: .78, sides: 8, hex: 0x8b8478 }); clump(x, z, G + .7, 6, 3.4); }
await finishModel(b, id, { indoors: 3, fine: 1, quantum: .002 });
