// Entrance of Jeolmul Natural Recreation Forest, Myeongnim-ro 584, Jeju. The
// building tile has three outlines beside the road at the published address side:
// 19 x 10.5 m, 15.5 x 8 m (one storey) and 18 x 12 m, stepping down a slope of
// about one in five. Walls, terraces and stairs follow those outlines and that
// ground. A woodcraft hall, cedar forest, deck paths and lodgings are listed by
// the tourism service; which outline is which, basalt and cedar walls, roofs, the
// log gate, the carved posts and every height above the eaves are estimated.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel } from './lib/honam-kit.mjs';
import { lavaFace } from './lib/jeju-kit.mjs';

const b = startModel(584, [.66, .5, .28]), id = 'forest-jeju-jeolmul', G = 6;
const lava = 0x62605c, cedar = 0x8c5f41, log = 0x9a7350, beam = 0x66462f, dark = 0x3e3630, shingle = 0x4e504f, glass = 0x47595c, stone = 0x8b867c, plank = 0x8a7259;
const GX = [-24, -18, -12, -6, 0, 6, 12, 18, 24, 30], GZ = [-18, -12, -6, 0, 6, 12, 18, 24];
const DEM = `1.7 2.2 2.6 3 3.2 3 2.6 2.2 2 2 .7 1.3 1.8 2.2 2.2 1.9 1.4 1 .6 .7 -.4 .3 .8 1.1 1.1 .7 .2 -.3 -.7 -.8 -1.4 -.8 -.3 .1 0 -.4 -.9 -1.5 -1.9 -2.1
-2.5 -2.1 -1.5 -1.1 -1 -1.4 -1.9 -2.5 -3 -3.4 -3.6 -3.4 -2.9 -2.5 -2.4 -2.6 -3 -3.6 -4.1 -4.4 -4.7 -4.5 -4.3 -3.9 -3.7 -3.9 -4.3 -4.7 -5.2 -5.6 -5.8 -5.7 -5.5 -5.2 -5 -5.2 -5.6 -5.9 -6.4 -6.5`.split(/\s+/).map(Number);
const ground = (x, z) => { const p = Math.max(0, Math.min(8.999, (x + 24) / 6)), q = Math.max(0, Math.min(6.999, (z + 18) / 6)), i = p | 0, j = q | 0, u = p - i, v = q - j, at = (m, n) => DEM[n * 10 + m]; return G + (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v; };
const edge = (p, q) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / l, tz = (q[1] - p[1]) / l; return [l, (u, y, d = 0) => [p[0] + tx * u - tz * d, y, p[1] + tz * u + tx * d]]; };
const post = (f, u0, u1, y0, y1, d0, d1, hex) => { panel(b, f, u0, u1, y0, y1, d1, hex); addQuad(b, f(u0, y0, d0), f(u0, y0, d1), f(u0, y1, d1), f(u0, y1, d0), shade(hex, .86)); addQuad(b, f(u1, y0, d1), f(u1, y0, d0), f(u1, y1, d0), f(u1, y1, d1), shade(hex, .86)); };
const sides = (x0, x1, z0, z1) => [[[x0, z1], [x1, z1]], [[x1, z1], [x1, z0]], [[x1, z0], [x0, z0]], [[x0, z0], [x0, z1]]].map(([p, q]) => edge(p, q));
const stones = (f, u0, u1, y0, y1, size = .95, course = .5) => y1 - y0 > .1 && lavaFace(b, f, u0, u1, y0, y1, 0, { size, course, hex: lava });
// Horizontal cedar boards.
const boards = (f, u0, u1, y0, y1, h = .3) => { if (u1 - u0 < .05 || y1 - y0 < .05) return; const n = Math.max(1, Math.round((y1 - y0) / h)); for (let i = 0; i < n; i++) { const a = y0 + i * (y1 - y0) / n, c = a + (y1 - y0) / n; addQuad(b, f(u0, a, .05), f(u1, a, .05), f(u1, c, .015), f(u0, c, .015), jitter(b, cedar, .1)); } };
function window(f, u0, u1, y0, y1, cols, lit = .5, d = .04) {
  const w = (u1 - u0) / cols; for (let i = 0; i < cols; i++) { const on = b.rng() < lit; panel(b, f, u0 + i * w, u0 + (i + 1) * w, y0, y1, d, on ? shade(0x7c8a80, .8 + b.rng() * .3) : jitter(b, glass, .16), on ? GLOW : 0); }
  for (let i = 0; i <= cols; i++) post(f, u0 + i * w - .045, u0 + i * w + .045, y0, y1, d, d + .09, beam); bar(b, f, u0 - .1, u1 + .1, y0 - .1, y0, 0, d + .14, beam); bar(b, f, u0 - .1, u1 + .1, y1, y1 + .1, 0, d + .1, beam);
}
const door = (f, u, y, w = 1.6, h = 2.25) => { window(f, u - w / 2, u + w / 2, y + .02, y + h, 2, 1); for (const s of BOTH) bar(b, f, u + s * .13 - .02, u + s * .13 + .02, y + .85, y + 1.5, .06, .15, 0x9a9c98); };
// Hipped shingle roof with a slight kick at the eaves, courses showing as steps.
function hipRoof(x0, x1, z0, z1, y, rise, over, rows = 7) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, hx = (x1 - x0) / 2 + over, hz = (z1 - z0) / 2 + over, m = Math.min(hx, hz) - .25, ring = t => { const k = m * t, h = y + rise * (.75 * t + .25 * t * t); return [[cx - hx + k, h, cz + hz - k], [cx + hx - k, h, cz + hz - k], [cx + hx - k, h, cz - hz + k], [cx - hx + k, h, cz - hz + k]]; };
  for (let r = 0; r < rows; r++) { const A = ring(r / rows), B = ring((r + 1) / rows); for (let i = 0; i < 4; i++) { const p = A[i], q = A[(i + 1) % 4], s = B[(i + 1) % 4], t = B[i], n = 4, on = (e, g, u) => e.map((v, k) => v + (g[k] - v) * u); for (let k = 0; k < n; k++) { const up = v => [v[0], v[1] + .06, v[2]]; addQuad(b, up(on(p, q, k / n)), up(on(p, q, (k + 1) / n)), on(t, s, (k + 1) / n), on(t, s, k / n), jitter(b, shingle, .1)); } addQuad(b, p, q, [q[0], q[1] + .06, q[2]], [p[0], p[1] + .06, p[2]], dark); } }
  const A = ring(0); for (let i = 0; i < 4; i++) { const p = A[i], q = A[(i + 1) % 4], d = v => [v[0], v[1] - .22, v[2]]; addQuad(b, d(p), d(q), q, p, beam); for (let k = 0; k < 3; k++) { const [u, w] = [ring(k / 3)[i], ring((k + 1) / 3)[i]]; addStrut(b, [u[0], u[1] + .06, u[2]], [w[0], w[1] + .06, w[2]], .13, 0x3f4241); } }
  addQuad(b, ...[A[3], A[2], A[1], A[0]].map(v => [v[0], v[1] - .22, v[2]]).reverse().map((v, i, a) => a[(4 - i) % 4]), 0x8a6a4c);
  const T = ring(1); addBox(b, T[0][0] - .2, T[1][0] + .2, T[0][1] - .08, T[0][1] + .22, T[2][2] - .05, T[0][2] + .05, 0x3f4241);
}

// ---- Upper house: guide and office, basalt below, cedar above.
{
  const [x0, x1, z0, z1] = [-20.9, -1.9, -16.2, -5.7], F = G + 1.2, F1 = F + 3.2, H = F1 + 2.8;
  sides(x0, x1, z0, z1).forEach(([l, f], s) => {
    const base = Math.max(0, Math.min(ground(...[f(0, 0)[0], f(0, 0)[2]]), ground(f(l, 0)[0], f(l, 0)[2])) - 1.2);
    if (s === 0) { stones(f, 0, 2, base, F1); stones(f, l - 2, l, base, F1); stones(f, 2, l - 2, base, F + .5); stones(f, 2, l - 2, F + 2.6, F1); panel(b, f, 2, l - 2, F + .5, F + 2.6, -.03, shade(lava, .6)); window(f, 2.2, 7.4, F + .6, F + 2.5, 4, .6); door(f, 9.5, F, 2.2, 2.45); window(f, 11.6, l - 2.2, F + .6, F + 2.5, 4, .5); }
    else { stones(f, 0, l, base, F1, 1.25, .62); if (s !== 2) for (const u of [2.4, 6.6]) window(f, u - .8, u + .8, F + 1, F + 2.5, 2, .4); }
    boards(f, 0, l, F1, H); bar(b, f, -.05, l + .05, F1 - .08, F1 + .1, 0, .14, beam);
    for (const u of [.12, l - .12]) post(f, u - .14, u + .14, F1, H, 0, .1, beam);
    const n = s % 2 ? 2 : 5, w = l / n; for (let i = 0; i < n; i++) if (s !== 2 || i % 2 === 0) window(f, i * w + w * .24, (i + 1) * w - w * .24, F1 + .85, F1 + 2.15, 2, .45, .06);
  });
  hipRoof(x0, x1, z0, z1, H + .12, 3, 1.25);
  // Porch on cedar trunks, with steps down to the terrace.
  const px = -11.4, zf = z1 + 3; for (const s of BOTH) addPolyFrustum(b, { cx: px + s * 2.3, cz: zf - .4, y0: F - .02, y1: F + 2.75, r0: .2, r1: .17, sides: 8, hex: log, capTop: false });
  addBox(b, px - 2.9, px + 2.9, F + 2.7, F + 2.95, z1, zf + .1, beam, 0, { bottom: true }); addQuad(b, [px - 3.1, F + 2.95, zf + .3], [px + 3.1, F + 2.95, zf + .3], [px + 3.1, F + 3.35, z1], [px - 3.1, F + 3.35, z1], shingle);
  const f = (u, y, d = 0) => [px + u, y, zf + .1 + d]; bar(b, f, -1.55, 1.55, F + 2.55, F + 3.1, 0, .08, 0x4d3828); signText(b, f, '방문자안내', 0, F + 2.66, .34, { d: .095, hex: 0xe6dabb, gap: .13 });
  addBox(b, px - 2.9, px + 2.9, 0, F, z1, zf, stone); const n = 9; for (let i = 1; i < n; i++) addBox(b, px - 1.6, px + 1.6, 0, F - i * .165, zf + (i - 1) * .26, zf + i * .26, i % 2 ? 0x958f84 : 0x8a8479);
}

// ---- Terrace of basalt in front of the ticket house, stairs through the log gate.
const T = G - .25, TZ = 10.6;
{
  const [l, f] = edge([-12.4, TZ], [4.3, TZ]); stones(f, 0, l, Math.max(0, ground(-12, TZ) - .7), T - .1, 1, .5); addBox(b, -12.4, 10.5, T - .12, T, -1.6, TZ + .08, stone, 0);
  const [l2, f2] = edge([-12.4, -1.6], [-12.4, TZ]); stones(f2, 0, l2, Math.max(0, ground(-12.4, TZ) - .7), T - .1, 1, .5);
  for (let i = 0; i < 9; i++) for (const z of [7.4, 9.1]) addQuad(b, [-12.2 + i * 1.84, T + .012, z + 1.5], [-10.46 + i * 1.84, T + .012, z + 1.5], [-10.46 + i * 1.84, T + .012, z], [-12.2 + i * 1.84, T + .012, z], jitter(b, 0x9a9488, .08));
  const n = 21; for (let i = 1; i < n; i++) { const y = T - i * .165, z = TZ + (i - 1) * .37; if (y < ground(7.4, z + .2) - .1) break; addBox(b, 4.7, 9.5, Math.max(0, y - .6), y, z, z + .39, i % 2 ? 0x958f84 : 0x8a8479); }
  for (const x of [4.5, 9.7]) { const [m, g] = edge([x - .2, TZ], [x + .2, TZ]); void m; void g; for (let i = 0; i < 3; i++) { const z = TZ + i * 1.7, y = T - i * .76 + .35; for (const [side, a, c] of [['r', [x + .2, z + 1.72], [x + .2, z]], ['l', [x - .2, z], [x - .2, z + 1.72]], ['f', [x - .2, z + 1.72], [x + .2, z + 1.72]]]) { const [q, h] = edge(a, c); void side; panel(b, h, 0, q, Math.max(0, ground(x, z + 1.7) - .6), y, 0, jitter(b, lava, .1)); } addBox(b, x - .27, x + .27, y, y + .12, z - .02, z + 1.76, stone); } }
}
// ---- Ticket house: long, low, with a planked canopy.
{
  const [x0, x1, z0, z1] = [-11.4, 4.2, -.8, 7.2], F = T, H = F + 3;
  sides(x0, x1, z0, z1).forEach(([l, f], s) => {
    if (s === 0) {
      stones(f, 0, 1.2, F, H); stones(f, 1.2, 8.2, F, F + .95); stones(f, 8.2, 9, F, H); stones(f, 13.6, l, F, H); window(f, 1.3, 8.1, F + 1.05, F + 2.35, 5, .7); boards(f, 1.2, 8.2, F + 2.45, H); boards(f, 9, 13.6, F + 2.5, H); door(f, 10.4, F, 2, 2.4); window(f, 11.7, 13.4, F + 1.05, F + 2.35, 2, .5); stones(f, 11.6, 13.6, F, F + .95); panel(b, f, 9, 13.6, F, F + 2.5, -.03, shade(cedar, .6));
      bar(b, f, 1.2, 8.2, F + .93, F + 1.02, 0, .38, 0xa1805d); for (const u of [2.7, 4.7, 6.7]) bar(b, f, u - .22, u + .22, F + 1.02, F + 1.14, .06, .16, dark);
    } else { stones(f, 0, l, F - .1, H, 1.2, .6); if (s !== 2) window(f, 3, 5, F + 1.1, F + 2.4, 2, .4); }
  });
  addBox(b, x0 - .7, x1 + .5, H, H + .3, z0 - .6, z1 + 2, beam, 0, { bottom: true }); addBox(b, x0 - .5, x1 + .3, H + .3, H + .36, z0 - .4, z1 + 1.8, 0x5f6b4c); // sedum roof
  for (let i = 0; i < 14; i++) { const x = x0 - .4 + i * 1.18; bar(b, (u, y, d) => [x + u, y, z1 + 2 + d], -.05, .05, H - .16, H, -2, 0, log); }
  for (const x of [x0 - .2, -6.4, -1, x1]) addPolyFrustum(b, { cx: x, cz: z1 + 1.6, y0: T, y1: H - .1, r0: .16, r1: .13, sides: 8, hex: log, capTop: false });
  const f = (u, y, d = 0) => [-6.7 + u, y, z1 + 2 + d]; bar(b, f, -1.1, 1.1, H - .22, H + .46, 0, .08, 0x4d3828); signText(b, f, '매표소', 0, H - .06, .42, { d: .095, hex: 0xe6dabb, gap: .2 });
}
// ---- Log gate over the stairs.
{
  const z = 9.4, y = T; for (const x of [4.95, 9.15]) { for (const [dx, dz, h, r] of [[0, 0, 4.7, .27], [-.42, -.16, 4.1, .2], [.36, -.16, 4.3, .2], [0, -.46, 3.6, .2]]) { addPolyFrustum(b, { cx: x + dx, cz: z + dz, y0: y - .02, y1: y + h, r0: r * 1.1, r1: r * .92, sides: 9, hex: jitter(b, 0x855a3e, .1), capTop: false }); addPolyFrustum(b, { cx: x + dx, cz: z + dz, y0: y + h, y1: y + h + .02, r0: r * .92, r1: r * .9, sides: 9, hex: 0xb99467 }); } addPolyFrustum(b, { cx: x, cz: z - .12, y0: y, y1: y + .5, r0: .85, r1: .72, sides: 9, hex: lava }); }
  for (const [h, r, o] of [[3.45, .17, .55], [4.45, .22, .95]]) addStrut(b, [4.95 - o, y + h, z], [9.15 + o * .8, y + h, z], r, 0x94694a);
  const f = (u, v, d = 0) => [7.05 + u, y + v, z + .2 + d], P = [[-1.98, 3.5], [1.9, 3.44], [2, 4.26], [-1.88, 4.38]]; addQuad(b, ...P.map(p => f(p[0], p[1], .1)), 0xa88058); addQuad(b, ...P.map(p => f(p[0], p[1], -.45)).reverse(), 0x7d5c40); P.forEach((p, i) => { const q = P[(i + 1) % 4]; addQuad(b, f(...p, -.45), f(...q, -.45), f(...q, .1), f(...p, .1), 0x6b4a32); });
  signText(b, f, '절물자연휴양림', 0, 3.68, .43, { d: .115, hex: 0x33271e, gap: .1, w: .14 });
}
// ---- Lower house: woodcraft hall, a basalt ground floor under a gabled cedar loft.
{
  const [x0, x1, z0, z1] = [10.6, 28.6, .5, 12.6], F = G - 3.4, F1 = F + 3.2, H = F1 + 2.6, cz = (z0 + z1) / 2, hz = (z1 - z0) / 2, R = 3, ov = 1.2, at = z => H + R * (1 - Math.abs(z - cz) / hz);
  sides(x0, x1, z0, z1).forEach(([l, f], s) => {
    if (s === 0) { stones(f, 0, l, Math.max(0, ground(28, 12.6) - .8), F + .06, 1.2, .5); for (const [a, c] of [[0, 1.2], [6, 7], [11, 12], [16.8, l]]) stones(f, a, c, F, F1); for (const [a, c] of [[1.2, 6], [12, 16.8]]) { stones(f, a, c, F, F + .7); window(f, a + .1, c - .1, F + .8, F + 2.6, 4, .55); boards(f, a, c, F + 2.7, F1); } window(f, 7.1, 10.9, F + .04, F + 2.6, 4, .8); boards(f, 7, 11, F + 2.7, F1); }
    else stones(f, 0, l, s === 3 ? G - 3.6 : F, F1, 1.3, .62);
    boards(f, 0, l, F1, H); bar(b, f, -.05, l + .05, F1 - .1, F1 + .1, 0, .16, beam); for (const u of [.14, l - .14]) post(f, u - .16, u + .16, F1, H, 0, .12, beam);
    if (s === 0) for (const u of [1.6, 6.8, 12]) window(f, u, u + 4.2, F1 + .15, F1 + 2.1, 3, .5, .06); if (s === 1) window(f, 3.6, 8.4, F1 + .7, F1 + 2.1, 4, .4, .06); if (s === 2) for (const u of [2, 8, 14]) window(f, u, u + 1.8, F1 + .8, F1 + 2, 2, .3, .06); if (s === 3) door(f, 4, F1, 2, 2.3);
    if (s % 2) { const g = (u, y, d = 0) => f(u, y, d), n = 10; for (let i = 0; i < n; i++) { const a = i * l / n, c = (i + 1) * l / n, h = u => H + R * (1 - Math.abs(u - l / 2) / (l / 2)); addQuad(b, g(a, H, .02), g(c, H, .02), g(c, h(c), .02), g(a, h(a), .02), jitter(b, cedar, .1)); } const k = l / 2; bar(b, g, k - .12, k + .12, H, H + R - .1, 0, .16, beam); bar(b, g, k - 3.2, k + 3.2, H + 1.2, H + 1.42, 0, .18, beam); }
  });
  const X0 = x0 - .4, X1 = x1 + ov, e = .95; for (const s of BOTH) { const n = 18, rows = 4, P = (x, t, up = 0) => [x, H + R + .16 - (R + e * R / hz) * t + up, cz + s * (hz + e) * t], q = (...v) => addQuad(b, ...(s > 0 ? v : v.reverse()), jitter(b, shingle, .1)); for (let r = 0; r < rows; r++) for (let i = 0; i < n / 2; i++) { const a = X0 + i * (X1 - X0) * 2 / n, c = a + (X1 - X0) * 2 / n; q(P(a, (r + 1) / rows, .07), P(c, (r + 1) / rows, .07), P(c, r / rows), P(a, r / rows)); } for (let r = 1; r <= rows; r++) q(P(X0, r / rows, r === rows ? -.2 : -.01), P(X1, r / rows, r === rows ? -.2 : -.01), P(X1, r / rows, .07), P(X0, r / rows, .07)); addQuad(b, ...(s > 0 ? [P(X0, 0, -.14), P(X1, 0, -.14), P(X1, 1, -.2), P(X0, 1, -.2)] : [P(X1, 0, -.14), P(X0, 0, -.14), P(X0, 1, -.2), P(X1, 1, -.2)]), 0x8a6a4c); for (const x of [X0, X1]) addStrut(b, P(x, 0, -.02), P(x, 1, -.06), .16, beam); }
  addBox(b, X0, X1, H + R + .08, H + R + .3, cz - .16, cz + .16, 0x3f4241);
  // Open porch along the front on cedar trunks.
  for (let i = 0; i < 6; i++) { const x = x0 + .5 + i * (x1 - x0 - 1) / 5; addPolyFrustum(b, { cx: x, cz: z1 + 2, y0: Math.max(0, F - .3), y1: F1 - .35, r0: .2, r1: .17, sides: 8, hex: log, capTop: false }); }
  addQuad(b, [x0 - .1, F1 - .38, z1 + 2.6], [x1 + .3, F1 - .38, z1 + 2.6], [x1 + .3, F1 + .02, z1 + .1], [x0 - .3, F1 + .02, z1 + .1], shingle); addQuad(b, [x1 + .3, F1 - .46, z1 + 2.6], [x0 - .3, F1 - .46, z1 + 2.6], [x0 - .3, F1 - .06, z1 + .05], [x1 + .3, F1 - .06, z1 + .05], 0x8a6a4c); addBox(b, x0 - .3, x1 + .3, F1 - .55, F1 - .37, z1 + 2.5, z1 + 2.64, beam, 0, { bottom: true });
  addBox(b, x0, x1, 0, F, z1, z1 + 2.4, stone); { const [l, f] = edge([x0, z1 + 2.41], [x1, z1 + 2.41]); stones(f, 0, l, 0.02, F - .12, 1.3, .6); } for (let i = 1; i < 11; i++) addBox(b, 17.6, 21.6, 0, F - i * .165, z1 + 2.4 + (i - 1) * .33, z1 + 2.4 + i * .33, i % 2 ? 0x958f84 : 0x8a8479);
  const f = (u, y, d = 0) => [19.6 + u, y, z1 + 2.66 + d]; bar(b, f, -2, 2, F1 - .62, F1 - .02, 0, .08, 0x4d3828); signText(b, f, '목공예체험장', 0, F1 - .5, .36, { d: .095, hex: 0xe6dabb, gap: .13 });
}
// ---- Carved cedar guardian posts below the terrace, each with its own face.
[[-11.2, 0], [-8.9, 1], [-6.6, 2], [-4.3, 0], [-2, 1], [.3, 2]].forEach(([x, k], i) => {
  const z = 13.2 + (i % 2) * .5, y = ground(x, z), h = 2.5 + (i * 7 % 4) * .22, r = .27, f = (u, v, d = 0) => [x + u, y + v, z + r * .92 + d], hex = jitter(b, 0x9b714d, .12);
  addPolyFrustum(b, { cx: x, cz: z, y0: y - .5, y1: y + h - .5, r0: r * 1.08, r1: r, sides: 8, hex, capTop: false, angleOff: Math.PI / 8 }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h - .5, y1: y + h - .38, r0: r * 1.6, r1: r * 1.5, sides: 8, hex: dark }); addPolyFrustum(b, { cx: x, cz: z, y0: y + h - .38, y1: y + h, r0: r * .95, r1: r * (k ? .35 : .8), sides: 8, hex: k === 1 ? 0x6b4a34 : dark });
  for (const s of BOTH) { const e = h - .82; addTri(b, ...(s > 0 ? [f(.04, e + .16, .05), f(.24, e + .13, .02), f(.22, e + .25, .02)] : [f(-.24, e + .13, .02), f(-.04, e + .16, .05), f(-.22, e + .25, .02)]), dark); bar(b, f, s * .12 - .07, s * .12 + .07, e - .02, e + .1, 0, .07, 0xd9cdb0); panel(b, f, s * .12 - .032, s * .12 + .032, e + .005, e + .075, .075, dark); }
  const nz = h - 1.12; addTri(b, f(-.1, nz, .02), f(0, nz, .2), f(0, nz + .3, .04), 0xa97d56); addTri(b, f(0, nz, .2), f(.1, nz, .02), f(0, nz + .3, .04), 0x8a6242); addTri(b, f(.1, nz, .02), f(0, nz, .2), f(-.1, nz, .02), dark);
  bar(b, f, -.17, .17, nz - .2, nz - .07, 0, .05, [0x7a3a2c, dark, 0x7a3a2c][k]); if (k !== 1) for (let t = 0; t < 4; t++) panel(b, f, -.14 + t * .075, -.085 + t * .075, nz - .15, nz - .08, .056, 0xd9cdb0); else for (const s of BOTH) addTri(b, f(s * .02, nz - .05, .06), f(s * .2, nz - .1, .03), f(s * .1, nz + .01, .05), dark);
  ['숲', '물', '길', '삼', '나', '무'].slice(i, i + 1).forEach(c => signText(b, f, c, 0, h - 1.95, .32, { d: .02, hex: 0x3b2a1f, w: .13 }));
});
// ---- Path into the forest behind the gate, edged with cedar logs.
for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x0 = 5.2 + j * 1.5, z0 = -3.2 - i * 1.6, y = (x, z) => ground(x, z) + .06; addQuad(b, [x0, y(x0, z0 + 1.56), z0 + 1.56], [x0 + 1.46, y(x0 + 1.46, z0 + 1.56), z0 + 1.56], [x0 + 1.46, y(x0 + 1.46, z0), z0], [x0, y(x0, z0), z0], jitter(b, i % 2 ? 0x8d7f6c : plank, .1)); }
for (const x of [4.95, 9.95]) for (let i = 0; i < 4; i++) { const z = -1.8 - i * 3.6; addStrut(b, [x, ground(x, z) + .16, z], [x, ground(x, z - 3.4) + .16, z - 3.4], .16, 0x7c5a40); }
await finishModel(b, id, { fine: .8 });
