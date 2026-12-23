// Guide centre of the Jangseong Healing Forest on Chukryeongsan, Chuam-ro 716:
// the start of the walks through the planted cypress forest. The building tile
// has one outline here, 25 x 17 m and one storey high, on the published point;
// the walls follow it. A barrier-free deck walk (Sky Forest Path, 860 m, up to
// 10 m above the ground) is described near the lower car park; its first bays
// are shown leaving the terrace. Roof form, cypress boarding, porch, terrace,
// windows, signs and the line of the walk are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';

const b = startModel(716, [.66, .5, .28]), id = 'forest-jangseong-chukryeong', G = 3.2;
const board = 0x9b6f4b, beam = 0x7d5638, dark = 0x4a3a2f, seam = 0x51524f, stone = 0x85807a, glass = 0x4c6266, plank = 0x8c735a;
const DEM = `-.8 -.4 .2 .9 1.1 .9 .4 0 -.4 -.6 -.5 -.1 .4 .9 .9 .6 0 -.4 -.7 -.9 -.3 .1 .4 .6 .5 .1 -.5 -.9 -1.1 -1.3 -.2 .1 .2 .2 0 -.5 -1 -1.3 -1.5 -1.5 -.2 -.1 -.1 -.2 -.6 -1.1 -1.5 -1.7 -1.8 -1.8
-.3 -.3 -.4 -.8 -1.3 -1.8 -2.1 -2.2 -2.3 -2.1 -.3 -.3 -.6 -1.1 -1.6 -2.1 -2.3 -2.4 -2.5 -2.4 -.3 -.4 -.7 -1.3 -1.9 -2.3 -2.6 -2.7 -2.8 -2.8 -.3 -.4 -.8 -1.5 -2.1 -2.5 -2.8 -3 -3.1 -3.2 -.2 -.4 -.9 -1.7 -2.4 -2.7 -3 -3.3 -3.5 -3.7`.split(/\s+/).map(Number);
const GX = [-20, -16, -12, -6, 0, 6, 12, 16, 20, 26], GZ = [-14, -9, -4, 0, 4, 9, 12, 15, 18, 22];
const spot = (A, v) => { let i = 0; while (i < 8 && A[i + 1] < v) i++; return [i, Math.max(0, Math.min(1, (v - A[i]) / (A[i + 1] - A[i])))]; };
const ground = (x, z) => { const [i, u] = spot(GX, x + 3.6), [j, v] = spot(GZ, z), at = (m, n) => DEM[n * 10 + m]; return G - .27 + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l; return [l, (u, y, d = 0) => [p[0] + tx * u - tz * d, y, p[1] + tz * u + tx * d]]; };
const post = (f, u0, u1, y0, y1, d0, d1, hex) => { panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), shade(hex, .86)); addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), shade(hex, .86)); };

// Upright cypress boards between openings, on a dark ground.
function boards(f, u0, u1, y0, y1, w = .42) {
  if (u1 - u0 < .05) return; const n = Math.max(1, Math.round((u1 - u0) / w)), s = (u1 - u0) / n;
  panel(b, f, u0, u1, y0, y1, 0, 0x5b412f); for (let i = 0; i < n; i++) panel(b, f, u0 + i * s + .012, u0 + (i + 1) * s - .012, y0 + .01, y1 - .01, .03, jitter(b, board, .11));
}
function window(f, u0, u1, y0, y1, cols, rows = 1, lit = .5) {
  const w = (u1 - u0) / cols, h = (y1 - y0) / rows, d = -.16;
  addQuad(b, f(u0, y0, .03), f(u0, y0, d), f(u0, y1, d), f(u0, y1, .03), dark); addQuad(b, f(u1, y0, d), f(u1, y0, .03), f(u1, y1, .03), f(u1, y1, d), dark); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, .03), f(u0, y1, .03), dark);
  for (let i = 0; i < cols; i++) for (let k = 0; k < rows; k++) { const on = b.rng() < lit; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0 + k * h, y0 + (k + 1) * h, d, on ? shade(0x7d8a80, .8 + b.rng() * .3) : jitter(b, glass, .16), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) post(f, u0 + i * w - .045, u0 + i * w + .045, y0, y1, d, d + .1, beam);
  for (let k = 1; k < rows; k++) bar(b, f, u0, u1, y0 + k * h - .035, y0 + k * h + .035, d, d + .08, beam);
  bar(b, f, u0 - .08, u1 + .08, y0 - .1, y0, 0, .12, beam); bar(b, f, u0 - .08, u1 + .08, y1, y1 + .1, 0, .08, beam);
}
const X = 12.5, Z = 8.5, F = G + 1, H = F + 3.5, SF = .4, zr = -1.2, top = H + (Z - zr) * SF; // eaves, slope, ridge line
const wall = (f, l, holes, y1 = H) => { let u = 0; for (const o of [...holes, null]) { const e = o ? o[0] : l; boards(f, u, e, F + .02, y1); if (o) { const [a, c, lo, hi, n, r, k] = o; boards(f, a, c, F + .02, F + lo - .08); boards(f, a, c, F + hi + .08, y1); window(f, a, c, F + lo, F + hi, n, r, k); u = c; } } bar(b, f, -.03, l + .03, F - .06, F + .14, -.05, .09, dark); };

// Stone footing, courses stepping with the slope.
for (const [p, q] of [[[-X, Z], [X, Z]], [[X, Z], [X, -Z]], [[X, -Z], [-X, -Z]], [[-X, -Z], [-X, Z]]]) {
  const [l, f] = edge(p, q); panel(b, f, 0, l, 0, F, -.02, shade(stone, .5));
  for (let r = 0; r < 4; r++) { const n = Math.round(l / 1.3), w = l / n; for (let i = 0; i < n + r % 2; i++) { const u0 = Math.max(0, (i - (r % 2) / 2) * w), u1 = Math.min(l, u0 + w * (r % 2 && !i ? .5 : 1)), y = F - (r + 1) * .55; if (u1 > u0 + .1) panel(b, f, u0 + .02, u1 - .02, y + .02, y + .53, .01, jitter(b, stone, .13)); } }
}
{ const [l, f] = edge([-X, Z], [X, Z]); wall(f, l, [[1.2, 6.6, .35, 2.7, 4, 1, .7], [8.6, 16.4, .02, 2.75, 6, 1, .8], [18.4, 23.8, .35, 2.7, 4, 1, .5]]);
  for (const u of [11.1, 12.5, 13.9]) for (const s of BOTH) if (u + s < 14.5 && u + s > 10.5) bar(b, f, u + s * .14 - .02, u + s * .14 + .02, F + .85, F + 1.6, -.1, -.02, 0x8f9493); }
{ const [l, f] = edge([X, Z], [X, -Z]); wall(f, l, [[2, 5.4, .8, 2.6, 2, 1, .5], [7.4, 9.6, .8, 2.6, 2, 1, .2], [11.4, 15, .8, 2.6, 3, 1, .5]]); }
{ const [l, f] = edge([X, -Z], [-X, -Z]); wall(f, l, [[2, 4.6, 1.4, 2.6, 2, 1, .3], [7.5, 9.3, 1.4, 2.6, 2, 1, .3], [15, 17.6, 1.4, 2.6, 2, 1, .3]]); boards(f, 11.4, 12.5, F + .1, F + 2.2, .3); }
{ const [l, f] = edge([-X, -Z], [-X, Z]); wall(f, l, [[2, 5.6, .8, 2.6, 3, 1, .4], [11, 14.8, .8, 2.6, 3, 1, .5]]); }

// Two roof planes: the front one rises past the rear one, with a glazed strip between.
const front = z => H + (Z - z) * SF, rear = z => H + (z + Z) * .22, XO = X + 1.1, ZO = Z + 1.5, zc = zr;
const plane = (z0, z1, y, up, x0 = -XO, x1 = XO) => { // z0 eave, z1 top edge
  const s = Math.sign(z0 - z1), q = (a, c, d = 0) => { const v = [[a, y(z0) + d, z0], [c, y(z0) + d, z0], [c, y(z1) + d, z1], [a, y(z1) + d, z1]]; return s > 0 ? v : v.reverse(); }, n = Math.round((x1 - x0) / .9);
  for (let i = 0; i < n; i++) { const a = x0 + i * (x1 - x0) / n, c = a + (x1 - x0) / n; addQuad(b, ...q(a, c, up), jitter(b, seam, .05)); if (i) { addQuad(b, ...q(a - .03, a - .03).map((v, k) => [v[0] + (((k === 1 || k === 2) === s > 0) ? .03 : 0), v[1] + up + (((k === 1 || k === 2) === s > 0) ? .08 : 0), v[2]]), shade(seam, .75)); addQuad(b, ...q(a, a).map((v, k) => [v[0] + (((k === 1 || k === 2) === s > 0) ? .03 : 0), v[1] + up + (((k === 1 || k === 2) === s > 0) ? 0 : .08), v[2]]), shade(seam, 1.3)); } }
  addQuad(b, ...q(x0, x1).reverse(), 0xa07a57); // boarded underside
  const e = [[x0, 0], [x1, 0]]; const [, f] = s > 0 ? edge([x0, z0], [x1, z0]) : edge([x1, z0], [x0, z0]); panel(b, f, 0, x1 - x0, y(z0) - .06, y(z0) + up + .02, .01, dark);
  for (const [x, k] of [[x0, -1], [x1, 1]]) { const v = [[x, y(z0) - .08, z0], [x, y(z1) - .08, z1], [x, y(z1) + up + .03, z1], [x, y(z0) + up + .03, z0]]; addQuad(b, ...((k > 0) === (s > 0) ? v : v.reverse()), dark); }
};
plane(ZO, zc, front, .26); plane(-ZO, zc, rear, .26);
{ const [l, f] = edge([XO, zc], [-XO, zc]), y0 = rear(zc) + .26, y1 = front(zc); panel(b, f, 0, l, y0, y1 + .26, 0, dark); for (let i = 0; i < 9; i++) { const u = 1.4 + i * 2.7; panel(b, f, u, u + 2.4, y0 + .22, y1 - .1, .03, jitter(b, glass, .12), i % 3 === 1 ? GLOW : 0); } }
// Gable ends above the eaves, exposed rafters under the front eave.
for (const s of BOTH) { const x = s * X, n = 26; for (let i = 0; i < n; i++) { const a = -Z + i * 2 * Z / n + .012, c = a + 2 * Z / n - .024, y = z => (a + c) / 2 > zc ? front(z) : rear(z), v = [[x, H, a], [x, H, c], [x, y(c), c], [x, y(a), a]]; addQuad(b, ...(s > 0 ? v.reverse() : v), jitter(b, board, .11)); } for (const [a, c, y] of [[-Z, zc, rear], [zc, Z, front]]) { const v = [[x, H, a], [x, H, c], [x, y(c), c], [x, y(a), a]], k = x - s * .03; addQuad(b, ...(s > 0 ? v.reverse() : v).map(e => [k, e[1], e[2]]), 0x5b412f); } }
for (let i = 0; i <= 20; i++) { const x = -XO + .35 + i * (2 * XO - .7) / 20; addStrut(b, [x, front(ZO) - .13, ZO - .1], [x, front(Z) - .13, Z], .09, beam); }

// Gabled porch on paired leaning posts.
{
  const w = 4.3, z1 = Z + 4.4, y0 = F + 3.3, r = 2.5, at = u => y0 + r * (1 - Math.abs(u) / (w + .8)), hit = u => Z + 1.5 - (at(u) - front(ZO)) / SF * .999; // where the porch meets the big roof
  for (const s of BOTH) {
    const n = 5, U = i => s * (w + .8) * (1 - i / n);
    for (let i = 0; i < n; i++) { const a = U(i), c = U(i + 1), v = [[a, at(a) + .22, z1 + .7], [c, at(c) + .22, z1 + .7], [c, at(c) + .22, Math.min(ZO, hit(c)) - .1], [a, at(a) + .22, Math.min(ZO, hit(a)) - .1]]; addQuad(b, ...(s < 0 ? v : v.reverse()), jitter(b, seam, .06)); const o = v.map(p => [p[0], p[1] - .22, p[2]]); addQuad(b, ...(s < 0 ? o.reverse() : o), 0xa07a57); }
    const a = U(0), v = [[a, at(a) - .1, z1 + .72], [0, at(0) - .1, z1 + .72], [0, at(0) + .26, z1 + .72], [a, at(a) + .26, z1 + .72]]; addQuad(b, ...(s < 0 ? v : v.reverse()), dark);
    addQuad(b, ...(q => s > 0 ? q : q.reverse())([[a, at(a) - .06, z1 + .7], [a, at(a) - .06, Z + 1], [a, at(a) + .24, Z + 1], [a, at(a) + .24, z1 + .7]]), dark);
    for (const z of [z1, Z + 2.2]) { addStrut(b, [s * 3.1, F, z], [s * 3.9, y0 + .25, z], .15, beam); addStrut(b, [s * 3.1, F, z], [s * 2.2, y0 + 1.1, z], .12, beam); addBox(b, s * 3.1 - .28, s * 3.1 + .28, F, F + .22, z - .28, z + .28, stone); }
    addStrut(b, [s * 4.7, y0 + .1, z1], [0, y0 + r - .12, z1], .14, beam);
  }
  addBox(b, -4.2, 4.2, y0 + .12, y0 + .42, z1 - .12, z1 + .12, beam, 0, { bottom: true }); addBox(b, -.12, .12, y0 + .4, y0 + r - .2, z1 - .1, z1 + .1, beam);
  const f = (u, y, d = 0) => [u, y, z1 + .14 + d]; bar(b, f, -3.05, 3.05, y0 + .02, y0 + .8, -.02, .06, 0x5b4331); signText(b, f, '치유의숲 안내센터', 0, y0 + .18, .48, { d: .08, hex: 0xe9dcc0, gap: .12 });
}

// Terrace of planks on posts, with rails, steps and a ramp to the high side.
const rail = (p, q, h = 1.1) => { const l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = Math.max(1, Math.round(l / 1.7)), up = (v, d) => [v[0], v[1] + d, v[2]]; addStrut(b, up(p, h), up(q, h), .055, beam); for (const k of [.35, .68]) addStrut(b, up(p, h * k), up(q, h * k), .028, plank); for (let i = 0; i <= n; i++) { const v = p.map((a, m) => a + (q[m] - a) * i / n); addBox(b, v[0] - .05, v[0] + .05, v[1] - .05, v[1] + h, v[2] - .05, v[2] + .05, beam); } };
const planks = (x0, x1, z0, z1, y, w = .32) => { const n = Math.round((z1 - z0) / w); for (let i = 0; i < n; i++) { const a = z0 + i * (z1 - z0) / n + .01, c = a + (z1 - z0) / n - .02; addQuad(b, [x0, y, c], [x1, y, c], [x1, y, a], [x0, y, a], jitter(b, plank, .1)); } };
{
  const y = F - .02, z1 = Z + 5.6, x0 = -11.5, x1 = 13.5;
  planks(x0, x1, Z, z1, y, .4); addQuad(b, [x0, y - .02, z1], [x1, y - .02, z1], [x1, y - .02, Z], [x0, y - .02, Z], 0x3f342b); addQuad(b, [x0, y - .3, Z], [x1, y - .3, Z], [x1, y - .3, z1], [x0, y - .3, z1], dark);
  for (const [p, q] of [[[x0, z1], [x1, z1]], [[x1, z1], [x1, Z]], [[x0, Z], [x0, z1]]]) { const [l, f] = edge(p, q); panel(b, f, 0, l, y - .3, y, 0, beam); }
  for (let i = 0; i < 7; i++) for (const z of [z1 - .3, Z + 2.6]) { const x = x0 + .3 + i * (x1 - x0 - .6) / 6, g = ground(x, z); if (y - g > .4) { addBox(b, x - .11, x + .11, g - .2, y - .28, z - .11, z + .11, beam); addBox(b, x - .24, x + .24, Math.max(0, g - .4), g + .1, z - .24, z + .24, stone); } }
  rail([x0, y, z1 - .1], [-2.2, y, z1 - .1]); rail([2.2, y, z1 - .1], [x1, y, z1 - .1]); rail([x0 + .1, y, Z + 2.2], [x0 + .1, y, z1 - .1]); rail([x1 - .1, y, z1 - .1], [x1 - .1, y, Z + 3]);
  const g = ground(0, z1 + 4), n = Math.round((y - g) / .17); for (let i = 1; i < n; i++) addBox(b, -2.1, 2.1, Math.max(0, y - i * .17 - .17), y - i * .17, z1 + (i - 1) * .33, z1 + i * .33 + .03, i % 2 ? 0x9b958b : 0x8f897f, 0);
  for (const s of BOTH) { const p = [s * 2.2, y, z1], q = [s * 2.2, g, z1 + n * .33]; for (const h of [.55, 1]) addStrut(b, [p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]], .045, beam); for (const t of [.02, .5, .98]) { const v = p.map((a, m) => a + (q[m] - a) * t); addBox(b, v[0] - .06, v[0] + .06, v[1] - .3, v[1] + 1.02, v[2] - .06, v[2] + .06, beam); } }
  // Half-log benches.
  for (const x of [-8.6, 8.4]) { addBox(b, x - 1.1, x + 1.1, y + .36, y + .5, z1 - 1.5, z1 - 1.05, 0xa98457, 0, { bottom: true }); for (const s of BOTH) addPolyFrustum(b, { cx: x + s * .75, cz: z1 - 1.27, y0: y, y1: y + .36, r0: .2, r1: .2, sides: 7, hex: 0x7c5a3d }); }
}
// First bays of the raised walk through the trees.
{
  const P = [[13.5, F, Z + 1.6], [19, F + .1, Z + 2.6], [24, F + .25, Z + 5.6], [27, F + .4, Z + 10.4]], w = 1;
  const side = P.map((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(P.length - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[2] - a[2]); return i ? [-(c[2] - a[2]) / l * w, (c[0] - a[0]) / l * w] : [0, w]; });
  for (let i = 0; i + 1 < P.length; i++) {
    const n = 12, at = (t, s, d = 0) => { const m = k => P[i][k] + (P[i + 1][k] - P[i][k]) * t, o = k => side[i][k] + (side[i + 1][k] - side[i][k]) * t; return [m(0) + o(0) * s, m(1) + d, m(2) + o(1) * s]; };
    for (let k = 0; k < n; k++) addQuad(b, at(k / n + .004, 1), at((k + 1) / n - .004, 1), at((k + 1) / n - .004, -1), at(k / n + .004, -1), jitter(b, plank, .1));
    addQuad(b, at(0, -1, -.22), at(1, -1, -.22), at(1, 1, -.22), at(0, 1, -.22), dark);
    for (const s of BOTH) { const v = [at(0, s, -.22), at(1, s, -.22), at(1, s, .02), at(0, s, .02)]; addQuad(b, ...(s > 0 ? v : v.reverse()), beam); rail(at(0, s * .95), at(1, s * .95)); }
    for (const t of i ? [0, .5] : [.5]) for (const s of BOTH) { const v = at(t, s * .8), g = ground(Math.min(22, v[0]), v[2]) - Math.max(0, v[0] - 22) * .06; addBox(b, v[0] - .1, v[0] + .1, Math.max(0, g - .4), v[1] - .2, v[2] - .1, v[2] + .1, beam); }
  }
  const p = P[3], q = side[3], e = s => [p[0] + q[0] * s, p[1], p[2] + q[1] * s]; for (const s of BOTH) { const v = e(s * .8); addBox(b, v[0] - .1, v[0] + .1, 0, v[1] - .2, v[2] - .1, v[2] + .1, beam); }
  rail(e(-.95), e(.95)); // the modelled part ends at a look-out
}
// Trail board: a cypress trunk pair with a carved name plank.
{
  const x = -7.2, z = 18.4, g = ground(x, z), f = (u, y, d = 0) => [x + u, g + y, z + d];
  for (const s of BOTH) { addPolyFrustum(b, { cx: x + s * 1.9, cz: z, y0: Math.max(0, g - .6), y1: g + 2.7, r0: .19, r1: .16, sides: 8, hex: 0x7b5038 }); addPolyFrustum(b, { cx: x + s * 1.9, cz: z, y0: g + 2.7, y1: g + 2.85, r0: .25, r1: .06, sides: 8, hex: dark }); }
  bar(b, f, -1.75, 1.75, 1.65, 2.45, -.07, .07, 0x9c7450); panel(b, (u, y, d) => f(-u, y, -d), -1.75, 1.75, 1.65, 2.45, .07, 0x7f5d40); signText(b, f, '축령산 편백숲', 0, 1.84, .44, { d: .085, hex: 0x3b2b20, gap: .1, w: .13 });
  bar(b, f, -1.75, 1.75, .7, 1.5, -.04, .04, 0x65705a); for (const [u, y, w, h, c] of [[-1.2, .8, .5, .6, 0x91a07c], [-.35, .8, .8, .6, 0xc9c1a4], [.95, .8, 1.1, .6, 0xc9c1a4], [-.35, .95, .6, .05, 0x9a6b45], [-.2, .95, .05, .35, 0x9a6b45], [.9, 1.1, .8, .05, 0x6f7d58], [.7, .9, .05, .25, 0x6f7d58]]) panel(b, f, u - w / 2, u + w / 2, y, y + h, .05 + (h < .4 ? .012 : 0), c);
}
// Lamps on the terrace posts, gutters and down pipes, a stack of cypress billets.
for (const x of [-11.4, -6.8, 6.9, 13.4]) { const z = Z + 5.5, y = F + 1.1; addBox(b, x - .1, x + .1, y, y + .26, z - .1, z + .1, 0xd9c08a, GLOW); addBox(b, x - .16, x + .16, y + .26, y + .32, z - .16, z + .16, dark, 0, { bottom: true }); }
for (const x of [-12.2, 12.2]) { addStrut(b, [x, front(ZO) - .1, ZO + .05], [x, H - .5, Z + .12], .05, seam); addStrut(b, [x, H - .5, Z + .12], [x, F, Z + .12], .05, seam); }
{
  const z = -.2, x = -X - .75, g = Math.max(ground(-X, -4), ground(-X, -2)) - .1, r = .17;
  for (let j = 0; j < 5; j++) for (let i = 0; i < 9 - j % 2; i++) { const c = z + (i + (j % 2) / 2 - 4) * r * 2, y = g + r + j * r * 1.75, hex = jitter(b, 0xb48c5f, .16), n = 7; for (let k = 1; k + 1 < n; k++) { const e = m => { const a = m / n * 6.2832; return [x - .3, y + Math.sin(a) * r, c + Math.cos(a) * r]; }; addTri(b, e(0), e(k), e(k + 1), hex); } }
  addBox(b, x - .27, -X - .04, g - .6, g + 4.6 * r * 1.8, z - 4.4 * r * 2, z + 4.4 * r * 2, 0x6f4c34); for (const s of BOTH) addBox(b, x - .32, -X - .03, g - .6, g + 2, z + s * 1.72 - .06, z + s * 1.72 + .06, beam); addQuad(b, [x - .75, g + 1.95, z - 2.1], [x - .75, g + 1.95, z + 2.1], [-X + .02, g + 2.4, z + 2.1], [-X + .02, g + 2.4, z - 2.1], seam);
}
// Reclining forest beds of cypress slats on the low side of the terrace.
for (const x of [2.8, 5.4]) { const z = Z + 4, y = F; const L = [[-.95, .3], [-.35, .24], [.2, .5], [.85, 1.05]]; for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const t0 = k / 4 + .02, t1 = (k + 1) / 4 - .02, m = (t, j) => L[i][j] + (L[i + 1][j] - L[i][j]) * t; addQuad(b, [x + m(t0, 0), y + m(t0, 1), z + .38], [x + m(t1, 0), y + m(t1, 1), z + .38], [x + m(t1, 0), y + m(t1, 1), z - .38], [x + m(t0, 0), y + m(t0, 1), z - .38], jitter(b, 0xb08a5c, .08)); } for (const s of BOTH) { for (let i = 0; i < 3; i++) addStrut(b, [x + L[i][0], y + L[i][1] - .06, z + s * .34], [x + L[i + 1][0], y + L[i + 1][1] - .06, z + s * .34], .035, beam); for (const [u, h] of [[-.8, .25], [.55, .72]]) addBox(b, x + u - .04, x + u + .04, y, y + h, z + s * .34 - .04, z + s * .34 + .04, beam); } }
await finishModel(b, id, { fine: .8 });
