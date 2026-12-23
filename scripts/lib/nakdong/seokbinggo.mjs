// Changnyeong ice store, 1742. Published (encykorea.aks.ac.kr E0055358): long axis north to
// south, at right angles to the stream, south door, inside 11 m long, 3.6 m wide and 3.7 m
// high, vents through the turf; the 1742 stele stands right of the door (dh.aks.ac.kr).
// Mound outline, its turn of 19 degrees, front wall and the fence line follow aerial views (viewed
// only). Estimated: mound height, three vents, door size, wall courses, stele size, fence.
import { addBox, addBlob, surface, tube, ribbon } from '../leveled-kit.mjs';
import { kit, place, block, shades, terrain, turf } from './parts.mjs';

// Ground heights every 5 m from x -20, z -30 (terrain model).
const G = [[75,74.8,74.8,74.8,75.3,75.9,76.4,76.8,76.9],[75,74.8,74.8,74.9,75.3,76,76.7,77.2,77.5],[75,74.9,75,75.1,75.5,76.1,76.7,77.4,77.8],[75,75,75.2,75.4,75.8,76.3,76.8,77.4,78],[75,75.1,75.4,75.7,76,76.4,76.8,77.5,78.2],[75.1,75.3,75.6,75.9,76.3,76.6,77,77.6,78.3],[75.4,75.5,75.7,76,76.3,76.8,77.3,77.8,78.4],[75.7,75.7,75.8,75.9,76.3,77,77.6,78.2,78.6],[76,76,76,76.1,76.5,77.1,77.8,78.2,78.6],[76.4,76.4,76.3,76.4,76.7,77.2,77.8,78.3,78.6],[76.7,76.8,76.7,76.7,76.9,77.3,77.8,78.2,78.5],[77,77.1,77.1,77.1,77.3,77.6,78,78.4,78.7],[77.3,77.4,77.4,77.5,77.6,77.9,78.3,78.7,79]];
export const DEM = 76.35;
const ground = terrain(G, -20, -30, 5, DEM);
/** Frame of the mound: long axis from north north west to the door in the south south east. */
export const FRAME = { x: 5.6, z: 2.5, ry: 19.5 * Math.PI / 180 };
const world = (x, z) => [FRAME.x + x * Math.cos(FRAME.ry) + z * Math.sin(FRAME.ry), FRAME.z - x * Math.sin(FRAME.ry) + z * Math.cos(FRAME.ry)], at = (x, z) => ground(...world(x, z));

export function build() {
  const L = kit({ matte: { rough: .95, metal: 0 }, seed: 5 }), { b, d } = L, S = shades(1742);
  place(L, FRAME, () => {
  const A = 8.2, C0 = -25.3, F = 7.2, H = 5.1, y0 = .28; // half width, north foot, front wall, top, yard level
  // Turf: a long whale back that dips to the north, cut off by the south wall.
  const prof = z => { const t = (z - C0) / (F - C0); return Math.pow(Math.sin(Math.min(1, t / .3) * Math.PI / 2), .8); };
  const top = z => H * (.97 + .03 * Math.cos(z * .5)) * prof(z), wid = z => A * Math.pow(prof(z), .4) * (1 - .12 * Math.max(0, (z + 12) / 19));
  const hill = (x, z) => { const w = wid(z), k = Math.min(1, Math.abs(x) / Math.max(.01, w)); return top(z) * Math.pow(Math.max(0, 1 - Math.pow(k, 2.1)), .8); };
  surface(b, (u, v) => { const z = C0 + .02 + (F - .4 - C0) * Math.pow(v, 1.5), q = Math.sin((.5 - u) * Math.PI), x = q * wid(z), g = at(q * A, z) - .1, k = Math.abs(q), y = Math.max(hill(x, z), 0) + g * k * k + (1 - prof(z)) * g; return [x, Math.min(y, 3.95 + (F - .4 - z) * .8 + Math.max(0, k * wid(z) - 2.2) * 2), z]; }, 20, 24, turf());
  // Skirt under the foot line, down the slope.
  surface(b, (u, v) => { const z = C0 + .02 + (F - .4 - C0) * (1 - Math.abs(u * 2 - 1)) ** 1.5, s = u < .5 ? -1 : 1, x = s * wid(z); return [x + s * (1 - v) * .5, at(s * A, z) - .08 - (1 - v) * 2.5, z - (1 - v) * .4]; }, 36, 1, 0x66724c);
  // Shoulders that fall away beside the front wall.
  const fade = z => { const v = Math.min(1, Math.max(0, (z - F + .8) / 4.6)); return Math.pow(1 - v * v, .75); }, edgeTop = z => (Math.min(hill(2.75, F - .8), 3.95 + 1.1) - .02) * fade(z);
  for (const s of [-1, 1]) {
    surface(b, (u, v) => { const q = Math.sin((s > 0 ? 1 - u : u) * Math.PI / 2), z = F - .8 + v * 4.6, m = 2.75 + 4.3 * q, x = 2.75 + (4.3 - 2.1 * v * v) * q, g = at(s * x, z) - .12, h = Math.min(hill(Math.min(m, A), F - .8), 3.95 + (m - 2.2) * 2) * fade(z); return [s * x, Math.max(h, 0) + g * (.15 + .85 * q), z]; }, 8, 8, turf());
    surface(b, (u, v) => { const z = F - .8 + u * 4.6; return [s * 2.76, -.8 + (edgeTop(z) + .8 + at(s * 2.75, z) * .15) * v, z]; }, 8, 1, 0x7d7768);
  }
  // Front retaining wall: rough courses, big lintel over a square door.
  const W = 3.1, D = .72, dh = 1.75;
  addBox(b, -W, W, -1, 3.9, F - .62, F + .02, 0x7b7568);
  const course = (x0, x1, y, h, n) => { let x = x0; const w = Array.from({ length: n }, () => .7 + S.r() * .6), t = w.reduce((a, c) => a + c, 0); for (const k of w) { const e = x + (x1 - x0) * k / t; addBox(b, x + .015, e - .015, y + .012, y + h - .012, F - .1, F + .1 + S.r() * .09, S.stone()); x = e; } };
  let y = y0 - .35; [.75, .62, .6, .48].forEach((h, i) => { course(-W, -D - .3, y, h, 3 - i % 2); course(D + .3, W, y, h, 2 + i % 2); y += h; });
  for (const s of [-1, 1]) addBox(b, s * D, s * (D + .3), y0, y0 + dh, F - .6, F + .22, S.stone());
  addBox(b, -1.5, 1.5, y0 + dh, y0 + dh + .42, F - .6, F + .26, S.stone(), 0, { bottom: true });
  course(-W, -1.5, y, y0 + dh + .42 - y, 2); course(1.5, W, y, y0 + dh + .42 - y, 2); y = y0 + dh + .42;
  course(-W + .1, W - .1, y, .45, 6); course(-W + .45, W - .45, y + .45, .42, 5); course(-W + .9, W - .9, y + .87, .36, 4);
  addBox(b, -W + .75, W - .75, y + 1.23, y + 1.43, F - .7, F + .24, S.stone(), 0, { bottom: true });
  // Dark inside, steps down, iron gate.
  addBox(b, -D, D, y0, y0 + dh, F + .025, F + .035, 0x23211d);
  for (let i = 0; i <= 8; i++) ribbon(b, [[-D + .02 + i * .17, y0 + .05, F + .12], [-D + .02 + i * .17, y0 + dh - .04, F + .12]], .03, 0x44463f, { across: [1, 0, 0] });
  for (const h of [.1, .9, 1.65]) ribbon(b, [[-D, y0 + h, F + .13], [D, y0 + h, F + .13]], .05, 0x44463f);
  block(d, .1, y0 + .84, F + .15, .16, .16, .06, 0x2c2d2b);
  // Wing walls along the sunken approach, five steps lower toward the yard.
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = F + .12 + i * .92, h = Math.max(.4, edgeTop(F + .58 + i * .92) - .22), x = s * (2.6 + i * .04); for (let r = 0; r * .48 < h; r++) block(b, x + S.r() * .05, y0 + r * .48 - (r ? 0 : .8), z + .46, .56, (r ? 0 : .8) + Math.min(.47, h - r * .48 + .1), .9, S.stone()); }
  for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++) block(b, (k - 2) * .92, -1.2, F + .72 + i * .86, .89, y0 + 1.22 + S.r() * .03, .83, S.stone());
  // Vents: stone box frames with a cap on the back of the mound.
  for (const z of [-10, -6.6, -3.2]) { const v = hill(0, z) + at(0, z) * (1 - prof(z)) - .25;
    for (const s of [-1, 1]) { block(b, s * .42, v, z, .24, .62, 1.08, S.stone()); block(b, 0, v, z + s * .42, .6, .62, .24, S.stone()); }
    addBox(b, -.3, .3, v + .3, v + .32, z - .3, z + .3, 0x1f1d19);
    for (const s of [-1, 1]) block(b, s * .42, v + .62, z, .2, .16, .7, S.stone());
    block(b, 0, v + .78, z, 1.35, .2, 1.3, S.stone(), { bottom: true }); block(d, 0, v + .98, z, 1.1, .06, 1.05, S.stone()); }
  // Stele right of the door as you face it (east), with a plain base.
  const sx = 4.7, sz = F + 3.4, sy = at(sx, sz);
  block(b, sx, sy - .8, sz, 1.05, 1.1, .7, S.stone()); block(b, sx, sy + .3, sz, .56, 1.12, .2, 0x8b867a);
  addBlob(b, { x: sx, y: sy + 1.42, z: sz, rx: .28, ry: .14, rz: .1, hex: 0x8b867a, jit: 0, sub: 1, flattenBottom: 1 });
  for (let c = -1; c <= 1; c++) for (let k = 0; k < 7; k++) d.pushQuad(0, ...[[-.03, 0], [.03, 0], [.03, .085], [-.03, .085]].map(([u, w]) => [sx + c * .15 + u, sy + .42 + k * .13 + w, sz + .106]), 0x66625a, [0, 0, 1]);
  // Loose stones at the mound foot.
  for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, z = -20 + i * 2.1, x = s * (wid(z) + .2); addBlob(i < 7 ? b : d, { x, y: at(x, z) + .05, z, rx: .4 + S.r() * .2, ry: .25, rz: .35, hex: S.stone(), jit: .2, sub: 0, flattenBottom: 1, seed: i + 1 }); }
  place(L, { x: -4.6, z: F + 4.4, y: at(-4.6, F + 4.4), ry: .25 }, L => { for (const s of [-1, 1]) block(L.b, s * .72, -.6, 0, .09, 2.1, .09, 0x5b4a3a); block(L.b, 0, .7, .06, 1.4, .8, .06, 0x5f6a66); block(L.d, 0, .76, .1, 1.24, .68, .02, 0xb9b8ae); });
  });
  // Low timber post and rope fence, open to the south path; notice panel without text.
  const F1 = [[7.8, 16.9], [.3, 17.2], [-7, 15.4], [-11, 12.4], [-15.4, 0], [-19, -14.6], [-15.4, -21], [-8, -24.6], [8.4, -29.4], [14.6, -29.6], [18, -15], [21.6, -2.6], [21.8, 9.6], [18.4, 13.4], [11.2, 16.2]], posts = [];
  for (let i = 0; i + 1 < F1.length; i++) { const [p, q] = [F1[i], F1[i + 1]], n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 2.4); for (let k = i ? 1 : 0; k <= n; k++) posts.push([p[0] + (q[0] - p[0]) * k / n, p[1] + (q[1] - p[1]) * k / n]); }
  posts.forEach(([x, z], i) => { const g = ground(x, z); addBox(b, x - .055, x + .055, g - .6, g + .85, z - .055, z + .055, 0x6d5a45); const n = posts[i + 1]; if (!n) return; const h = ground(...n); for (const o of [.42, .74]) ribbon(b, [[x, g + o, z], [(x + n[0]) / 2, (g + h) / 2 + o - .05, (z + n[1]) / 2], [n[0], h + o, n[1]]], .035, 0xb7ab90); });
  return L;
}
