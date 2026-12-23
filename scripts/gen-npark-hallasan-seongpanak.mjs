// Seongpanak visitor center of Hallasan National Park, on its OpenStreetMap
// outline (1,077 m2, one bevelled corner wing) at 33.38507 N, 126.61928 E. The
// ground falls five metres to the car park, so the house shows two storeys in
// front and one behind. Basalt walls, the low arched roof, the timber and
// glazing, and the entry lanes of the trail are estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addTri, bar, curtainWall, finishModel, handrail, jitter, panel, shade, startModel, steps } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(750, [.62, .5, .32]), id = 'npark-hallasan-seongpanak', L = 4;   // y = 0 is 4 m below the pivot
const basalt = 0x5f5d58, pale = 0x8a867c, wood = 0x7a6351, woodD = 0x4a392c, zinc = 0x5f686a, plaster = 0xbdb6a6, frame = 0x3f4547, glass = 0x465c64;
// Ground from public elevation tiles in the model frame, 6 m grid, x -30 to 30, z -30 to 36.
const DEM = `4.2 3.8 3.5 3.2 3.2 3.2 3.3 3.3 3 2.8 2.7 3.6 3.3 2.9 2.7 2.8 3 3 2.8 2.5 2.3 2.3 2.7 2.5 2.3 2.2 2.2 2.4 2.4 2.3 2.1 2 2 1.6 1.6 1.4 1.4 1.5 1.7 1.7 1.6 1.4 1.3 1.5
.4 .5 .4 .4 .6 .8 .8 .6 .5 .5 .8 -.8 -.6 -.6 -.4 -.2 0 .1 -.1 -.3 -.3 0 -1.6 -1.4 -1.3 -1.2 -.9 -.7 -.6 -.7 -.9 -1 -.8 -2.1 -1.9 -1.8 -1.8 -1.7 -1.5 -1.3 -1.2 -1.3 -1.6 -1.5
-2.3 -2.2 -2.2 -2.3 -2.4 -2.3 -2 -1.9 -1.9 -2.2 -2.2 -2.5 -2.5 -2.7 -2.9 -3.1 -3.2 -2.9 -2.7 -2.6 -2.7 -2.8 -2.8 -3 -3.1 -3.3 -3.5 -3.7 -3.6 -3.3 -3.2 -3.2 -3.3 -3.1 -3.3 -3.4 -3.4 -3.6 -3.8 -4 -3.9 -3.7 -3.7 -3.8`.split(/\s+/).map(Number);
const ground = (x, z) => { const p = Math.max(0, Math.min(9.99, (x + 30) / 6)), q = Math.max(0, Math.min(10.99, (z + 30) / 6)), i = p | 0, j = q | 0, u = p - i, v = q - j, a = (m, n) => DEM[n * 11 + m]; return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v + L; };
const run = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [l, (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]]; };

// Rough basalt laid in broken courses; a hole [u0, u1, y0, y1] leaves an opening.
function stone(f, u0, u1, y0, y1, { h = .55, w = 1.25, holes = [], hex = basalt } = {}) {
  panel(b, f, u0, u1, y0, y1, 0, shade(hex, .62));
  const n = Math.max(1, Math.round((y1 - y0) / h)), s = (y1 - y0) / n;
  for (let j = 0; j < n; j++) for (let u = u0; u < u1 - .05;) {
    let v = Math.min(u1, u + w * (.6 + b.rng() * .8)); if (u1 - v < .4) v = u1;
    const a = y0 + j * s + .025, c = y0 + (j + 1) * s - .025, hit = holes.some(o => v > o[0] && u < o[1] && c > o[2] && a < o[3]);
    if (!hit) panel(b, f, u + .025, v - .025, a, c, .04 + b.rng() * .03, jitter(b, hex, .22)); u = v;
  }
}
// Deep framed window with a stone sill.
function win(f, u0, u1, y0, y1, cols, rows = 1, lit = .4) { curtainWall(b, f, u0, u1, y0, y1, { cols, rows, glass, frame, lit, d: .08, bar: .07, depth: .08 }); bar(b, f, u0 - .15, u1 + .15, y0 - .16, y0, 0, .26, pale); }

const F = 2, U = 6.9, T = 10.4, M = [[-13.9, 16.6], [13.9, 16.8], [12.3, -20.7], [-11.1, -23.3], [-13.9, -.2]];
const arc = x => 12.5 - 2.3 * (x / 15.4) ** 2;

// Front: basalt below, a glazed gallery under the arched gable above.
{ const [l, f] = run(M[0], M[1]), c = l / 2;
  stone(f, 0, l, 0, U - .5, { holes: [[c - 5.2, c + 5.2, F, U - 1], [2, 7, 3.2, 5.6], [l - 7, l - 2, 3.2, 5.6]] });
  win(f, 2, 7, 3.2, 5.6, 4); win(f, l - 7, l - 2, 3.2, 5.6, 4);
  curtainWall(b, f, c - 5.2, c + 5.2, F, U - 1, { cols: 7, rows: 1, glass, frame, lit: .75, d: .06, depth: .12 });
  for (const k of BOTH) { bar(b, f, c + k * .8 - .72, c + k * .8 + .72, F + .04, F + 2.5, .06, .2, frame); panel(b, f, c + k * .8 - .62, c + k * .8 + .62, F + .14, F + 2.4, .21, 0x84979b, GLOW); bar(b, f, c + k * .22 - .03, c + k * .22 + .03, F + .8, F + 1.7, .21, .3, 0xa9aeac); }
  bar(b, f, c - 6.4, c + 6.4, U - 1.05, U - .75, 0, 3.4, shade(zinc, .9)); bar(b, f, c - 6.2, c + 6.2, U - 1.13, U - 1.05, 0, 3.2, wood);
  for (const k of [-5.6, 5.6]) for (const e of [0, .34]) { const p = f(c + k + e - .17, 0, 3.02); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: 0, y1: U - 1.1, r0: .11, r1: .11, sides: 6, hex: woodD, capTop: false }); }
  bar(b, f, 0, l, U - .5, U, 0, .34, pale);
  const n = 14, w = (l - 1) / n;   // gallery panes rise to the arch
  for (let i = 0; i < n; i++) { const a = .5 + i * w, e = a + w, ya = arc(a - c) - .5, ye = arc(e - c) - .5, open = i > 1 && i < 12, on = b.rng() < .45;
    if (open) { addQuad(b, f(a, U + .95, .05), f(e, U + .95, .05), f(e, ye, .05), f(a, ya, .05), jitter(b, on ? HUE.glassPale : glass, .15), on ? GLOW : 0); bar(b, f, a, e, U + 2.55, U + 2.63, .05, .16, frame); }
    else { addQuad(b, f(a, U, .05), f(e, U, .05), f(e, ye, .05), f(a, ya, .05), woodD); for (let k = 0; k < 6; k++) { const s = a + (k + .5) * w / 6; bar(b, f, s - .1, s + .1, U + .05, Math.min(ya, ye), .05, .17, jitter(b, wood, .14)); } }
    if (open) panel(b, f, a, e, U, U + .95, .05, jitter(b, wood, .1));
    bar(b, f, a - .06, a + .06, U, ya, .05, .24, i % 2 ? frame : woodD); }
  addQuad(b, f(0, U, 0), f(l, U, 0), f(l, T, 0), f(0, T, 0), woodD);
  bar(b, f, c - 5.4, c + 5.4, U - .75, U + .5, 3.08, 3.26, 0x3a332d); bar(b, (u, y, d) => f(2 * c - u, y, -d), c - 5.4, c + 5.4, U - .75, U + .5, -3.08, -3.05, 0x3a332d); signText(b, f, '성판악탐방안내소', c, U - .56, .88, { d: 3.29, bucket: GLOW, hex: 0xe5dcc6, w: .12, gap: .22 });
}
// Sides and rear: basalt to the upper floor, then lime render between posts.
for (const i of [1, 2, 3, 4]) { const p = M[i], q = M[(i + 1) % 5], [l, f] = run(p, q), hidden = i === 4, g = Math.min(ground(...p), ground(...q)), lo = Math.max(0, g - .5), n = Math.round(l / 4.6), w = l / n;
  if (!hidden) stone(f, 0, l, lo, U + .3, { h: .7, w: 1.7, holes: i === 1 ? [[w + .5, w * 3 - .5, 3.6, 5.6]] : [] });
  if (i === 1) win(f, w + .5, 3 * w - .5, 3.6, 5.6, 6);
  bar(b, f, 0, l, U + .3, U + .5, 0, .2, pale); 
  for (let k = 0; k < n; k++) { const a = k * w, e = a + w, solid = (k + i) % 3 === 2, top = u => arc(f(u, 0)[0]) - .35;
    addQuad(b, f(a, U + .5), f(e, U + .5), f(e, top(e)), f(a, top(a)), jitter(b, plaster, .05));
    if (!solid) win(f, a + .75, e - .75, U + 1.15, U + 2.75, 3); else for (let s = 0; s < 7; s++) bar(b, f, a + .8 + s * .45, a + 1 + s * .45, U + .7, U + 2.9, 0, .1, jitter(b, wood, .15));
    bar(b, f, a - .11, a + .11, U + .5, top(a) + .1, 0, .16, woodD); }
  if (i === 2) { bar(b, f, l / 2 - 1.2, l / 2 + 1.2, U, U + 2.5, .05, .25, frame); panel(b, f, l / 2 - 1.05, l / 2 + 1.05, U + .1, U + 2.4, .26, 0x6f8288, GLOW); bar(b, f, l / 2 - 2, l / 2 + 2, U + 2.7, U + 2.85, 0, 1.6, zinc); } }

// Low arched roof with standing seams, a boarded soffit and glulam ribs.
{ const z0 = -24.4, z1 = 19.6, N = 24, x = i => -15.6 + i * 31.2 / N, zb = v => z0 + (v + 15.6) / 31.2 * 2.6;
  for (let i = 0; i < N; i++) { const a = x(i), e = x(i + 1), ya = arc(a), ye = arc(e), c = jitter(b, zinc, .06);
    addQuad(b, [a, ya, z1], [e, ye, z1], [e, ye, zb(e)], [a, ya, zb(a)], c);
    addQuad(b, [e, ye, z1], [e, ye + .11, z1], [e, ye + .11, zb(e)], [e, ye, zb(e)], shade(zinc, 1.25)); addQuad(b, [e, ye + .11, z1], [e, ye, z1], [e, ye, zb(e)], [e, ye + .11, zb(e)], shade(zinc, .7));
    addQuad(b, [a, ya - .42, z1], [e, ye - .42, z1], [e, ye, z1], [a, ya, z1], shade(zinc, .72)); addQuad(b, [e, ye - .42, zb(e)], [a, ya - .42, zb(a)], [a, ya, zb(a)], [e, ye, zb(e)], shade(zinc, .72));
    addQuad(b, [a, ya - .42, 16.4], [e, ye - .42, 16.4], [e, ye - .42, z1], [a, ya - .42, z1], jitter(b, wood, .1)); addQuad(b, [a, ya - .42, zb(a)], [e, ye - .42, zb(e)], [e, ye - .42, -19], [a, ya - .42, -19], wood); }
  for (const s of BOTH) { const X = s * 15.6, y = arc(X), q = (...v) => addQuad(b, ...(s > 0 ? v : v.reverse()), shade(zinc, .8)); q([X, y - .42, z1], [X, y - .42, zb(X)], [X, y, zb(X)], [X, y, z1]); q([X, y - .42, zb(X)], [X, y - .42, z1], [s * 12, arc(12) - .5, z1], [s * 12, arc(12) - .5, zb(X)]); }
  for (let i = 1; i < 8; i++) { const v = -14 + i * 3.5, y = arc(v) - .42; addBox(b, v - .11, v + .11, y - .3, y + .02, 16.8, z1 - .25, woodD, 0, { bottom: true }); }
  for (const [v, z] of [[-4, -3], [4, -3], [4, -11]]) { const y = arc(v); addBox(b, v - 1.1, v + 1.1, y - .2, y + .3, z - 1.6, z + 1.6, frame); addQuad(b, [v - .95, y + .32, z + 1.45], [v + .95, y + .32, z + 1.45], [v + .95, y + .32, z - 1.45], [v - .95, y + .32, z - 1.45], glass); }
}

// Corner wing with the lockers and toilets: a bevelled basalt drum, flat roof.
{ const W = [[-17.1, -.3], [-18.6, 5.4], [-18.5, 9.3], [-15.8, 16.4], [-13.9, 16.6]], R = 6.7;
  for (let i = 0; i < 4; i++) { const [l, f] = run(W[i], W[i + 1]), H = l > 3 ? [[l * .3, l * .7, 4.6, 5.4]] : [];
    stone(f, 0, l, Math.max(0, ground(...W[i + 1]) - .6), R - .4, { holes: H }); for (const o of H) win(f, ...o, 3); bar(b, f, -.1, l + .1, R - .4, R, -.2, .18, pale); }
  const [l, f] = run([-13.9, -.2], W[0]); stone(f, 0, l, 2, R);
  for (let i = 1; i < 4; i++) addTri(b, [-13.9, R - .1, 0], [W[i - 1][0], R - .1, W[i - 1][1]].map((v, k) => v), [W[i][0], R - .1, W[i][1]], 0x6b685f);
  addTri(b, [-13.9, R - .1, 0], [W[3][0], R - .1, W[3][1]], [W[4][0], R - .1, W[4][1]], 0x6b685f); }

// Forecourt: basalt slabs, three steps, rails and a name stone.
stoneCourt: { const x0 = -10, x1 = 10, z0 = 16.6, z1 = 22.4; addBox(b, x0, x1, 0, F - .02, z0, z1, 0x4b4a47);
  for (let i = 0; i < 12; i++) for (let j = 0; j < 4; j++) addQuad(b, [x0 + i / .6 + .03, F, z0 + (j + 1) * 1.45 - .03], [x0 + (i + 1) / .6 - .03, F, z0 + (j + 1) * 1.45 - .03], [x0 + (i + 1) / .6 - .03, F, z0 + j * 1.45 + .03], [x0 + i / .6 + .03, F, z0 + j * 1.45 + .03], jitter(b, 0x6f6d68, .1));
  steps(b, { u: 0, w: 13, edge: z1, y0: .72, y1: F, n: 7, tread: .34, base: 0, hex: 0x716f6a });
  for (const s of BOTH) handrail(b, [[s * 9.8, F, 17], [s * 9.8, F, 22.2], [s * 6.9, F, 22.2]], { hex: wood, r: .045, step: 1.7, rails: 3 });
  for (const s of [-2.2, 2.2]) handrail(b, [[s, F, 22.5], [s, .95, 24.8]], { hex: 0x8d9293, rails: 2, step: 2.4 }); break stoneCourt; }
{ const x = 13.6, z = 21, y = ground(x, z); addBox(b, x - 1.3, x + 1.3, y - .6, y + .3, z - .6, z + .6, 0x5d5b57);   // name stone
  const q = [[-.85, .3], [-.95, 1.6], [-.6, 2.6], [.1, 2.95], [.75, 2.5], [.95, 1.3], [.85, .3]]; for (const s of BOTH) for (let i = 1; i < 6; i++) { const v = [q[0], q[i], q[i + 1]].map(a => [x + a[0], y + a[1], z + s * .28]); addTri(b, ...(s < 0 ? v : v.reverse()), 0x6d6a65); }
  for (let i = 0; i < 6; i++) { const [p, r] = [q[i], q[i + 1]]; addQuad(b, [x + p[0], y + p[1], z - .28], [x + r[0], y + r[1], z - .28], [x + r[0], y + r[1], z + .28], [x + p[0], y + p[1], z + .28], jitter(b, 0x5f5d58, .15)); }
  const f = (u, v, d) => [x + u, v, z + .28 + d]; signText(b, f, '성판악', 0, y + 1.75, .42, { d: .02, hex: 0xd2ccbc, w: .07 }); signText(b, f, '한라산', 0, y + 1.1, .36, { d: .02, hex: 0xd2ccbc, w: .06 }); }

// Trail entry: two posts and a shingled roof over three reader lanes.
{ const x = -22.5, z = 20.5, y = Math.max(...[-3, 3].map(d => ground(x + d, z))), lo = Math.max(0, y - 1.2);
  addBox(b, x - 3.4, x + 3.4, lo, y + .06, z - 2.4, z + 2.4, 0x63615c);
  for (const s of BOTH) for (const e of [-1.2, 1.2]) addBox(b, x + s * 2.9 - .15, x + s * 2.9 + .15, y, y + 3, z + e - .15, z + e + .15, woodD);
  for (const e of [-1.2, 1.2]) addBox(b, x - 3.4, x + 3.4, y + 2.95, y + 3.2, z + e - .12, z + e + .12, wood, 0, { bottom: true });
  for (const s of BOTH) for (let i = 0; i < 9; i++) for (let k = 0; k < 3; k++) { const X = x - 3.8 + i * 7.6 / 9, p = (a, t) => [a, y + 4.4 - t * 1.35, z + s * t * 2.1], v = [p(X, (k + 1) / 3), p(X + .83, (k + 1) / 3), p(X + .83, k / 3), p(X, k / 3)]; addQuad(b, ...(s > 0 ? v : v.reverse()), jitter(b, 0x5e5143, .16)); }
  for (const s of BOTH) { const v = [[x + s * 3.6, y + 3.1, z + 1.95], [x + s * 3.6, y + 3.1, z - 1.95], [x + s * 3.6, y + 4.3, z]]; addTri(b, ...(s > 0 ? v : [v[1], v[0], v[2]]), wood); }
  for (const s of BOTH) { const v = [[x - 3.8, y + 3, z + s * 2.12], [x + 3.8, y + 3, z + s * 2.12], [x + 3.8, y + 4.33, z], [x - 3.8, y + 4.33, z]]; addQuad(b, ...(s > 0 ? v.reverse() : v), woodD); }
  const f = (u, v, d) => [x + u, v, z + 1.35 + d]; bar(b, f, -2.2, 2.2, y + 2.35, y + 2.92, 0, .08, 0x33302b); signText(b, f, '한라산 탐방로', 0, y + 2.45, .36, { d: .1, hex: 0xdcd4c0, w: .055 });
  for (const e of [-1.35, 0, 1.35]) { addBox(b, x + e - .13, x + e + .13, y, y + 1.05, z - .5, z + .5, 0x7d8384); addBox(b, x + e - .09, x + e + .09, y + 1.05, y + 1.09, z + .1, z + .4, 0x8fb2ad, GLOW); } }
// Map board and benches on the parking side.
{ const x = -13.4, z = 21.5, y = ground(x, z), f = (u, v, d) => [x + u, v, z + d]; for (const s of BOTH) addBox(b, x + s * 1.9 - .09, x + s * 1.9 + .09, y - .4, y + 2.6, z - .09, z + .09, woodD);
  bar(b, f, -1.8, 1.8, y + .8, y + 2.4, -.05, .06, wood); bar(b, (u, v, d) => f(-u, v, -d), -1.8, 1.8, y + .8, y + 2.4, 0, .05, wood); panel(b, f, -1.68, 1.68, y + .9, y + 2.02, .07, 0x9aa388);
  for (const [a, c, h] of [[-1.5, .1, .45], [-.8, 1, .85], [.2, 1.5, .5]]) addTri(b, f(a, y + .95, .08), f(c, y + .95, .08), f((a + c) / 2, y + .95 + h, .08), jitter(b, 0x64755c, .15));
  signText(b, f, '탐방로 안내', 0, y + 2.1, .22, { d: .075, hex: 0xe0d8c4, w: .035 }); }
await finishModel(b, id, { quantum: .001 });
