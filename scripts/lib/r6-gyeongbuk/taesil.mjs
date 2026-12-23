// Seongju, the placenta chambers of King Sejong's sons: two rows of small stone chambers with a stele before each, on a flat hilltop.
// Known: 19 chambers (18 sons and one grandson), 11 in the front row and 8 in the rear; each has a square stone, a round
// middle stone and a lotus bud cap; five lost everything above the square stone; the later king's has a second stele on a
// turtle (recalled facts; reference page not opened: https://encykorea.aks.ac.kr/Article/E0067199). The hilltop is the terrain model's peak of 253 m just south of the temple Seonseoksa.
// Estimated: the rows' direction and spacing, which five are bare, every size, lawn edge, rope fence, steps and colours.
import { createLeveled, addBox, lathe, addTaperedBox, ribbon, addPolyFrustum, mulberry32 } from '../leveled-kit.mjs';
import { outEdges, tone, C } from './hanok.mjs';

export const SITE = { lat: 36.01447, lon: 128.295044, dem: 252.9, h: 2.8, near: 700 };
export const POLY = [[-17, -8.5], [17, -8.5], [17, 11], [-17, 11]];
const S = 0xa9a396, X = 15.2, Z0 = -6.6, Z1 = 7.4, Y = .35;

/** One chamber. bare: only the square ground stone is left. */
function chamber({ b, d }, x, z, k, bare) {
  const g = tone(S, .9 + .16 * k), w = .62;
  addBox(b, x - .74, x + .74, Y - .1, Y + .14, z - .74, z + .74, tone(g, .93));
  addTaperedBox(b, x - w, x + w, z - w, z + w, x - w * .94, x + w * .94, z - w * .94, z + w * .94, Y + .14, Y + .42, g);
  // Lotus petals carved on the shoulder of the square stone.
  for (let i = 0; i < 4; i++) for (const u of [-.36, 0, .36]) { const o = w * .955 + .012, p = (s, y) => [[x + s, y, z + o], [x + o, y, z - s], [x - s, y, z - o], [x - o, y, z + s]][i]; d.pushTri(0, p(u - .16, Y + .4), p(u + .16, Y + .4), p(u, Y + .2), tone(g, 1.12)); }
  if (bare) { addPolyFrustum(b, { cx: x, cz: z, y0: Y + .42, y1: Y + .47, r0: .4, r1: .38, sides: 10, hex: tone(g, .8) }); return; }
  lathe(b, x, z, [[.4, Y + .42], [.47, Y + .56], [.49, Y + .72], [.46, Y + .88], [.4, Y + 1.0]], g, { sides: 10 });
  lathe(b, x, z, [[.4, Y + 1.0], [.68, Y + 1.06], [.7, Y + 1.14], [.56, Y + 1.32], [.3, Y + 1.46], [.16, Y + 1.5]], tone(g, 1.03), { sides: 10 });
  lathe(b, x, z, [[.13, Y + 1.5], [.2, Y + 1.6], [.17, Y + 1.7], [.02, Y + 1.82]], tone(g, .97), { sides: 6 });
  // Petals on the cap.
  for (let i = 0; i < 10; i++) { const p = (a, r, y) => [x + Math.cos(a) * r, y, z + Math.sin(a) * r], a = i / 10 * Math.PI * 2 + .3; d.pushTri(0, p(a - .24, .575, Y + 1.32), p(a + .24, .575, Y + 1.32), p(a, .715, Y + 1.15), tone(g, 1.1), 0); }
}
/** Name stele on a small base, letters worn away. */
function stele({ b, d }, x, z, k, h = .95) {
  const g = tone(S, .84 + .14 * k), w = .24, t = .085, y = Y + .22;
  addTaperedBox(b, x - .42, x + .42, z - .3, z + .3, x - .34, x + .34, z - .22, z + .22, Y - .1, y, tone(g, 1.05));
  addBox(b, x - w, x + w, y, y + h, z - t, z + t, g, 0, { top: false });
  // Leaf shaped head.
  const ring = [[-w * 1.1, 0], [w * 1.1, 0], [w * 1.25, .14], [w * .8, .3], [0, .4], [-w * .8, .3], [-w * 1.25, .14]], hy = y + h, q = t * 1.25, hc = tone(g, 1.06);
  for (let i = 1; i + 1 < ring.length; i++) for (const f of [-1, 1]) b.pushTri(0, [x + ring[0][0], hy + ring[0][1], z + q * f], [x + ring[i][0], hy + ring[i][1], z + q * f], [x + ring[i + 1][0], hy + ring[i + 1][1], z + q * f], hc);
  for (let i = 0; i < ring.length; i++) { const [p, r] = [ring[i], ring[(i + 1) % ring.length]]; b.pushQuad(0, [x + p[0], hy + p[1], z - q], [x + p[0], hy + p[1], z + q], [x + r[0], hy + r[1], z + q], [x + r[0], hy + r[1], z - q], hc); }
  // Two columns of worn letters, small and shallow.
  for (const s of [-.075, .075]) for (let i = 0; i < 5; i++) d.pushQuad(0, [x + s - .02, y + .24 + i * .125, z + t + .005], [x + s + .02, y + .24 + i * .125, z + t + .005], [x + s + .02, y + .3 + i * .125, z + t + .005], [x + s - .02, y + .3 + i * .125, z + t + .005], tone(g, .86), [0, 0, 1]);
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .9 } }), { b, d } = L, rng = mulberry32(19), grass = 0x817b56;
  // Lawn with a cut stone edge, gravel walk in front.
  outEdges(-X, X, Z0, Z1).forEach(e => { e.quad(b, 0, e.len, -2.2, Y - .2, 0, tone(S, .8)); e.bar(b, -.05, e.len + .05, Y - .2, Y, -.32, .05, tone(S, 1.04)); for (let s = 1.5; s < e.len; s += 1.5) e.quad(d, s - .012, s + .012, Y - .2, Y, .056, C.joint); });
  // Lawn as uneven tones so it does not read as one slab.
  const nx = 12, nz = 5, cx = i => -X + .32 + (2 * X - .64) * i / nx, cz = j => Z0 + .32 + (Z1 - Z0 - .64) * j / nz;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) b.pushQuad(0, [cx(i), Y - .02, cz(j)], [cx(i), Y - .02, cz(j + 1)], [cx(i + 1), Y - .02, cz(j + 1)], [cx(i + 1), Y - .02, cz(j)], j === nz - 1 ? tone(0xa89d86, .985 + rng() * .03) : tone(grass, .975 + rng() * .05), [0, 1, 0]);
  const bareF = [3, 4, 8, 9], bareR = [2];
  for (let i = 0; i < 11; i++) { const x = (i - 5) * 2.5; chamber(L, x, 1.1, rng(), bareF.includes(i)); stele(L, x, 2.75, rng(), .8 + rng() * .15); }
  for (let i = 0; i < 8; i++) { const x = (i - 3.5) * 2.7 - 1.4 + (i === 7 ? 1.3 : 0); chamber(L, x, -4, rng(), bareR.includes(i)); if (i) stele(L, x, -2.4, rng(), .8 + rng() * .15); }
  // The later king's second stele: turtle base and dragon cap.
  { const x = -3.5 * 2.7 - 1.4, z = -2.2, g = tone(S, .92); lathe(b, x, z, [[.62, Y], [.66, Y + .16], [.5, Y + .36], [.2, Y + .44]], g, { sides: 10 }); addTaperedBox(b, x - .16, x + .16, z + .5, z + .95, x - .13, x + .13, z + .6, z + .92, Y + .1, Y + .46, tone(g, 1.05)); for (const [u, v] of [[-.5, .42], [.5, .42], [-.5, -.42], [.5, -.42]]) addBox(b, x + u - .13, x + u + .13, Y, Y + .13, z + v - .15, z + v + .15, tone(g, .95));
    addBox(b, x - .32, x + .32, Y + .36, Y + 1.75, z - .11, z + .11, tone(g, 1.03)); lathe(b, x, z, [[.4, Y + 1.72], [.44, Y + 1.95], [.34, Y + 2.2], [.02, Y + 2.38]], g, { sides: 8 }); }
  // Rope fence and steps in front.
  for (const [p, q] of [[[-X + .5, Z1 - 2.9], [-1.4, Z1 - 2.9]], [[1.4, Z1 - 2.9], [X - .5, Z1 - 2.9]]]) { const n = 6; for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n; addPolyFrustum(i % 2 ? d : b, { cx: x, cz: p[1], y0: Y - .05, y1: Y + .72, r0: .055, r1: .05, sides: 5, hex: 0x6a5743 }); if (i < n) { const m = (q[0] - p[0]) / n; ribbon(d, [[x, Y + .62, p[1]], [x + m / 2, Y + .5, p[1]], [x + m, Y + .62, p[1]]], .035, 0xb7a98a); } } }
  for (let i = 0; i < 2; i++) addBox(b, -1.6, 1.6, -1.4, .2 - i * .18, Z1, Z1 + .4 * (i + 1), tone(S, 1 - i * .05));
  // Low blank panel at the corner of the walk.
  addBox(b, X - 2.3, X - 2.2, Y, Y + .8, Z1 - 1.3, Z1 - 1.2, 0x5d5348); addBox(b, X - 1.1, X - 1, Y, Y + .8, Z1 - 1.3, Z1 - 1.2, 0x5d5348); addTaperedBox(b, X - 2.5, X - .8, Z1 - 1.35, Z1 - .8, X - 2.5, X - .8, Z1 - 1.75, Z1 - 1.2, Y + .72, Y + 1.12, 0x6b6052);
  return L;
}
export const COLL = () => [[-X, X, Z0, Z1, Y], ...Array.from({ length: 11 }, (_, i) => { const x = (i - 5) * 2.5; return [x - .7, x + .7, .4, 2.95, 1.9]; }), ...Array.from({ length: 8 }, (_, i) => { const x = (i - 3.5) * 2.7 - 1.4 + (i === 7 ? 1.3 : 0); return [+(x - .7).toFixed(2), +(x + .7).toFixed(2), -4.7, -2.2, 1.9]; })];
