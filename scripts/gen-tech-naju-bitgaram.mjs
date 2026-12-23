// Bitgaram Observatory, Naju: the round lookout on Baemesan in the lake park of the innovation city.
// Published: 20.7 m high, opened in 2016, exhibition and book cafe on the ground floor, lift to the deck.
// The oval base is the mapped outline. The tiers, core, deck shape and materials are estimates. Hilltop ground is y = 5 at the pivot.
import { ShapeUtils, Vector2 } from 'three';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(207, [.6, .66, .7]), id = 'tech-naju-bitgaram', G = 5, F = G + .15, T1 = F + 4.9, TOP = G + 20.7;
const white = 0xcfd0ca, grey = 0x8f9695, stone = 0x9a9387, dark = 0x3b4448, wood = 0x8f7350, glassHex = 0x4e6a77;
const map = [[18.8, 4.2], [19.6, -7.5], [12.4, -14.9], [-.1, -15.7], [-16, -7.5], [-19.2, -3.4], [-20.2, 4.3], [-15.3, 12.6], [-8.3, 15.5], [6.5, 14.1]];
// Rounded plan through the mapped corners, and a cut of the front third for the glazed entrance.
const N = 40, plan = []; for (let i = 0; i < 10; i++) for (let k = 0; k < 4; k++) { const [p, q, r, s] = [9, 0, 1, 2].map(j => map[(i + j) % 10]), t = k / 4; plan.push([0, 1].map(j => .5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - s[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + s[j]) * t ** 3) * .985)); }
const edge = (pl, i) => { const [x0, z0] = pl[i], [x1, z1] = pl[(i + 1) % pl.length], l = Math.hypot(x1 - x0, z1 - z0), a = (x1 - x0) / l, c = (z1 - z0) / l, f = (u, y, d = 0) => [x0 + a * u - c * d, y, z0 + c * u + a * d]; f.l = l; f.n = [-c, a]; return f; };
const off = (pl, k) => pl.map((p, i) => { const e = edge(pl, (i + pl.length - 1) % pl.length).n, f = edge(pl, i).n, q = 1 + e[0] * f[0] + e[1] * f[1]; return [p[0] + (e[0] + f[0]) * k / q, p[1] + (e[1] + f[1]) * k / q]; });
const cap = (pl, y, hex, up = true) => { for (const t of ShapeUtils.triangulateShape(pl.map(p => new Vector2(...p)), [])) { const q = t.map(i => [pl[i][0], y, pl[i][1]]), n = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]); addTri(b, ...((n > 0) === up ? q : q.reverse()), hex); } };
const band = (p0, y0, p1, y1, hex, k = 0) => p0.forEach((a, i) => { const j = (i + 1) % p0.length; addQuad(b, [a[0], y0, a[1]], [p0[j][0], y0, p0[j][1]], [p1[j][0], y1, p1[j][1]], [p1[i][0], y1, p1[i][1]], typeof hex === 'function' ? hex(i) : hex, typeof k === 'function' ? k(i) : k); });
const oval = (rx, rz, n = N, cx = 0, cz = -1) => Array.from({ length: n }, (_, i) => { const a = Math.PI - i / n * 2 * Math.PI; return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]; });
const box = (g, u, y, w, h, d0, d1, hex, k) => bar(b, g, u - w / 2, u + w / 2, y, y + h, d0, d1, hex, k);
const ringRail = (pl, y, h, step = 1) => { pl.forEach((p, i) => { const q = pl[(i + 1) % pl.length]; if (i % step === 0) addStrut(b, [p[0], y, p[1]], [p[0], y + h, p[1]], .03, grey); const v = [[p[0], y + .1, p[1]], [q[0], y + .1, q[1]], [q[0], y + h - .08, q[1]], [p[0], y + h - .08, p[1]]]; addQuad(b, ...v, 0x7d929a); addQuad(b, ...v.slice().reverse(), 0x7d929a); addStrut(b, [p[0], y + h, p[1]], [q[0], y + h, q[1]], .04, white); }); };

// Hill terrace: coursed retaining wall down the slope, then the paved edge.
const terr = off(plan, 1.7); for (let c = 0; c < 7; c++) band(terr, c ? c * .72 : 0, terr, (c + 1) * .72 + .05, () => jitter(b, stone, .13)); cap(terr, F - .02, 0x928b7f); band(terr, F - .12, off(plan, 1.85), F - .12, 0xa8a195); band(off(plan, 1.85), F - .12, off(plan, 1.85), F + .06, 0xb0a99c); band(off(plan, 1.85), F + .06, off(plan, 1.4), F + .06, 0xb0a99c);
// Main floor: the front is glazed, the flanks are ribbed stone with tall slots.
const isFront = i => { const m = plan[i][0] + plan[(i + 1) % N][0]; return plan[i][1] + plan[(i + 1) % N][1] > 14 && Math.abs(m) < 24; };
plan.forEach((_, i) => { const g = edge(plan, i), l = g.l;
  if (isFront(i)) { for (let k = 0; k < 2; k++) { const on = (i * 3 + k) % 5 < 2; panel(b, g, k * l / 2, (k + 1) * l / 2, F + .3, F + 3.5, -.25, on ? 0xb7a57c : jitter(b, glassHex, .12), on ? GLOW : 0); panel(b, g, k * l / 2, (k + 1) * l / 2, F + 3.5, T1 - .7, -.25, jitter(b, 0x5b7580, .1)); box(g, k * l / 2, F, .09, T1 - F - .6, -.25, -.08, dark); } panel(b, g, 0, l, F, F + .3, -.2, 0x6d6a62); box(g, l / 2, F + 3.42, l, .1, -.25, -.1, dark); }
  else { panel(b, g, 0, l, F, T1 - .6, 0, jitter(b, 0xa89f8f, .05)); for (let k = 0; k < 6; k++) panel(b, g, .02, l - .02, F + .3 + k * .65, F + .34 + k * .65, .012, 0x827a6d); if (i % 2) { box(g, l / 2, F + .9, .95, 2.6, .01, .07, dark); const on = i % 6 === 1; panel(b, g, l / 2 - .4, l / 2 + .4, F + .98, F + 3.42, .08, on ? 0xb7a57c : glassHex, on ? GLOW : 0); } } });
const eave = off(plan, .9), lip = off(plan, .75); band(plan, T1 - .6, eave, T1 - .35, 0xb9b5a9); plan.forEach((_, i) => { if (isFront(i) && i % 2) { const p = edge(plan, i)(0, 0, .4); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: T1 - .6, y1: T1 - .5, r0: .16, r1: .16, sides: 8, hex: 0xffe9bd, bucket: GLOW, capBot: true }); } }); band(eave, T1 - .35, eave, T1 + .3, white); band(eave, T1 + .3, lip, T1 + .3, 0xb9bab4); cap(lip, T1 + .08, 0x9b8a6d); ringRail(off(plan, .55), T1 + .08, 1.15, 1);

// Second tier: a smaller drum behind upright aluminium fins.
const d1 = oval(11.4, 8.8), T2 = T1 + 4.3; band(d1, T1 + .05, d1, T1 + .6, 0x84887f); band(d1, T1 + .6, d1, T2, i => i % 5 < 2 ? 0xb7a57c : jitter(b, glassHex, .14), i => i % 5 < 2 ? GLOW : 0); const f1 = oval(12.15, 9.55, 60); f1.forEach(([x, z], i) => { if (i % 15 === 7) return; const g = edge(f1, i); for (const [u, v] of [[-.05, .05]]) { panel(b, g, u, v, T1 + .1, T2 + .2, .1, white); addQuad(b, g(u, T1 + .1, -.3), g(u, T1 + .1, .1), g(u, T2 + .2, .1), g(u, T2 + .2, -.3), grey); addQuad(b, g(v, T1 + .1, .1), g(v, T1 + .1, -.3), g(v, T2 + .2, -.3), g(v, T2 + .2, .1), grey); } });
const r1 = oval(12.7, 10.1); band(d1, T2 - .05, r1, T2 + .05, 0xa9a89f); band(r1, T2 + .05, r1, T2 + .5, white); cap(r1, T2 + .5, 0x8b8f8a);

// Core with the lift shaft, wrapped by an open spiral stair up to the deck.
const DK = G + 14.7, core = oval(3.9, 3.9, 20); band(core, T2 + .4, core, DK, i => i > 3 && i < 7 ? jitter(b, 0x5f7f8b, .08) : jitter(b, 0xb7b5ab, .04)); for (let i = 4; i < 8; i++) addStrut(b, [core[i][0] * 1.01, T2 + .5, core[i][1] * 1.01], [core[i][0] * 1.01, DK, core[i][1] * 1.01], .05, white);
{ const m = 44, a0 = 2.4, a1 = a0 + Math.PI * 3.1, P = (t, r, y = 0) => { const a = a0 + (a1 - a0) * t; return [Math.cos(a) * r, T2 + .5 + (DK - T2 - .4) * t + y, -1 + Math.sin(a) * r]; };
  for (let i = 0; i < m; i++) { const t = i / m, q = (i + 1) / m, v = [P(t, 3.85), P(q, 3.85), P(q, 5.5), P(t, 5.5)].map((p, k) => [p[0], P(q, 1)[1], p[2]]); addQuad(b, ...v, i % 2 ? wood : shade(wood, 1.12)); const lo = [P(t, 3.85, -.12), P(t, 5.5, -.12), P(q, 5.5, -.12), P(q, 3.85, -.12)]; addQuad(b, ...lo, 0xa9a89f); for (const [r, s] of [[5.5, 1]]) { const e = [P(t, r, -.25), P(q, r, -.25), P(q, r, 1), P(t, r, 1)]; addQuad(b, ...e, i % 2 ? white : shade(white, .95)); addQuad(b, ...e.slice().reverse(), 0xa9aaa4); } } }

// Observation deck: a dished underside, a ring of raked glazing and a broad flat rim.
const o0 = oval(4, 4), o1 = oval(9.6, 8.4), o2 = oval(10.6, 9.4), o3 = oval(11.5, 10.3), o4 = oval(12.3, 11.1), GL = DK + 1.05, GT = DK + 4.1;
band(o0, DK - 1.1, o1, DK - .1, i => jitter(b, 0xb5b4ac, .03)); band(o1, DK - .1, o2, DK + .25, white); for (let i = 0; i < N; i += 2) { const p = o0[i], q = o1[i]; addStrut(b, [p[0], DK - 1.15, p[1]], [q[0], DK - .15, q[1]], .07, grey); }
band(o2, DK + .25, o2, GL, white); band(o2, GL, o3, GT, i => i % 7 < 2 ? 0xb9ab86 : jitter(b, 0x4b6b7a, .1), i => i % 7 < 2 ? GLOW : 0); o2.forEach((p, i) => addStrut(b, [p[0], GL, p[1]], [o3[i][0], GT, o3[i][1]], .05, white)); { const w = oval(11.05, 9.85); w.forEach((p, i) => { const q = w[(i + 1) % N]; addStrut(b, [p[0], (GL + GT) / 2, p[1]], [q[0], (GL + GT) / 2, q[1]], .035, grey); }); }
band(o3, GT, o4, GT + .12, 0xb5b4ac); band(oval(12.32, 11.12), GT + .12, oval(12.32, 11.12), GT + .24, 0xcfe0e4, GLOW); band(o4, GT + .24, o4, GT + .8, white); const o5 = oval(11.9, 10.7); band(o4, GT + .8, o5, GT + .8, 0xb9bab4); cap(o5, GT + .62, 0x80857f);
{ const c = oval(3.4, 3, 20); band(c, GT + .6, c, TOP - .2, i => i % 2 ? 0x9ea39f : 0xa9aea9); cap(c, TOP - .2, 0x858a85); for (const s of BOTH) addStrut(b, [s * 1.4, TOP - .2, -1], [s * 1.4, TOP, -1], .05, grey); addBox(b, 5.2, 7.2, GT + .6, GT + 1.4, -2.2, -.4, 0x8f9695); }

// Entrance on the south front: canopy, doors, name, broad steps and side planters.
{ const z = 14.9, g = wallFrame('front', z, -1.4); box(g, 0, F, 7.2, 3.9, -1.6, .15, 0x5b5f5e); for (const u of [-3.45, 3.45]) box(g, u, F, .5, 4.2, -1.6, .6, white); box(g, 0, F + 3.45, 7.4, .85, -1.6, 1.6, white); box(g, 0, F + 3.4, 6.2, .05, .3, 1.4, 0xffe9bd, GLOW); for (let k = 0; k < 4; k++) { const u = -2.4 + k * 1.6; panel(b, g, u - .74, u + .74, F + .05, F + 2.6, .17, k % 3 ? 0xb7a57c : glassHex, k % 3 ? GLOW : 0); box(g, u - .8, F, .08, 3.4, .15, .26, dark); } box(g, 2.4 + .8, F, .08, 3.4, .15, .26, dark); box(g, 0, F + 2.62, 6.4, .1, .15, .26, dark); for (const k of [-1.72, -1.48, 1.48, 1.72]) box(g, k, F + .85, .04, .9, .26, .34, grey);
  box(g, 0, T1 + .42, 8.2, .08, .95, 1.3, grey); signText(b, g, '빛가람 전망대', 0, T1 + .62, 1.05, { d: 1.2, bucket: GLOW, hex: 0xf1efe4, w: .13, gap: .2 }); for (const u of [-3.6, -1.2, 1.2, 3.6]) addStrut(b, g(u, T1 + .3, .8), g(u, T1 + 1.75, 1.12), .04, grey);
  for (let k = 0; k < 6; k++) addBox(b, -7.4, 4.6, 0, F - .02 - k * .16, z + 1.4 + k * .4, z + 1.8 + k * .4, k % 2 ? 0xa39c90 : 0x989184); for (const u of [-8, 5.2]) { addBox(b, u - .6, u + .6, 0, F + .5, z + .4, z + 3.9, 0x8f887c); for (let k = 0; k < 4; k++) addPolyFrustum(b, { cx: u, cz: z + .9 + k * .8, y0: F + .45, y1: F + 1.05, r0: .5, r1: .3, sides: 7, hex: jitter(b, 0x4c5a3c, .15) }); }
  for (const u of [-5.4, 2.6]) { const a = [u, F + .85, z + 1.5], c = [u, F - .1, z + 3.8]; addStrut(b, a, c, .035, grey); addStrut(b, [u, F - .05, z + 1.5], a, .03, grey); addStrut(b, [u, F - 1, z + 3.8], c, .03, grey); } }
// Coin telescopes and benches on the terrace roof.
for (const [x, z] of [[-10, 11.6], [7.6, 11], [15.6, 5], [-16.6, 5.4], [14.8, -7]]) { addPolyFrustum(b, { cx: x, cz: z, y0: T1 + .05, y1: T1 + 1.2, r0: .16, r1: .07, sides: 7, hex: 0x5b6e76 }); addStrut(b, [x - .25, T1 + 1.25, z - .1], [x + .25, T1 + 1.4, z + .2], .13, 0x5b6e76); }
for (const [x, z] of [[-4.5, 11.4], [2.8, 11.2]]) addBox(b, x - 1, x + 1, T1 + .38, T1 + .5, z - .25, z + .25, wood, 0, { bottom: true });
await finishModel(b, id, { indoors: 3, fine: 1 });
