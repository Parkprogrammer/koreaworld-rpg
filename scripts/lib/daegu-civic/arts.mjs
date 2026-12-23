// Daegu Culture and Arts Center: a granite exhibition block of joined hexagons and halls under hood shaped roofs, set around a plaza.
import { createLeveled, addStrut, lathe, slab, walls, ribbon, railing } from '../leveled-kit.mjs';
import { curtain, steps, loft, ngon, grow } from '../daegu/shapes.mjs';
import { frame, hash, pane, GLASS, GLOW } from './kit.mjs';

// Map outlines, moved to the model origin on the plaza.
const O = [30, 58], M = r => r.map(([x, z]) => [+(x - O[0]).toFixed(1), +(z - O[1]).toFixed(1)]);
export const EXPO = M([[48.3, 42.8], [34.1, 49.9], [35.1, 33.6], [32.7, 20.3], [8.1, 23.7], [8.4, -14.9], [41.6, -24], [50.6, -6.4], [63.9, -20.6], [106.6, -34.7], [120.7, -50], [148.1, -40.5], [131.3, 7.3], [98, 1], [83.5, 8.7]]);
export const HALL = M([[46.6, 86.2], [45.5, 106.7], [36.8, 110.2], [36.6, 122.2], [6.4, 137.4], [-22, 121.4], [-23.4, 68.4], [7.6, 55.6], [17.1, 64], [15.3, 75]]);
export const SMALL = M([[-12.7, 21.9], [-24.7, 26.5], [-30.5, 31.9], [-31.4, 39], [-41, 44.5], [-55.4, 31.3], [-51.7, 18.4], [-36.5, 10.4], [-30.6, 14.2], [-18.3, 11], [-12, 14.8]]);
export const STUDIO = M([[-48.1, 52.5], [-30.2, 64.3], [-32.8, 105.5], [-42.5, 98.9], [-47.9, 100], [-47.5, 80], [-52, 76.7], [-51.5, 65.4], [-56.6, 62.3], [-55.6, 55]]);

export function build() {
  const L = createLeveled({ seed: 5, flat: true, matte: { rough: .68, metal: .06 }, emissive: [1, .86, .62] }), { b, d } = L;
  const C = { gran: 0xc3b8aa, granL: 0xd0c7ba, granD: 0x9f9486, base: 0x857d72, metal: 0x6d7b80, metalD: 0x525e63, metalL: 0x7d8b8f, glass: 0x46596a, steel: 0xb9bdbc, dark: 0x50575a };
  const n3 = e => e.p(0, 0, 1).map((v, i) => v - e.p(0, 0, 0)[i]);
  const fin = (e, s, y0, y1) => { e.quad(b, s - .3, s + .3, y0, y1, .5, C.granL); for (const k of [-.3, .3]) b.pushQuad(0, e.p(s + k, y0, 0), e.p(s + k, y1, 0), e.p(s + k, y1, .5), e.p(s + k, y0, .5), C.granL, [e.dx * k * 3, 0, e.dz * k * 3]); };
  // Granite wall: plinth, slabs with joints, a deep cap, slot windows between fins.
  const stone = (ring, y0, y1, { skip = [], slots = () => true, foot = -7, seed = 1, cap = .9 } = {}) => {
    walls(ring, (e, i) => {
      e.quad(b, 0, e.len, foot, y0 + .9, .12, C.base); b.pushQuad(0, e.p(0, y0 + .9, .12), e.p(e.len, y0 + .9, .12), e.p(e.len, y0 + .9, 0), e.p(0, y0 + .9, 0), C.base, [0, 1, 0]);
      if (skip.includes(i)) return;
      e.quad(b, 0, e.len, y0 + .9, y1, 0, C.gran); e.bar(b, -.1, e.len + .1, y1 - cap, y1 + .55, 0, .3, C.granL);
      for (let y = y0 + 2.4; y < y1 - cap; y += 1.6) e.quad(d, 0, e.len, y, y + .05, .012, C.granD);
      if (e.len < 7 || !slots(i)) return;
      const n = Math.max(1, Math.round((e.len - 3) / 5.2)), w = (e.len - 3) / n;
      for (let k = 0; k < n; k++) { const m = 1.5 + (k + .5) * w, lit = hash(seed, i, k) < .2; pane(L, e, m - .75, m + .75, y0 + 2.4, y1 - cap - .8, { glass: C.glass, lit, frame: C.granD, trim: 0, sill: null, cols: 2, rows: 4, sash: C.dark }); fin(e, m - w / 2, y0 + .9, y1 - cap); if (k === n - 1) fin(e, m + w / 2, y0 + .9, y1 - cap); e.quad(d, m - .95, m + .95, y0 + 1.5, y0 + 2.4, .03, C.granD); }
    });
    slab(b, ring, y1 + .3, 0x96948c);
  };
  // Petal hexagon: slightly flared faces with a pointed parapet, sloped metal cap, small lantern on top.
  const petal = (cx, cz, R, y0, y1, off, lit) => {
    const r0 = ngon(R, 6, cx, cz, off), r1 = ngon(R * 1.05, 6, cx, cz, off), up = R * .13; loft(b, r0, y0, r1, y1, C.granL);
    r1.forEach((p, i) => { const q = r1[(i + 1) % 6], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], n = [m[0] - cx, .15 * R, m[1] - cz], l = Math.hypot(...n), v = n.map(t => t / l), ins = a => [cx + (a[0] - cx) * .955, cz + (a[1] - cz) * .955], [P, Q, N] = [ins(p), ins(q), ins(m)];
      b.pushTri(0, [p[0], y1, p[1]], [q[0], y1, q[1]], [m[0], y1 + up, m[1]], C.granL, v); b.pushTri(0, [P[0], y1 - .1, P[1]], [Q[0], y1 - .1, Q[1]], [N[0], y1 + up, N[1]], C.gran, v.map((t, k) => k === 1 ? t : -t));
      for (const [a, A] of [[p, P], [q, Q]]) b.pushQuad(0, [a[0], y1, a[1]], [m[0], y1 + up, m[1]], [N[0], y1 + up, N[1]], [A[0], y1, A[1]], C.gran, [0, 1, 0]);
      const f = t => [r0[i][0] + (r0[(i + 1) % 6][0] - r0[i][0]) * t, r0[i][1] + (r0[(i + 1) % 6][1] - r0[i][1]) * t], g = t => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], o = .03, x = v[0] * o, z = v[2] * o;
      for (const t of [.33, .67]) { const a = f(t), c = g(t); ribbon(d, [[a[0] + x, y0 + .1, a[1] + z], [c[0] + x, y1 + up * (1 - Math.abs(t - .5) * 2) - .05, c[1] + z]], .07, C.granD, { across: [(q[0] - p[0]) / R, 0, (q[1] - p[1]) / R] }); }
      for (let y = y0 + 1.5; y < y1; y += 1.5) { const k = 1 + .05 * (y - y0) / (y1 - y0), a = [cx + (r0[i][0] - cx) * k, cz + (r0[i][1] - cz) * k], c = [cx + (r0[(i + 1) % 6][0] - cx) * k, cz + (r0[(i + 1) % 6][1] - cz) * k]; ribbon(d, [[a[0] + x, y, a[1] + z], [c[0] + x, y, c[1] + z]], .06, C.granD); } });
    const c0 = ngon(R, 6, cx, cz, off), c1 = ngon(R * .42, 6, cx, cz, off), top = y1 + R * .16; loft(b, c0, y1 - .1, c1, top, C.metal); loft(b, c1, top, c1, top + 1.3, lit ? 0xf3dcae : 0x6f8893, lit ? GLOW : GLASS);
    const c2 = ngon(R * .47, 6, cx, cz, off), c3 = ngon(.05, 6, cx, cz, off); loft(b, c2, top + 1.3, c3, top + 1.3 + R * .1, C.metalD);
    c0.forEach((p, i) => { ribbon(b, [[p[0], y1 - .02, p[1]], [c1[i][0], top + .08, c1[i][1]]], .22, C.metalD); const q = c1[i]; addStrut(d, [q[0], top, q[1]], [q[0], top + 1.3, q[1]], .07, C.steel); const a = c0[(i + 1) % 6], c = c1[(i + 1) % 6]; for (const t of [.33, .67]) ribbon(d, [[p[0] + (a[0] - p[0]) * t, y1 - .04, p[1] + (a[1] - p[1]) * t], [q[0] + (c[0] - q[0]) * t, top + .05, q[1] + (c[1] - q[1]) * t]], .06, C.metalD); });
  };
  // Hood roof: eight folds that steepen toward the tip like a dancer's peaked hood.
  const hood = (cx, cz, prof, off, n = 8) => { for (let k = 0; k + 1 < prof.length; k++) { const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], A = ngon(r0, n, cx, cz, off), B = ngon(Math.max(.05, r1), n, cx, cz, off), mid = (R, i, s) => { const p = R[i], q = R[(i + 1) % n]; return [cx + ((p[0] + q[0]) / 2 - cx) * s, cz + ((p[1] + q[1]) / 2 - cz) * s]; };
    for (let i = 0; i < n; i++) { const a = A[i], c = A[(i + 1) % n], e = B[i], f = B[(i + 1) % n], m = mid(A, i, .93), g = mid(B, i, .93), at = (p, y) => [p[0], y, p[1]];
      const nr = (p, q) => { const x = (p[0] + q[0]) / 2 - cx, z = (p[1] + q[1]) / 2 - cz, l = Math.hypot(x, z) || 1, s = Math.hypot(r0 - r1, y1 - y0); return [x / l * (y1 - y0) / s, (r0 - r1) / s, z / l * (y1 - y0) / s]; }, t = i * 6.283 / n;
      const n1 = nr(a, m), n2 = nr(m, c), tw = (v, s) => { const w = [v[0] - Math.sin(t + off) * s, v[1], v[2] + Math.cos(t + off) * s], l = Math.hypot(...w); return w.map(x => x / l); };
      b.pushQuad(0, at(a, y0), at(e, y1), at(g, y1), at(m, y0), C.metal, tw(n1, .3)); b.pushQuad(0, at(m, y0), at(g, y1), at(f, y1), at(c, y0), C.metalL, tw(n2, -.3)); ribbon(b, [[a[0], y0 + .05, a[1]], [e[0], y1 + .05, e[1]]], .2, C.metalD);
      for (const s of [.33, .66]) for (const [p, q, u, v] of [[a, m, e, g], [m, c, g, f]]) { const w = (x, y) => [x[0] + (y[0] - x[0]) * s, x[1] + (y[1] - x[1]) * s], h = w(p, q), j = w(u, v); if (r1 > 2) ribbon(d, [[h[0], y0 + .06, h[1]], [j[0], y1 + .06, j[1]]], .07, C.metalD); } }
    if (!k) loft(b, A, y0 - .5, A, y0, C.metalD); } };
  const E0 = 2, H0 = 3, S0 = 5.5, T0 = 7;
  // Exhibition block: one low body, six petal hexagons on it.
  stone(EXPO, E0, E0 + 6.6, { skip: [3], seed: 11 });
  const pt = [[27.5, .5, 17.5, 10.6, .27], [42, 35, 7.2, 9.4, .3], [59, 13, 14, 9.6, .27], [80, -9, 15, 10.4, .2], [97.5, -16.5, 13, 9.4, .2], [124.5, -21, 18, 11.6, .28]];
  pt.forEach(([x, z, R, h, o], i) => petal(x - O[0], z - O[1], R, E0 + 6.6, E0 + h, o, i % 2 === 0));
  // Performance hall: broad body, glass lobby toward the plaza, hood roof, fly tower.
  stone(HALL, H0, H0 + 9.5, { skip: [6], seed: 23 });
  const hx = 8 - O[0], hz = 96 - O[1]; loft(b, ngon(27.5, 8, hx, hz, .1), H0 + 9.5, ngon(27.5, 8, hx, hz, .1), H0 + 11.2, C.granL); hood(hx, hz, [[29.5, H0 + 11.2], [20, H0 + 13.2], [10.5, H0 + 17.6], [4.5, H0 + 22.4], [0, H0 + 25]], .1);
  lathe(b, hx, hz, [[.35, H0 + 24], [.2, H0 + 25.6], [.03, H0 + 27]], C.steel, { sides: 6 });
  // Small hall and studio wing.
  stone(SMALL, S0, S0 + 7.5, { seed: 31 }); { const x = -36 - O[0], z = 26 - O[1]; loft(b, ngon(12.6, 6, x, z, .3), S0 + 7.5, ngon(12.6, 6, x, z, .3), S0 + 8.6, C.granL); hood(x, z, [[13.8, S0 + 8.6], [9, S0 + 10.4], [4, S0 + 14.2], [0, S0 + 16.8]], .3, 6); }
  stone(STUDIO, T0, T0 + 8, { seed: 41 }); for (const [x, z, R] of [[-41.5, 66, 7], [-40, 88, 6.2]]) petal(x - O[0], z - O[1], R, T0 + 8, T0 + 10.6, .3, false);
  // Entrances: glass walls, thick canopies on round columns, steps down to the plaza.
  const entry = (ring, i, y0, y1, seed, [ca, cb], n) => walls(ring, (e, k) => { if (k !== i) return;
    const m = 2.2; e.quad(b, 0, m, y0 + .1, y1, 0, C.gran); e.quad(b, e.len - m, e.len, y0 + .1, y1, 0, C.gran); e.bar(b, -.1, e.len + .1, y1 - .9, y1 + .55, 0, .5, C.granL);
    curtain(L, e, { s0: m, s1: e.len - m, y0: y0 + .3, y1: y1 - .9, bay: 2.6, rows: 3, glass: 0x506a78, frame: C.steel, lit: (c, r) => r === 0 && hash(seed, c) < .6, glow: 0xe2cfa4 });
    e.bar(b, 1, e.len - 1, -7, y0, 0, 5.6, 0xaaa498); e.bar(b, ca, cb, y0 + 4.1, y0 + 4.7, 0, 5.4, C.granL); e.quad(b, ca + 1, cb - 1, y0 + 4.2, y0 + 4.45, 5.42, C.metalD);
    for (let c = 0; c < n; c++) { const s = ca + .9 + (cb - ca - 1.8) * c / (n - 1), p = e.p(s, 0, 4.7); lathe(b, p[0], p[2], [[.5, y0], [.5, y0 + .3], [.36, y0 + .4], [.36, y0 + 4.1]], C.granL, { sides: 10 }); }
    for (let c = 0; c < 4; c++) { const s = ca + (cb - ca) * (c + .5) / 4; b.pushQuad(GLOW, e.p(s - .6, y0 + 4.08, 2.2), e.p(s + .6, y0 + 4.08, 2.2), e.p(s + .6, y0 + 4.08, 2.7), e.p(s - .6, y0 + 4.08, 2.7), 0xffe8bf, [0, -1, 0]); }
    steps(b, e, 2, e.len - 2, y0 - .01, Math.ceil((y0 + 1.5) / .16), { rise: .16, run: .36, hex: 0xb6b0a5, o: 5.6 });
    for (const s of [2.2, e.len / 2, e.len - 2.2]) { const q = Math.ceil((y0 + 1.5) / .16) * .36, a = e.p(s, y0, 5.8), c = e.p(s, y0 - q / .36 * .16 + .1, 5.6 + q); railing(d, [a, c], { gap: 2.2, bars: 2, h: .95, hex: C.steel }); ribbon(b, [[a[0], a[1] + .95, a[2]], [c[0], c[1] + .95, c[2]]], .06, C.steel); }
    for (let c = 0; c < 4; c++) { const s = e.len / 2 - 3.2 + c * 1.6; e.quad(d, s, s + 1.6, y0 + .3, y0 + 2.7, .06, 0x5d7683, GLASS); for (const q of [s + .03, s + .8, s + 1.57]) e.quad(d, q - .05, q + .05, y0 + .3, y0 + 2.7, .16, C.dark); e.bar(d, s + .68, s + .72, y0 + 1, y0 + 1.6, .16, .24, C.steel); }
  });
  entry(HALL, 6, H0, H0 + 9.5, 5, [6, 27.5], 5); entry(EXPO, 3, E0, E0 + 6.6, 7, [5, 20], 4);
  // Poster frames beside the hall lobby, plaza lamps and a granite sculpture of stacked rocks.
  for (const [x, z] of [[-26, -2], [-8, -16], [10, -12], [-10, 2]]) { addStrut(b, [x, -2.5, z], [x, 4.2, z], .07, C.dark); lathe(b, x, z, [[.05, 4.15], [.3, 4.3], [.3, 4.65], [.05, 4.85]], 0xffe8bf, { sides: 8, bucket: GLOW, hard: true }); }
  for (const [x, z, r, y0, y1, o] of [[-2, -8, 1.7, -2.5, 1.1, 0], [-2.3, -8.2, 1.25, 1.1, 2.5, .5], [-1.9, -7.9, .85, 2.5, 3.8, .2]]) { const r0 = ngon(r, 6, x, z, o), r1 = ngon(r * .88, 6, x + .1, z, o); loft(b, r0, y0, r1, y1, C.granD); slab(b, r1, y1, C.granL); }
  const box = (r, h) => ({ pts: r, h });
  L.coll = [box(EXPO, 9), box(HALL, 13), box(SMALL, 13), box(STUDIO, 15), { pts: ngon(1.7, 6, -2, -8, 0), h: 3.8 }];
  L.plat = []; for (const [ring, i, y0] of [[HALL, 6, H0], [EXPO, 3, E0]]) walls(ring, (e, k) => { if (k !== i) return; const q = (s, o) => { const p = e.p(s, 0, o); return [+p[0].toFixed(1), +p[2].toFixed(1)]; }, c = e.p(0, 0, 5.6), n = n3(e), g = -.16 / .36, dz = n[2] * g, dx = n[0] * g, run = Math.ceil((y0 + 1.5) / .16) * .36;
    L.plat.push({ pts: [q(1, 0), q(e.len - 1, 0), q(e.len - 1, 5.6), q(1, 5.6)], h: y0 }, { pts: [q(2, 5.6), q(e.len - 2, 5.6), q(e.len - 2, 5.6 + run), q(2, 5.6 + run)], slope: [y0, +dz.toFixed(4), +(-c[2]).toFixed(2), +dx.toFixed(4), +(-c[0]).toFixed(2)] }); });
  // Outline around the group without the slopes beyond it.
  L.site = M([[-58, 17], [-36.5, 8], [9, -17], [42, -27], [106, -37], [120, -53], [151, -42], [133, 10], [98, 4], [49, 46], [36, 53], [49, 85], [47, 109], [6, 140], [-59, 98]]);
  return L;
}
