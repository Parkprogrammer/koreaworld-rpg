// Former South Gyeongsang provincial office of 1925, the wartime government hall, now a university museum.
// 57 by 39 m brick ring around a court, stone porch and raised middle to the south.
import { GLASS, GLOW, addStrut, railing, slab, tube, walls, edge, surface } from '../leveled-kit.mjs';
import { frame, stairs, lamp } from './common.mjs';
import { punched } from './punched.mjs';

export const F = frame(0, 0, .9997, .0246);
const BRICK = 0x8b5548, BRICK2 = 0x7d4c40, STONE = 0xc4bfb2, GRAN = 0xa9a59b, SLATE = 0x5f656a, SLATE2 = 0x545a5f, WOOD = 0xcfccc2;
const HS = 28.4, HT = 19.6, CS = 18, CT = 9.4, EAVE = 11.6, C = 7.6, TOP = 14.7;

export function build(L) {
  const { b, d } = L, P = F.P, box = F.box;
  const E = (s0, t0, s1, t1) => { const m = edge(F.xz(s0, t0), F.xz(s1, t1), 1), k = m.p(1, 0, 1).map((v, i) => v - m.p(1, 0, 0)[i]); return { e: m, out: k }; };
  const outer = F.ring([[-HS, -HT], [HS, -HT], [HS, HT], [-HS, HT]]), court = F.ring([[-CS, -CT], [CS, -CT], [CS, CT], [-CS, CT]]);
  const rows = [[2.75, 5.65], [7.45, 10.2]], cols = [15, 10, 15, 10];
  const pil = (e, s, h, y0, y1, o, hex) => { e.quad(b, s - h, s + h, y0, y1, o, hex); for (const k of [-1, 1]) b.pushQuad(0, e.p(s + k * h, y0, 0), e.p(s + k * h, y1, 0), e.p(s + k * h, y1, o), e.p(s + k * h, y0, o), hex, [e.dx * k, 0, e.dz * k]); };
  const wing = (e, n, lit, plain) => {
    e.quad(b, 0, e.len, -3, 1.72, .14, GRAN); if (!plain) e.bar(b, 0, e.len, 1.72, 1.95, 0, .24, STONE);
    punched(L, e, { y0: 1.7, y1: EAVE - .7, rows, cols: n, ww: 1.62, wall: BRICK, frame: WOOD, sill: plain ? null : STONE, head: plain ? null : STONE, lit, ...(plain ? { plain, split: 1 } : {}) });
    if (plain) return;
    e.bar(b, 0, e.len, 6.35, 6.72, 0, .13, STONE); e.bar(b, 0, e.len, EAVE - .72, EAVE - .3, 0, .3, STONE); e.bar(b, 0, e.len, EAVE - .3, EAVE, 0, .62, 0xcbc7bb);
    const w = e.len / n;
    for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .3, Math.max(.3, k * w)); pil(e, s, .3, 1.95, EAVE - .72, .16, BRICK2); e.bar(d, s - .38, s + .38, EAVE - 1.1, EAVE - .72, .02, .24, STONE); }
    for (let k = 0; k < n; k++) { const s = (k + .5) * w; e.quad(b, s - .55, s + .55, .55, 1.3, .17, 0x3c474d, GLASS); e.bar(d, s - .65, s + .65, .45, .55, .14, .22, STONE); for (let q = -1; q <= 1; q++) e.quad(d, s + q * .28 - .02, s + q * .28 + .02, .55, 1.3, .2, 0x4a4d4e); }
    for (let y = 2.2; y < 10.6; y += .75) for (const [a, c] of [[.02, .6], [e.len - .6, e.len - .02]]) if (Math.abs(y - 6.5) > .3) e.quad(d, a, c, y, y + .36, .175, 0xb08c76); // corner quoins
  };
  walls(outer, (e, i) => {
    if (i === 2) { // south front, split around the middle block
      const l = HS - C; for (const s of [0, HS + C]) { const p = e.p(s, 0), q = e.p(s + l, 0); wing(edge([p[0], p[2]], [q[0], q[2]], 1), 6, (c, r) => (c + r * 2 + (s ? 1 : 0)) % 5 === 0); }
    } else wing(e, cols[i], (c, r) => (c * 3 + r + i) % 7 === 0);
  });
  // Court walls look inward: walk the ring the other way
  for (let i = 0; i < 4; i++) { const p = court[(i + 1) % 4], q = court[i]; wing(edge(p, q, 1), i % 2 ? 5 : 9, null, true); }
  slab(b, court, .12, 0x9c988c);
  // Hipped roof around the ring: eaves, ridge, and the inner slope to the court
  const o = .85, RY = 16.1, R = [[-HS - o, -HT - o], [HS + o, -HT - o], [HS + o, HT + o], [-HS - o, HT + o]], m = [(HS + CS) / 2, (HT + CT) / 2];
  const M = [[-m[0], -m[1]], [m[0], -m[1]], [m[0], m[1]], [-m[0], m[1]]], K = [[-CS + .5, -CT + .5], [CS - .5, -CT + .5], [CS - .5, CT - .5], [-CS + .5, CT - .5]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, q = (A, k, y) => P(A[k][0], y, A[k][1]);
    b.pushQuad(0, q(R, i, EAVE), q(M, i, RY), q(M, j, RY), q(R, j, EAVE), SLATE); b.pushQuad(0, q(M, i, RY), q(K, i, EAVE + .1), q(K, j, EAVE + .1), q(M, j, RY), SLATE2);
    b.pushQuad(0, q(R, i, EAVE - .02), q(R, j, EAVE - .02), P(M[j][0], EAVE - .02, M[j][1]), P(M[i][0], EAVE - .02, M[i][1]), 0xb5b1a5, [0, -1, 0]);
    addStrut(b, q(M, i, RY), q(M, j, RY), .16, 0x6c7276); addStrut(b, q(R, i, EAVE), q(M, i, RY), .13, 0x6c7276); addStrut(d, q(R, i, EAVE - .05), q(R, j, EAVE - .05), .11, 0x767b7d);
    // Slate courses
    for (let k = 1; k < 14; k++) { const t = k / 14, f = (A, B, y0, y1, u) => P(A[0] + (B[0] - A[0]) * u, y0 + (y1 - y0) * u + .035, A[1] + (B[1] - A[1]) * u); d.pushQuad(0, f(R[i], M[i], EAVE, RY, t), f(R[j], M[j], EAVE, RY, t), f(R[j], M[j], EAVE, RY, t + .012), f(R[i], M[i], EAVE, RY, t + .012), 0x4b5156); }
  }
  // Dormers that light the attic trusses. u along the wall, v outward
  const dorm = (px, pz, dx, dz) => {
    const D = frame(...F.xz(px, pz), ...F.N(dx, dz).filter((_, k) => k !== 1)), y = 13;
    D.box(b, -2, .55, y - 1, y + .95, -.75, .75, 0xbdb8ab, 0, { top: false }); b.pushQuad(GLASS, D.P(.58, y - .55, -.5), D.P(.58, y + .7, -.5), D.P(.58, y + .7, .5), D.P(.58, y - .55, .5), 0x46565e);
    D.box(d, .58, .64, y - .55, y + .7, -.04, .04, WOOD); D.box(d, .58, .64, y + .1, y + .17, -.5, .5, WOOD);
    for (const k of [-1, 1]) b.pushQuad(0, D.P(.85, y + .85, k * 1.05), D.P(-3.1, y + .85, k * 1.05), D.P(-3.1, y + 1.65, 0), D.P(.85, y + 1.65, 0), SLATE2);
    b.pushTri(0, D.P(.56, y + .95, -.75), D.P(.56, y + 1.55, 0), D.P(.56, y + .95, .75), 0xbdb8ab);
  };
  for (const s of [-22, -14.6, 14.6, 22]) dorm(s, HT - 1.2, 0, 1);
  for (const s of [-20, -10, 0, 10, 20]) dorm(s, -HT + 1.2, 0, -1);
  for (const t of [-9, 0, 9]) { dorm(HS - 1.2, t, 1, 0); dorm(-HS + 1.2, t, -1, 0); }
  // Middle block, a storey higher with a pediment
  const T1 = HT + 1.1, mid = F.ring([[-C, HT - 9.5], [C, HT - 9.5], [C, T1], [-C, T1]]);
  walls(mid, (e, i) => {
    e.quad(b, 0, e.len, -3, 1.72, .12, GRAN); e.bar(b, 0, e.len, TOP - .75, TOP - .3, 0, .3, STONE); e.bar(b, 0, e.len, TOP - .3, TOP, 0, .6, 0xcbc7bb);
    if (i !== 2) { e.quad(b, 0, e.len, 1.72, TOP - .75, 0, BRICK); return; }
    punched(L, e, { y0: 1.7, y1: TOP - .7, rows: [[2.75, 5.65], [7.45, 10.6], [11.75, 13.35]], cols: 5, ww: 1.62, wall: BRICK, frame: WOOD, sill: STONE, head: STONE, lit: (c, r) => (c + r) % 3 === 0, skip: (c, r) => r === 0 && c > 0 && c < 4 });
    e.bar(b, 0, e.len, 11.05, 11.35, 0, .18, STONE); for (let k = 0; k <= 5; k++) { const s = Math.min(e.len - .36, Math.max(.36, k * e.len / 5)); e.bar(b, s - .36, s + .36, 1.95, TOP - .75, 0, .22, k % 5 ? STONE : BRICK2); e.bar(d, s - .46, s + .46, TOP - 1.2, TOP - .75, .02, .32, STONE); }
    const c = e.len / 2; e.quad(b, c - 1.3, c + 1.3, 1.75, 5.2, .06, 0x51402f); for (const q of [-.66, .66]) e.quad(b, c + q - .5, c + q + .5, 3, 4.9, .1, 0x6f6b5c, GLOW); for (const q of [-1.3, 0, 1.3]) e.bar(d, c + q - .06, c + q + .06, 1.75, 5.2, .06, .18, 0x3f3226);
  });
  const px = 8.4, g = [T1 + .85, HT - 11], pk = 17.6;
  for (const k of [-1, 1]) { b.pushQuad(0, P(k * px, TOP, g[0]), P(0, pk, g[0]), P(0, pk, g[1]), P(k * px, TOP, g[1]), SLATE); addStrut(b, P(k * px, TOP + .02, g[0] - .1), P(0, pk + .02, g[0] - .1), .24, STONE); for (let i = 1; i < 12; i++) { const u = i / 12; d.pushQuad(0, P(k * px * u, pk + (TOP - pk) * u + .04, g[0]), P(k * px * u, pk + (TOP - pk) * u + .04, g[1]), P(k * px * (u + .01), pk + (TOP - pk) * (u + .01) + .04, g[1]), P(k * px * (u + .01), pk + (TOP - pk) * (u + .01) + .04, g[0]), 0x4b5156); } }
  b.pushTri(0, P(-C, TOP, T1 + .02), P(0, pk - .3, T1 + .02), P(C, TOP, T1 + .02), BRICK, F.N(0, 1)); b.pushTri(0, P(C, TOP, g[1] + .5), P(0, pk - .3, g[1] + .5), P(-C, TOP, g[1] + .5), BRICK, F.N(0, -1));
  // Round stone window in the pediment
  const disc = (to, r, y, t, hex, k = 0) => { for (let i = 0; i < 14; i++) { const a = i / 7 * Math.PI, c = (i + 1) / 7 * Math.PI; to.pushTri(k, P(0, y, t), P(Math.cos(a) * r, y + Math.sin(a) * r, t), P(Math.cos(c) * r, y + Math.sin(c) * r, t), hex); } };
  disc(b, .72, TOP + 1.05, T1 + .07, STONE); disc(b, .5, TOP + 1.05, T1 + .12, 0x46565e, GLASS);
  // Stone carriage porch: three arches to the front, one on each side, balcony over
  const Y = 6.3, t0 = T1, t1 = HT + 5.4, W = 6.1;
  const arch = (e, n, pier) => { const w = (e.len - pier) / n, r = (w - pier) / 2, sp = 3.35;
    for (let k = 0; k < n; k++) { const s = pier + k * w + r; const N = 8, q = i => [s - Math.cos(i / N * Math.PI) * r, Math.min(5.3, sp + Math.sin(i / N * Math.PI) * Math.min(r, 1.75))];
      for (let i = 0; i < N; i++) { const [a, ya] = q(i), [c, yc] = q(i + 1); for (const o of [0, -.7]) b.pushQuad(0, e.p(a, ya, o), e.p(a, Y - .6, o), e.p(c, Y - .6, o), e.p(c, yc, o), STONE); b.pushQuad(0, e.p(a, ya, 0), e.p(c, yc, 0), e.p(c, yc, -.7), e.p(a, ya, -.7), 0xb3aea1); }
      e.bar(d, s - .2, s + .2, sp + Math.min(r, 1.75) - .05, Y - .6, 0, .14, 0xcdc9bd); }
    for (let k = 0; k <= n; k++) { const s = k * w; e.bar(b, s, s + pier, -3, Y - .6, -.7, 0, STONE); e.bar(b, s - .07, s + pier + .07, -3, .8, -.72, .09, GRAN); e.bar(d, s - .06, s + pier + .06, sp - .2, sp, -.72, .08, 0xcdc9bd); e.quad(b, s, s + pier, .8, Y - .6, -.7, STONE); } };
  const c0 = E(W, t0, W, t1), fl = E(W, t1, -W, t1), c1 = E(-W, t1, -W, t0);
  arch(fl.e, 3, 1); arch(c0.e, 1, .95); arch(c1.e, 1, .95);
  box(b, -W - .15, W + .15, Y - .6, Y - .25, t0, t1 + .15, 0xb9b4a7, 0, { bottom: true }); box(b, -W - .4, W + .4, Y - .25, Y, t0, t1 + .4, 0xcbc7bb, 0, { bottom: true });
  // Balustrade
  const bal = (s0, u0, s1, u1) => { const n = Math.round(Math.hypot(s1 - s0, u1 - u0) / .42), a = Math.min(s0, s1), z = Math.max(s0, s1), p = Math.min(u0, u1), q = Math.max(u0, u1); box(b, a - .14, z + .14, Y + .82, Y + 1, p - .14, q + .14, STONE, 0, { bottom: true }); box(b, a - .14, z + .14, Y, Y + .16, p - .14, q + .14, STONE); for (let i = 1; i < n; i++) { const s = s0 + (s1 - s0) * i / n, t = u0 + (u1 - u0) * i / n; tube(i % 2 ? d : b, [P(s, Y + .16, t), P(s, Y + .82, t)], .085, 0xcbc7bb, { sides: 4 }); } };
  bal(-W, t1, W, t1); bal(-W, t0 + .2, -W, t1); bal(W, t0 + .2, W, t1); for (const s of [-W, -2.03, 2.03, W]) box(b, s - .25, s + .25, Y, Y + 1.15, t1 - .25, t1 + .25, STONE);
  // Porch floor, steps, hanging lamp, side lamps, blank name plate
  box(b, -W + .7, W - .7, -3, 1.72, HT + 1.8, HT + 3.4, GRAN); const p = P(0, .12, HT + 5.1); stairs(b, p, F.N(0, -1).filter((_, k) => k !== 1), 9.6, 1.6, 1.8, 9, 0xb3afa5);
  addStrut(d, P(0, 5.7, HT + 3.4), P(0, 5, HT + 3.4), .03, 0x33363a); box(b, -.25, .25, 4.35, 5, HT + 3.15, HT + 3.65, 0x8a8370, GLOW, { bottom: true });
  for (const s of [-1, 1]) { const q = F.xz(s * 9.4, HT + 5); lamp(d, q[0], q[1], 0, 3.6); box(b, s * 7 - .8, s * 7 + .8, .2, 1.5, HT + 5.9, HT + 6.3, 0x7f7b73); }
  // North stair hall and downpipes
  const nh = F.ring([[-6.6, -HT - 5], [6.6, -HT - 5], [6.6, -HT], [-6.6, -HT]]);
  walls(nh, (e, i) => { if (i === 2) return; e.quad(b, 0, e.len, -3, 1.72, .12, GRAN); punched(L, e, { y0: 1.7, y1: 9.7, rows: [[2.75, 5.65], [7, 9]], cols: i ? 1 : 4, ww: 1.4, wall: BRICK, frame: WOOD, sill: STONE, head: STONE, lit: (c, r) => c === 2 && r === 0 }); e.bar(b, 0, e.len, 9.7, 10.2, 0, .35, STONE); });
  slab(b, F.ring([[-6.9, -HT - 5.3], [6.9, -HT - 5.3], [6.9, -HT], [-6.9, -HT]]), 10.2, 0x8f8c84);
  for (const s of [-HS + .5, -C - .5, C + .5, HS - .5]) tube(d, [P(s, .3, HT + .3), P(s, EAVE - .3, HT + .3)], .07, 0x5b5f60, { sides: 5 });
  for (const [s, t] of [[-23, -8], [23, -8], [12, -14.4]]) { box(b, s - .5, s + .5, 14, 18, t - .75, t + .75, BRICK2); box(b, s - .62, s + .62, 17.6, 18, t - .87, t + .87, STONE, 0, { bottom: true }); }
}
