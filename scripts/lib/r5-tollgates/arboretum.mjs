// Gyeongnam arboretum: the Forest Museum of 2001, granite walls, three floors over a basement
// (Encyclopedia of Korean Culture E0075257). Plan of two spreading wings and a slanted front
// block, 19 m tall, from OpenStreetMap. Estimated: roofs, glass lantern, windows, entrance.
import { createLeveled, addBox, addStrut, slab, edge, ringArea, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';

export const base = 38;
const O = [18, -6], at = ([x, z]) => [x - O[0], z - O[1]];
export const FRONT = [[-9.4, -48.5], [11.6, -42.4], [43.1, -6.7], [46.2, 8.5], [38.1, 9.2], [29.5, -2.2], [6, -23.5], [-4, -29.2]].map(at);
export const WEST = [[-10, -26.9], [5.5, -25], [20.2, 24.5], [6.7, 29.2]].map(at);
export const EAST = [[20.7, .8], [36.5, 3.9], [47.1, 38.7], [33.2, 43.1]].map(at);
const DEM = [[38.7, 38.8, 38.6, 38.7, 39.4, 39.3, 37.9, 36, 34.2], [39.6, 39.6, 39.6, 39.6, 40.1, 40, 38.7, 36.8, 34.8], [40.1, 39.9, 39.9, 39.9, 39.9, 39.8, 39.1, 37.4, 35.4], [40.1, 39.5, 39.3, 39.3, 39.3, 39.4, 39.1, 37.7, 36.3], [39.7, 38.9, 38.5, 38.6, 38.5, 38.6, 38.6, 38, 37.1], [39.1, 38.2, 37.9, 38, 38, 38, 38, 38.1, 37.8], [38.3, 37.5, 37.1, 37.2, 37.7, 38, 38, 38, 38.1], [38.2, 37.3, 37, 37.1, 37.8, 38.1, 38, 37.9, 38], [39.1, 38.1, 37.9, 37.9, 38, 38, 38, 38, 38.2], [41.4, 39.9, 39.5, 39.2, 38.4, 37.8, 37.9, 38.3, 38.8], [44.4, 42.5, 41.5, 40.5, 39.1, 38.1, 38.1, 38.7, 39.5], [47.5, 45.5, 43.7, 41.9, 40.4, 39.3, 38.9, 39.4, 40]];
// Height of the ground at a model point, relative to the model origin.
const gy = (x, z) => {
  const u = Math.max(0, Math.min(7.99, (x + O[0] + 20) / 10)), w = Math.max(0, Math.min(10.99, (z + O[1] + 70) / 10)), i = Math.floor(u), j = Math.floor(w), f = u - i, g = w - j;
  return (DEM[j][i] * (1 - f) + DEM[j][i + 1] * f) * (1 - g) + (DEM[j + 1][i] * (1 - f) + DEM[j + 1][i + 1] * f) * g - base;
};
const G = { stone: 0xbdb7aa, dark: 0x8d867a, band: 0xa39b8c, glass: 0x4f6874, frame: 0x6d7473, roof: 0x66706c, cap: 0xcac5b9, timber: 0x94704f };

function wall(L, a, c, out, { floors, floorH, bay = 4.2, skip = null, top, plain = false }) {
  const { b, d } = L, e = edge(a, c, out), n = Math.max(1, Math.round((e.len - 1.6) / bay));
  e.quad(b, 0, e.len, -4, .9, .12, G.dark);
  b.pushQuad(0, e.p(0, .9, 0), e.p(0, .9, .12), e.p(e.len, .9, .12), e.p(e.len, .9, 0), G.dark, [0, 1, 0]);
  e.quad(b, 0, e.len, .9, top, 0, G.stone);
  for (let f = 1; f < floors; f++) e.bar(b, 0, e.len, f * floorH - .16, f * floorH + .16, 0, .09, G.band);
  // Stone courses.
  for (let y = 1.8; y < top - .3; y += .9) e.quad(d, 0, e.len, y - .015, y + .015, .015, 0x99938a);
  if (plain || e.len < 5) return e;
  const w = (e.len - 1.6) / n;
  for (let f = 0; f < floors; f++) for (let k = 0; k < n; k++) {
    const s = .8 + w * (k + .5), y0 = f * floorH + 1.25, y1 = f * floorH + floorH - .75, p = e.p(s, 0, .5);
    if (skip?.(s, f) || gy(p[0], p[2]) > y0 - .35) continue;
    const h = Math.min(1.15, w * .33), lit = (k * 5 + f * 3) % 7 === 0;
    e.quad(b, s - h, s + h, y0, y1, .02, lit ? 0x71858b : G.glass, lit ? GLOW : GLASS);
    e.bar(b, s - h - .14, s + h + .14, y0 - .16, y0, 0, .16, G.cap);
    for (const q of [-h - .1, h]) e.quad(d, s + q, s + q + .1, y0, y1, .06, G.frame);
    e.bar(d, s - h - .1, s + h + .1, y1, y1 + .12, 0, .12, G.cap); e.quad(d, s - .03, s + .03, y0, y1, .05, G.frame);
    e.quad(d, s - h, s + h, y0 + (y1 - y0) * .7 - .03, y0 + (y1 - y0) * .7 + .03, .05, G.frame);
  }
  return e;
}

// Pitched metal roof over a four sided wing. The ridge joins the middles of the two short ends.
function gable({ b, d }, q, y, ridge, eave = 1) {
  const [p0, p1, p2, p3] = q, mid = (a, c) => [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2];
  const m0 = mid(p0, p1), m1 = mid(p3, p2), l = Math.hypot(m1[0] - m0[0], m1[1] - m0[1]), t = [(m1[0] - m0[0]) / l, (m1[1] - m0[1]) / l];
  const grow = (p, m, s) => { const v = [p[0] - m[0], p[1] - m[1]], k = 1 + eave / Math.hypot(...v); return [m[0] + v[0] * k + t[0] * s, m[1] + v[1] * k + t[1] * s]; };
  const drop = y - .35, R0 = [m0[0], ridge, m0[1]], R1 = [m1[0] + t[0] * .9, ridge, m1[1] + t[1] * .9];
  for (const [a, c] of [[p0, p3], [p1, p2]]) {
    const A = grow(a, m0, 0), B = grow(c, m1, .9), E0 = [A[0], drop, A[1]], E1 = [B[0], drop, B[1]];
    b.pushQuad(0, E0, E1, R1, R0, G.roof, [0, 1, 0]);
    const lo = p => [p[0], p[1] - .32, p[2]], n = [A[0] - m0[0], 0, A[1] - m0[1]];
    b.pushQuad(0, lo(E0), lo(E1), E1, E0, G.cap, n);
    b.pushQuad(0, lo(E0), lo(E1), [c[0], y - .35, c[1]], [a[0], y - .35, a[1]], 0xb3aea2, [0, -1, 0]);
    b.pushQuad(0, lo(E1), E1, R1, lo(R1), G.cap, [t[0], 0, t[1]]);
    b.pushTri(0, [c[0], y - .4, c[1]], [m1[0], ridge - .1, m1[1]], [m1[0], y - .4, m1[1]], G.stone, [t[0], 0, t[1]]);
    const k = Math.round(l / 1.1);
    for (let i = 1; i < k; i++) { const f = i / k, P = [0, 1, 2].map(j => E0[j] + (E1[j] - E0[j]) * f), Q = [0, 1, 2].map(j => R0[j] + (R1[j] - R0[j]) * f); P[1] += .05; Q[1] += .05; ribbon(d, [P, Q], .09, 0x59625f, { across: [t[0], 0, t[1]] }); }
  }
  ribbon(b, [[R0[0], ridge + .06, R0[2]], [R1[0], ridge + .06, R1[2]]], .5, 0x59625f, { across: [t[1], 0, -t[0]] });
}

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .86, .62], seed: 5106 }), { b, d } = L;
  const T = 12.6, sg = r => ringArea(r) > 0 ? 1 : -1;
  // Slanted front block, three floors.
  FRONT.forEach((p, i) => {
    const q = FRONT[(i + 1) % FRONT.length], hall = i === 1;
    const e = wall(L, p, q, sg(FRONT), { floors: 3, floorH: 4.2, top: T, plain: i === 7, skip: hall ? s => s > 14 && s < 34 : null });
    e.bar(b, 0, e.len, T - .55, T + .5, 0, .35, G.cap);
    const inn = [e.p(0, T + .5, -.3), e.p(e.len, T + .5, -.3)];
    b.pushQuad(0, e.p(0, T + .5, .02), e.p(e.len, T + .5, .02), inn[1], inn[0], G.cap, [0, 1, 0]);
    b.pushQuad(0, e.p(0, T, -.3), e.p(e.len, T, -.3), inn[1], inn[0], G.band, e.p(0, 0, -1).map((v, k) => v - e.p(0, 0, 0)[k]));
    if (!hall) return;
    // Tall glass front of the lobby with stone fins, then the porch on timber coloured forks.
    const s0 = 16, s1 = 32;
    e.quad(b, s0, s1, .9, T - 1.1, .05, 0x587482, GLASS);
    for (let k = 0; k <= 4; k++) e.bar(b, s0 + k * 4 - .28, s0 + k * 4 + .28, 0, T - .8, 0, .75, G.cap);
    for (let k = 0; k < 4; k++) { const s = s0 + k * 4; for (const m of [1.33, 2.66]) e.bar(d, s + m - .035, s + m + .035, .9, T - 1.1, .05, .14, G.frame); for (const y of [3.6, 5.2, 6.8, 8.4, 10]) e.bar(d, s + .28, s + 3.72, y - .04, y + .04, .05, .14, G.frame); if (k !== 1) e.quad(b, s + .4, s + 3.6, 5.35, 6.65, .07, 0x71858b, GLOW); }
    const c0 = 18.5, c1 = 29.5, D = 7.5, f = (s, y, o) => e.p(s, y, o);
    const box = (a, c, y0, y1, o0, o1, hex) => { e.bar(b, a, c, y0, y1, o0, o1, hex); };
    box(c0, c1, 4.4, 4.85, .7, D, G.cap); box(c0 + .3, c1 - .3, 4.15, 4.42, .7, D - .3, G.timber);
    for (const s of [c0 + 1.4, (c0 + c1) / 2, c1 - 1.4]) {
      const P = f(s, 0, D - 1.6), g = gy(P[0], P[2]);
      addStrut(b, [P[0], Math.min(g, 0) - 1, P[2]], f(s, 2.7, D - 1.6), .2, G.timber);
      for (const k of [-1, 1]) { addStrut(b, f(s, 2.5, D - 1.6), f(s + k * 1.1, 4.2, D - 1.6), .12, G.timber); addStrut(b, f(s, 2.5, D - 1.6), f(s, 4.2, D - 1.6 + k * 1.1), .12, G.timber); }
    }
    // Floor of the porch and two broad steps, doors behind.
    const mid = f((c0 + c1) / 2, 0, D), g0 = gy(mid[0], mid[2]);
    box(c0 - .5, c1 + .5, -3, Math.max(g0, 0) + .3, .1, D + .3, 0xa9a59b); box(c0 - 1, c1 + 1, -3, Math.max(g0, 0) + .15, .1, D + .9, 0x9b978e);
    e.quad(b, 21.6, 26.4, 1, 3.5, .1, 0x6f868f, GLASS);
    for (const s of [21.6, 22.8, 24, 25.2, 26.4]) e.bar(d, s - .05, s + .05, .9, 3.5, .1, .2, G.frame);
    for (const s of [20.5, 24, 27.5]) b.pushQuad(GLOW, f(s - .4, 4.13, 3), f(s + .4, 4.13, 3), f(s + .4, 4.13, 3.5), f(s - .4, 4.13, 3.5), 0xf0e2c4, [0, -1, 0]);
    // Blank name panel on the roof edge over the lobby.
    e.bar(b, 20.4, 27.6, T - .4, T + .35, .35, .43, 0x4d4a43);
  });
  slab(b, FRONT, T, 0x9d9b94);
  // Lantern: square glass drum with a pyramid, turned with the front.
  const A = FRONT[1], B = FRONT[2], l = Math.hypot(B[0] - A[0], B[1] - A[1]), u = [(B[0] - A[0]) / l, (B[1] - A[1]) / l], n = [-u[1], u[0]];
  const c = [A[0] + u[0] * 24 + n[0] * 8.4, A[1] + u[1] * 24 + n[1] * 8.4], V = (a, o) => [c[0] + u[0] * a + n[0] * o, c[1] + u[1] * a + n[1] * o], h = 5.6;
  const sq = k => [[-k, -k], [k, -k], [k, k], [-k, k]].map(p => V(...p)), base4 = sq(h), y1 = 14.7, tip = [c[0], 19, c[1]];
  base4.forEach((p, i) => {
    const q = base4[(i + 1) % 4], e = edge(p, q, sg(base4)), o = sq(h + .35)[i], r = sq(h + .35)[(i + 1) % 4];
    e.quad(b, 0, e.len, T, y1, 0, 0x5b7885, GLASS); e.bar(b, -.35, e.len + .35, y1, y1 + .3, 0, .35, G.cap);
    b.pushTri(0, [o[0], y1 + .3, o[1]], [r[0], y1 + .3, r[1]], tip, 0x64818d);
    addStrut(b, [o[0], y1 + .3, o[1]], tip, .11, G.cap); addStrut(b, [p[0], T, p[1]], [p[0], y1, p[1]], .16, G.cap);
    for (let k = 1; k < 6; k++) { e.bar(d, e.len * k / 6 - .04, e.len * k / 6 + .04, T, y1, 0, .1, G.frame); const f = k / 6, w = Math.min(f, 1 - f) * 2, m = [o[0] + (r[0] - o[0]) * f, y1 + .34, o[1] + (r[1] - o[1]) * f], hip = f < .5 ? o : r; ribbon(d, [m, [hip[0] + (tip[0] - hip[0]) * w, y1 + .34 + (19 - y1 - .3) * w, hip[1] + (tip[2] - hip[1]) * w]], .08, G.frame, { across: [u[0], 0, u[1]] }); }
    for (const f of [.3, .6]) ribbon(d, [o, r].map(s => [s[0] + (tip[0] - s[0]) * f, y1 + .36 + (18.7 - y1) * f, s[1] + (tip[2] - s[1]) * f]), .09, G.frame);
  });
  // Rooftop machines on the front block, kept low.
  for (const [a, o] of [[-16, 0], [-12.5, 0], [15, -.5]]) { const p = V(a, o); addBox(b, p[0] - 1.2, p[0] + 1.2, T, T + 1.5, p[1] - 1, p[1] + 1, 0xa7a9a4); }
  // Two exhibition wings, two floors under pitched roofs.
  for (const [r, bay] of [[WEST, 4.6], [EAST, 4.4]]) {
    for (let i = 1; i < 4; i++) wall(L, r[i], r[(i + 1) % 4], sg(r), { floors: 2, floorH: 4.2, top: 8.6, bay });
    if (r === WEST) wall(L, r[0], r[1], sg(r), { floors: 2, floorH: 4.2, top: 8.6, plain: true }); else wall(L, r[0], r[1], sg(r), { floors: 2, floorH: 4.2, top: 8.6, bay });
    gable(L, r, 8.6, 11.9, .9);
  }
  return L;
}
