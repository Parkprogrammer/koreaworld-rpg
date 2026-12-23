// Busan Citizens Hall in Beomil-dong, opened in 1973.
// Published: four storeys above ground, a large and a small hall, and curved outer pillars taken from the sea and
// the ring dance ganggangsullae (https://weekly.khan.co.kr/article/201904221340501). Plan and angle from the OSM
// footprint (ODbL). Estimated: the exact curve and number of pillars, that the lobby faces west, heights, colours,
// glazing, and which part is the stage tower and which the small hall.
import { createLeveled, addBox, addPolyFrustum, ribbon, slab } from '../leveled-kit.mjs';
import { faces, fin, rect, turn, tone, curtain, parapet, doors, letters, plant, rail, rows } from './kit.mjs';

export const RY = .318;
const WH = 0xd2cfc6, WH2 = 0xc3bfb5, WALL = 0xb9b3a7, ST = 0x9d988d, GL = 0x4b606b, FR = 0x8f9594;
export function build() {
  const L = createLeveled({ flat: true, seed: 65, emissive: [1, .83, .56], matte: { rough: .78, metal: .01 } }), { b, d } = L;
  const G = 1.2, TOP = 17.2, SP = 10.6, X0 = -43.2, Z0 = -18.4, Z1 = 27, XE = -9;
  // Podium with broad steps to the west.
  { const F = faces(X0 - 1.6, XE, Z0 - 1.4, Z1 + 1.4); for (const k of ['f', 'k', 'l']) { F[k].quad(b, 0, F[k].len, -4.5, G - .16, 0, ST); fin(b, F[k], 0, F[k].len, G - .16, G, 0, .1, WH2); } slab(b, rect(X0 - 1.6, XE, Z0 - 1.4, Z1 + 1.4), G, 0xaca79b); for (let i = 1; i < 12; i++) ribbon(d, [[X0 - 1.5, G + .012, Z0 + i * 3.8], [X0 + 3, G + .012, Z0 + i * 3.8]], .05, 0x88847a, { across: [0, 0, 1] });
    const x = X0 - 1.6, za = Z0 + 6.4, zb = Z1 - 6.4, n = 16; for (let i = 0; i < n; i++) { const y = G - i * .16, a = x - i * .32; b.pushQuad(0, [a, y - .16, za], [a, y - .16, zb], [a, y, zb], [a, y, za], tone(ST, .92), [-1, 0, 0]); b.pushQuad(0, [a, y - .16, za], [a, y - .16, zb], [a - .32, y - .16, zb], [a - .32, y - .16, za], 0xb1ac9f, [0, 1, 0]); }
    for (const z of [za, zb]) { addBox(b, x - 2.6, x, -4.5, G + .35, z - .25, z + .25, WH2); addBox(b, x - 5.1, x - 2.6, -4.5, -.7, z - .25, z + .25, WH2); }
    for (const z of [za + 8.3, (za + zb) / 2, zb - 8.3]) for (const v of [.92, .55]) { ribbon(b, [[x, G + v, z], [x - 5.1, G - 2.56 + v, z]], .05, 0x8e9698); for (const t of [0, .5, 1]) ribbon(b, [[x - 5.1 * t, G - 2.56 * t, z], [x - 5.1 * t, G - 2.56 * t + .94, z]], .05, 0x8e9698, { across: [1, 0, 0] }); } }
  // Lobby box: four storeys of glass behind the pillars.
  const I = faces(X0 + 3.4, XE, Z0 + 3.2, Z1 - 3.2);
  for (const [k, c] of [['l', 20], ['f', 14], ['k', 14]]) curtain(L, I[k], 0, I[k].len, G, TOP - 1.6, { cols: c, levels: [4, 7.1, 11], slabs: [5.3, 9.2, 12.9], depth: 0, w: .06, glass: GL, frame: FR, glow: 0x77796a, lit: (i, r) => k === 'l' ? r === 0 || (r === 1 && i % 3 === 0) : r < 2 && i % 4 === 1 });
  for (const s of [.2, .35, .5, .65, .8]) doors(L, I.l, I.l.len * s, G, { w: 2.2, h: 2.5, o: .1 });
  fin(b, I.l, I.l.len * .13, I.l.len * .87, 4.05, 4.4, .02, 1.5, WH);
  // Pillars that spread into round arches, joined like held hands under a deep white band.
  const row = (e, n, first = true, last = true) => {
    const w = e.len / n, H = u => .34 + .3 * (2 * u - 1) ** 2, O = u => 1.25 * (1 - u) ** 2, D = 1.1, M = 5;
    for (let i = 0; i <= n; i++) {
      if ((!i && !first) || (i === n && !last)) continue; const s = Math.min(e.len - .34, Math.max(.34, i * w));
      for (let k = 0; k < M; k++) { const [u, v] = [k / M, (k + 1) / M], y = G + (SP - G) * u, z = G + (SP - G) * v; b.pushQuad(0, e.p(s - H(u), y, O(u)), e.p(s + H(u), y, O(u)), e.p(s + H(v), z, O(v)), e.p(s - H(v), z, O(v)), WH); for (const q of [-1, 1]) b.pushQuad(0, e.p(s + q * H(u), y, O(u)), e.p(s + q * H(u), y, -D), e.p(s + q * H(v), z, -D), e.p(s + q * H(v), z, O(v)), WH2, [e.dx * q, 0, e.dz * q]); d.pushQuad(0, e.p(s - H(u), y, -D), e.p(s + H(u), y, -D), e.p(s + H(v), z, -D), e.p(s - H(v), z, -D), tone(WH2, .9)); }
    }
    const S = 10, r = w / 2 - .64, yy = TOP - 1.7; for (let i = 0; i < n; i++) { const c = (i + .5) * w, A = j => { const a = Math.PI * j / S; return [c - Math.cos(a) * r, SP + Math.sin(a) * Math.min(r * 1.25, yy - SP - .5)]; };
      for (let j = 0; j < S; j++) { const [p, q] = [A(j), A(j + 1)]; b.pushQuad(0, e.p(p[0], p[1], 0), e.p(q[0], q[1], 0), e.p(q[0], yy, 0), e.p(p[0], yy, 0), WH); b.pushQuad(0, e.p(p[0], p[1], 0), e.p(q[0], q[1], 0), e.p(q[0], q[1], -D), e.p(p[0], p[1], -D), WH2, [0, -1, 0]); d.pushQuad(0, e.p(p[0], p[1], -D), e.p(q[0], q[1], -D), e.p(q[0], yy, -D), e.p(p[0], yy, -D), tone(WH2, .9)); d.pushQuad(0, e.p(p[0], p[1] + .02, .03), e.p(q[0], q[1] + .02, .03), e.p(q[0], q[1] + .16, .03), e.p(p[0], p[1] + .16, .03), 0xdad7cf); }
      for (const q of [[i * w, c - r], [c + r, (i + 1) * w]]) e.quad(b, q[0], q[1], SP, yy, 0, WH); }
    e.bar(b, 0, e.len, yy, TOP + .7, -.2, .35, WH); fin(b, e, 0, e.len, yy + .28, yy + .46, .35, .42, 0xaba598); e.quad(d, 0, e.len, TOP + .3, TOP + .34, .37, 0xaba598);
  };
  const C = faces(X0, XE, Z0, Z1); row(C.l, 11); row(C.f, 8, false, false); row(C.k, 8, false, false);
  b.pushQuad(0, [X0, TOP - 1.7, Z0], [XE, TOP - 1.7, Z0], [XE, TOP - 1.7, Z1], [X0, TOP - 1.7, Z1], tone(WH2, .92), [0, -1, 0]); parapet(b, rect(X0 - .3, XE, Z0 - .3, Z1 + .3), TOP, .7, WH, 0x96968f);
  letters(b, C.l, '부산시민회관', C.l.len / 2 - 6.2, TOP - 1.05, 1.5, .44, 0x3d4347, { weight: .13, gap: 1.42 });
  // Halls behind: plain rendered walls broken by shallow vertical ribs and a base course.
  const ribbed = (e, y0, y1, step, hex = WALL) => { e.quad(b, 0, e.len, y0, y1, 0, hex); e.quad(b, 0, e.len, -4.5, 1.3, .06, ST); const n = Math.round(e.len / step); for (let i = 0; i <= n; i++) { const s = Math.min(e.len - .22, Math.max(.22, i * e.len / n)); fin(b, e, s - .22, s + .22, 1.3, y1 - .8, 0, .3, WH2); } fin(b, e, 0, e.len, y1 - .8, y1 + .02, 0, .36, WH); for (let y = 4.6; y < y1 - 1; y += 3.3) e.quad(d, 0, e.len, y, y + .06, .012, tone(hex, .8)); };
  const A = faces(XE, 38, -18.4, 25.4), T2 = 19.2; for (const k of ['f', 'r']) ribbed(A[k], -4.5, T2, 4.2); A.k.quad(b, 0, A.k.len, 12, T2, 0, WALL); fin(b, A.k, 0, A.k.len, T2 - .8, T2 + .02, 0, .36, WH); A.l.quad(b, 0, A.l.len, TOP, T2, 0, WALL); fin(b, A.l, 0, A.l.len, T2 - .8, T2 + .02, 0, .2, WH); parapet(b, rect(XE, 38, -18.4, 25.4), T2, .7, WH, 0x8e8f89);
  const TW = faces(12, 34, -13, 20), T3 = 27.6; for (const k in TW) { const e = TW[k]; e.quad(b, 0, e.len, T2, T3, 0, WALL); const n = Math.round(e.len / 3.6); for (let i = 0; i <= n; i++) { const s = Math.min(e.len - .2, Math.max(.2, i * e.len / n)); fin(b, e, s - .2, s + .2, T2, T3 - 1, 0, .28, WH2); } fin(b, e, 0, e.len, T3 - 1, T3 + .02, 0, .36, WH); } parapet(b, rect(12, 34, -13, 20), T3, .7, WH, 0x8e8f89);
  // Small hall and offices to the north-east.
  const S = faces(-2.6, 40.6, -44.4, -18.4), T4 = 13.4, o = { wall: WALL, frame: 0xc4c6c2, glass: GL, sill: 1, head: .8, pier: 1.4, glow: 0x77796a, lit: (c, r) => (c * 3 + r) % 7 === 0 };
  for (const [k, c] of [['k', 13], ['l', 7], ['r', 8]]) { const e = S[k]; e.quad(b, 0, e.len, -4.5, 1.3, .06, ST); rows(L, e, 0, e.len, [1.3, 5.3, 9.3, T4], { ...o, cols: c }); fin(b, e, 0, e.len, T4 - .5, T4 + .02, 0, .3, WH); } parapet(b, rect(-2.6, 40.6, -44.4, -18.4), T4, .8, WH, 0x8e8f89);
  const N = faces(28, 41, -57, -44.4), T5 = 9.3; for (const [k, c] of [['k', 4], ['l', 4], ['r', 4]]) { const e = N[k]; e.quad(b, 0, e.len, -4.5, 1.3, .06, ST); rows(L, e, 0, e.len, [1.3, 5.3, T5], { ...o, cols: c }); fin(b, e, 0, e.len, T5 - .4, T5 + .02, 0, .25, WH); } parapet(b, rect(28, 41, -57, -44.4), T5, .8, WH, 0x8e8f89);
  // Scene dock with a shutter, side door canopy, roof plant.
  { const e = A.r; e.quad(b, 18, 23.6, 1.2, 6.4, .33, 0x7f8687); for (let y = 1.6; y < 6.3; y += .4) e.quad(d, 18, 23.6, y, y + .05, .345, 0x6b7172); e.bar(b, 17.4, 24.2, 6.4, 6.75, .3, 2, WH); doors(L, S.l, 6, 1.2, { w: 2, h: 2.4, o: .08 }); S.l.bar(b, 4, 8, 3.9, 4.15, .05, 1.8, WH); }
  for (const [x, z, w, l, h] of [[-3, -8, 5, 3.4, 2.4], [-3, 4, 5, 3.4, 2.4], [5, 17, 3, 5, 2]]) plant(L, x, z, T2, w, l, h); plant(L, 10, -31, T4, 6, 4, 2.4); plant(L, 26, -34, T4, 3, 3, 2); plant(L, -28, 5, TOP, 6, 8, 2.2);
  rail(d, [[-41, -16], [-41, 25]], TOP + .7, 0x9ea4a6, .5);
  // Poster boards beside the entrance and flag poles on the forecourt edge.
  for (const z of [-9.5, 18]) { for (const u of [-1.2, 1.2]) addPolyFrustum(b, { cx: X0 - 1, cz: z + u, y0: G, y1: G + 2.9, r0: .06, r1: .06, sides: 5, hex: 0x6d7375 }); b.pushQuad(0, [X0 - 1.05, G + .7, z - 1.15], [X0 - 1.05, G + .7, z + 1.15], [X0 - 1.05, G + 2.8, z + 1.15], [X0 - 1.05, G + 2.8, z - 1.15], 0x8d8a78, [-1, 0, 0]); d.pushQuad(0, [X0 - 1.08, G + 1.3, z - .95], [X0 - 1.08, G + 1.3, z + .95], [X0 - 1.08, G + 2.65, z + .95], [X0 - 1.08, G + 2.65, z - .95], 0x4c6472, [-1, 0, 0]); }
  return turn(L, RY);
}
