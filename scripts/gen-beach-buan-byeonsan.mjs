// Byeonsan beach, Buan: a sunset deck on the bank above the sand. Reports on
// the beach name an outdoor stage, a sunset sculpture, swings, straw shades on
// the sand and a walk along the shore; the bank is about 4.4 m high in the
// terrain data. The arrangement, the design of the ring, the name wall, the
// stairs and every size are estimates, not a survey. The ring is our own form.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(1933, [.68, .46, .26]), id = 'beach-buan-byeonsan', rnd = (a, c) => a + (c - a) * b.rng();
const G = 6, D = G + .16, S = G - 4.5, wood = 0x84664a, pale = 0x9c7d5a, dark = 0x4c4238, stone = 0x8f8a80, rust = 0x7d4a30, straw = 0x94804f, steel = 0x6d7476;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const boards = (x0, x1, z0, z1, y, w = .3) => { const n = Math.round((x1 - x0) / w), a = (x1 - x0) / n; for (let i = 0; i < n; i++) addQuad(b, [x0 + i * a + .012, y, z1], [x0 + (i + 1) * a - .012, y, z1], [x0 + (i + 1) * a - .012, y, z0], [x0 + i * a + .012, y, z0], jitter(b, wood, .13)); };

// Paved forecourt, then the timber deck that runs out over the edge of the bank.
addBox(b, -14, 14, 0, D - .05, -6, 5, 0x79756c); paving(b, -14, 14, -6, 1, D, { size: 1.4, hex: 0x938e84, bed: false });
addBox(b, -14, 14, 0, D - .05, 5, 11.6, shade(stone, .7)); addBox(b, -14, 14, D - .3, D - .02, 1, 14, dark, 0, { bottom: true }); boards(-14, 14, 1, 13.95, D, .34);
for (let x = -13.4; x < 14; x += 3.35) { addStrut(b, [x, 0, 13.4], [x, D - .3, 13.4], .12, dark); addStrut(b, [x, D - 2.2, 11.65], [x, D - .35, 13.4], .08, dark); }
{ const f = wallFrame('front', 11.6); for (let j = 0; j < 8; j++) for (let i = 0; i < 15; i++) { const w = 28 / 15, u = -14 + i * w + (j % 2 ? .4 : 0), t = Math.min(14, u + w); panel(b, f, u + .03, t - .03, 1.2 + j * .57, 1.74 + j * .57, .02, jitter(b, stone, .16)); } }
bar(b, wallFrame('front', 14), -14, 14, D - .32, D + .04, 0, .06, pale);

// Rail with timber top along the sea and both ends, open at the stairs.
const rail = P => { handrail(b, P, { h: 1.05, step: 1.45, hex: steel, r: .024, rails: 4 }); for (let i = 1; i < P.length; i++) { const [p, q] = [P[i - 1], P[i]]; addStrut(b, [p[0], p[1] + 1.1, p[2]], [q[0], q[1] + 1.1, q[2]], .05, pale); } };
rail([[-14 + .1, D, 1.2], [-14 + .1, D, 13.85], [-9.6, D, 13.85]]); rail([[-6.4, D, 13.85], [13.9, D, 13.85], [13.9, D, 1.2]]);

// Stairs to the sand, in two flights with a landing.
{ const n = 26, h = (D - S) / n, run = [[0, 13, 14], [13, 26, 19.4]]; for (const [a, c, z] of run) for (let i = a; i < c; i++) { const z0 = z + (i - a) * .33, y = D - (i + 1) * h; slab(-9.5, -6.5, y - .07, y, z0, z0 + .36, jitter(b, pale, .1)); addQuad(b, [-9.5, y - .02, z0 + .02], [-6.5, y - .02, z0 + .02], [-6.5, y + h - .06, z0 + .02], [-9.5, y + h - .06, z0 + .02], shade(dark, .9)); }
  const m = D - 13 * h; slab(-9.5, -6.5, m - .1, m, 18.2, 19.42, pale); const e = S + .02, z1 = 19.4 + 13 * .33;
  for (const x of [-9.5, -6.5]) { for (const [p, q] of [[[x, D - .12, 14], [x, m - .14, 18.3]], [[x, m - .14, 18.3], [x, m - .14, 19.4]], [[x, m - .14, 19.4], [x, e, z1]]]) { const s = x < -8 ? -.06 : .06; for (const o of [0, s]) { const A = [[p[0] + o, p[1] - .16, p[2]], [q[0] + o, q[1] - .16, q[2]], [q[0] + o, q[1] + .16, q[2]], [p[0] + o, p[1] + .16, p[2]]]; const out = o === 0 ? s < 0 : s > 0; addQuad(b, ...(out ? A.reverse() : A), dark); } }
    rail([[x, D, 14], [x, m, 18.3], [x, m, 19.4], [x, S + .1, z1 - .1]]); for (const [z, y] of [[18.4, m], [19.3, m], [21.6, m - 6.7 * h]]) addStrut(b, [x, 0, z], [x, y - .1, z], .09, dark); }
  addBox(b, -9.8, -6.2, 0, S + .06, z1, z1 + .9, stone); }

// Name wall: stone, seen from the forecourt with the sea behind, and from the sand.
{ const x0 = -4.6, x1 = 3.6, z = 11.7; slab(x0 - .2, x1 + .2, D, D + .2, z - .45, z + .45, shade(stone, .75)); slab(x0, x1, D + .2, D + 1.42, z - .22, z + .22, 0xa59d8d); slab(x0 - .06, x1 + .06, D + 1.42, D + 1.5, z - .28, z + .28, shade(stone, .9)); for (const [n, d, s] of [['front', z + .22, 1], ['back', .22 - z, -1]]) signText(b, wallFrame(n, d), '변산해수욕장', s * (x0 + x1) / 2, D + .42, .84, { d: .03, hex: 0x6d3f28, gap: .42, w: .125 }); }

// Outdoor stage with the sunset ring: a rust coloured ring, a low sun, three waves.
{ const cx = 9, cz = 9, R = 4.3, y = D + .36, P = (a, r, h) => [cx + Math.sin(a) * r, h, cz - .2 + Math.cos(a) * r]; addPolyFrustum(b, { cx, cz: cz - .2, y0: D, y1: y, r0: R, r1: R, sides: 24, hex: 0x82796c }); addPolyFrustum(b, { cx, cz: cz - .2, y0: D, y1: D + .18, r0: R + .38, r1: R + .38, sides: 24, hex: 0x958d80 });
  for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, c = (i + 1) / 24 * 6.2832; for (let k = 0; k < 3; k++) addQuad(b, P(a, .6 + k * 1.2, y + .012), P(a, 1.76 + k * 1.2, y + .012), P(c, 1.76 + k * 1.2, y + .012), P(c, .6 + k * 1.2, y + .012), jitter(b, wood, .12)); }
  const z = 11.4, cy = y + 2.05, N = 40, T = (a, r, d) => [cx + Math.sin(a) * r, cy - Math.cos(a) * r, z + d]; for (let i = 0; i < N; i++) { const a = i / N * 6.2832, c = (i + 1) / N * 6.2832, hex = jitter(b, rust, .1), w = .24; addQuad(b, T(a, 1.78, w), T(a, 2.05, w), T(c, 2.05, w), T(c, 1.78, w), hex); addQuad(b, T(c, 1.78, -w), T(c, 2.05, -w), T(a, 2.05, -w), T(a, 1.78, -w), hex); addQuad(b, T(a, 2.05, w), T(a, 2.05, -w), T(c, 2.05, -w), T(c, 2.05, w), shade(rust, 1.12)); addQuad(b, T(a, 1.78, -w), T(a, 1.78, w), T(c, 1.78, w), T(c, 1.78, -w), i % 2 ? 0xb07a48 : shade(rust, .75), i % 2 ? GLOW : 0); }
  const sy = cy - .55; for (const s of BOTH) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, c = (i + 1) / 24 * 6.2832, q = t => [cx + s * Math.cos(t) * .72, sy + Math.sin(t) * .72, z + s * .07]; addTri(b, [cx, sy, z + s * .07], q(a), q(c), 0xa9623a, GLOW); addQuad(b, [cx + Math.cos(a) * .72, sy + Math.sin(a) * .72, z + .07], [cx + Math.cos(a) * .72, sy + Math.sin(a) * .72, z - .07], [cx + Math.cos(c) * .72, sy + Math.sin(c) * .72, z - .07], [cx + Math.cos(c) * .72, sy + Math.sin(c) * .72, z + .07], rust); if (s > 0) continue; }
  [[-.74, .17, 0x5b7a80], [-1.06, 0, 0x4a6a73], [-1.38, -.17, 0x3d5a64]].forEach(([h, d, hex], k) => { const w = Math.sqrt(1.78 ** 2 - (h - .1) ** 2) - .02, m = 16, at = i => { const u = -w + 2 * w * i / m; return [cx + u, cy + h + Math.sin(u * 4.2 + k * 1.7) * .09]; }; for (let i = 0; i < m; i++) { const [x0, y0] = at(i), [x1, y1] = at(i + 1); addQuad(b, [x0, y0 - .24, z + d + .03], [x1, y1 - .24, z + d + .03], [x1, y1, z + d + .03], [x0, y0, z + d + .03], hex); addQuad(b, [x1, y1 - .24, z + d - .03], [x0, y0 - .24, z + d - .03], [x0, y0, z + d - .03], [x1, y1, z + d - .03], hex); addQuad(b, [x0, y0, z + d + .03], [x1, y1, z + d + .03], [x1, y1, z + d - .03], [x0, y0, z + d - .03], shade(hex, 1.2)); } });
  slab(cx - .9, cx + .9, y, y + .16, z - .4, z + .4, shade(rust, .7)); }
// Timber seats in three tiers looking at the stage and the sea.
for (let k = 0; k < 3; k++) { const z1 = 1.2 - k * .95, y1 = D + .42 * (k + 1); addBox(b, 2.4, 13.6, D, y1 - .06, z1 - .95, z1 - .04, shade(stone, .8)); for (let i = 0; i < 3; i++) slab(2.36, 13.64, y1 - .06, y1, z1 - .95 + i * .31, z1 - .67 + i * .31, jitter(b, pale, .1)); }
{ const f = wallFrame('back', 1.65); for (let i = 0; i < 28; i++) panel(b, f, -13.58 + i * .4, -13.2 + i * .4, D + .1, D + 1.18, .02, jitter(b, wood, .14)); bar(b, f, -10, -6, D + .32, D + 1.02, .02, .08, 0xa59d8d); signText(b, f, '야외무대', -8, D + .42, .5, { d: .1, hex: 0x6d3f28, gap: .35, w: .13 }); }
for (let k = 0; k < 6; k++) addBox(b, 7.4, 8.6, D, D + .21 * (k + 1), .98 - k * .475 - .47, 1.4 - k * .475, shade(stone, k % 2 ? .95 : 1.05));

// Swing seats under timber frames, facing the water.
function swing(x, z) { for (const s of BOTH) { for (const d of BOTH) addStrut(b, [x + s * 1.15, D, z + d * .75], [x + s * 1.02, D + 2.35, z], .07, wood); addStrut(b, [x + s * 1.1, D + .9, z - .46], [x + s * 1.1, D + .9, z + .46], .045, wood); } addStrut(b, [x - 1.3, D + 2.38, z], [x + 1.3, D + 2.38, z], .085, wood);
  for (let i = 0; i < 4; i++) slab(x - .72, x + .72, D + .46, D + .5, z - .26 + i * .13, z - .15 + i * .13, pale); for (let i = 0; i < 3; i++) slab(x - .72, x + .72, D + .62 + i * .15, D + .73 + i * .15, z - .32, z - .28, pale); for (const s of BOTH) { addStrut(b, [x + s * .7, D + 2.35, z], [x + s * .7, D + .5, z + .22], .014, steel); addStrut(b, [x + s * .7, D + 2.35, z], [x + s * .7, D + .95, z - .3], .014, steel); addStrut(b, [x + s * .7, D + .74, z - .3], [x + s * .7, D + .74, z + .2], .03, pale); } }
swing(-12, 9.8); swing(-12, 6.6);

// Straw shades: a thatched cone on one post, seats around it.
function shadeHut(x, z, y, r = 1.5) { addStrut(b, [x, y - .4, z], [x, y + 2.6, z], .07, wood); const n = 14, rings = [[.12, 2.95], [r * .55, 2.55], [r, 2.05]], P = (i, k, o = 0) => { const a = (i + o) / n * 6.2832, q = rings[k]; return [x + Math.sin(a) * q[0], y + q[1], z + Math.cos(a) * q[0]]; };
  for (let i = 0; i < n; i++) { for (let k = 0; k < 2; k++) addQuad(b, P(i, k + 1), P(i + 1, k + 1), P(i + 1, k), P(i, k), jitter(b, straw, .22)); const a = P(i, 2), c = P(i + 1, 2), m = [(a[0] + c[0]) / 2 + rnd(-.05, .05), a[1] - rnd(.18, .34), (a[2] + c[2]) / 2]; addTri(b, m, c, a, shade(straw, .8)); addTri(b, a, c, m, shade(straw, .6)); addTri(b, P(i + 1, 2), P(i, 2), [x, y + 2.5, z], shade(straw, .5)); } addPolyFrustum(b, { cx: x, cz: z, y0: y + 2.88, y1: y + 3.12, r0: .15, r1: .05, sides: 7, hex: shade(straw, .7) });
  addPolyFrustum(b, { cx: x, cz: z, y0: y + .62, y1: y + .69, r0: .42, r1: .42, sides: 12, hex: pale }); for (const s of BOTH) { slab(x + s * .85 - .2, x + s * .85 + .2, y + .4, y + .46, z - .5, z + .5, pale); for (const d of BOTH) addStrut(b, [x + s * .85, y - .3, z + d * .38], [x + s * .85, y + .4, z + d * .38], .05, wood); } }
shadeHut(-12.4, 24.6, S + .1); shadeHut(-3, 23.8, S + .1); shadeHut(1.6, 26, S); shadeHut(-6.4, 28.4, S - .1); shadeHut(-12, 2.6, D, 1.4); shadeHut(-7.4, 4, D, 1.4);

// Lamps, notice board, life ring stand, dry reeds on the bank.
for (const [x, z] of [[-13.4, -5.3], [-4.6, -5.3], [4.4, -5.3], [13.3, -5.3], [-10.4, 12.9], [5, 13.2]]) { addPolyFrustum(b, { cx: x, cz: z, y0: D, y1: D + 4.3, r0: .075, r1: .05, sides: 7, hex: 0x4d5355 }); addPolyFrustum(b, { cx: x, cz: z, y0: D + 4.3, y1: D + 4.42, r0: .07, r1: .24, sides: 10, hex: 0x4d5355 }); addPolyFrustum(b, { cx: x, cz: z, y0: D + 4.42, y1: D + 4.5, r0: .22, r1: .22, sides: 10, hex: 0xbda877, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: D + 4.5, y1: D + 4.6, r0: .26, r1: .1, sides: 10, hex: 0x4d5355 }); }
{ const x = -10.6, z = -3.6; for (const s of BOTH) addStrut(b, [x + s * 1.1, D, z], [x + s * 1.1, D + 2.2, z], .06, wood); slab(x - 1.05, x + 1.05, D + .8, D + 1.95, z - .05, z + .05, 0x5d5546); slab(x - 1.3, x + 1.3, D + 2.15, D + 2.24, z - .3, z + .3, wood); for (const [n, d, s] of [['front', z + .05, 1], ['back', .05 - z, -1]]) { const f = wallFrame(n, d); panel(b, f, s * x - .95, s * x + .95, D + .88, D + 1.87, .01, 0xaaa391); signText(b, f, '노을 산책로', s * x, D + 1.56, .2, { d: .02, hex: 0x6d3f28, gap: .22, w: .14 }); addQuad(b, f(s * x - .8, D + 1.0, .02), f(s * x + .8, D + 1.0, .02), f(s * x + .8, D + 1.42, .02), f(s * x - .8, D + 1.3, .02), 0x7f9490); addQuad(b, f(s * x - .8, D + .95, .024), f(s * x + .8, D + .95, .024), f(s * x + .8, D + 1.2, .024), f(s * x - .8, D + 1.1, .024), 0xa39672); } }
for (let i = 0; i < 40; i++) { const x = rnd(-13.8, 6), z = rnd(14.6, 19.4); if (x > -10.2 && x < -5.8) continue; const y = G - 1.1 - (z - 14) * .56; for (let k = 0; k < 4; k++) { const a = rnd(0, 6.28), l = rnd(.7, 1.3), dx = Math.cos(a), dz = Math.sin(a), T = [x + dx * .35, y + l, z + dz * .35], p = [x - dz * .04, y - .4, z + dx * .04], q = [x + dz * .04, y - .4, z - dx * .04], h = jitter(b, 0x8a7a50, .22); addTri(b, p, q, T, h); addTri(b, q, p, T, h); } }
await finishModel(b, id, { quantum: .001, fine: 1 });
