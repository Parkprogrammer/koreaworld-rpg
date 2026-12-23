// Pusan National University Hospital, Ami-dong: main building on its mapped plan.
// Four floor base, L of ward slabs, and a glass entrance wing cut on the diagonal to the crossroads.
import { GLASS, GLOW, addStrut, slab, tube, walls, edge, railing } from '../leveled-kit.mjs';
import { WHITE, STEEL, CONC, frame, prism, curtain, stairs, lamp } from './common.mjs';
import { bandGrid } from './punched.mjs';
import { lettering } from './jamo.mjs';

export const C0 = [-10, 20], PLAN = [[3.8, 91.9], [3.9, 51.8], [11.6, 51], [12.5, 37.7], [10.3, 43.2], [-30, 41.1], [-30.7, 61], [-40.4, 60.7], [-64.6, -12.3], [-62.8, -46.2], [8.5, -42.7], [10, -29.4], [21, -28.8], [22, 28.9], [45.3, 33.1]].map(([x, z]) => [x - C0[0], z - C0[1]]);
const at = (x, z) => [x - C0[0], z - C0[1]], k0 = .049, l0 = Math.hypot(1, k0);
export const F = frame(...at(-27.2, -44.45), 1 / l0, k0 / l0); // s east along the ward slab, t south
export const BASE = [[3.9, 51.6], [-30.3, 50.4], [-30.7, 61], [-40.4, 60.7], [-64.6, -12.3], [-62.8, -46.2], [8.5, -42.7], [10, -29.4], [21, -28.8], [22, 30], [12, 47]].map(p => at(...p));
export const WING = [[45.3, 33.1], [3.8, 91.9], [3.9, 51.8], [11.6, 51], [22, 28.9]].map(p => at(...p));
export const SLAB = F.ring([[-35.2, .4], [35, .4], [35, 20], [-35.2, 20]]), SOUTH = F.ring([[14.5, 20], [36.5, 20], [36.5, 70], [14.5, 70]]);
const IVORY = 0xcdc7b9, TILE = 0xbcb4a4, GREY = 0x9fa4a5, TEAL = 0x3f7480, FL = 3.8;
const ys = (a, n) => Array.from({ length: n + 1 }, (_, i) => a + i * FL);

export function build(L) {
  const { b, d } = L;
  prism(b, BASE, -10, .3, 0x9b978d, { roof: null }); prism(b, WING, -10, .3, 0x9b978d, { roof: null });
  // Base, floors one to four
  walls(BASE, (e, i) => {
    const n = Math.max(1, Math.round(e.len / 4.2)); if (e.len < 9) { e.quad(b, 0, e.len, .3, 15.5, 0, TILE); return; }
    bandGrid(L, e, { ys: ys(.3, 4), n, band: .44, wall: IVORY, pier: TILE, pierW: .7, lit: (k, f) => (k * 3 + f * 5 + i) % 11 === 0 });
    e.bar(b, 0, e.len, 15.5, 16.4, 0, .25, TILE); e.bar(d, 0, e.len, 4.1, 4.3, 0, .18, GREY);
  });
  slab(b, BASE, 15.6, 0x8f8f89);
  // Ward slabs. Ten floors to the north, eight along the road
  const ward = (ring, top, skipIdx) => { walls(ring, (e, i) => { if (i === skipIdx) return; const n = Math.round(e.len / 3.7), end = e.len < 25, f = Math.round((top - 15.5) / FL);
    if (end) { const a = e.len * .36, z = e.len * .64; e.quad(b, 0, a, 15.5, top, 0, IVORY); e.quad(b, z, e.len, 15.5, top, 0, IVORY); e.quad(b, a, z, top - FL, top, 0, IVORY); for (let k = 0; k < f - 1; k++) { const y = 15.5 + k * FL; e.quad(b, a, z, y, y + 1.2, -.05, TEAL); e.quad(b, a, z, y + 1.2, y + FL, -.2, k % 4 === 1 ? 0x6f6b5c : 0x4a5f69, k % 4 === 1 ? GLOW : GLASS); e.quad(d, (a + z) / 2 - .04, (a + z) / 2 + .04, y + 1.2, y + FL, -.12, 0xc4c7c5); for (const [p, q] of [[0, a], [z, e.len]]) e.quad(d, p, q, y - .04, y + .04, .02, 0xaaa496); } }
    else { bandGrid(L, e, { ys: ys(15.5, f), n, band: .4, wall: IVORY, pier: 0xc3bcac, pierW: .9, pierOut: .22, every: 2, lit: (k, g) => (k * 7 + g * 5 + i * 3) % 13 < 2 }); for (let g = 1; g < f; g++) e.quad(d, 0, e.len, 15.5 + g * FL - .05, 15.5 + g * FL + .05, .03, 0xaaa496); }
    e.bar(b, 0, e.len, top, top + 1.3, -.05, .35, IVORY); e.bar(b, 0, e.len, top + .35, top + .75, .3, .42, TEAL); });
    slab(b, ring, top + .2, 0x92928c); };
  ward(SLAB, 53.5 - FL * 4, -1); ward(SOUTH, 15.5 + FL * 4 , 0);
  // Penthouses, lift tower, plant, helipad-free roof
  const H1 = 38.3, H2 = 30.7, bx = F.box;
  bx(b, 8, 24, H1, H1 + 5.2, 5, 17, IVORY); bx(b, 7.6, 24.4, H1 + 5.2, H1 + 5.6, 4.6, 17.4, TILE, 0, { bottom: true }); bx(b, -30, -20, H1, H1 + 3.6, 6, 14, TILE); bx(b, 19, 31, H2, H2 + 3.8, 50, 62, TILE); bx(b, 18.7, 31.3, H2 + 3.8, H2 + 4.1, 49.7, 62.3, IVORY, 0, { bottom: true });
  for (const [s, t, y] of [[-14, 6, H1], [-6, 6, H1], [-14, 13, H1], [24, 30, H2], [24, 40, H2]]) { bx(b, s - 2.2, s + 2.2, y + .3, y + 2.3, t - 1.6, t + 1.6, 0xa9adac); for (const q of [-1, 1]) { const p = F.P(s + q, 0, t); tube(d, [[p[0], y + 2.3, p[2]], [p[0], y + 2.6, p[2]]], .75, 0x5e6466, { sides: 8 }); } }
  for (const s of [10, 22]) addStrut(b, F.P(s, H1 + 5.6, 8), F.P(s, H1 + 9.5, 8), .09, STEEL);
  // Rooftop garden on the base
  bx(b, -30, 12, 15.6, 15.95, 30, 48, 0x6f8560); bx(b, -12, -9, 15.95, 16, 24, 60, 0xa8a297); for (const t of [34, 43]) bx(b, -34, 12, 15.95, 16.02, t, t + 1.4, 0xa8a297);
  // Names on the two ward heads
  const sign = (e, s, y, size) => lettering(b, '부산대학교병원', size, (x, v) => e.p(s + x * dir(e), y + v, .3), TEAL, { weight: .15 });
  walls(SLAB, (e, i) => { if (i === 2) return; if (i === 1) sign(e, e.len / 2, 35, 2.1); });
  walls(SOUTH, (e, i) => { if (i === 2) sign(e, e.len / 2, 27.4, 2.2); });
  // Entrance wing: six glass floors, lifted corner, stone ends
  const WT = 23.4;
  walls(WING, (e, i) => {
    if (i === 2 || i === 3) { e.quad(b, 0, e.len, .3, WT, 0, IVORY); return; }
    if (i) { bandGrid(L, e, { ys: ys(.3, 6), n: Math.max(2, Math.round(e.len / 4)), band: .36, wall: IVORY, pier: TILE, pierW: .6, lit: (k, f) => (k + f * 3) % 7 === 0 }); e.bar(b, 0, e.len, 23.1, 24.2, 0, .3, IVORY); return; }
    const c = e.len / 2;
    e.quad(b, 0, e.len, .3, 4.6, -1.8, 0x43595f, GLASS); for (let s = 3; s < e.len; s += 6) e.bar(b, s - .4, s + .4, .3, 4.6, -1.8, 0, WHITE); for (let s = 1.5; s < e.len; s += 1.5) e.quad(d, s - .03, s + .03, .3, 4.6, -1.72, STEEL); e.quad(b, 0, e.len, 2.9, 3.02, -1.7, STEEL);
    curtain({ b, d }, e, { ys: [4.9, 8.6, 12.3, 16, 19.7, 23.4], bay: 3, band: .7, bandOut: .28, bandHex: 0xc9cbc8, tints: [0x55707b, 0x5f7a85, 0x4e6872], lit: .16, glow: 0x6f6b5c, mull: 0xb9bdbc, seed: 31, transom: false });
    e.bar(b, 0, e.len, 23.4, 24.6, 0, .5, IVORY); for (const [a, z] of [[-.02, 4.5], [e.len - 4.5, e.len + .02]]) e.bar(b, a, z, .3, 24.6, -1.8, .62, IVORY);
    lettering(b, '부산대학교병원', 2.4, (x, v) => e.p(c + x * dir(e), 24.9 + v, .3), TEAL, { weight: .15 }); e.bar(b, c - 10.6, c + 10.6, 24.6, 24.85, .15, .45, STEEL);
    // Porte cochere with round columns, light line and steps
    e.bar(b, c - 13, c + 13, 5.1, 5.9, 0, 9, 0xd0cec6); e.bar(b, c - 13.1, c + 13.1, 5.45, 5.6, 0, 9.1, TEAL); for (const s of [-11, 0, 11]) { const p = e.p(c + s, 0, 7.6); tube(b, [[p[0], -8, p[2]], [p[0], 5.1, p[2]]], .42, WHITE, { sides: 9 }); }
    for (let s = -10; s <= 8; s += 3) b.pushQuad(GLOW, e.p(c + s, 5.07, 3), e.p(c + s + 1.8, 5.07, 3), e.p(c + s + 1.8, 5.07, 3.35), e.p(c + s, 5.07, 3.35), 0xa09b8a, [0, -1, 0]);
    e.bar(b, c - 4, c + 4, .3, 3.5, -1.8, .4, 0x4c6670, GLASS); for (const s of [-4, -1.4, 1.4, 4]) e.bar(b, c + s - .08, c + s + .08, .3, 3.5, .3, .5, WHITE); e.bar(b, c - 4.2, c + 4.2, 3.5, 3.8, -1.8, .55, WHITE);
    e.bar(b, c - 14, c + 14, -9, .3, 0, 3.4, 0xa9a59b); for (const s of [-13, -9.5, 7, 10.5]) { e.bar(d, c + s, c + s + 2, .72, .8, 1.5, 2, 0x8a775f); e.bar(d, c + s + .2, c + s + .3, .3, .72, 1.55, 1.95, 0x565c5e); e.bar(d, c + s + 1.7, c + s + 1.8, .3, .72, 1.55, 1.95, 0x565c5e); }
    for (const s of [6, 20, e.len - 20, e.len - 6]) { const p = e.p(s, 0, 6); lamp(d, p[0], p[2], 0, 4.6); }
  });
  slab(b, WING, 23.5, 0x8f918d);
  { const m = at(17, 55), G = frame(m[0], m[1], .5766, -.817); G.box(b, -9, 9, 23.5, 26.6, -5, 3, 0xb7bbba); for (let s = -8; s < 9; s += 1.6) G.box(d, s, s + .1, 23.8, 26.3, 3, 3.08, 0x868c8d); }
  // Casualty bay on the road side of the south ward
  { const e = edge(at(21, -28.8), at(22, 28.9), 1), o = e.p(0, 0, 1)[0] > e.p(0, 0, 0)[0] ? 1 : -1, g = o > 0 ? e : edge(at(21, -28.8), at(22, 28.9), -1); g.bar(b, 14, 34, 4.4, 5, 0, 6, 0xc9cbc8); g.bar(b, 14, 34, 4.3, 5.1, 6, 6.12, 0xa04a40); for (const s of [15.5, 24, 32.5]) g.bar(b, s - .2, s + .2, -9, 4.4, 5, 5.4, WHITE); g.quad(b, 16, 32, .4, 4.1, .12, 0x6f6b5c, GLOW); for (let s = 18; s < 32; s += 2) g.quad(b, s - .05, s + .05, .4, 4.1, .16, WHITE); }
}
// Letters must read left to right from outside whichever way the edge runs.
function dir(e) { const o = e.p(0, 0, 1).map((v, k) => v - e.p(0, 0, 0)[k]); return e.dx * o[2] - e.dz * o[0] > 0 ? 1 : -1; }
