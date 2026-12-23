// Water deck and gathering place on the pond of Daegu Technopolis Central Park, Yuga-eup.
// Published: pond of 2013, renewed in June 2020 with a deck path over the water, an earth
// walk and a lit fountain (dailydgnews.com 80624); park of about 64,334 m2 with lighting along
// water and walks (ajunews.com 2026-03-24). Position: the only water in the empty block at the
// middle of the new town (ESA WorldCover land cover, OpenStreetMap roads and buildings, ODbL).
// Estimated: shape and size of the deck, the crescent shade roof, light columns, seats, fountain
// ring, shore stones, colours. Ground heights: terrain model. Frame: true axes, x east, z south.
import { createLeveled, addBox, addPolyFrustum, addStrut, ribbon, surface, edge, addBlob, mulberry32, GLOW } from '../leveled-kit.mjs';
import { tone, ramp } from './hanok.mjs';
import { rail, bench } from './site.mjs';

const WOOD = 0x97775a, STEEL = 0x70777a, STONE = 0xa19a8d, LIGHT = 0xe9dcc0, D = 1.2, R = 10;
// Terrain every 10 m, x from -58 to 52, z from -36 to 34, metres above the origin height of 49.8.
const GX = -58, GZ = -36, G = [[1.8, 2.5, 3.2, 3.8, 4.5, 4.9, 4.9, 4.2, 3, 1.7, 1.6, 2.1], [.6, 1.2, 1.8, 2.3, 2.8, 3.1, 3.3, 2.6, 1.3, .1, 0, .6], [-.6, 0, .4, .5, .6, .9, 1.4, 1.1, .1, -1.1, -1.4, -1], [-1.4, -1.2, -.9, -.9, -.6, -.1, .4, .1, -.6, -1.5, -1.8, -1.5], [-2.1, -1.9, -1.7, -1.5, -1, -.4, 0, -.1, -.6, -1.1, -1.4, -1.4], [-2.5, -2.2, -1.6, -1, -.4, .1, .2, .2, .1, 0, -.5, -.8], [-2.3, -1.5, -.5, .4, 1, 1.2, 1.2, 1.2, 1.2, 1.2, .7, .2], [-1.5, -.4, .9, 2.1, 2.5, 2.5, 2.5, 2.5, 2.5, 2.5, 2, 1.5]];
export const ground = (x, z) => { const u = Math.max(0, Math.min(10.99, (x - GX) / 10)), v = Math.max(0, Math.min(6.99, (z - GZ) / 10)), i = u | 0, j = v | 0, a = u - i, c = v - j; return (G[j][i] * (1 - a) + G[j][i + 1] * a) * (1 - c) + (G[j + 1][i] * (1 - a) + G[j + 1][i + 1] * a) * c; };
/** Deck walks: middle line with height. */
export const WALKS = [[[-9.6, D, 1.5], [-20, .55, 4], [-31, -.35, 3], [-41, -1.18, 1]], [[9.6, D, 1.5], [20, .35, 4.5], [29, -.6, 5], [37, -1.15, 3.5]], [[0, D, 9.6], [.6, D, 16], [0, D + .02, 23]]];

function walk({ b, d }, pts, w = 1.35) {
  const n = pts.length, side = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], c = pts[Math.min(n - 1, i + 1)], l = Math.hypot(c[0] - a[0], c[2] - a[2]); return [-(c[2] - a[2]) / l, (c[0] - a[0]) / l]; }), P = (i, s, y = 0) => [pts[i][0] + side[i][0] * s, pts[i][1] + y, pts[i][2] + side[i][1] * s];
  for (let i = 0; i + 1 < n; i++) {
    b.pushQuad(0, P(i, -w), P(i, w), P(i + 1, w), P(i + 1, -w), WOOD, [0, 1, 0]); b.pushQuad(0, P(i, -w, -.28), P(i, w, -.28), P(i + 1, w, -.28), P(i + 1, -w, -.28), tone(WOOD, .55), [0, -1, 0]);
    const l = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][2] - pts[i][2]), mix = (a, c, t) => a.map((v, k) => v + (c[k] - v) * t);
    for (const s of [-1, 1]) { b.pushQuad(0, P(i, s * w, -.28), P(i + 1, s * w, -.28), P(i + 1, s * w), P(i, s * w), tone(WOOD, .7), [side[i][0] * s, 0, side[i][1] * s]); b.pushQuad(GLOW, P(i, s * (w + .015), -.12), P(i + 1, s * (w + .015), -.12), P(i + 1, s * (w + .015), -.06), P(i, s * (w + .015), -.06), LIGHT, [side[i][0] * s, 0, side[i][1] * s]);
      for (let k = 0; k < l / 3.4; k++) { const p = mix(P(i, s * (w - .25), -.28), P(i + 1, s * (w - .25), -.28), (k + .5) / Math.ceil(l / 3.4)); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: ground(p[0], p[2]) - 1, y1: p[1], r0: .09, r1: .09, sides: 5, hex: STEEL, capTop: false }); } }
    for (let t = .5; t < l; t += .5) d.pushQuad(0, mix(P(i, -w, .006), P(i + 1, -w, .006), t / l), mix(P(i, w, .006), P(i + 1, w, .006), t / l), mix(P(i, w, .006), P(i + 1, w, .006), (t + .03) / l), mix(P(i, -w, .006), P(i + 1, -w, .006), (t + .03) / l), tone(WOOD, .6), [0, 1, 0]);
  }
  for (const s of [-1, 1]) { const q = pts.map((_, i) => P(i, s * (w - .07))); rail({ pushQuad: (...a) => b.pushQuad(...a) }, q, { h: 1.1, gap: 2.6, hex: STEEL, bars: [1], r: .035 }); for (const h of [.3, .55, .8]) ribbon(d, q.map(p => [p[0], p[1] + h, p[2]]), .025, STEEL); }
}
function column({ b }, x, z, h) { const y = ground(x, z); addPolyFrustum(b, { cx: x, cz: z, y0: y - 1, y1: y + .5, r0: .32, r1: .3, sides: 6, hex: STONE }); addBox(b, x - .13, x + .13, y + .5, y + h, z - .13, z + .13, 0x4a5053); for (const s of [-1, 1]) { b.pushQuad(GLOW, [x + s * .135, y + 1.6, z - .05], [x + s * .135, y + 1.6, z + .05], [x + s * .135, y + h - .3, z + .05], [x + s * .135, y + h - .3, z - .05], LIGHT, [s, 0, 0]); b.pushQuad(GLOW, [x - .05, y + 1.6, z + s * .135], [x + .05, y + 1.6, z + s * .135], [x + .05, y + h - .3, z + s * .135], [x - .05, y + h - .3, z + s * .135], LIGHT, [0, 0, s]); } }

export function technopolis() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: .04 }, emissive: [1, .82, .56], seed: 46 }), { b, d } = L, rng = mulberry32(12), N = 28, A = i => i / N * Math.PI * 2, at = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
  // Round deck with a darker ring, fascia, light line, posts.
  for (let i = 0; i < N; i++) { const [a, c] = [A(i), A(i + 1)], m = (a + c) / 2, n = [Math.cos(m), 0, Math.sin(m)];
    b.pushTri(0, [0, D, 0], at(a, 3, D), at(c, 3, D), 0xa9a090, [0, 1, 0]); b.pushQuad(0, at(a, 3, D), at(c, 3, D), at(c, 3.35, D), at(a, 3.35, D), 0x6d6a64, [0, 1, 0]); b.pushQuad(0, at(a, 3.35, D), at(c, 3.35, D), at(c, R, D), at(a, R, D), i % 2 ? WOOD : tone(WOOD, .95), [0, 1, 0]);
    b.pushQuad(0, at(a, R, D - .32), at(c, R, D - .32), at(c, R, D), at(a, R, D), tone(WOOD, .7), n); b.pushQuad(GLOW, at(a, R + .015, D - .14), at(c, R + .015, D - .14), at(c, R + .015, D - .07), at(a, R + .015, D - .07), LIGHT, n); b.pushTri(0, [0, D - .32, 0], at(a, R, D - .32), at(c, R, D - .32), tone(WOOD, .5), [0, -1, 0]);
    for (let r = 3.8; r < R; r += .55) d.pushQuad(0, at(a, r, D + .006), at(c, r, D + .006), at(c, r + .03, D + .006), at(a, r + .03, D + .006), tone(WOOD, .62), [0, 1, 0]);
    if (i % 2) for (const r of [R - .6, 5.5]) { const p = at(a, r, 0); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: ground(p[0], p[2]) - 1, y1: D - .3, r0: .12, r1: .12, sides: 5, hex: STEEL, capTop: false }); } }
  for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, q = k % 2 ? 1.5 : 2.7, e = .18; b.pushTri(0, at(a - e * 2.4, .9, D + .012), at(a, q, D + .012), at(a + e * 2.4, .9, D + .012), k % 2 ? 0x86806f : 0x5f6a6e, [0, 1, 0]); }
  // Rail round the edge, open at the three walks.
  { const gaps = [Math.atan2(1.5, -9.6), Math.atan2(1.5, 9.6), Math.PI / 2], open = a => gaps.some(g => Math.abs(Math.atan2(Math.sin(a - g), Math.cos(a - g))) < .15); let run = []; const flush = () => { if (run.length > 1) { rail(b, run, { h: 1.1, gap: 2.3, hex: STEEL, bars: [1], r: .035 }); for (const h of [.3, .55, .8]) ribbon(d, run.map(p => [p[0], p[1] + h, p[2]]), .025, STEEL); } run = []; };
    const s0 = gaps[0] + .15; for (let i = 0; i <= 56; i++) { const a = s0 + i / 56 * Math.PI * 2; if (open(a) && i && i < 56) flush(); else run.push(at(a, R - .12, D)); } flush(); }
  WALKS.forEach(w => walk(L, w));
  // Crescent shade roof on the north side: posts, curved beams, slats, light under the edge.
  { const a0 = Math.PI * 1.12, a1 = Math.PI * 1.88, M = 14, ri = 5.9, ro = 9.3, top = u => D + 3.25 + .55 * Math.sin(u * Math.PI), an = u => a0 + (a1 - a0) * u, wide = u => .35 + .65 * Math.sin(u * Math.PI) ** .7, inn = u => 7.6 - (7.6 - ri) * wide(u), out = u => 7.6 + (ro - 7.6) * wide(u);
    surface(b, (u, v) => at(an(u), inn(u) + (out(u) - inn(u)) * v, top(u) + .16 + .3 * v), M, 1, 0xc9cac4); surface(b, (u, v) => at(an(u), out(u) + (inn(u) - out(u)) * v, top(u) + .02 + .3 * (1 - v)), M, 1, WOOD);
    for (const [f, y] of [[inn, 0], [out, .3]]) surface(b, (u, v) => at(an(u), f(u), top(u) + y + .02 + .14 * v), M, 1, STEEL);
    surface(b, (u, v) => at(an(.06 + .88 * u), inn(.06 + .88 * u) + .25 + .09 * v, top(.06 + .88 * u) + .025), M, 1, LIGHT, GLOW);
    for (let i = 0; i < 40; i++) { const u = (i + .5) / 40, p = at(an(u), inn(u) + .4, top(u) + .0), q = at(an(u), out(u) - .1, top(u) + .27); ribbon(d, [p, q], .1, tone(WOOD, .75)); }
    for (let i = 0; i < 6; i++) { const u = .1 + .16 * i, p = at(an(u), 7.7, 0); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: D, y1: top(u) + .15, r0: .1, r1: .08, sides: 6, hex: STEEL, capTop: false }); addPolyFrustum(d, { cx: p[0], cz: p[2], y0: D, y1: D + .08, r0: .2, r1: .2, sides: 6, hex: 0x4a5053 }); for (const f of [inn, out]) { const q = at(an(u), 7.7 + (f(u) - 7.7) * .7, top(u) + (f === out ? .22 : .03)); addStrut(d, [p[0], top(u) - .75, p[2]], q, .035, STEEL); } }
    // Curved seat under the roof.
    surface(b, (u, v) => at(an(.12 + .76 * u), 8.35 + .55 * v, D + .45), 10, 1, tone(WOOD, 1.08)); surface(b, (u, v) => at(an(.12 + .76 * u), 8.35, D + .45 * v), 10, 1, STONE); surface(b, (u, v) => at(an(.12 + .76 * u), 8.9, D + .45 * v), 10, 1, STONE); for (const u of [.12, .88]) { const p = at(an(u), 8.35, 0), q = at(an(u), 8.9, 0); b.pushQuad(0, [p[0], D, p[2]], [q[0], D, q[2]], [q[0], D + .45, q[2]], [p[0], D + .45, p[2]], STONE); } }
  for (const [x, z] of [[-5.8, 5.2], [5.8, 5.2]]) bench(L, x, z, D, 2);
  // Light columns at the walk ends and on the south bank.
  column(L, -43.3, -1.6, 6); column(L, -43, 3.4, 6); column(L, 39.6, 1.4, 6); column(L, 39.2, 6.2, 6); column(L, -2.8, 23.6, 5); column(L, 2.8, 23.6, 5);
  // Small paved landing with a blank name stone at the west end.
  { const y = -1.2, q = [[-50, -3], [-41, -3], [-41, 5], [-50, 5]]; b.pushQuad(0, ...q.map(([x, z]) => [x, y, z]), 0xaaa295, [0, 1, 0]); q.forEach((p, i) => { const r = q[(i + 1) % 4], e = edge(p, r, 1); e.quad(b, 0, e.len, y - 1.6, y, 0, 0x8b8478); }); for (let i = 1; i < 6; i++) d.pushQuad(0, [-50 + i * 1.5, y + .006, -3], [-49.97 + i * 1.5, y + .006, -3], [-49.97 + i * 1.5, y + .006, 5], [-50 + i * 1.5, y + .006, 5], 0x7f786c, [0, 1, 0]); for (let i = 1; i < 6; i++) d.pushQuad(0, [-50, y + .006, -3 + i * 1.34], [-41, y + .006, -3 + i * 1.34], [-41, y + .006, -2.97 + i * 1.34], [-50, y + .006, -2.97 + i * 1.34], 0x7f786c, [0, 1, 0]);
    addBox(b, -48.6, -48.1, y - .3, y + 1.5, -1.6, 1.9, 0x77736b); d.pushQuad(0, [-48.08, y + .4, -1.3], [-48.08, y + .4, 1.6], [-48.08, y + 1.25, 1.6], [-48.08, y + 1.25, -1.3], 0xc9c3b4, [1, 0, 0]); bench(L, -45.5, 4.2, y); }
  // Shore stones and dry winter reeds, set on the ground.
  const shore = Array.from({ length: 34 }, (_, i) => { const a = i / 34 * Math.PI * 2 + rng() * .1; return [Math.cos(a) * (24 + rng() * 2.5), Math.sin(a) * (15.5 + rng() * 1.5) - 1]; }).filter(([x, z]) => !WALKS.some(w => w.some((p, i) => i && Math.hypot(x - (p[0] + w[i - 1][0]) / 2, z - (p[2] + w[i - 1][2]) / 2) < 3.6 || Math.hypot(x - p[0], z - p[2]) < 3)));
  shore.forEach(([x, z], i) => { const r = .45 + rng() * .45, g = ground(x, z); addBlob(b, { x, y: g + r * .15, z, rx: r * 1.4, ry: r * .75, rz: r, sub: 0, jit: .2, hex: tone(STONE, .85 + rng() * .25), seed: i + 3 });
    if (i % 3) for (let k = 0; k < 7; k++) { const u = x * .93 + (rng() - .5) * 2, v = z * .93 + (rng() - .5) * 1.6, h = .9 + rng() * .8, y = ground(u, v); d.pushTri(0, [u - .05, y - .1, v], [u + .05, y - .1, v + .03], [u + (rng() - .5) * .4, y + h, v + (rng() - .5) * .3], [0xa8946a, 0x97845c, 0xb5a27c][k % 3]); } });
  // Fountain ring with nozzles, resting west of the deck.
  { const c = [-15.5, -5.5], g = ground(...c) + .3; for (let i = 0; i < 14; i++) { const [a, e] = [i, i + 1].map(v => v / 14 * Math.PI * 2), p = [c[0] + Math.cos(a) * 3, g, c[1] + Math.sin(a) * 3], q = [c[0] + Math.cos(e) * 3, g, c[1] + Math.sin(e) * 3]; addStrut(b, p, q, .09, STEEL); addPolyFrustum(i % 2 ? d : b, { cx: p[0], cz: p[2], y0: g - 1, y1: g + .32, r0: .06, r1: .035, sides: 5, hex: 0x4a5053 }); } addPolyFrustum(b, { cx: c[0], cz: c[1], y0: g - 1, y1: g + .5, r0: .22, r1: .12, sides: 6, hex: 0x4a5053 }); }
  const thin = (x0, x1, z0, z1, h) => [x0, x1, z0, z1, h];
  const plat = [{ pts: Array.from({ length: 14 }, (_, i) => { const p = at(i / 14 * Math.PI * 2, R, 0); return [p[0], p[2]]; }), h: D }, { pts: [[-50, -3], [-41, -3], [-41, 5], [-50, 5]], h: -1.2 }];
  for (const w of WALKS) for (let i = 1; i < w.length; i++) { const [p, q] = [w[i - 1], w[i]], l = Math.hypot(q[0] - p[0], q[2] - p[2]), n = [-(q[2] - p[2]) / l * 1.4, (q[0] - p[0]) / l * 1.4], u = [(q[0] - p[0]) / l * .2, (q[2] - p[2]) / l * .2]; plat.push(ramp([[p[0] + n[0] - u[0], p[2] + n[1] - u[1]], [q[0] + n[0] + u[0], q[2] + n[1] + u[1]], [q[0] - n[0] + u[0], q[2] - n[1] + u[1]], [p[0] - n[0] - u[0], p[2] - n[1] - u[1]]], [p[0], p[2]], p[1], [q[0], q[2]], q[1])); }
  return { L, plat, coll: [thin(-48.6, -48.1, -1.6, 1.9, .4), ...[[-43.3, -1.6], [-43, 3.4], [39.6, 1.4], [39.2, 6.2], [-2.8, 23.6], [2.8, 23.6]].map(([x, z]) => thin(x - .3, x + .3, z - .3, z + .3, 5))], poly: [[-51, -4], [-41, -5], [-28, -12], [-12, -18], [12, -18], [27, -9], [41, 0], [41, 8], [27, 12], [5, 18], [4, 25], [-4, 25], [-6, 18], [-27, 12], [-51, 6]] };
}
