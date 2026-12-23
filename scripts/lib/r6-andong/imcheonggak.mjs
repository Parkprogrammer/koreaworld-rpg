// Imcheonggak, Andong. Published: head house of the Goseong Yi family, founded in 1519; the main house
// has the plan of the character for "use" laid on its side, on stepped terraces; the long servants'
// wing stands along the front; the pavilion Gunjajeong has a T plan with one row of rooms under a
// gable roof on the west and a hall of 2 by 2 bays under a hip and gable roof with double eaves on
// the east, a railed veranda all round and a pond beside it (Encyclopedia of Korean Culture E0034661).
// Outline and direction come from the map footprints (ODbL). Estimated: how the rows and
// yards divide inside the outline, bay counts, all heights, pond size, garden walls, colours.
import { createLeveled, addBox, addPolyFrustum, edge } from '../leveled-kit.mjs';
import { C, giwaRoof, frame, gable, stoneBase, steps, place, tone, boxPts, outEdges, body } from './hanok.mjs';
import { gyeja, fieldstone } from './temple.mjs';

export const F = { ry: .6135 };
const wood = 0x75624e, opt = { paper: 0xd2c7ab, plaster: 0xd2cabb, leaves: 2 };
const cuts = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
/** One wing: roof outline x0..x1, z0..z1, ridge along x or z. */
function wing(L, { x0, x1, z0, z1, floor, base = -3, post = 2.5, rise, n, m = 2, sides, along = 'x', over = .85, end = .75 }) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, [l, w] = along === 'x' ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0];
  place(L, { x: cx, z: cz, ry: along === 'x' ? 0 : Math.PI / 2 }, () => {
    const wx = l / 2 - end, wz = w / 2 - over;
    if (base != null) stoneBase(L, -wx - .5, wx + .5, -wz - .5, wz + .5, base, floor);
    frame(L, { xs: cuts(-wx, wx, n), zs: cuts(-wz, wz, m), y0: floor, y1: floor + post, r: .13, wood, sides, opt, head: .24, foot: false, thin: 1, slim: true });
    gable(L, { X: l / 2, Z: w / 2, y: floor + post - .12, h: rise ?? w * .3, wx, wz, nu: l > 24 ? 4 : 2, gap: 1.75 });
  });
}
const yard = (b, x0, x1, z0, z1, y, hex = 0xa39880) => addBox(b, x0, x1, y - 2, y, z0, z1, hex);
/** Earth and stone garden wall with a tiled cap. */
function gwall({ b, d }, p, q, y0, y1, h = 1.7) {
  const e = edge(p, q), P = (s, y, o) => { const v = e.p(s, 0, o); return [v[0], y0 + (y1 - y0) * s / e.len + y, v[2]]; };
  for (const o of [-1, 1]) {
    b.pushQuad(0, P(0, -2, o * .2), P(e.len, -2, o * .2), P(e.len, h, o * .2), P(0, h, o * .2), 0xb3a68d, [e.p(0, 0, o)[0] - p[0], 0, e.p(0, 0, o)[2] - p[1]]);
    b.pushQuad(0, P(-.1, h - .06, o * .42), P(e.len + .1, h - .06, o * .42), P(e.len + .1, h + .3, 0), P(-.1, h + .3, 0), C.tile, [0, 1, 0]);
    for (let r = 0; r < 2; r++) for (let s = .3 + (r % 2) * .35; s < e.len - .5; s += 2.4) d.pushQuad(0, P(s, .15 + r * .5, o * .215), P(s + .55, .15 + r * .5, o * .215), P(s + .5, .48 + r * .5, o * .215), P(s + .05, .5 + r * .5, o * .215), r % 2 ? 0x958b7b : 0xa39a8a);
  }
  for (const s of [0, e.len]) b.pushQuad(0, P(s, -2, -.2), P(s, -2, .2), P(s, h, .2), P(s, h, -.2), 0xb3a68d);
}
export function build() {
  const L = createLeveled({ flat: true, seed: 14, matte: { rough: .9, metal: 0 }, emissive: [1, .8, .5] });
  place(L, F, () => {
    const { b, d } = L;
    // Three rows stepping up the slope: servants' wing, middle row, main row.
    const P = 'plaster', W = 'window', D = 'door', K = 'plank', O = 'open';
    wing(L, { x0: -15.8, x1: 19.4, z0: 9.3, z1: 13.4, floor: -.9, base: -4, post: 2.35, n: 13, m: 1, sides: { front: [P, W, P, W, P, W, K, W, P, W, P, W, P], back: [D, P, D, K, D, P, 'open', K, D, P, D, K, D], left: [P], right: [P] } });
    wing(L, { x0: -13.9, x1: 15.7, z0: .1, z1: 5.1, floor: .55, post: 2.5, rise: 1.6, n: 11, m: 2, sides: { front: [W, D, D, P, D, D, W, D, D, D, D], back: [K, D, K, D, D, K, P, P, D, D, P], left: [P, W], right: [D, D] } });
    wing(L, { x0: -13.9, x1: 16.1, z0: -10.2, z1: -5.4, floor: 2.1, base: -2, post: 2.75, rise: 1.65, n: 11, m: 2, sides: { front: [D, D, O, O, O, D, D, D, O, O, D], back: [P, W, K, K, K, W, P, W, K, K, W], left: [P, W], right: [W, D] } });
    // Back wall of the open wooden halls.
    for (const [p, q] of [[-7.5, 0], [8.2, 12.5]]) { b.pushQuad(0, [p, 2.35, -7.8], [q, 2.35, -7.8], [q, 4.7, -7.8], [p, 4.7, -7.8], 0x6b5945, [0, 0, 1]); addBox(b, p, q, 2.12, 2.42, -9, -6.1, 0x8a7356); for (let x = p + .5; x < q; x += 1) d.pushQuad(0, [x - .012, 2.425, -6.12], [x + .012, 2.425, -6.12], [x + .012, 2.425, -7.8], [x - .012, 2.425, -7.8], 0x5d4c3b); }
    // Cross wings that close the yards.
    wing(L, { x0: -13.9, x1: -9.8, z0: -7.6, z1: 2.4, floor: 1.25, post: 2.55, rise: 1.3, along: 'z', n: 4, m: 1, sides: { front: [P, W, W, P], back: [D, D, D, P], left: 'none', right: 'none' } });
    wing(L, { x0: -1.9, x1: 2.1, z0: -7.6, z1: 2.4, floor: 1.25, post: 2.55, rise: 1.3, along: 'z', n: 4, m: 1, sides: { front: [P, D, D, P], back: [P, W, D, P], left: 'none', right: 'none' } });
    wing(L, { x0: 4.6, x1: 8.3, z0: -7.6, z1: 2.4, floor: 1.25, post: 2.5, rise: 1.2, along: 'z', n: 4, m: 1, sides: { front: [P, D, D, P], back: [P, W, W, P], left: 'none', right: 'none' } });
    for (const [x0, x1] of [[-13.9, -10.2], [4.8, 8.3]]) wing(L, { x0, x1, z0: 2.6, z1: 11.2, floor: -.1, post: 2.35, rise: 1.15, along: 'z', n: 3, m: 1, sides: { front: [P, W, P], back: [P, D, P], left: 'none', right: 'none' } });
    yard(b, -9.9, -1.8, -6, .9, .72); yard(b, 2, 4.8, -6, .9, .72); yard(b, 8, 15.4, -6, .9, .62); yard(b, -10.6, 5, 4.4, 10.2, -.62);
    // Steps from yard to yard.
    steps(b, -6.4, -4.2, -5.9, -4.4, .7, 2.08, 4); steps(b, 9.6, 11.6, -5.9, -4.4, .6, 2.08, 4); steps(b, -4.9, -3.1, 5, 6.2, -.65, .52, 3); steps(b, 10.4, 12.2, 5, 6.6, -.9, .52, 4);
    // Gunjajeong. Rooms on the west under a gable roof, the raised hall to the east.
    const y = 3.35, fl = y + .95;
    addBox(b, 24.1, 32.1, .5, y, -13.7, -4.3, 0x8f8778); outEdges(24.1, 32.1, -13.7, -4.3).forEach((e, i) => fieldstone(i === 2 ? d : b, e, { y0: 1.5, y1: y, row: .8, seed: 31 + i, o: .02 }));
    place(L, { x: 25.85, z: -9 }, () => {
      const xs = [-1.35, 1.35], zs = cuts(-4.5, 4.5, 4);
      frame(L, { xs, zs, y0: y, y1: fl + 2.35, r: .15, wood, opt, thin: 2, head: .26, sides: { left: [W, D, D, W], right: ['open', 'open', 'open', D], front: [W], back: [W] } });
      place(L, { ry: Math.PI / 2 }, () => gable(L, { X: 5.4, Z: 2.35, y: fl + 2.2, h: 1.45, wx: 4.5, wz: 1.35, gap: .8 }));
    });
    const hx = [27.3, 29.4, 31.5], hz = [-11.35, -9, -6.65];
    addBox(b, 27.3, 32.35, fl - .16, fl, -12.2, -5.8, 0x8a7356, 0, { bottom: true });
    for (let x = 27.8; x < 32.3; x += .7) d.pushQuad(0, [x - .012, fl + .005, -5.82], [x + .012, fl + .005, -5.82], [x + .012, fl + .005, -12.18], [x - .012, fl + .005, -12.18], 0x5d4c3b);
    body(L, { xs: hx, zs: hz, y0: y, y1: fl + 2.5, r: .19, wood, opt: { ...opt, bars: 4 }, head: .28, round: 8, sides: { front: ['open', 'open'], back: [K, K], left: ['open', D], right: ['open', 'open'] } });
    gyeja(L, [[27.5, fl, -12.15], [32.3, fl, -12.15], [32.3, fl, -5.85], [27.5, fl, -5.85]], { h: .66, gap: 1.35, wood: 0x7f6a53, sides: 1 });
    outEdges(27.3, 31.5, -11.35, -6.65).forEach(e => { for (const s of [0, e.len / 2, e.len]) { e.bar(b, s - .08, s + .08, fl + 2.44, fl + 2.7, 0, .5, tone(wood, .9)); e.bar(d, s - .35, s + .35, fl + 2.56, fl + 2.72, -.06, .06, tone(wood, 1.1)); } e.bar(b, -.1, e.len + .1, fl + 2.7, fl + 2.86, -.1, .1, wood); });
    place(L, { x: 29.35, z: -9 }, () => giwaRoof(L, { X: 4.15, Z: 3.85, y: fl + 2.55, h: 2.2, g: .5, wx: 2.1, wz: 2.35, lift: .42, ridgeLift: .16, nu: 6, gap: .7, flat: true, rafters: .6, rafterR: .055, soffit: 0x7b6953, rafter: 0x5f4e3d, gable: 0xcbbfa6, ornament: .34, ridgeH: .36 }));
    addBox(b, 28.7, 30.1, fl + 1.98, fl + 2.42, -6.44, -6.38, 0x2a2622); addBox(d, 28.78, 30.02, fl + 2.05, fl + 2.35, -6.38, -6.37, 0xcfc6ae);
    steps(b, 27.7, 29.2, -4.3, -2.5, 1.35, y, 5); addBox(b, 27.9, 29, y, y + .5, -5.7, -5, 0x9c9486);
    // Square pond with a round island.
    const pw = 2.55;
    for (const [x0, x1, z0, z1] of [[34.6, 40.6, -11.9, -11.4], [34.6, 40.6, -6.3, -5.8], [34.6, 35.1, -11.4, -6.3], [40.1, 40.6, -11.4, -6.3]]) addBox(b, x0, x1, 0, pw + .35, z0, z1, 0x9b9384);
    b.pushQuad(0, [35.1, pw, -11.4], [40.1, pw, -11.4], [40.1, pw, -6.3], [35.1, pw, -6.3], 0x4b5a4c, [0, 1, 0]);
    addPolyFrustum(b, { cx: 37.6, cz: -8.85, y0: pw - .1, y1: pw + .5, r0: 1.05, r1: .9, sides: 7, hex: 0x9b9384 }); addPolyFrustum(b, { cx: 37.6, cz: -8.85, y0: pw + .5, y1: pw + .62, r0: .8, r1: .5, sides: 7, hex: 0x85855a });
    for (let i = 0; i < 7; i++) { const a = i * 2.4, r = 1.35 + (i % 4) * .28, x = 37.6 + Math.cos(a) * r, z = -8.85 + Math.sin(a) * r; addPolyFrustum(d, { cx: x, cz: z, y0: pw + .02, y1: pw + .05, r0: .2, r1: .22, sides: 6, hex: 0x6f7a4f }); }
    // Garden wall round the pavilion, with a small gate beside the servants' wing.
    gwall(L, [19.4, 10.6], [21.2, 10.6], -1, -.9); gwall(L, [23.8, 10.6], [41.5, 8.6], -.6, .2); gwall(L, [41.5, 8.6], [44.5, -4], .2, 1.8); gwall(L, [44.5, -4], [44.5, -15.5], 1.8, 3);
    for (const x of [21.4, 23.6]) addBox(b, x - .13, x + .13, -3, 1.75, 10.47, 10.73, wood);
    place(L, { x: 22.5, z: 10.6 }, () => gable(L, { X: 1.9, Z: 1.15, y: 1.6, h: .62, wx: 1.1, wz: .2, gap: .7 }));
    b.pushQuad(0, [21.5, -.8, 10.6], [22.05, -.8, 9.7], [22.05, 1.5, 9.7], [21.5, 1.5, 10.6], 0x6a5745); b.pushQuad(0, [23.5, -.8, 10.6], [22.95, -.8, 9.7], [22.95, 1.5, 9.7], [23.5, 1.5, 10.6], 0x6a5745);
  });
  return L;
}
const q = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h });
export const coll = [
  q(-15.2, 18.8, 10, 12.7, 3), q(-13.3, 15.1, .8, 4.4, 4.5), q(-13.3, 15.5, -9.5, -6.1, 6), q(-13.2, -10.5, -6.1, .8, 4.8), q(-1.2, 1.4, -6.1, .8, 4.8), q(5.3, 7.6, -6.1, .8, 4.8), q(-13.2, -10.9, 4.4, 10, 3), q(5.5, 7.6, 4.4, 10, 3),
  q(-9.9, -1.2, -6.1, .9, .72), q(7.6, 15.4, -6.1, .9, .62), q(-10.9, 5.5, 4.4, 10, -.62),
  q(24, 32.2, -13.8, -4.2, 3.35), q(24.4, 27.2, -13.5, -4.5, 8), q(27.2, 32.3, -12.2, -5.8, 4.3), q(34.6, 40.6, -11.9, -5.8, 2.9),
  ...Array.from({ length: 5 }, (_, i) => q(27.7, 29.2, -4.3, -2.5 - i * .36, +(1.75 + i * .4).toFixed(2))),
];
