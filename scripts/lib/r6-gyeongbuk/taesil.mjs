// Seongju, the placenta chambers of King Sejong's sons: two rows of small stone chambers with a stele before each, on a flat hilltop.
// Known: 19 chambers, 11 in one row and 8 in the other; each has a square stone, a round middle stone and a flat cap with a bud;
// five lost everything above the square stone. Shapes, plain square steles and the white stone railing follow the visitor photo on
// https://www.ktriptips.com/kor/tourspot/127131 ; place, slanted outline and direction follow the aerial view (viewed only).
// Estimated: spacing, which five are bare, every size, the east end of the railing, the grass bank and which side the steles face.
import { createLeveled, addBox, lathe, addTaperedBox, addPolyFrustum, mulberry32 } from '../leveled-kit.mjs';
import { place } from '../r6-south-coast/parts.mjs';
import { tone } from './hanok.mjs';

export const RY = -.385;
const S = 0x9b9488, W = 0xdcdad3, Y = .15, H = 5.1;
/** Slanted outline: the west and east ends run at an angle to the rows. */
const P = [[-14.3, -H], [13.6, -H], [17.6, H], [-10.3, H]];
export const FRONT = Array.from({ length: 11 }, (_, i) => -8.6 + i * 2.42), REAR = Array.from({ length: 8 }, (_, i) => -11.2 + i * 3.1);

/** One chamber. bare: only the square ground stone is left. */
function chamber({ b, d }, x, z, k, bare) {
  const g = tone(S, .88 + .2 * k), w = .8, y = Y + .42;
  addTaperedBox(b, x - w, x + w, z - w, z + w, x - w * .95, x + w * .95, z - w * .95, z + w * .95, Y - .15, y, g);
  // Worn lotus petals round the shoulder of the square stone.
  for (let i = 0; i < 4; i++) for (const u of [-.5, -.17, .17, .5]) { const p = (s, h) => { const o = w * (1 - .05 * (h - Y) / .42) + .008; return [[x + s, h, z + o], [x + o, h, z - s], [x - s, h, z - o], [x - o, h, z + s]][i]; }; d.pushTri(0, p(u - .15, Y + .4), p(u + .15, Y + .4), p(u, Y + .16), tone(g, .91)); }
  if (bare) { lathe(b, x, z, [[.46, y], [.44, y + .05], [.02, y + .055]], tone(g, 1.12), { sides: 9 }); return; }
  lathe(b, x, z, [[.5, y], [.56, y + .1], [.57, y + .24], [.52, y + .38]], tone(g, .97), { sides: 9 });
  lathe(b, x, z, [[.5, y + .38], [.73, y + .37], [.76, y + .48], [.56, y + .66], [.24, y + .76]], tone(g, 1.04), { sides: 9 });
  lathe(b, x, z, [[.25, y + .74], [.24, y + .84], [.15, y + .91], [.01, y + .93]], tone(g, .93), { sides: 6 });
  for (let i = 0; i < 8; i++) { const p = (a, r, h) => [x + Math.cos(a) * r, h, z + Math.sin(a) * r], a = i / 8 * Math.PI * 2 + .3; d.pushTri(0, p(a - .3, .585, y + .665), p(a + .3, .585, y + .665), p(a, .75, y + .51), tone(g, .93), 0); }
}
/** Plain square name post, letters worn away. */
function stele({ b, d }, x, z, k) {
  const g = tone(S, .92 + .16 * k), w = .19, t = .14, h = .95 + k * .2;
  addBox(b, x - w, x + w, Y - .1, Y + h, z - t, z + t, g); addTaperedBox(b, x - w, x + w, z - t, z + t, x - w * .75, x + w * .75, z - t * .7, z + t * .7, Y + h, Y + h + .05, tone(g, 1.08));
  for (let i = 0; i < 5; i++) d.pushQuad(0, [x - .035, Y + .3 + i * .13, z + t + .005], [x + .035, Y + .3 + i * .13, z + t + .005], [x + .035, Y + .37 + i * .13, z + t + .005], [x - .035, Y + .37 + i * .13, z + t + .005], tone(g, .84), [0, 0, 1]);
}
/** White railing along one side: posts with round buds, beam and turned balusters. */
function rail({ b, d }, p, q, rng) {
  const len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.round(len / 1.95), ry = -Math.atan2(q[1] - p[1], q[0] - p[0]);
  place({ b, d }, { x: p[0], z: p[1], ry }, () => { const s = len / n;
    addBox(b, 0, len, -.35, Y + .12, -.2, .2, tone(W, .9), 0, { bottom: true }); addBox(b, 0, len, Y + .55, Y + .69, -.11, .11, W, 0, { bottom: false });
    for (let i = 0; i < n; i++) { const x = i * s, c = tone(W, .95 + rng() * .07); addBox(b, x - .13, x + .13, Y + .1, Y + .82, -.13, .13, c, 0, { bottom: true });
      lathe(b, x, 0, [[.09, Y + .82], [.15, Y + .92], [.13, Y + 1.02], [.01, Y + 1.08]], c, { sides: 5 });
      lathe(d, x + s / 2, 0, [[.17, Y + .12], [.09, Y + .3], [.17, Y + .55]], c, { sides: 6 }); } });
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .92 } }), { b } = L, rng = mulberry32(19);
  place(L, { ry: RY }, () => {
    // Dry lawn in uneven tones, and the grass bank below it.
    const nx = 14, nz = 6, at = (i, j) => { const v = j / nz, a = P[0][0] + (P[3][0] - P[0][0]) * v, c = P[1][0] + (P[2][0] - P[1][0]) * v; return [a + (c - a) * i / nx, Y, -H + 2 * H * v]; };
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.pushQuad(0, at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), rng() < .16 ? tone(0x9a8a66, .96 + rng() * .08) : tone(0x8f8a5a, .95 + rng() * .1), [0, 1, 0]);
    const O = P.map(([x, z]) => [x + Math.sign(x) * 1.1, z + Math.sign(z) * 1.1]), E = P.map(([x, z]) => [x + Math.sign(x) * 7.5, z + Math.sign(z) * 8]);
    for (let i = 0; i < 4; i++) { const k = (i + 1) % 4, m = [(P[i][0] + P[k][0]) / 2, 1, (P[i][1] + P[k][1]) / 2], v = (p, y) => [p[0], y, p[1]];
      b.pushQuad(0, v(P[i], Y - .12), v(O[i], Y - .14), v(O[k], Y - .14), v(P[k], Y - .12), 0xb5a78a, [0, 1, 0]); b.pushQuad(0, v(O[i], Y - .14), v(E[i], -9), v(E[k], -9), v(O[k], Y - .14), 0x6d7048, [m[0] / 14, 1, m[2] / H]); }
    FRONT.forEach((x, i) => { chamber(L, x, 1.3, rng(), [3, 4, 8, 9].includes(i)); stele(L, x, 3.1, rng()); });
    REAR.forEach((x, i) => { chamber(L, x, -3, rng(), i === 2); stele(L, x, -1.25, rng()); });
    for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4];
      if (i === 1) { const m = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; rail(L, p, m(.4), rng); rail(L, m(.6), q, rng); for (const t of [.4, .6]) { const [x, z] = m(t); addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: Y + .95, r0: .16, r1: .15, sides: 6, hex: W }); } } else rail(L, p, q, rng); }
  });
  return L;
}
const box = (x0, x1, z0, z1, h) => { const c = Math.cos(RY), s = Math.sin(RY); return { pts: [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => [+(x * c + z * s).toFixed(2), +(-x * s + z * c).toFixed(2)]), h }; };
export const COLL = () => [...FRONT.flatMap(x => [box(x - .8, x + .8, .5, 2.1, 1.4), box(x - .2, x + .2, 2.95, 3.25, 1.2)]), ...REAR.flatMap(x => [box(x - .8, x + .8, -3.8, -2.2, 1.4), box(x - .2, x + .2, -1.4, -1.1, 1.2)]), box(P[0][0], P[1][0], -H - .2, -H + .2, .9), box(P[3][0], P[2][0], H - .2, H + .2, .9)];
export const PLAT = () => [box(-10.3, 13.6, -H, H, Y)];
