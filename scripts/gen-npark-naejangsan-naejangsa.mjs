// Naejangsan visitor center (opened July 1998, 751.06 m2, one storey over a
// basement), on its OpenStreetMap outline at 35.48793 N, 126.90746 E: a long
// hall along the park road, a rear wall that runs askew and a many-sided room
// at the west corner. Shingle roof, entrance gable, walls and joinery are
// estimated.
import { BOTH, GLOW, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, curtainWall, finishModel, handrail, hexToLinear, jitter, panel, shade, startModel, steps } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1998, [.62, .47, .28]), id = 'npark-naejangsan-naejangsa', L = 1.2, F = 2.3, T = F + 3.5, Rz = 2.6, Ry = 10.6;   // y = 0 is 1.2 m below the pivot
const wall = 0xb9ad98, granite = 0x8f8a80, brown = 0x6a4a3b, dark = 0x40312a, shingle = 0x5a4840, glass = 0x4a5b5e, frame = 0x4a3c34, copper = 0x7b5a48;
const DEM = `.4 .3 0 0 .2 .8 1.2 1.5 2 2.5 2.9 3.4 .4 .3 0 -.3 -.2 .3 .6 1 1.7 2.2 2.8 3.4 .4 .2 -.1 -.4 -.3 -.1 .3 .8 1.4 2 2.6 3.3 .3 .1 -.2 -.4 -.4 -.2 .3 .8 1.4 2 2.7 3.3 .3 0 -.2 -.4 -.3 0 .4 1 1.7 2.3 3 3.6
.4 .3 0 0 0 .3 .9 1.4 2.1 2.8 3.5 4.1 .8 .7 .6 .5 .6 1 1.5 2.2 2.8 3.5 4.2 4.8 1.3 1.3 1.2 1.1 1.3 1.8 2.4 3.2 3.8 4.4 5.1 5.7 2.1 2 1.9 1.9 2 2.6 3.4 4.3 5.1 5.8 6.4 6.9 3 3 2.9 3 3.2 3.8 4.7 5.6 6.4 7.3 7.9 8.4`.split(/\s+/).map(Number);
const ground = (x, z) => { const p = Math.max(0, Math.min(10.99, (x + 30) / 6)), q = Math.max(0, Math.min(8.99, (z + 24) / 6)), i = p | 0, j = q | 0, u = p - i, v = q - j, a = (m, n) => DEM[n * 12 + m]; return (a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v + L; };
const run = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; return [l, (u, y, d = 0) => [p[0] + t[0] * u - t[1] * d, y, p[1] + t[1] * u + t[0] * d]]; };
const put = (s, hex, ...v) => addQuad(b, ...(s < 0 ? v.reverse() : v), hex);
function plinth(f, l, y0, y1) { panel(b, f, 0, l, y0, y1, .02, shade(granite, .6)); const n = Math.max(1, Math.round((y1 - y0) / .55)), h = (y1 - y0) / n, m = Math.max(1, Math.round(l / 1.5)), w = l / m; for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) panel(b, f, i * w + .02, (i + 1) * w - .02, y0 + j * h + .02, y0 + (j + 1) * h - .02, .1, jitter(b, granite, .12)); addQuad(b, f(0, y1, .16), f(l, y1, .16), f(l, y1, 0), f(0, y1, 0), granite); panel(b, f, 0, l, y1 - .1, y1, .16, granite); }

const P = [[-18.8, 9.3], [20.9, 9.4], [24.3, -3.3], [.8, -10.7], [-.5, -7.6], [-5.9, -9.1], [-12.1, -13.8], [-17.5, -11.5], [-18.6, -6.2], [-14.5, -.8]];
P.forEach((p, i) => {
  const q = P[(i + 1) % P.length], [l, f] = run(p, q), room = i >= 5 && i <= 8, H = T + (room ? .7 : .1), n = Math.max(1, Math.round(l / (i ? 3.4 : 3.97))), w = l / n;
  plinth(f, l, 0, F + .5); panel(b, f, 0, l, F + .5, H, 0, wall);
  for (let k = 0; k < n; k++) { const a = k * w, e = a + w, c = (a + e) / 2;
    if (i === 0 && k > 1 && k < 4) continue;   // behind the entrance gable
    if (room) { bar(b, f, c - .9, c + .9, T - .75, T + .05, 0, .06, frame); panel(b, f, c - .8, c + .8, T - .65, T - .05, .07, glass, GLOW); }
    else if (i === 3 || i === 4) { bar(b, f, c - .55, c + .55, F, F + 2.2, 0, .1, frame); panel(b, f, c - .45, c + .45, F + .1, F + 2.1, .11, brown); }
    else { const y0 = F + 1.05; curtainWall(b, f, a + .62, e - .62, y0, T - .5, { cols: 3, rows: 1, glass, frame, lit: .4, d: .05, bar: .07, depth: .07 }); bar(b, f, a + .45, e - .45, y0 - .15, y0, 0, .2, granite); for (const u of [a + .62 + (e - a - 1.24) / 3 * 2]) bar(b, f, u - (e - a) * .16, e - .66, y0 + .62, y0 + .67, .1, .14, frame); }
    bar(b, f, a - .2, a + .2, F + .5, H, 0, .17, jitter(b, granite, .06)); }
  bar(b, f, l - .2, l, F + .5, H, 0, .17, granite); bar(b, f, 0, l, T - .34, T - .16, 0, .12, brown);
});

// Main roof: front slope straight, rear slope down to the askew wall.
const lerp = (c, x) => { for (let i = 1; i < c.length; i++) if (x <= c[i][0]) { const [a, y] = c[i - 1], [d, z] = c[i]; return y + (z - y) * (x - a) / (d - a); } return c.at(-1)[1]; };
const X0 = -20.2, X1 = 24.9, back = x => lerp([[X0, -2.4], [-13, -5.5], [-5, -10.4], [.9, -12.2], [X1, -4.4]], x), front = 10.8, right = z => z > Rz ? 22.6 + (front - z) * .24 : 24.55 + (Rz - z) * .1;
{ const N = 15, xs = k => t => X0 + (k - X0) * t, E = T - .15;
  for (const s of BOTH) { const R = s > 0 ? 11 : 13;
    for (let r = 0; r < R; r++) for (let i = 0; i < N; i++) {
      const t = r / R, g = (r + 1) / R, pt = (u, k, up) => { const zr = s > 0 ? Rz + (front - Rz) * k : 0, x = X0 + (right(s > 0 ? zr : Rz + (back(X1) - Rz) * k) - X0) * u, z = s > 0 ? zr : Rz + (back(x) - Rz) * k; return [x, Ry - (Ry - E) * k + up, z]; };
      const o = (r % 2) * .5 / N, u0 = Math.max(0, i / N - o), u1 = i === N - 1 ? 1 : (i + 1) / N - o;
      put(s, jitter(b, shingle, .13), pt(u0, g, .06), pt(u1, g, .06), pt(u1, t, 0), pt(u0, t, 0));
      if (!r) put(s, dark, pt(i / N, .995, -.03), pt((i + 1) / N, .995, -.03), pt((i + 1) / N, 0, -.03), pt(i / N, 0, -.03));   // felt under the shingles
      if (r === R - 1) { put(s, copper, pt(u0, g, -.3), pt(u1, g, -.3), pt(u1, g, .06), pt(u0, g, .06)); put(s, brown, pt(u0, t - .06, -.3), pt(u1, t - .06, -.3), pt(u1, g, -.3), pt(u0, g, -.3)); }
    } }
  // Ridge cap, bargeboards and boarded gables.
  addBox(b, X0 - .05, right(Rz) + .05, Ry - .1, Ry + .16, Rz - .22, Rz + .22, copper);
  for (const s of BOTH) { const x = z => s < 0 ? X0 : right(z), w = s < 0 ? -18.7 : 22.6, zb = back(s < 0 ? X0 : X1), y = z => z > Rz ? Ry - (Ry - E) * (z - Rz) / (front - Rz) : Ry - (Ry - E) * (Rz - z) / (Rz - zb);
    for (const [a, c] of [[front, Rz], [Rz, zb]]) { put(s, copper, [x(a) + s * .03, y(a) - .34, a], [x(c) + s * .03, y(c) - .34, c], [x(c) + s * .03, y(c) + .1, c], [x(a) + s * .03, y(a) + .1, a]); put(s, dark, [w, y(a) - .32, a], [w, y(c) - .32, c], [x(c), y(c) - .32, c], [x(a), y(a) - .32, a]); }
    const n = 22, z0 = s < 0 ? -1 : -3.4, z1 = 9.3; for (let i = 0; i < n; i++) { const a = z0 + (z1 - z0) * i / n, c = z0 + (z1 - z0) * (i + 1) / n - .03, xs = v => s < 0 ? w - .02 + (Math.min(0, v - 9.3)) * 0 : 20.9 + (9.4 - v) * .268; put(-s, jitter(b, brown, .14), [xs(a), T - .1, a], [xs(c), T - .1, c], [xs(c), Math.max(T, y(c) - .3), c], [xs(a), Math.max(T, y(a) - .3), a]); } }
  for (const x of [4.5, 11.5, 18]) {   // glazed dormers over the display hall
    const y = 8.05, z = 7.35, w = 1.25; addTri(b, [x - w, y - .3, z], [x + w, y - .3, z], [x, y + 1.05, z], dark); addTri(b, [x - w * .72, y - .14, z + .02], [x + w * .72, y - .14, z + .02], [x, y + .78, z + .02], 0x76888a, GLOW); addQuad(b, [x - .03, y - .14, z + .04], [x + .03, y - .14, z + .04], [x + .03, y + .78, z + .04], [x - .03, y + .78, z + .04], frame);
    for (const s of BOTH) { const a = [x + s * (w + .25), y - .5, z + .3], c = [x, y + 1.2, z + .3], d = [x, y + 1.2, 5.1], e = [x + s * (w + .25), y - .5, 7]; put(s, jitter(b, shingle, .1), a, e, d, c); put(s, copper, [a[0], a[1] - .15, a[2]], a, c, [c[0], c[1] - .2, c[2]]); } } }

// Many-sided room with a pyramid roof and a lantern.
{ const C = [-12.9, -7.2], e = T + .55, top = 9.7, N = 10, r = 7.2, p = (i, k) => { const a = i / N * 2 * Math.PI; return [C[0] + Math.cos(a) * r * k, e + (top - e) * (1 - k), C[1] + Math.sin(a) * r * k]; };
  for (let i = 0; i < N; i++) { for (let k = 0; k < 6; k++) { const s = 1 - k * .15, t = s - .15; addQuad(b, p(i + 1, s), p(i, s), p(i, t), p(i + 1, t), jitter(b, shingle, .13)); }
    const a = p(i, 1), c = p(i + 1, 1), lo = v => [v[0], v[1] - .32, v[2]]; addQuad(b, lo(c), lo(a), a, c, copper); addQuad(b, [C[0], e - .32, C[1]], [C[0], e - .32, C[1]], lo(a), lo(c), dark); addStrut(b, p(i, 1), p(i, .1), .07, copper); }
  addPolyFrustum(b, { cx: C[0], cz: C[1], y0: top - .5, y1: top + .2, r0: .8, r1: .8, sides: N, hex: 0x8a8f82, bucket: GLOW, capTop: false }); addPolyFrustum(b, { cx: C[0], cz: C[1], y0: top + .2, y1: top + .85, r0: 1.1, r1: .05, sides: N, hex: copper, capBot: true }); }

// Entrance: a tall timber gable on granite piers with the name across it.
{ const cx = -8.9, z0 = 9.3, z1 = 13.2, w = 5.2, eave = T - .5, top = 10.3, f = (u, y, d = 0) => [cx + u, y, z0 + d], g = (u, y, d = 0) => [cx + u, y, z1 + d];
  addBox(b, cx - w - .4, cx + w + .4, 0, F, z0, z1 + 1, 0x857f75); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) { const s = (2 * w + .8) / 8, a = cx - w - .4 + i * s; addQuad(b, [a + .02, F + .01, z0 + (j + 1) * 1.22], [a + s - .02, F + .01, z0 + (j + 1) * 1.22], [a + s - .02, F + .01, z0 + j * 1.22 + .03], [a + .02, F + .01, z0 + j * 1.22 + .03], jitter(b, 0xa09a8e, .08)); }
  steps(b, { u: cx, w: 2 * w + .4, edge: z1 + 1, y0: 1.75, y1: F, n: 3, tread: .36, base: .4, cheek: false, hex: granite });
  curtainWall(b, f, -4, 4, F, F + 3.2, { cols: 6, rows: 1, glass, frame, lit: .8, d: .2, bar: .08, depth: .1 });
  for (const s of BOTH) { bar(b, f, s * .72 - .66, s * .72 + .66, F + .04, F + 2.45, .2, .34, frame); panel(b, f, s * .72 - .55, s * .72 + .55, F + .16, F + 2.33, .35, 0x8b8f80, GLOW); bar(b, f, s * .16 - .03, s * .16 + .03, F + .8, F + 1.6, .35, .42, 0xa9a596); }
  const Y = u => top - (top - eave) * Math.abs(u) / (w + .5);
  for (const s of BOTH) {
    for (const z of [z1 - .45]) { addBox(b, cx + s * 4.3 - .42, cx + s * 4.3 + .42, F, F + 1.3, z - .42, z + .42, granite); addBox(b, cx + s * 4.3 - .2, cx + s * 4.3 + .2, F + 1.3, eave + .45, z - .2, z + .2, brown); }
    const Q = (u, z, up = 0) => [cx + s * u, Y(u) + up, z], n = 9;
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const a = (w + .5) * i / n, c = (w + .5) * (i + 1) / n, za = 13.9 - j * 1.5, zc = j === 2 ? Math.max(Rz, front - (Ry - Y(a)) / (Ry - T) * (front - Rz) + 0) * 0 + Rz + (Ry - Y(c)) / (Ry - T + .15) * (front - Rz) - .3 : za - 1.5; put(s, jitter(b, shingle, .13), Q(c, za, .06), Q(c, Math.min(za, zc), .06), Q(a, Math.min(za, zc)), Q(a, za)); }
    put(s, copper, Q(w + .5, 13.92, -.36), Q(0, 13.92, -.36), Q(0, 13.92, .1), Q(w + .5, 13.92, .1)); put(-s, dark, Q(w + .5, 13.9, -.3), Q(w + .5, z0, -.3), Q(0, z0, -.3), Q(0, 13.9, -.3));
    put(s, copper, [cx + s * (w + .5), eave - .3, 13.9], [cx + s * (w + .5), eave - .3, z0], [cx + s * (w + .5), eave + .06, z0], [cx + s * (w + .5), eave + .06, 13.9]);
  }
  // Glazed gable with maple-branch ribs that fan from the tie beam.
  const y0 = F + 3.35; bar(b, g, -3.75, 3.75, y0, y0 + 1.15, -.55, -.32, 0x3a2c25); bar(b, (u, y, d) => f(-u, y, 3.9 - d), -3.75, 3.75, y0, y0 + 1.15, .55, .57, dark); signText(b, g, '내장산탐방안내소', 0, y0 + .22, .72, { d: -.29, bucket: GLOW, hex: 0xe6d9ba, w: .1, gap: .2 });
  const yb = y0 + 1.15, half = (top - .4 - yb) / (top - eave) * (w + .5); addTri(b, g(-half, yb, -.5), g(half, yb, -.5), g(0, top - .4, -.5), 0x7c8a84, GLOW); addTri(b, g(half, yb, -.52), g(-half, yb, -.52), g(0, top - .4, -.52), glass);
  for (const a of [-1.1, -.68, -.33, 0, .33, .68, 1.1]) { const k = Math.min(1, .98 / (Math.abs(Math.sin(a)) * (top - .4 - yb) / half + Math.cos(a))) * (top - .4 - yb); addStrut(b, g(0, yb, -.44), g(Math.sin(a) * k, yb + Math.cos(a) * k, -.44), .055, brown); }
  addBox(b, cx - .16, cx + .16, top - .05, top + .18, 4, 13.95, copper);
  handrail(b, [[cx + w + .2, F, z0 + .3], [cx + w + .2, F, z1 + .9]], { hex: 0x7f7a70, step: 1.6, rails: 3 }); handrail(b, [[cx - w - .2, F, z0 + .3], [cx - w - .2, F, z1 + .9]], { hex: 0x7f7a70, step: 1.6, rails: 3 }); }

// Name stone, park map and winter shrubs along the front.
{ const x = 3, z = 15.5, y = ground(x, z), f = (u, v, d) => [x + u, v, z + .3 + d]; addBox(b, x - 2.6, x + 2.6, y - .8, y + .3, z - .6, z + .6, 0x77736a);
  const q = [[-2.3, .3], [-2.4, 1.2], [-1.7, 1.75], [.4, 1.95], [2, 1.6], [2.35, .9], [2.2, .3]]; for (const s of BOTH) for (let i = 1; i < 6; i++) { const v = [q[0], q[i], q[i + 1]].map(a => [x + a[0], y + a[1], z + s * .3]); addTri(b, ...(s < 0 ? v : v.reverse()), 0x969084); }
  for (let i = 0; i < 6; i++) { const [p, r] = [q[i], q[i + 1]]; addQuad(b, [x + p[0], y + p[1], z - .3], [x + r[0], y + r[1], z - .3], [x + r[0], y + r[1], z + .3], [x + p[0], y + p[1], z + .3], jitter(b, granite, .12)); }
  signText(b, f, '내장산국립공원', 0, y + .75, .52, { d: .02, hex: 0x3b3731, w: .07, gap: .14 }); }
{ const x = -17.8, z = 13.6, y = ground(x, z), f = (u, v, d) => [x + u, v, z + d]; for (const s of BOTH) addBox(b, x + s * 1.7 - .1, x + s * 1.7 + .1, y - .5, y + 2.5, z - .1, z + .1, brown);
  bar(b, f, -1.6, 1.6, y + .8, y + 2.3, -.05, .06, brown); panel(b, (u, v, d) => f(-u, v, -.06 - d), -1.6, 1.6, y + .8, y + 2.3, 0, brown); panel(b, f, -1.48, 1.48, y + .9, y + 1.95, .07, 0x99a086); for (const [a, c, h] of [[-1.3, .2, .7], [-.5, .9, .5], [.2, 1.4, .8]]) addTri(b, f(a, y + .95, .08), f(c, y + .95, .08), f((a + c) / 2, y + .95 + h, .08), jitter(b, 0x6d7a5c, .15)); signText(b, f, '탐방 안내도', 0, y + 2.02, .2, { d: .075, hex: 0xe0d8c4, w: .034 });
  for (const s of BOTH) { const v = [[x - 2, y + 2.45, z + s * .5], [x + 2, y + 2.45, z + s * .5], [x + 2, y + 2.8, z], [x - 2, y + 2.8, z]]; put(s, shingle, ...v); put(-s, dark, ...v); } }
for (let i = 0; i < 13; i++) { const x = i < 9 ? 1 + i * 2.3 : -18.6 + (i - 9) * 1.1, z = 11.2 + b.rng() * .5, y = ground(x, z), r = .6 + b.rng() * .3, c = hexToLinear(jitter2()); addPolyFrustum(b, { cx: x, cz: z, y0: y - .4, y1: y + .3, r0: r * .92, r1: r, sides: 7, hex: c, capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .3, y1: y + .62, r0: r, r1: r * .72, sides: 7, hex: shade(c, 1.15), capTop: false }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .62, y1: y + .78, r0: r * .72, r1: r * .25, sides: 7, hex: shade(c, 1.3) }); }
function jitter2() { return [0x4f4a35, 0x5a4a38, 0x474732][b.rng() * 3 | 0]; }
await finishModel(b, id, {});
