// Jade Garden arboretum, Chuncheon: the Tuscan-style visitor centre across the valley mouth and the water garden behind it.
// +Z faces the arrival road. The Tuscan manner and a formal garden with a water channel are published; the plan,
// tower, storeys, planting and exact place in the valley are estimated.
import { createKit, lerp } from './regional-landmarks/gangwon/chuncheon-kit.mjs';

const K = createKit({ seed: 2011, emissive: [.86, .64, .36], rough: .84, metal: 0 });
const WALL = '#c99f73', WALL2 = '#b98a60', BRICK = '#9c5b3f', TRIM = '#d9c6a4', QUOIN = '#cdb692', TILE = '#b0623c', RIDGE = '#94502f', WOOD = '#5a3d2a', SHUT = '#4d6350', IRON = '#33302d', PAVE = '#b8a689', PAVE2 = '#a58f72', HEDGE = '#48683a', GRASS = '#6f8a49', WATER = '#3b6d70';
const arch = (x, r, y, z0, hex, seg = 6, w = .34) => { for (let i = 0; i < seg; i++) { const a = Math.PI * i / seg, e = Math.PI * (i + 1) / seg, p = (t, q) => [x + Math.cos(t) * q, y + Math.sin(t) * q, z0]; K.q(p(a, r), p(a, r + w), p(e, r + w), p(e, r), hex, .92 + (i % 2) * .16); } };
const disc = (x, r, y, z, hex, glow) => { for (let i = 0; i < 6; i++) { const a = Math.PI * i / 6, e = Math.PI * (i + 1) / 6, m = (a + e) / 2, P = t => [x + Math.cos(t) * r, y + Math.sin(t) * r, z]; glow ? K.glow([x, y, z], P(a), P(m), P(e), hex, .55) : K.q([x, y, z], P(a), P(m), P(e), hex); } };
/** Wall [a,b] at height y..y+h: stone courses, quoins, arched or shuttered openings [x, w, h, sill, kind]. */
const wall = (p, q, y, h, open, { hex = WALL, down = 0 } = {}) => K.face(p, q, y, w => {
  const xs = [0, ...open.flatMap(o => [o[0] - o[1] / 2, o[0] + o[1] / 2]), w];
  const rows = Math.round(h / 1.5); for (let i = 0; i < xs.length; i += 2) if (xs[i + 1] - xs[i] > .02) for (let r = 0; r < rows; r++) K.q([xs[i], h * r / rows, 0], [xs[i + 1], h * r / rows, 0], [xs[i + 1], h * (r + 1) / rows, 0], [xs[i], h * (r + 1) / rows, 0], r % 3 === 1 ? WALL2 : hex, .95 + K.rng() * .12);
  if (down) K.q([0, -down, 0], [w, -down, 0], [w, 0, 0], [0, 0, 0], '#8d7a62');
  for (const [x, ow, oh, sill, kind] of open) {
    const a = x - ow / 2, e = x + ow / 2, r = ow / 2, D = -.42, top = sill + oh, round = kind !== 'sq', cap = round ? top + r : top;
    if (sill > .05) K.q([a, 0, 0], [e, 0, 0], [e, sill, 0], [a, sill, 0], hex); K.q([a, cap, 0], [e, cap, 0], [e, h, 0], [a, h, 0], hex);
    if (round) for (let i = 0; i < 4; i++) { const t = Math.PI * i / 4, u = Math.PI * (i + 1) / 4; K.q([x + Math.cos(t) * r, top + Math.sin(t) * r, 0], [x + Math.cos(t) * r, cap, 0], [x + Math.cos(u) * r, cap, 0], [x + Math.cos(u) * r, top + Math.sin(u) * r, 0], hex); K.q([x + Math.cos(t) * r, top + Math.sin(t) * r, D], [x + Math.cos(u) * r, top + Math.sin(u) * r, D], [x + Math.cos(u) * r, top + Math.sin(u) * r, 0], [x + Math.cos(t) * r, top + Math.sin(t) * r, 0], BRICK, .6); }
    for (const s of [a, e]) K.q([s, sill, D], [s, sill, 0], [s, top, 0], [s, top, D], BRICK, .66);
    if (round) arch(x, r, top, .05, BRICK); else K.box(a - .15, e + .15, top, top + .24, 0, .07, BRICK, 'stb');
    if (kind === 'gate') continue;
    const lit = K.rng() < .45, g = [[a, sill, D], [e, sill, D], [e, top, D], [a, top, D]]; lit ? K.glow(...g, '#caa76c', .6) : K.q(...g, '#39484a', .9 + K.rng() * .4); if (round) disc(x, r, top, D, lit ? '#caa76c' : '#39484a', lit);
    for (const t of ow > 1.7 ? [.25, .5, .75] : [.5]) K.box(lerp(a, e, t) - .045, lerp(a, e, t) + .045, sill, top + (round ? r * Math.sqrt(1 - (2 * t - 1) ** 2) : 0), D, D + .07, WOOD, 'sew'); K.box(a, e, top - .05, top + .05, D, D + .08, WOOD, 'stb'); if (oh > 1.8) K.box(a, e, sill + oh * .5 - .04, sill + oh * .5 + .04, D, D + .07, WOOD, 'st');
    if (sill > .3) K.box(a - .14, e + .14, sill - .14, sill, D, .14, TRIM, 'stew');
    if (kind === 'shut') for (const s of [-1, 1]) { const b = s < 0 ? a - ow * .52 : e + .04; K.box(b, b + ow * .48, sill, top, .02, .09, SHUT, 'stew'); for (let i = 1; i < 3; i++) K.box(b + .06, b + ow * .48 - .06, lerp(sill, top, i / 5) - .02, lerp(sill, top, i / 5) + .02, .09, .11, '#3a4c3d', 's'); }
  }
  for (const [x, s] of [[0, 1], [w, -1]]) for (let r = 0; r < Math.floor(h / .7); r++) { const l = r % 2 ? .8 : .48; K.box(Math.min(x, x + s * l), Math.max(x, x + s * l), r * .7 + .02, r * .7 + .68, 0, .05, QUOIN, 's'); }
  K.box(-.12, w + .12, h - .32, h, 0, .22, TRIM, 'sbew');
});
/** Hipped barrel-tile roof on a rectangle, with rafter tails. */
const hip = (x0, x1, z0, z1, y, rise, o = 1) => {
  const a = x0 - o, e = x1 + o, n = z0 - o, s = z1 + o, W = e - a, D = s - n, lx = W > D, in_ = Math.min(W, D) / 2, cx = (a + e) / 2, cz = (n + s) / 2;
  const R0 = lx ? [a + in_, y + rise, cz] : [cx, y + rise, n + in_], R1 = lx ? [e - in_, y + rise, cz] : [cx, y + rise, s - in_], L = (p, q) => u => p.map((v, i) => lerp(v, q[i], u));
  const C = { sw: [a, y, s], se: [e, y, s], ne: [e, y, n], nw: [a, y, n] };
  for (const [p, q, r0, r1] of [[C.sw, C.se, lx ? R0 : R1, R1], [C.se, C.ne, R1, lx ? R1 : R0], [C.ne, C.nw, lx ? R1 : R0, R0], [C.nw, C.sw, R0, lx ? R0 : R1]]) {
    const w = Math.hypot(q[0] - p[0], q[2] - p[2]); K.slope(L(p, q), L(r0, r1), w, { sag: 0, pitch: .95, segs: 1, hex: TILE, eave: RIDGE, lift: .12 });
    const k = Math.round(w / 1.9), inn = [cx - (p[0] + q[0]) / 2, cz - (p[2] + q[2]) / 2], l = Math.hypot(...inn); for (let i = 1; i < k; i++) { const m = L(p, q)(i / k); K.beam([m[0] + inn[0] / l * .08, y - .2, m[2] + inn[1] / l * .08], [m[0] + inn[0] / l * o, y - .06, m[2] + inn[1] / l * o], .13, .16, WOOD); }
  }
  K.q(C.nw.map((v, i) => i === 1 ? y - .08 : v), C.ne.map((v, i) => i === 1 ? y - .08 : v), C.se.map((v, i) => i === 1 ? y - .08 : v), C.sw.map((v, i) => i === 1 ? y - .08 : v), WOOD, .6);
  for (const [p, q] of [[C.sw, lx ? R0 : R1], [C.nw, R0], [C.se, R1], [C.ne, lx ? R1 : R0], [R0, R1]]) if (Math.hypot(...p.map((v, i) => v - q[i])) > .1) K.beam([p[0], p[1] + .12, p[2]], [q[0], q[1] + .12, q[2]], .34, .26, RIDGE);
};
const lamp = (x, y, z, h = 3.4) => { K.cyl(x, z, y, y + h, .07, .05, 6, IRON, { cap: false }); K.cyl(x, z, y, y + .4, .16, .1, 6, IRON); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, P = (t, r, v) => [x + Math.cos(t) * r, v, z + Math.sin(t) * r]; K.glow(P(a + 1.57, .14, y + h), P(a, .14, y + h), P(a, .22, y + h + .5), P(a + 1.57, .22, y + h + .5), '#ffd48c'); } K.cyl(x, z, y + h + .5, y + h + .75, .3, .04, 6, IRON); };
const cypress = (x, y, z, h) => { K.cyl(x, z, y, y + h * .16, h * .05, h * .1, 7, '#355236', { cap: false }); K.cyl(x, z, y + h * .16, y + h * .5, h * .1, h * .085, 7, '#3c5b3a', { cap: false }); K.cyl(x, z, y + h * .5, y + h, h * .085, .03, 7, '#44653f', { cap: false }); };
const urn = (x, y, z) => { K.box(x - .3, x + .3, y, y + .7, z - .3, z + .3, TRIM); K.cyl(x, z, y + .7, y + 1.25, .16, .4, 8, BRICK, { cap: false }); K.cyl(x, z, y + 1.2, y + 1.75, .42, .12, 6, '#64843f'); };

// central gate block with an arched way through, two wings, tower
const F1 = 4.3, H2 = 7.6;
wall([-7, 3], [7, 3], 0, 8.6, [[7, 4.4, 2.9, 0, 'gate']], { down: 4 }); K.in(0, 0, 0, Math.PI, () => wall([-7, 13], [7, 13], 0, 8.6, [[7, 4.4, 2.9, 0, 'gate']], { down: 2 }));
K.in(0, 0, 3.05, 0, () => { for (const x of [-4.5, 0, 4.5]) { K.box(x - .62, x + .62, 6, 7.5, 0, .02, x ? '#39484a' : '#caa76c', 's'); K.box(x - .78, x + .78, 5.85, 6, 0, .16, TRIM, 'stew'); K.box(x - .04, x + .04, 6, 7.5, .02, .06, WOOD, 's'); arch(x, .62, 7.5, .03, BRICK, 6, .22); disc(x, .62, 7.5, .02, '#39484a'); } for (const x of [-5.6, 5.6]) { K.box(x - .1, x + .1, 2.9, 3.1, 0, .5, IRON, 'nsewt'); K.glow([x - .16, 2.4, .56], [x + .16, 2.4, .56], [x + .16, 2.9, .56], [x - .16, 2.9, .56], '#ffd48c'); K.box(x - .16, x + .16, 2.4, 2.9, .3, .55, IRON, 'new'); } });
for (const s of [-1, 1]) { K.q([s * 2.2, 0, -13], [s * 2.2, 0, 3], [s * 2.2, 2.9, 3], [s * 2.2, 2.9, -13], WALL2, .75); for (const x of [2.7, 6.6]) K.box(s * x - .1, s * x + .1, 8.6, 8.8, 3, 3.1, TRIM); }
for (let i = 0; i < 6; i++) { const t = Math.PI * i / 6, u = Math.PI * (i + 1) / 6, P = (a, z) => [Math.cos(a) * 2.2, 2.9 + Math.sin(a) * 2.2, z]; for (let j = 0; j < 4; j++) K.q(P(t, 3 - j * 4), P(t, -1 - j * 4), P(u, -1 - j * 4), P(u, 3 - j * 4), BRICK, .55 + (j % 2) * .06); }
K.box(-2.2, 2.2, -.1, .02, -13, 3, PAVE2, 't'); for (const s of [-1, 1]) K.face([s * 7, s > 0 ? 3 : -13], [s * 7, s > 0 ? -13 : 3], 5, w => { for (let r = 0; r < 3; r++) K.q([0, r * 1.2, 0], [w, r * 1.2, 0], [w, r * 1.2 + 1.2, 0], [0, r * 1.2 + 1.2, 0], WALL); });
hip(-7, 7, -13, 3, 8.6, 3.3);
K.face([-7, 3.12], [7, 3.12], 0, w => { K.box(3.2, 10.8, 5.62, 5.66, 0, .1, TRIM, 'st'); });
const wing = (x0, x1, z0, z1, f, two, side) => {
  const h = two ? H2 : F1 + .4, W = x1 - x0, n = Math.round(W / 3.6), at = i => W * (i + .5) / n, o1 = Array.from({ length: n }, (_, i) => [at(i), 1.9, 1.75, .35, 'arch']);
  wall([x0, z1], [x1, z1], 0, F1, o1, { down: 4.2 }); wall([x1, z0], [x0, z0], 0, F1, o1.slice(0, 2), { down: 3 });
  const D = z1 - z0, m = Math.round(D / 4), ends = Array.from({ length: m }, (_, i) => [D * (i + .5) / m, 1.5, 1.7, .5, 'arch']); side < 0 ? wall([x0, z0], [x0, z1], 0, F1, ends, { down: 4 }) : wall([x1, z1], [x1, z0], 0, F1, ends, { down: 4 });
  if (two) { const o2 = Array.from({ length: n }, (_, i) => [at(i), 1.05, 1.5, .75, 'shut']), y = F1, hh = H2 - F1; wall([x0, z1], [x1, z1], y, hh, o2); wall([x1, z0], [x0, z0], y, hh, o2.slice(0, 2)); const e2 = Array.from({ length: m }, (_, i) => [D * (i + .5) / m, 1, 1.5, .75, 'sq']); wall([x0, z0], [x0, z1], y, hh, e2); wall([x1, z1], [x1, z0], y, hh, e2); }
  hip(x0, x1, z0, z1, h - (two ? 0 : .4), two ? 2.6 : 2.3);
};
wing(-22, -7, -11, .6, 0, true, -1); wing(7, 20, -10.4, 0, 0, false, 1);
// lookout tower on the left wing
{ const c = -17.6, z = -14, r = 2.6, T = 13.2; for (const [p, q] of [[[c - r, z + r], [c + r, z + r]], [[c + r, z + r], [c + r, z - r]], [[c + r, z - r], [c - r, z - r]], [[c - r, z - r], [c - r, z + r]]]) { wall(p, q, 0, 9.4, [[r, .9, 1.4, 5.2, 'arch']], { down: 3 }); wall(p, q, 9.4, T - 9.4, [[r, 1.7, 1.5, .5, 'gate']]); } K.box(c - r + .1, c + r - .1, 9.5, 9.6, z - r + .1, z + r - .1, PAVE2, 't'); hip(c - r, c + r, z - r, z + r, T, 1.9, .7); K.cyl(c, z, T + 1.9, T + 3.3, .05, .02, 5, IRON); }
// timber pergola before the low wing
for (let i = 0; i < 5; i++) { const x = 8 + i * 2.9; K.box(x - .24, x + .24, -4, 2.7, 4.2, 4.68, QUOIN, 'nsew'); K.box(x - .34, x + .34, 2.5, 2.72, 4.1, 4.78, TRIM, 'nsewtb'); } K.box(7.4, 20.2, 2.72, 2.98, 4.3, 4.56, WOOD, 'nsewtb'); for (let i = 0; i < 11; i++) K.box(7.6 + i * 1.2, 7.74 + i * 1.2, 2.98, 3.14, .1, 5.2, WOOD, 'nsewtb'); for (let i = 0; i < 7; i++) K.cyl(8.4 + i * 1.8, 3.8 + K.rng(), 3, 3.5 + K.rng() * .25, .75, .5, 6, i % 3 ? '#5f7d42' : '#8f6d97');
// terrace, steps and arrival court with a basin
K.box(-22, 20.6, -5, 0, 0, 7.4, PAVE2, 'sew'); for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) K.box(-22 + i * 3.043, -22 + (i + 1) * 3.043, -.1, 0, j * 3.7, 3.7 + j * 3.7, PAVE, 't', (i + j) % 2 ? .94 : 1.05);
for (const [a, e] of [[-22, -5.4], [5.4, 20.6]]) { for (let x = a + .4; x < e; x += 1.3) K.cyl(x, 7.1, .16, .76, .1, .1, 4, TRIM, { cap: false }); K.box(a, e, .76, .94, 6.92, 7.3, TRIM, 'nsewt'); K.box(a, e, 0, .16, 6.95, 7.27, TRIM, 'nst'); }
K.steps(-5, 5, -3.5, 0, 7.4, 14.6, PAVE, { n: 20, cheek: .5, skirt: 1.5 }); for (const s of [-1, 1]) { urn(s * 5.3, 0, 7.1); urn(s * 5.7, -3.4, 15); lamp(s * 8, -3.4, 15.4); cypress(s * 9.4, -3.6, 10.6, 7.4); cypress(s * 13.4, -3.4, 10.2, 6.6); }
K.cyl(0, 24, -6, -3.3, 9.6, 9.6, 28, PAVE); for (let i = 0; i < 28; i += 4) { const a = i / 28 * 6.283, b = (i + 2) / 28 * 6.283; K.q([Math.cos(b) * 9.4, -3.28, 24 + Math.sin(b) * 9.4], [Math.cos(a) * 9.4, -3.28, 24 + Math.sin(a) * 9.4], [Math.cos(a) * 4.4, -3.28, 24 + Math.sin(a) * 4.4], [Math.cos(b) * 4.4, -3.28, 24 + Math.sin(b) * 4.4], PAVE2); }
K.cyl(0, 24, -3.4, -2.75, 3.7, 3.8, 20, TRIM, { cap: false }); K.cyl(0, 24, -3.3, -2.74, 3.4, 3.4, 20, TRIM, { cap: false, k: .7 }); K.cyl(0, 24, -3.2, -2.95, 3.45, 3.45, 20, WATER); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283, b = (i + 1) / 20 * 6.283; K.q([Math.cos(b) * 3.8, -2.75, 24 + Math.sin(b) * 3.8], [Math.cos(a) * 3.8, -2.75, 24 + Math.sin(a) * 3.8], [Math.cos(a) * 3.4, -2.74, 24 + Math.sin(a) * 3.4], [Math.cos(b) * 3.4, -2.74, 24 + Math.sin(b) * 3.4], TRIM); }
K.cyl(0, 24, -3, -1.5, .42, .28, 10, TRIM); K.cyl(0, 24, -1.5, -1.05, .3, 1.35, 14, TRIM); K.cyl(0, 24, -1.05, -.2, .2, .14, 8, TRIM); K.cyl(0, 24, -.2, .05, .16, .6, 10, TRIM);

// water garden: retaining walls, channel with jets, box parterres, roses and a closing loggia
const G = 3.1, Z0 = -24, Z1 = -70;
K.box(-13, 13, -2, .05, Z0, -13, PAVE2, 't'); K.box(-13.4, 13.4, -1, G, Z1, Z0, WALL2, 'sew'); K.box(-13, 13, G - .1, G, Z1, Z0, GRASS, 't');
for (let i = 0; i < 13; i++) for (let r = 0; r < 4; r++) if (Math.abs(-12 + i * 2) > 3.5) K.box(-13 + i * 2 + .03, -11.03 + i * 2, .1 + r * .72, .78 + r * .72, Z0, Z0 + .07, r % 2 ? WALL2 : QUOIN, 's', .9 + K.rng() * .2);
K.in(0, 0, Z0 - .1, 0, () => K.steps(-3.2, 3.2, .05, G, 0, 6.4, PAVE, { n: 17, cheek: .45 })); for (const s of [-1, 1]) { K.box(s * 8.3 - 4.9, s * 8.3 + 4.9, G, G + .75, Z0 - .4, Z0, TRIM, 'nsewt'); urn(s * 3.7, G, Z0 - .5); }
K.box(-13.4, 13.4, -1, G + .05, Z1 - .3, Z1, WALL2, 'nsewt');
for (const s of [-1, 1]) { K.box(s * 3.9 - 1.15, s * 3.9 + 1.15, G, G + .04, Z1 + 4, Z0 - 1, PAVE, 't'); K.box(s * 2.45 - .3, s * 2.45 + .3, G, G + .42, -62, -29, TRIM, 'nsewt'); }
for (const z of [-62.3, -28.7]) K.box(-2.75, 2.75, G, G + .42, z - .3, z + .3, TRIM, 'nsewt'); for (let i = 0; i < 11; i++) K.box(-2.15, 2.15, G, G + .28, -62 + i * 3, -59 + i * 3, WATER, 't', .9 + (i % 2) * .16);
for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = -31.8 - i * 5.5, pts = [[s * 2, .3], [s * 1.5, 1.25], [s * .7, 1.3], [s * .15, .3]]; for (let k = 1; k < 4; k++) K.beam([pts[k - 1][0], G + pts[k - 1][1], z], [pts[k][0], G + pts[k][1], z], .06, .06, '#d5e4e4'); }
for (const s of [-1, 1]) for (let b = 0; b < 4; b++) { // box-edged beds with diagonal hedges and standards
  const x0 = s * 9.2 - 3.6, x1 = s * 9.2 + 3.6, z1 = -28 - b * 9.4, z0 = z1 - 8, H = G + .55; for (const [a, e, p, q] of [[x0, x1, z0, z0 + .5], [x0, x1, z1 - .5, z1], [x0, x0 + .5, z0, z1], [x1 - .5, x1, z0, z1]]) K.box(a, e, G, H, p, q, HEDGE, 'nsewt'); const m = [(x0 + x1) / 2, G + .25, (z0 + z1) / 2]; for (const [a, e] of [[x0 + .4, z0 + .4], [x1 - .4, z0 + .4], [x0 + .4, z1 - .4], [x1 - .4, z1 - .4]]) K.beam([a, G + .25, e], m, .42, .52, HEDGE);
  K.cyl(m[0], m[2], G, G + 1.5, .06, .06, 6, WOOD, { cap: false }); K.cyl(m[0], m[2], G + 1.3, G + 1.9, .5, .85, 8, '#54763e', { cap: false, under: true }); K.cyl(m[0], m[2], G + 1.9, G + 2.6, .85, .25, 8, '#5f8346');
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283 + .39, x = m[0] + Math.cos(a) * 2.3, z = m[2] + Math.sin(a) * 2.6; K.cyl(x, z, G, G + .55, .5, .34, 5, ['#c9617a', '#d9a3a8', '#e1c867', '#a67bb0'][(i + b) % 4]); }
}
for (const s of [-1, 1]) for (let i = 0; i < 5; i++) cypress(s * 12.6, G, -31 - i * 8.6, 5.6 + K.rng());
for (const z of [-26.5, -62.5]) for (const s of [-1, 1]) lamp(s * 5.3, G, z, 2.6);
{ const z = -66.5, n = 4; for (let i = 0; i <= n; i++) { const x = -7.4 + i * 3.7; for (const d of [-1.4, 1.4]) { K.cyl(x, z + d, G, G + .4, .32, .28, 6, TRIM); K.cyl(x, z + d, G + .4, G + 2.9, .2, .17, 6, QUOIN, { cap: false }); K.box(x - .27, x + .27, G + 2.9, G + 3.1, z + d - .27, z + d + .27, TRIM, 'nsew'); } } for (const d of [-1.4, 1.4]) K.box(-7.9, 7.9, G + 3.1, G + 3.45, z + d - .2, z + d + .2, WALL, 'nsewb'); K.box(-8, 8, G - .02, G + .12, z - 2, z + 2, PAVE, 'nsewt'); hip(-7.6, 7.6, z - 1.5, z + 1.5, G + 3.45, 1.15, .55); }
await K.save('arboretum-jade-garden');
