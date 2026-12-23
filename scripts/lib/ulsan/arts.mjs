// Ulsan Culture and Arts Center: granite halls round a central flight of steps.
import { slab, ribbon, tube, edge, walls, ringArea, GLOW } from '../leveled-kit.mjs';
import { ringWall, prism, grow, parapet } from './shared.mjs';

const G1 = 0xbab4a8, G2 = 0xa49d92, G3 = 0x8b8378, WHITE = 0xd3d0c8, GL = 0x4b6879, FRAME = 0x8e979b, METAL = 0x8fa1a6, SEAM = 0x7b8d93, ROOF = 0x96938a, DARK = 0x3c464d;
// u = east side facing the avenue, v = south, both turned to the mapped outline.
const U = [.954, -.298], V = [.298, .954], at = (u, v) => [U[0] * u + V[0] * v, U[1] * u + V[1] * v];
const P = (u, y, v) => { const [x, z] = at(u, v); return [x, y, z]; }, box = (u0, u1, v0, v1) => [at(u0, v0), at(u1, v0), at(u1, v1), at(u0, v1)];
const across = e => [e.dx, 0, e.dz];

/** Granite wall: plinth, joints, cornice and tall framed windows in pairs of floors. */
function granite(L, e, y0, y1, { bay = 6, win = 2.6, rows = [], hex = G1, plinth = true, skip = null, pil = true } = {}) {
  const { b, d } = L, n = Math.max(1, Math.round(e.len / bay)), w = e.len / n;
  e.quad(b, 0, e.len, y0, y1, 0, hex); if (plinth) e.bar(b, 0, e.len, y0, y0 + .9, 0, .12, G3); e.bar(b, 0, e.len, y1 - .7, y1, 0, .28, WHITE);
  for (let y = y0 + 1.8; y < y1 - 1; y += 2.1) ribbon(d, [e.p(0, y, .02), e.p(e.len, y, .02)], .05, G2);
  for (let k = 0; k < n; k++) {
    if (pil && k) e.bar(b, k * w - .35, k * w + .35, y0, y1 - .7, 0, .22, G2);
    if (skip?.(k)) continue;
    for (const [a, c, lit] of rows) {
      const s = (k + .5) * w - win / 2, t = s + win;
      e.quad(b, s, t, a, c, .05, lit && (k * 7 + Math.round(a)) % lit === 0 ? 0xb9b39c : GL, lit && (k * 7 + Math.round(a)) % lit === 0 ? GLOW : 0);
      e.bar(b, s - .2, t + .2, a - .2, a, 0, .24, WHITE); e.bar(d, s - .16, s, a, c, 0, .16, G3); e.bar(d, t, t + .16, a, c, 0, .16, G3); e.bar(d, s - .16, t + .16, c, c + .18, 0, .16, G3);
      ribbon(d, [e.p((s + t) / 2, a, .09), e.p((s + t) / 2, c, .09)], .08, FRAME, { across: across(e) }); if (c - a > 2.4) ribbon(d, [e.p(s, (a + c) / 2, .09), e.p(t, (a + c) / 2, .09)], .08, FRAME);
    }
  }
}
/** Foyer glazing between stone piers. */
function foyer(L, e, y0, y1, bay = 4.2) {
  const { b, d } = L, n = Math.max(1, Math.round(e.len / bay)), w = e.len / n;
  e.quad(b, 0, e.len, y0, y1, 0, GL);
  for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .35, Math.max(.35, k * w)); e.bar(b, s - .35, s + .35, y0, y1, 0, .55, G1); if (k < n) for (const q of [.33, .67]) ribbon(d, [e.p((k + q) * w, y0, .07), e.p((k + q) * w, y1, .07)], .09, FRAME, { across: across(e) }); }
  for (const y of [y0 + 2.7, y0 + 6.6]) if (y < y1 - .6) { e.bar(b, 0, e.len, y, y + .28, 0, .14, FRAME); }
  for (let k = 0; k < n; k++) if (k % 2 === 0) e.quad(b, k * w + .5, (k + 1) * w - .5, y1 - .75, y1 - .5, .06, 0xe9dfc4, GLOW);
}
/** Hipped metal roof on a hall, with a deep eave and standing seams. */
function hip(L, u0, u1, v0, v1, y, h, o = 1.1) {
  const { b, d } = L, a = box(u0 - o, u1 + o, v0 - o, v1 + o), w = Math.min(u1 - u0, v1 - v0) / 2 * .62, i0 = [u0 + w, v0 + w], i1 = [u1 - w, v1 - w], t = box(i0[0], i1[0], i0[1], i1[1]);
  ringWall(b, a, y - .1, y + .55, WHITE); slab(b, a, y - .1, 0xb3afa6, { down: true });
  a.forEach((p, i) => { const q = a[(i + 1) % 4], r = t[(i + 1) % 4], s = t[i]; b.pushQuad(0, [p[0], y + .55, p[1]], [s[0], y + h, s[1]], [r[0], y + h, r[1]], [q[0], y + .55, q[1]], METAL);
    const n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.1); for (let k = 1; k < n; k++) { const m = k / n, f = (x, z, c) => x + (z - x) * c; ribbon(k % 3 ? d : b, [[f(p[0], q[0], m), y + .6, f(p[1], q[1], m)], [f(s[0], r[0], m), y + h + .05, f(s[1], r[1], m)]], .14, SEAM); } });
  slab(b, t, y + h, METAL); return t;
}

export function arts(L) {
  const { b, d } = L, S = -4, B = 10.6;
  // Two storey base. The gap on the east side holds the steps.
  const low = [[19.6, -77.5], [61.4, -36.8], [61.4, -25.2], [50.6, -25.2], [34, -25.2], [34, 17.8], [50.6, 17.8], [51.6, 65.8], [-17.6, 71.3], [-17.5, 78.4], [-37.9, 79], [-45.6, -34.4], [-39.6, -34.8], [-40.5, -70.7], [-35, -75.6]].map(p => at(...p));
  ringWall(b, grow(low, .25), S, .25, G3); parapet(b, low, B, .9, .5, WHITE, ROOF);
  const rows = [[1.6, 4.2, 5], [6.2, 9, 6]];
  walls(low, (e, i) => {
    if (i === 0) foyer(L, e, .25, B); else if (i === 1 || i === 2) granite(L, e, .25, B, { rows: [], bay: 6 });
    else if (i === 4) return; else if (i === 3 || i === 5) e.quad(b, 0, e.len, .25, B, 0, G1); else granite(L, e, .25, B, { rows, bay: i === 6 ? 6.2 : 6.6, win: i === 13 || i === 14 ? 1.6 : 3 });
  });
  // Large hall: auditorium and the taller stage house behind it.
  const H = 18.6, F = 26; granite(L, edge(at(-12, -72), at(17, -72), 1), B, H, { rows: [], plinth: false }); granite(L, edge(at(17, -72), at(30, -58), 1), B, H, { rows: [[12.4, 16.6, 0]], bay: 6, plinth: false }); granite(L, edge(at(30, -58), at(30, -30), 1), B, H, { rows: [[12.4, 16.6, 4]], bay: 5.6, win: 2.2, plinth: false }); granite(L, edge(at(30, -30), at(-12, -30), 1), B, H, { rows: [], plinth: false });
  slab(b, [[-12, -72], [17, -72], [30, -58], [30, -30], [-12, -30]].map(p => at(...p)), H - .3, ROOF);
  { const r = [[-12, -70.5], [16.2, -70.5], [28.6, -57.2], [28.6, -31.5], [-12, -31.5]], t = [[-12, -62], [10, -62], [19, -53], [19, -40], [-12, -40]]; for (let i = 0; i < 4; i++) b.pushQuad(0, P(r[i][0], H, r[i][1]), P(t[i][0], H + 3.4, t[i][1]), P(t[i + 1][0], H + 3.4, t[i + 1][1]), P(r[i + 1][0], H, r[i + 1][1]), METAL); slab(b, t.map(p => at(...p)), H + 3.4, METAL); ringWall(b, r.map(p => at(...p)), H - .35, H, WHITE);
    for (let i = 0; i < 4; i++) { const n = Math.round(Math.hypot(r[i + 1][0] - r[i][0], r[i + 1][1] - r[i][1]) / 1.8), f = (p, q, m) => P(p[0] + (q[0] - p[0]) * m, 0, p[1] + (q[1] - p[1]) * m); for (let k = 1; k < n; k++) { const x = f(r[i], r[i + 1], k / n), y = f(t[i], t[i + 1], k / n); x[1] = H + .06; y[1] = H + 3.46; ribbon(k % 3 ? d : b, [x, y], .14, SEAM); } } }
  const fly = (u0, u1, v0, v1, y, h) => { walls(box(u0, u1, v0, v1), e => { granite(L, e, B, y, { rows: [], bay: 7.2, plinth: false, hex: 0xc0baae }); for (let k = 0; k < Math.round(e.len / 7.2); k++) { const w = e.len / Math.round(e.len / 7.2); e.quad(b, k * w + 1.6, (k + 1) * w - 1.6, y - 3.2, y - 1.6, .04, DARK); for (const q of [2.8, 2.4, 2]) ribbon(d, [e.p(k * w + 1.6, y - q, .08), e.p((k + 1) * w - 1.6, y - q, .08)], .1, FRAME); } }); hip(L, u0, u1, v0, v1, y, h); };
  fly(-39, -12, -72.5, -30, F, 3.6);
  // Small hall on the south side.
  fly(-34, -13, 33, 63, 19.4, 2.8); walls(box(-13, 14, 34, 62), (e, i) => { if (i !== 3) granite(L, e, B, 14.8, { rows: [], bay: 6.8, plinth: false }); }); hip(L, -12.5, 13.6, 34.4, 61.6, 14.8, 2.4, .6);
  // Exhibition wing roof lights.
  for (let k = 0; k < 5; k++) { const v = 24.5 + k * 8; for (const s of [-1, 1]) b.pushQuad(0, P(21, B + .9, v + s * 2.4), P(21, B + 2.6, v), P(46, B + 2.6, v), P(46, B + .9, v + s * 2.4), s < 0 ? METAL : 0x7a97a5); for (const u of [21, 46]) { b.pushTri(0, P(u, B + .9, v - 2.4), P(u, B + 2.6, v), P(u, B + .9, v + 2.4), WHITE); } ringWall(b, box(21, 46, v - 2.4, v + 2.4), B, B + .9, WHITE); for (let m = 1; m < 8; m++) ribbon(d, [P(21 + m * 3.1, B + .95, v + 2.4), P(21 + m * 3.1, B + 2.65, v)], .1, FRAME); }
  // Steps rise east to west, 39 m wide, to the upper forecourt with the main doors.
  const n = 26, top = 4.3, uo = 71, ui = 58, st = (uo - ui) / n, hh = top / n;
  for (let k = 0; k < n; k++) { const u = uo - k * st, y = (k + 1) * hh; b.pushQuad(0, P(u, k ? y - hh : S, -19), P(u, y, -19), P(u, y, 11.5), P(u, k ? y - hh : S, 11.5), 0xa39b8d, [U[0], 0, U[1]]); b.pushQuad(0, P(u, y, -19), P(u - st, y, -19), P(u - st, y, 11.5), P(u, y, 11.5), k % 2 ? 0xbab1a3 : 0xb4ab9d, [0, 1, 0]); }
  slab(b, box(34, ui, -25.2, 17.8), top, 0xb1a99b);
  for (const [v0, v1] of [[-25.2, -19], [11.5, 17.8]]) { prism(b, box(ui - 7.4, 71, v0, v1), S, top + .1, G1, { top: 0xb1a99b }); parapet(b, box(ui + 1, 71, v0, v1), top + .1, .55, .4, WHITE, 0x6b7a55); for (const u of [62, 67]) { const m = (v0 + v1) / 2; prism(b, box(u - .3, u + .3, m - .3, m + .3), top, top + 1, G3); prism(b, box(u - .4, u + .4, m - .4, m + .4), top + 1, top + 1.7, 0xe9dfc4, { bucket: GLOW }); } }
  for (const v of [-18.8, -8.8, 1.3, 11.3]) { ribbon(b, [P(uo, .95, v), P(ui, top + .95, v)], .1, FRAME); ribbon(d, [P(uo, .55, v), P(ui, top + .55, v)], .05, FRAME); for (let k = 0; k <= 6; k++) { const u = uo - k * 13 / 6, y = k * top / 6; ribbon(d, [P(u, y, v), P(u, y + .95, v)], .07, FRAME, { across: [U[0], 0, U[1]] }); } }
  // Central lobby: tall glass wall behind six columns under a deep stone frame.
  const lob = edge(at(36, -25.2), at(36, 17.8), 1), LH = 15.4;
  foyer(L, lob, top, LH - 1.2, 3.6);
  for (const s of [13, 21.5, 30]) { lob.quad(b, s - 1.7, s + 1.7, top + .02, top + 2.5, .1, 0x2f3b43); for (const o of [-1.7, 0, 1.7]) lob.bar(d, s + o - .05, s + o + .05, top, top + 2.5, .1, .2, WHITE); for (const o of [-.25, .25]) lob.bar(d, s + o - .03, s + o + .03, top + .8, top + 1.7, .12, .24, 0xc7cbcb); }
  for (const [v0, v1] of [[-25.2, -22.2], [14.8, 17.8]]) prism(b, box(34, 52, v0, v1), top, LH - 1.2, G1);
  prism(b, box(33, 53.5, -26.2, 18.8), LH - 1.2, LH + .6, WHITE, { under: true, top: ROOF }); { const e = edge(at(53.5, -26.2), at(53.5, 18.8), 1); e.bar(b, 13, 32, LH - .85, LH + .3, 0, .14, 0x6d6459); e.quad(b, 1, e.len - 1, LH - 1.12, LH - .98, .05, 0xe9dfc4, GLOW); }
  for (let k = 0; k < 6; k++) { const v = -18.7 + k * 6; const [x, z] = at(51, v); tube(b, [[x, top, z], [x, LH - 1.2, z]], .55, G1, { sides: 12 }); prism(b, box(50.2, 51.8, v - .8, v + .8), LH - 1.7, LH - 1.2, WHITE); prism(b, box(50.2, 51.8, v - .8, v + .8), top, top + .4, G3); }
  ringWall(b, box(-10, 33.9, -25.2, 17.8), B, LH, G1); slab(b, box(-10, 34, -25.2, 17.8), LH, ROOF);
  // Glass pyramid over the inner lobby.
  { const r = box(2, 24, -14.7, 7.3), [x, z] = at(13, -3.7); ringWall(b, r, LH, LH + 1, WHITE); r.forEach((p, i) => { const q = r[(i + 1) % 4], a = [p[0], LH + 1, p[1]], c = [q[0], LH + 1, q[1]], t = [x, LH + 7.2, z]; b.pushTri(0, a, t, c, i % 2 ? 0x587888 : 0x6c8b9a); ribbon(b, [a.map((s, k) => s + (k === 1 ? .1 : 0)), t.map((s, k) => s + (k === 1 ? .1 : 0))], .3, WHITE); for (let k = 1; k < 6; k++) { const m = k / 6, j = a.map((s, g) => s + (c[g] - s) * m); ribbon(d, [j.map((s, g) => s + (t[g] - s) * .01 + (g === 1 ? .08 : 0)), t.map((s, g) => s + (g === 1 ? .08 : 0))], .1, FRAME); const l = f => f.map((s, g) => s + (t[g] - s) * m + (g === 1 ? .06 : 0)); ribbon(d, [l(a), l(c)], .1, FRAME); } }); }
  // Plant on the base roof and service doors on the back.
  for (const [u, v] of [[-32, -14], [-32, 0], [-32, 14], [-22, 4]]) { prism(b, box(u - 3, u + 3, v - 2.2, v + 2.2), B, B + 2, 0xa6abab); for (const s of [-1.4, 1.4]) prism(d, box(u + s - .9, u + s + .9, v - .9, v + .9), B + 2, B + 2.3, DARK); }
  { const e = edge(at(-37.9, 79), at(-45.6, -34.4), 1); for (const s of [22, 58, 88]) { e.bar(b, s - 2.6, s + 2.6, .25, 5, 0, .5, 0x6f7a80); e.bar(b, s - 3.2, s + 3.2, 5, 5.35, 0, 2, WHITE); } }
}
