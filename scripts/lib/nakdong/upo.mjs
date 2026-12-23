// Upo wetland ecology hall, Changnyeong, opened 2008. Published (knnews.co.kr 536061): plan for
// a 3,303 m2 exhibition hall; it stands at the entrance of the wetland trail. L shaped plan
// (1,511 m2), height 13 m and place: OpenStreetMap (ODbL). No published description of the
// outside could be read, so storeys, curved roofs, louvres, stone foot, lobby, deck and colours
// are estimated.
import { addBox, surface, slab, ribbon, edge, tube, lathe, GLASS, GLOW } from '../leveled-kit.mjs';
import { kit, block, shades } from './parts.mjs';

export const PLAN = [[-31, 8.2], [-30.4, -13.5], [20.8, -13.3], [21.5, 24.2], [.1, 24.9], [-2.5, 12.2], [-2.5, 9.4]];
const STONE = 0x8d877a, WALL = 0xc9c3b4, WOOD = 0x93704b, WOOD2 = 0x7f5f40, ROOF = 0x7d8b86, GL = 0x46606a, LIT = 0xb5af98, STEEL = 0x5d6467;

export function build() {
  const L = kit({ matte: { rough: .8, metal: .03 }, emissive: [1, .86, .6], seed: 12 }), { b, d } = L, S = shades(55), q = S.r;
  // Roof heights: the east hall swells to the south, the west wing falls gently to the west.
  const east = (x, z) => 9.4 + 3.5 * Math.sin(Math.PI * Math.min(1, Math.max(0, (z + 16) / 46)) ** 1.25) - .012 * (x - 9.5) ** 2 * .6, west = x => 8.7 - .055 * (-2.5 - x) + .5 * Math.sin((x + 31) / 28.5 * Math.PI);
  const quadTop = (e, s0, s1, y0, o, top, hex, k = 0, B = b) => { const p = e.p(s0, 0, o), r = e.p(s1, 0, o), n = e.p(0, 0, 1).map((v, i) => v - e.p(0, 0, 0)[i]); B.pushQuad(k, [p[0], y0, p[2]], [r[0], y0, r[2]], [r[0], top(r[0], r[2]), r[2]], [p[0], top(p[0], p[2]), p[2]], hex, n); };
  const face = (p0, p1, top, o) => { const e = edge(p0, p1, 1), n = Math.max(2, Math.round(e.len / 2.6)), w = e.len / n;
    e.quad(b, 0, e.len, -3.4, 1.1, .12, STONE); b.pushQuad(0, e.p(0, 1.1, 0), e.p(0, 1.1, .12), e.p(e.len, 1.1, .12), e.p(e.len, 1.1, 0), 0xa39d90, [0, 1, 0]);
    // rough stone facing up close
    for (let i = 0; i < e.len / .9; i++) for (let r = 0; r < 3; r++) { const s = i * .9 + (r % 2) * .4; if (s + .85 > e.len) continue; e.quad(d, s, s + .84, r * .36, r * .36 + .33, .135 + q() * .01, S.vary(0x958f82, .05)); }
    for (let i = 0; i < n; i++) { const s0 = i * w, s1 = s0 + w; if (o.skip?.(i)) continue;
      const lv = o.louvre?.(i), win = o.win?.(i), top2 = (x, z) => top(x, z) - .3;
      quadTop(e, s0, s1, 1.1, 0, top2, lv ? 0x6c5a45 : WALL);
      if (lv) for (let k = 0; k < 6; k++) { const a = s0 + (k + .5) * w / 6; const p = e.p(a, 0, .14), t = top2(p[0], p[2]) - .15; (k % 2 ? d : b).pushQuad(0, e.p(a - .11, 1.25, .14), e.p(a + .11, 1.25, .14), e.p(a + .11, t, .14), e.p(a - .11, t, .14), k % 3 ? WOOD : WOOD2, e.p(0, 0, 1).map((v, m) => v - e.p(0, 0, 0)[m])); d.pushQuad(0, e.p(a - .11, 1.25, 0), e.p(a - .11, 1.25, .14), e.p(a - .11, t, .14), e.p(a - .11, t, 0), WOOD2, [-e.dx, 0, -e.dz]); }
      if (win) for (const [y0, y1] of [[1.5, 3.9], [5.2, 7.4]]) { const a = s0 + .3, z = s1 - .3, on = (i * 3 + (y0 > 4)) % 5 === 1; e.quad(b, a, z, y0, y1, .03, on ? LIT : GL, on ? GLOW : GLASS); e.bar(b, a - .08, z + .08, y0 - .1, y0, 0, .14, STEEL); e.bar(d, a - .08, z + .08, y1, y1 + .08, 0, .12, STEEL); for (const m of [a - .04, (a + z) / 2 - .03, z - .02]) e.bar(d, m, m + .06, y0, y1, .03, .1, STEEL); }
      if (!lv) e.quad(d, s0 - .02, s0 + .02, 1.15, 8, .012, 0xa49e90); }
    if (!o.noBand) e.bar(b, 0, e.len, 4.35, 4.65, 0, .2, WOOD2); };
  const [A, B, C, D, E, F, K] = PLAN, M = [-2.5, -13.4];
  face(A, B, west, { win: i => i % 3 === 1, louvre: i => i % 3 !== 1 }); face(B, M, west, { win: i => i % 2 === 0 });
  face(M, C, east, { louvre: i => i % 4 === 3, win: i => i % 4 === 1 }); face(C, D, east, { louvre: i => i % 5 > 2, win: i => i % 5 === 1 });
  face(D, E, east, { louvre: i => i < 2 || i > 5, win: () => false, skip: i => i >= 2 && i <= 5 }); face(E, F, east, { louvre: () => true }); face(K, A, west, { win: i => i > 3, skip: i => i < 4, noBand: true });
  // East hall wall where it rises above the west wing.
  b.pushQuad(0, [-2.5, 7.5, -13.4], [-2.5, 7.5, 12.2], [-2.5, east(-2.5, 12.2) - .3, 12.2], [-2.5, east(-2.5, -13.4) - .3, -13.4], WALL, [-1, 0, 0]);
  // Tall south window of the main hall.
  { const e = edge(D, E, 1), n = 8, a = 2 * e.len / 8, z = 6 * e.len / 8, w = (z - a) / n; e.quad(b, a, z, 1.1, 1.3, 0, WALL); for (let i = 0; i < n; i++) { const s = a + i * w, t = (x, y) => east(x, y) - 1.1; const on = i % 4 === 2; e.quad(b, s, s + w, 1.3, 4.3, -.3, on ? LIT : GL, on ? GLOW : GLASS); quadTop(e, s, s + w, 4.3, -.3, t, i % 2 ? GL : 0x506a74, GLASS); const p = e.p(s, 0, 0); e.bar(b, s - .06, s + .06, 1.3, t(p[0], p[2]), -.3, .05, STEEL); quadTop(e, s, s + w, 8, 0, (x, y) => east(x, y) - .3, WALL, 0, { pushQuad: (k, p0, p1, p2, p3, h, m) => b.pushQuad(k, [p0[0], t(p0[0], p0[2]), p0[2]], [p1[0], t(p1[0], p1[2]), p1[2]], p2, p3, h, m) }); } for (const y of [4.25, 7]) e.bar(b, a, z, y, y + .1, -.3, 0, STEEL); for (const y of [2.8, 5.6, 8.4]) e.bar(d, a, z, y, y + .05, -.3, -.22, STEEL); }
  // Roof shells with deep eaves, fascia, soffit and standing seams.
  const shell = (x0, x1, z0, z1, f, nu, nv, seam) => { surface(b, (u, v) => { const x = x0 + (x1 - x0) * u, z = z1 + (z0 - z1) * v; return [x, f(x, z) + .22, z]; }, nu, nv, ROOF); surface(b, (u, v) => { const x = x0 + (x1 - x0) * u, z = z0 + (z1 - z0) * v; return [x, f(x, z) - .16, z]; }, nu, nv, WOOD);
    const rim = (p, r, m, n) => { for (let i = 0; i < m; i++) { const P = [i, i + 1].map(k => [p[0] + (r[0] - p[0]) * k / m, p[1] + (r[1] - p[1]) * k / m]); b.pushQuad(0, ...[[0, -.17], [1, -.17], [1, .24], [0, .24]].map(([k, o]) => [P[k][0], f(...P[k]) + o, P[k][1]]), 0x59645f, n); } };
    rim([x0, z0], [x1, z0], nu, [0, 0, -1]); rim([x0, z1], [x1, z1], nu, [0, 0, 1]); rim([x0, z0], [x0, z1], nv, [-1, 0, 0]); rim([x1, z0], [x1, z1], nv, [1, 0, 0]);
    const along = seam === 'z', n = Math.round((along ? x1 - x0 : z1 - z0) / .75), m = along ? nv : nu; for (let i = 1; i < n; i++) for (let j = 0; j < m; j++) { const P = t => along ? [x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * t] : [x0 + (x1 - x0) * t, z0 + (z1 - z0) * i / n], p = P(j / m), r = P((j + 1) / m); d.pushQuad(0, [p[0], f(...p) + .2, p[1]], [r[0], f(...r) + .2, r[1]], [r[0], f(...r) + .3, r[1]], [p[0], f(...p) + .3, p[1]], 0x93a09b); } };
  shell(-32.6, -2.6, -14.9, 9.9, west, 8, 1, 'x'); shell(-4, 23.2, -15.2, 27, east, 4, 12, 'z');
  // Lobby: a glass drum in the inner corner, timber ring on top, steel posts.
  const lx = -8.3, lz = 8.6, R = 6.4, N = 22, a0 = -.05, a1 = Math.PI + .05, P = (a, r, y) => [lx + Math.cos(a) * r, y, lz + Math.sin(a) * r];
  for (let i = 0; i < N; i++) { const a = a0 + (a1 - a0) * i / N, e = a0 + (a1 - a0) * (i + 1) / N, m = (a + e) / 2, n = [Math.cos(m), 0, Math.sin(m)], door = i > 9 && i < 13; b.pushQuad(door || i % 5 === 2 ? GLOW : GLASS, P(a, R, .25), P(e, R, .25), P(e, R, 3.2), P(a, R, 3.2), door || i % 5 === 2 ? LIT : GL, n); b.pushQuad(GLASS, P(a, R, 3.2), P(e, R, 3.2), P(e, R, 6), P(a, R, 6), i % 2 ? GL : 0x506a74, n); ribbon(b, [P(a, R + .05, .2), P(a, R + .05, 6)], .1, STEEL, { across: [-Math.sin(a), 0, Math.cos(a)] }); for (let k = 0; k < 2; k++) { const t = a + (e - a) * (k + .5) / 2; (k ? d : b).pushQuad(0, ...[[-.02, 6.1], [.02, 6.1], [.02, 7.3], [-.02, 7.3]].map(([o, y]) => P(t + o, R + .3, y)), k ? WOOD2 : WOOD, n); } }
  for (const y of [.25, 3.2, 5.95]) ribbon(b, Array.from({ length: N + 1 }, (_, i) => P(a0 + (a1 - a0) * i / N, R + .06, y)), .14, STEEL);
  for (const [r0, r1, y0, y1, h] of [[R + .28, R + .28, 6, 7.35, 0x6c5a45], [R + .9, R + .9, 7.35, 7.7, 0x59645f]]) lathe(b, lx, lz, [[r0, y0], [r1, y1]], h, { sides: 26, from: a0, to: a1 }); lathe(b, lx, lz, [[R, 6], [R + .9, 7.35]], WOOD, { sides: 26, from: a0, to: a1 }); lathe(b, lx, lz, [[R + .9, 7.7], [.05, 7.8]], ROOF, { sides: 26, from: a0, to: a1 });
  // Timber deck and wide steps in front, blank sign stone, log rail.
  const deck = 15.4; for (let i = 0; i < 22; i++) { const x = -21 + i * .84; if (x > -3) break; addBox(b, x + .01, x + .82, -1.5, .22, 9, 21.5, i % 2 ? 0x8f7455 : 0x87694b); }
  for (let i = 0; i < 2; i++) addBox(b, -21, -3.3, -1.5, .1 - i * .1, 21.5 + i * .4, 21.95 + i * .4, 0x7b6047);
  for (const x of [-21.2]) { for (const h of [.55, 1]) tube(b, [[x, .2 + h, 9.6], [x, .2 + h, 21.3]], .05, WOOD2, { sides: 5 }); for (let i = 0; i < 8; i++) block(b, x, -.5, 9.6 + i * 1.67, .12, 1.8, .12, WOOD2); }
  block(b, -24.5, -.8, 18.5, 3.2, 2.5, .5, 0x9c968a); block(b, -24.5, .5, 18.78, 2.6, .85, .06, 0x6e5a43); for (let i = 0; i < 3; i++) block(d, -24.5 + (i - 1) * .7, .65, 18.83, .5, .5, .02, 0xb8a98d);
  // Reed bed strip by the west wall.
  for (let i = 0; i < 90; i++) { const x = -30.5 + q() * 6, z = 10.2 + q() * 2.6, h = 1 + q() * .9, a = q() * 6; (i % 3 ? d : b).pushTri(0, [x - Math.cos(a) * .12, -.1, z - Math.sin(a) * .12], [x + Math.cos(a) * .12, -.1, z + Math.sin(a) * .12], [x + (q() - .5) * .4, h, z + (q() - .5) * .4], q() > .5 ? 0x8f8f5a : 0xa79a68); }
  return L;
}
