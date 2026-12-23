// Bukdaegu toll plaza: a flat white canopy in two depths, 83.6 m long, 17.3 m deep on the
// left and 12.6 m on the right (OpenStreetMap outline, 6.5 m tall there). Estimated: panel
// joints, blue edge band, columns, islands, the step in height between the two parts.
import { createLeveled } from '../leveled-kit.mjs';
import { C, ground, paving, island, letters, signal, lamps, finish, addBox, ribbon, surface, slab } from './common.mjs';

export const base = 33.9, angle = 2.14;
const gy = ground([[32.7, 33.4, 33.9, 34, 34, 34, 34, 34.3, 34.9, 35.7, 37.8, 41.2, 46], [32.8, 33.8, 34, 34, 34, 33.9, 33.6, 33.5, 33.9, 34.8, 36.7, 40, 44.8], [32.2, 33.3, 33.8, 33.9, 33.8, 33.5, 33.1, 32.6, 32.8, 33.7, 35.5, 38.7, 43.7]], base);
export const isles = [-40.6, -36.7, -32.8, -28.9, -25, -13.6, -10, -6.5, -3, 7.8, 11.4, 15, 17.7, 25.9, 29.7, 33.4];

// One canopy part: rounded front and back noses, flat soffit, blue line, panel joints.
function part(L, x0, x1, z0, z1, y, t) {
  const { b, d } = L, r = t / 2, m = 5, nose = [];
  for (let i = 0; i <= m; i++) { const a = -Math.PI / 2 + Math.PI * i / m; nose.push([Math.cos(a) * r * .8, y + r + Math.sin(a) * r]); }
  for (const [z, s] of [[z0 + r * .8, -1], [z1 - r * .8, 1]]) for (let i = 0; i < m; i++) {
    const [o0, y0] = nose[i], [o1, y1] = nose[i + 1], hex = i === 1 ? C.blue : C.white;
    b.pushQuad(0, [x0, y0, z + s * o0], [x1, y0, z + s * o0], [x1, y1, z + s * o1], [x0, y1, z + s * o1], hex, [0, (y0 + y1) / 2 - y - r, s * (o0 + o1) / 2 + s * .01]);
    for (let x = x0 + 3; x < x1 - 1; x += 3) ribbon(d, [[x, y0, z + s * (o0 + .015)], [x, y1, z + s * (o1 + .015)]], .04, 0x98a2a8, { across: [1, 0, 0] });
  }
  const a = z0 + r * .8, c = z1 - r * .8;
  slab(b, [[x0, a], [x1, a], [x1, c], [x0, c]], y, 0xc6c8c4, { down: true });
  // Roof falls a little to a middle gutter, with sheet seams.
  b.pushQuad(0, [x0, y + t, a], [x0, y + t - .12, (a + c) / 2], [x1, y + t - .12, (a + c) / 2], [x1, y + t, a], 0xb3b8b8, [0, 1, 0]);
  b.pushQuad(0, [x0, y + t - .12, (a + c) / 2], [x0, y + t, c], [x1, y + t, c], [x1, y + t - .12, (a + c) / 2], 0xb3b8b8, [0, 1, 0]);
  for (let x = x0 + 3; x < x1 - 1; x += 3) { ribbon(d, [[x, y - .012, a], [x, y - .012, c]], .05, 0x9fa29f, { across: [1, 0, 0] }); ribbon(d, [[x, y + t + .03, a], [x, y + t - .09, (a + c) / 2], [x, y + t + .03, c]], .08, 0x9ba1a1, { across: [1, 0, 0] }); }
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    const ring = [...nose.map(([o, v]) => [z1 - r * .8 + o, v]), ...nose.map(([o, v]) => [z0 + r * .8 - o, v]).reverse()], n = ring.length;
    for (let i = 1; i + 1 < n; i++) b.pushTri(0, [x, ring[0][1], ring[0][0]], [x, ring[i][1], ring[i][0]], [x, ring[i + 1][1], ring[i + 1][0]], C.white, [s, 0, 0]);
  }
  for (const z of [z0 + 3.2, z1 - 3.2]) addBox(b, x0 + .6, x1 - .6, y - .28, y, z - .2, z + .2, 0xaeb1af, 0, { top: false, bottom: true });
}

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .94, .82], seed: 5102 }), { b, d } = L;
  for (const [x0, x1] of [[-41.6, -24], [-14.1, -2.4], [7.2, 18.3], [25.3, 34.4]]) paving(L, gy, x0, x1, 12);
  const Y = 6.5;
  part(L, -41.8, .55, -8.7, 8.7, Y + .5, 1.25); part(L, .5, 41.8, -8.7, 3.95, Y, 1.15);
  isles.forEach((x, i) => {
    const left = x < .5, bz = left ? 0 : -2.4;
    island(L, gy, x, { bz, half: 7.5, w: 1.05, lit: i % 3 !== 1, closed: true, top: (left ? Y + .5 : Y) - .2, colR: .22, cols: i % 2 ? [] : left ? [-5.5, 5.5] : [-5.5, .75] });
  });
  // Last two columns stand on the verge at the high end.
  for (const z of [-5.5, .75]) addBox(b, 39.6, 40.04, gy(39.8, z) - 1.5, Y, z - .22, z + .22, C.white, 0, { top: false });
  const over = [-38.6, -34.7, -30.8, -27, -20.7, -16.9, -11.8, -8.2, -4.7, 0, 4.3, 9.6, 13.2, 21.7, 27.8, 31.6];
  over.forEach((x, i) => { for (const s of [-1, 1]) { const left = x < .4; signal(L, x, (left ? Y + .5 : Y) - .56, s > 0 ? (left ? 8 : 3.3) : -8, s, { open: ![6, 7, 11].includes(i) }); } });
  lamps(b, over.filter(x => x < 0), Y + .48, [-2.6, 2.6]); lamps(b, [...over.filter(x => x > 1), 36], Y - .02, [-4, -.6]);
  // Name board on posts above each edge.
  for (const [s, cx, z, y] of [[1, -20.6, 7.4, Y + 1.75], [-1, -20.6, -7.4, Y + 1.75]]) {
    addBox(b, cx - 5.4, cx + 5.4, y + .3, y + 2.5, z - .14, z + .14, 0x2f5f8c, 0, { bottom: true });
    for (const k of [-4, 0, 4]) addBox(b, cx + k - .08, cx + k + .08, y - .3, y + 2.3, z - s * .3 - .08, z - s * .3 + .08, C.steel);
    letters(b, '북대구', cx, y + .62, z + s * .16, 1.55, s, C.white, { gap: .35 });
    for (const [a, c] of [[y + .36, y + .42], [y + 2.38, y + 2.44]]) d.pushQuad(0, [cx - 5.3, a, z + s * .16], [cx + 5.3, a, z + s * .16], [cx + 5.3, c, z + s * .16], [cx - 5.3, c, z + s * .16], C.white, [0, 0, s]);
  }
  return finish(L, angle);
}
