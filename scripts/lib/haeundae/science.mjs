// Busan National Science Museum: ship-shaped main hall with raised bows, planetarium dome apart from it, camp hall.
import { ShapeUtils, Vector2 } from 'three';
import { createLeveled, ribbon, slab, tube, lathe, walls, GLASS, GLOW } from '../leveled-kit.mjs';
import { prism, shopfront } from './frame.mjs';

const { cos, sin, PI, hypot } = Math;
const SILVER = [0xbfc5c6, 0xb5bcbe, 0xc8cccb], WHITE = 0xd3d4d0, DARK = 0x37454e, STONE = 0x9d988e, RED = 0xa4523f, STEEL = 0xaab1b3;
// Map outlines (ODbL), local metres. The first two rings share the dome's circle.
export const HALL = [[-62.6, -.6], [77.9, -15.4], [35.7, 140], [-5, 63.9], [-54.7, 88.4], [-55.5, 68.9], [-38.9, 44.7], [-42.5, 31.8]];
export const DOME = [-62, -18.9, 13.4];
export const CAMP = [[-27, -31.9], [-60.8, -98], [-4.7, -103.4], [-5.7, -110], [-78.8, -103.5], [-63.9, -74.7], [-61.1, -58.2], [-66, -41], [-64, -36], [-51, -31.5], [-46, -23]];
// Roof height and outward lean at each corner: the north west bow and the south tip rise.
const TOP = [25.5, 19.5, 25, 19.5, 20.5, 19.5, 19, 19.5], LEAN = [[-8, -.6], [2, -1.5], [1, 9], [-.6, 1.4], [-1.5, 1.5], [-1.6, 0], [-1.6, .4], [-1.6, .8]];
const RIM = HALL.map(([x, z], i) => [x + LEAN[i][0], z + LEAN[i][1]]);
const Y0 = 4.6;

export function science() {
  const L = createLeveled({ emissive: [1, .88, .68], matte: { rough: .5, metal: .18 }, seed: 59, flat: true }), { b, d } = L, N = HALL.length;
  // Point on the leaning hull: edge i, s along, v up, o outward.
  const nrm = HALL.map((p, i) => { const q = HALL[(i + 1) % N], l = hypot(q[0] - p[0], q[1] - p[1]); return [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; });
  const P = (i, s, v, o = 0) => { const j = (i + 1) % N, mix = (a, c) => a + (c - a) * s, x = mix(HALL[i][0], HALL[j][0]), z = mix(HALL[i][1], HALL[j][1]), X = mix(RIM[i][0], RIM[j][0]), Z = mix(RIM[i][1], RIM[j][1]);
    return [x + (X - x) * v + nrm[i][0] * o, Y0 + (mix(TOP[i], TOP[j]) - Y0) * v, z + (Z - z) * v + nrm[i][1] * o]; };
  const patch = (k, i, s0, s1, v0, v1, o, hex, m = 0) => k.pushQuad(m, P(i, s0, v0, o), P(i, s0, v1, o), P(i, s1, v1, o), P(i, s1, v0, o), hex);
  const len = i => { const q = HALL[(i + 1) % N]; return hypot(q[0] - HALL[i][0], q[1] - HALL[i][1]); };
  const atrium = new Set([5, 6]);
  for (let i = 0; i < N; i++) {
    const l = len(i), n = Math.max(2, Math.round(l / 9.5));
    if (atrium.has(i)) { // full-height entrance glass
      const m = Math.round(l / 4.4); for (let c = 0; c < m; c++) for (let r = 0; r < 3; r++) patch(b, i, c / m, (c + 1) / m, r / 3, (r + 1) / 3, -.6, (c * 5 + r * 3 + i) % 6 === 0 ? 0x938c78 : [0x587583, 0x4f6c7a, 0x607c88][(c + r) % 3], (c * 5 + r * 3 + i) % 6 === 0 ? GLOW : GLASS);
      for (let c = 0; c <= m; c++) ribbon(b, [P(i, c / m, 0, -.4), P(i, c / m, 1, -.4)], .3, WHITE, { across: [-nrm[i][1], 0, nrm[i][0]] });
      for (let r = 1; r < 9; r++) ribbon(r % 3 ? d : b, [P(i, 0, r / 9, -.45), P(i, 1, r / 9, -.45)], r % 3 ? .1 : .3, r % 3 ? 0x93a0a5 : WHITE);
      patch(b, i, 0, 1, .93, 1, .1, SILVER[0]);
      continue;
    }
    for (let c = 0; c < n; c++) for (let r = 0; r < 4; r++) patch(b, i, c / n, (c + 1) / n, r / 4, (r + 1) / 4, 0, SILVER[(c * 7 + r * 5 + i) % 3]);
    for (let r = 1; r < 12; r++) ribbon(d, [P(i, 0, r / 12, .03), P(i, 1, r / 12, .03)], .07, 0x899396);
    for (let c = 1; c < n * 2; c++) ribbon(d, [P(i, c / n / 2, 0, .03), P(i, c / n / 2, 1, .03)], .06, 0x929b9e, { across: [-nrm[i][1], 0, nrm[i][0]] });
    // Long deck windows that climb towards the bow, like the side of a liner.
    const strip = (s0, s1, v0, v1, dv, m) => { for (let c = 0; c < m; c++) { const a = s0 + (s1 - s0) * c / m, e = s0 + (s1 - s0) * (c + 1) / m - .12 / l, up = s => v0 + (v1 - v0) * (s - s0) / (s1 - s0), on = (c * 7 + i * 3) % 9 === 0; b.pushQuad(on ? GLOW : GLASS, P(i, a, up(a), .08), P(i, a, up(a) + dv, .08), P(i, e, up(e) + dv, .08), P(i, e, up(e), .08), on ? 0x8f8a78 : 0x3f5664); }
      for (const k of [0, dv]) ribbon(b, [P(i, s0, v0 + k, .16), P(i, s1, v1 + k, .16)], .28, DARK); };
    if (i === 0) { strip(.05, .8, .52, .34, .16, 26); strip(.05, .5, .2, .16, .12, 15); }
    if (i === 1) { strip(.12, .94, .36, .54, .15, 30); strip(.5, .92, .1, .14, .14, 14); }
    if (i === 2) strip(.06, .6, .5, .4, .16, 12);
    if (i === 7) { strip(.12, .8, .46, .6, .13, 8); strip(.12, .6, .2, .24, .13, 6); }
    if (i === 4) strip(.12, .88, .4, .4, .2, 5);
    if (i === 3) strip(.12, .88, .42, .42, .2, 10);
    // Port holes near the bows.
    if (i === 0 || i === 2) for (let k = 0; k < 4; k++) { const c = P(i, i ? .72 + k * .055 : .56 + k * .035, .24, .1), T = [-nrm[i][1], 0, nrm[i][0]]; for (const [r, hex, o] of [[1.1, WHITE, 0], [.82, 0x3f5664, .05]]) for (let a = 0; a < 10; a++) { const q = t => c.map((x, m) => x + (m === 1 ? sin(t) * r : T[m] * cos(t) * r + (m === 0 ? nrm[i][0] : nrm[i][1]) * o)); b.pushTri(r > 1 ? 0 : GLASS, c.map((x, m) => x + (m === 0 ? nrm[i][0] * o : m === 2 ? nrm[i][1] * o : 0)), q(a / 10 * 2 * PI), q((a + 1) / 10 * 2 * PI), hex); } }
  }
  // Rim, red water line and the soffit over the set-back ground floor.
  for (let i = 0; i < N; i++) { ribbon(b, [P(i, 0, 1, .22), P(i, 1, 1, .22)], .9, WHITE); b.pushQuad(0, P(i, 0, 1, .22).map((v, k) => v + (k === 1 ? .45 : 0)), P(i, 1, 1, .22).map((v, k) => v + (k === 1 ? .45 : 0)), P(i, 1, 1, -.9).map((v, k) => v + (k === 1 ? .45 : 0)), P(i, 0, 1, -.9).map((v, k) => v + (k === 1 ? .45 : 0)), WHITE); if (!atrium.has(i)) ribbon(b, [P(i, 0, .02, .1), P(i, 1, .02, .1)], .7, RED); }
  slab(b, HALL, Y0, 0x9aa1a3, { down: true });
  // Roof follows the corner heights a little below the rim.
  for (const t of ShapeUtils.triangulateShape(RIM.map(p => new Vector2(...p)), [])) { const q = t.map(k => [RIM[k][0], TOP[k] - .15, RIM[k][1]]), up = (q[1][2] - q[0][2]) * (q[2][0] - q[0][0]) - (q[1][0] - q[0][0]) * (q[2][2] - q[0][2]) > 0; b.pushTri(0, q[0], q[up ? 1 : 2], q[up ? 2 : 1], 0x9ba19f); }
  // Set-back ground floor: stone wall on the slope side, shop-like glass on the entrance side.
  const c0 = HALL.reduce((s, p) => [s[0] + p[0] / N, s[1] + p[1] / N], [0, 0]), base = HALL.map(([x, z]) => { const l = hypot(x - c0[0], z - c0[1]); return [x - (x - c0[0]) / l * 3, z - (z - c0[1]) / l * 3]; });
  walls(base, (e, i) => {
    e.quad(b, 0, e.len, -7, Y0, 0, STONE); if (i === 1 || i === 2 || i === 4) return;
    shopfront(L, e, { s0: i ? .5 : 3, s1: i ? e.len - .5 : e.len * .72, y0: -1.2, y1: Y0 - .5, bay: i ? 3.4 : 4.6, o: .08, frame: 0x7a8488, lit: k => (k * 3 + i) % 5 === 0 });
  });
  for (let k = 0; k < 9; k++) { const s = .06 + k * .085, q = P(0, s, 0, -.8); tube(b, [[q[0] , -6, q[2]], [q[0], Y0, q[2]]], .38, WHITE, { sides: 7 }); }
  ribbon(b, [P(0, .02, 0, -.5), P(0, .74, 0, -.5)].map(p => [p[0], Y0 - .06, p[2]]), .3, 0xf0dfb8, { across: [0, 0, 1], bucket: GLOW });
  // Entrance canopy and steps in the west recess, on the way to the dome.
  { const g = HALL[6], h = HALL[7], dir = [-.963, .268], q = (t, o) => [g[0] + (h[0] - g[0]) * t + dir[0] * o, g[1] + (h[1] - g[1]) * t + dir[1] * o], r = (t0, t1, o0, o1) => [q(t0, o0), q(t1, o0), q(t1, o1), q(t0, o1)];
    prism(b, r(-.1, 1.1, -.5, 9), 4.4, 4.85, WHITE, { bottom: 0xb8bdbc }); prism(b, r(.1, .9, 8.4, 8.6), 4.3, 4.4, 0xf0dfb8, { bucket: GLOW, bottom: 0xf0dfb8 });
    for (const t of [0, .5, 1]) { const p = q(t, 8.2); tube(b, [[p[0], -3, p[1]], [p[0], 4.4, p[1]]], .24, STEEL, { sides: 6 }); } }
  // Roof: observatory dome, sky lights, plant boxes, solar rows, ship mast.
  const yR = 20.4; lathe(b, -30, 12, [[5.4, 18], [5.4, yR + 2.6]], WHITE, { sides: 18 });
  lathe(b, -30, 12, Array.from({ length: 7 }, (_, k) => { const a = k / 6 * PI / 2; return [4.9 * cos(a), yR + 2.6 + 4.9 * sin(a)]; }), 0xc6cccd, { sides: 18 }); lathe(b, -30, 12, [[5.4, yR + 2.6], [4.9, yR + 2.6]], WHITE, { sides: 18 });
  for (const s of [-.5, .5]) ribbon(b, Array.from({ length: 8 }, (_, k) => { const a = k / 7 * 1.5; return [-30 + 4.96 * cos(a) * cos(.9) - s * sin(.9), yR + 2.6 + 4.96 * sin(a), 12 + 4.96 * cos(a) * sin(.9) + s * cos(.9)]; }), .14, DARK, { across: [sin(.9), 0, -cos(.9)] });
  const boxR = (x, z, w, t, y0, y1, hex, top) => { const a = -.105, R = [[-w, -t], [w, -t], [w, t], [-w, t]].map(([u, v]) => [x + u * cos(a) - v * sin(a), z + u * sin(a) + v * cos(a)]); prism(b, R, y0, y1, hex, { top }); };
  boxR(12, 14, 13, 5, 18, 24, 0xaeb5b6, 0x8c9394); boxR(42, 8, 9, 4, 18, 22.4, 0xb8bdbd, 0x8c9394); boxR(26, 56, 6, 12, 19, 23.8, 0xaeb5b6, 0x8c9394);
  for (let k = 0; k < 5; k++) { const x = 0 + k * 5.4, z = 30; b.pushQuad(GLASS, [x, 21.4, z], [x, 22.8, z + 5], [x + 4.6, 22.8, z + 5], [x + 4.6, 21.4, z], 0x4b6a78); b.pushQuad(0, [x, 22.8, z + 5], [x + 4.6, 22.8, z + 5], [x + 4.6, 20, z + 5], [x, 20, z + 5], WHITE); for (const s of [0, 4.6]) b.pushTri(0, [x + s, 20, z], [x + s, 22.8, z + 5], [x + s, 20, z + 5], WHITE); b.pushQuad(0, [x, 20, z], [x, 21.4, z], [x + 4.6, 21.4, z], [x + 4.6, 20, z], WHITE); }
  for (let k = 0; k < 6; k++) { const z = 2 + k * 5.2; b.pushQuad(0, [54, 20.4, z + 2.6], [54, 21.9, z], [66 - k * 1.2, 21.9, z], [66 - k * 1.2, 20.4, z + 2.6], 0x34485a); }
  tube(b, [[-55, 23, 1], [-55, 36, 1]], .16, WHITE, { sides: 5 }); tube(b, [[-55, 32, -3], [-55, 32, 5]], .08, WHITE, { sides: 4 }); for (const z of [-3, 5]) ribbon(d, [[-55, 35.5, 1], [-55, 32, z], [-55, 25, z * 1.6]], .05, STEEL, { across: [1, 0, 0] });
  { const pts = [P(7, .92, 1, -.5), P(0, 0, 1, -.5), P(0, .16, 1, -.5)].map(p => [p[0], p[1] + 1.3, p[2]]); ribbon(b, pts, .1, STEEL); ribbon(d, pts.map(p => [p[0], p[1] - .4, p[2]]), .06, STEEL); }

  // Planetarium: glass ring, broad eaves, ribbed silver dome.
  const [cx, cz, R] = DOME; lathe(b, cx, cz, [[R + .6, -5], [R + .6, -.6]], STONE, { sides: 32 }); lathe(b, cx, cz, [[R - .6, -.6], [R - .6, 4]], 0x4b6470, { sides: 32, bucket: GLASS }); lathe(b, cx, cz, [[R + .6, -.6], [R - .6, -.6]], STONE, { sides: 32 });
  lathe(b, cx, cz, [[R - .6, 4], [R + 1, 4], [R + 1, 4.8], [R - .4, 4.9]], WHITE, { sides: 32 });
  const rise = 12.6, arc = (t, o = 0) => [(R - .4 + o) * cos(t * PI / 2), 4.9 + (rise + o) * sin(t * PI / 2)];
  for (let k = 0; k < 8; k++) lathe(b, cx, cz, [arc(k / 8), arc((k + 1) / 8)], k % 2 ? 0xbfc6c8 : 0xc9cecd, { sides: 32 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, A = { across: [-sin(a), 0, cos(a)] }; ribbon(b, [[cx + (R - .5) * cos(a), -.6, cz + (R - .5) * sin(a)], [cx + (R - .5) * cos(a), 4, cz + (R - .5) * sin(a)]], .3, WHITE, A); ribbon(d, Array.from({ length: 8 }, (_, k) => { const [r, y] = arc(k / 8, .06); return [cx + r * cos(a), y, cz + r * sin(a)]; }), .12, 0x8f999c, A); }
  for (let k = 0; k < 5; k++) { const a = -.5 + k * .42, c = a + .3, q = (t, y) => [cx + (R - .54) * cos(t), y, cz + (R - .54) * sin(t)]; b.pushQuad(GLOW, q(a, -.3), q(a, 3.4), q(c, 3.4), q(c, -.3), 0x938c78); }
  lathe(b, cx, cz, [[1.6, 17.2], [1.6, 18], [0, 18.3]], WHITE, { sides: 12 });

  // Camp hall: two storeys of guest rooms along a bent wing, then a glazed link to the dome.
  prism(b, CAMP, -5, 9.4, WHITE, { top: 0x93998f });
  walls(CAMP, (e, i) => {
    e.bar(b, 0, e.len, 9, 9.9, 0, .35, 0xb4b8b5); e.quad(b, 0, e.len, -5, .4, .05, STONE);
    if (e.len < 9 || i === 2) return;
    const n = Math.round(e.len / 4.6), w = e.len / n;
    for (const y of [1.3, 5.4]) for (let c = 0; c < n; c++) { const s = c * w + .9, t = (c + 1) * w - .9, on = (c * 5 + i + (y > 3 ? 2 : 0)) % 7 === 0; e.quad(b, s, t, y, y + 2.3, .04, on ? 0x938c78 : 0x4d6470, on ? GLOW : GLASS); e.bar(d, s, t, y - .14, y, 0, .28, 0xb0b5b3); e.quad(d, (s + t) / 2 - .04, (s + t) / 2 + .04, y, y + 2.3, .08, WHITE); e.quad(d, s - .08, s, y, y + 2.3, .08, WHITE); e.quad(d, t, t + .08, y, y + 2.3, .08, WHITE); }
    e.quad(b, 0, e.len, 4.2, 4.7, .06, SILVER[1]);
  });
  const f1 = r => r.map(p => p.map(v => +v.toFixed(1)));
  return { L, coll: [{ pts: f1(base), h: 19.5 }, { pts: f1(Array.from({ length: 12 }, (_, i) => [cx + (R + .6) * cos(i / 6 * PI), cz + (R + .6) * sin(i / 6 * PI)])), h: 17 }, { pts: f1(CAMP), h: 9.9 }] };
}
