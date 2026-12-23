// Busan National Science Museum: V shaped, ship-like main hall with its bow to the south, sawtooth roof lights,
// a planted court with a glass kite roof, the curved deck and the planetarium dome apart from it.
// Plan traced by eye against public aerial views (shape only). Heights, wall lean, windows and colours are estimated.
import { createLeveled, ribbon, slab, tube, lathe, walls, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { prism } from './frame.mjs';

const { cos, sin, PI, hypot } = Math;
const SILVER = [0xc3c8c8, 0xb9bfc0, 0xcbcfcd], WHITE = 0xd3d4d0, DARK = 0x37454e, STONE = 0x9d988e, STEEL = 0xaab1b3, ROOF = 0xb5b2a9, DECK = 0x84705f;
const at = (x, z) => [+((x - 550) * .2545 - 26.5).toFixed(2), +((z - 550) * .2545 + 1.3).toFixed(2)];
const W0 = at(398, 190), TIP = at(683, 738), E0 = at(890, 118), WI = at(480, 225), WJ = at(650, 555), EI = at(790, 205), EJ = at(692, 530), C0 = at(528, 302), C1 = at(760, 280);
const mix = (a, c, t) => a + (c - a) * t, mid = (p, q, t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)];
const FLOOR = 6, HT = { w: 21, t: 26, e: 21 };
export const DOME = [-64.4, -15.2, 14.6];

export function science() {
  const L = createLeveled({ emissive: [1, .88, .68], matte: { rough: .5, metal: .16 }, seed: 59, flat: true }), { b, d } = L;
  // Outer hull wall from p (height a) to the bow (height c): leans out upward, strongest at the bow.
  const hull = (p, q, ha, hc, s, sign, id) => {
    const l = hypot(q[0] - p[0], q[1] - p[1]), dx = (q[0] - p[0]) / l, dz = (q[1] - p[1]) / l, n = [-dz * sign, dx * sign];
    const P = (t, v, o = 0) => { const lean = mix(1.6, 4.2, t ** 3) * (1 - v), back = mix(0, 7, t ** 6) * (1 - v), y = mix(-9, mix(ha, hc, t ** 1.6), v);
      return [p[0] + dx * (l * t - back) + n[0] * (o - lean), y, p[1] + dz * (l * t - back) + n[1] * (o - lean)]; };
    const Y = (t, y) => (y + 9) / (mix(ha, hc, t ** 1.6) + 9), N = 18;
    for (let c = 0; c < N; c++) for (let r = 0; r < 4; r++) { const a = c / N, e = (c + 1) / N, u = r / 4, w = (r + 1) / 4; b.pushQuad(0, P(a, u), P(a, w), P(e, w), P(e, u), r === 0 ? STONE : SILVER[(c * 7 + r * 5 + id) % 3]); }
    const strip = (t0, t1, y0, y1, h, m, k = 0) => { for (let c = 0; c < m; c++) { const a = mix(t0, t1, c / m), e = mix(t0, t1, (c + 1) / m) - .1 / l, y = t => mix(y0, y1, (t - t0) / (t1 - t0)), on = (c * 7 + id * 3 + k) % 9 === 0;
        b.pushQuad(on ? GLOW : GLASS, P(a, Y(a, y(a)), .1), P(a, Y(a, y(a) + h), .1), P(e, Y(e, y(e) + h), .1), P(e, Y(e, y(e)), .1), on ? 0x8f8a78 : [0x3f5664, 0x476070, 0x3a505d][c % 3]); }
      for (const o of [0, h]) ribbon(b, Array.from({ length: 5 }, (_, i) => { const t = mix(t0, t1, i / 4); return P(t, Y(t, mix(y0, y1, i / 4) + o), .2); }), .3, WHITE); };
    strip(.05, .8, 13.4, 14.6, 2.6, 34); strip(.05, .72, 8.4, 8.9, 2.4, 30, 4); strip(.12, .6, 3.2, 3.2, 2.8, 22, 2); strip(.62, .93, 17.6, 19.4, 1.5, 14, 5);
    for (let r = 1; r < 14; r++) ribbon(d, Array.from({ length: 5 }, (_, i) => P(i / 4, .25 + r / 14 * .73, .03)), .06, 0x929b9e);
    for (let c = 1; c < N * 2; c++) ribbon(d, [P(c / N / 2, .25, .03), P(c / N / 2, 1, .03)], .06, 0x949d9f, { across: [dx, 0, dz] });
    const rim = Array.from({ length: 9 }, (_, i) => P(i / 8, 1, .15)); ribbon(b, rim.map(v => [v[0], v[1] - .1, v[2]]), 1.3, WHITE);
    for (let i = 0; i < 8; i++) { const u = rim[i], w = rim[i + 1], f = v => [v[0] - n[0] * 1.3, v[1] + .5, v[2] - n[1] * 1.3], g = v => [v[0], v[1] + .5, v[2]]; b.pushQuad(0, g(u), g(w), f(w), f(u), WHITE, [0, 1, 0]); b.pushQuad(0, f(u), f(w), [f(w)[0], f(w)[1] - 1.2, f(w)[2]], [f(u)[0], f(u)[1] - 1.2, f(u)[2]], WHITE); }
    return P;
  };
  const PW = hull(W0, TIP, HT.w, HT.t, 0, 1, 0), PE = hull(E0, TIP, HT.e, HT.t, 0, -1, 2);
  // Blunt knife edge where both hulls meet.
  { const e = v => [PW(1, v), PE(1, v)]; for (let r = 0; r < 4; r++) { const [a, c] = e(r / 4), [f, g] = e((r + 1) / 4); b.pushQuad(0, a, f, g, c, r ? WHITE : STONE); } }
  // Two roof arms (sunk a little behind the rim) with rows of tilted roof lights.
  const arm = (o, inner, ha, sgn) => { const n = 8, top = t => mix(ha, HT.t, t ** 1.6) - .5, O = t => mid(o, TIP, t);
    const q = t => [O(t * .8), mid(inner[0], inner[1], t)];
    for (let i = 0; i < n; i++) { const [a, c] = q(i / n), [e, f] = q((i + 1) / n), ya = top(i / n * .8), ye = top((i + 1) / n * .8); b.pushQuad(0, [a[0], ya, a[1]], [e[0], ye, e[1]], [f[0], ye, f[1]], [c[0], ya, c[1]], ROOF, [0, 1, 0]);
      // Court side wall: white band over tall glass.
      const m = 2; for (let k = 0; k < m; k++) { const u = mid(c, f, k / m), w = mid(c, f, (k + 1) / m), y = mix(ya, ye, k / m), y2 = mix(ya, ye, (k + 1) / m); b.pushQuad(0, [u[0], y - 2.6, u[1]], [w[0], y2 - 2.6, w[1]], [w[0], y2 + .5, w[1]], [u[0], y + .5, u[1]], WHITE);
        const on = (i * 3 + k) % 5 === 0; b.pushQuad(on ? GLOW : GLASS, [u[0], FLOOR, u[1]], [w[0], FLOOR, w[1]], [w[0], y2 - 2.6, w[1]], [u[0], y - 2.6, u[1]], on ? 0x8f8a78 : 0x4c6673); ribbon(b, [[u[0], FLOOR, u[1]], [u[0], y - 2.6, u[1]]], .3, WHITE, { across: [.7, 0, .7] }); } }
    const cap = q(0); b.pushQuad(0, [cap[0][0], -9, cap[0][1]], [cap[1][0], -9, cap[1][1]], [cap[1][0], ha + .4, cap[1][1]], [cap[0][0], ha + .4, cap[0][1]], SILVER[1]);
    const rows = (t0, t1, u0, u1, cnt) => { for (let k = 0; k < cnt; k++) { const a = mix(t0, t1, k / cnt), e = mix(t0, t1, (k + .82) / cnt), R = (t, u, y) => { const [o1, i1] = q(t), p = mid(o1, i1, u); return [p[0], top(t * .8) + y, p[1]]; };
        b.pushQuad(GLASS, R(a, u0, 1.15), R(a, u1, 1.15), R(e, u1, .12), R(e, u0, .12), [0x3d5160, 0x45596a, 0x384a58][k % 3], [0, 1, 0]); b.pushQuad(0, R(a, u0, -.1), R(a, u1, -.1), R(a, u1, 1.15), R(a, u0, 1.15), WHITE);
        for (const u of [u0, u1]) b.pushTri(0, R(a, u, -.1), R(a, u, 1.15), R(e, u, .05), WHITE); for (const s of [.33, .67]) ribbon(d, [R(a, mix(u0, u1, s), 1.18), R(e, mix(u0, u1, s), .15)], .09, 0x8f999c, { across: [.7, 0, .7] }); } };
    rows(.1, .5, .22, .9, 12); rows(.57, .97, .22, .72, 13);
  };
  arm(W0, [WI, WJ], HT.w); arm(E0, [EI, EJ], HT.e);
  // Glazed bow roof: a low hipped lantern with white ribs running from its peak.
  const yT = 24.6, peak = [at(672, 566)[0], 26.6, at(672, 566)[1]], rimP = [WJ, mid(W0, TIP, .8), mid(W0, TIP, .93), mid(E0, TIP, .93), mid(E0, TIP, .8), EJ].map((p, i) => [p[0], [23.4, 23.5, 25.2, 25.2, 23.5, 23.4][i], p[1]]);
  const nose = [TIP[0], 25.6, TIP[1]], ridge = t => peak.map((v, k) => mix(v, [nose[0], 26, nose[2] - 3][k], t));
  for (const side of [[rimP[1], rimP[2]], [rimP[4], rimP[3]]]) { const f = side[0], g = side[1], n = 9; for (let k = 0; k < n; k++) { const u = t => t < .75 ? f.map((v, m) => mix(v, g[m], t / .75)) : g.map((v, m) => mix(v, nose[m], (t - .75) / .25)), a = k / n, e = (k + 1) / n;
      b.pushQuad(GLASS, ridge(a), ridge(e), u(e), u(a), k % 2 ? 0x3d5160 : 0x465c6c, [0, 1, 0]); ribbon(b, [ridge(a), u(a)].map(p => [p[0], p[1] + .1, p[2]]), .55, WHITE, { across: [0, 0, 1] }); } }
  for (const [p, q] of [[rimP[1], rimP[0]], [rimP[0], rimP[5]], [rimP[5], rimP[4]]]) b.pushTri(GLASS, p, q, peak, 0x465c6c, [0, 1, 0]);
  ribbon(b, [ridge(0), ridge(1)].map(p => [p[0], p[1] + .15, p[2]]), .7, WHITE, { across: [1, 0, 0] }); for (const i of [0, 1, 4, 5]) ribbon(b, [peak, rimP[i]].map(p => [p[0], p[1] + .12, p[2]]), .5, WHITE, { across: [0, 0, 1] });
  // Court roof garden with paving and the glass kite.
  slab(b, [C0, C1, EJ, WJ], FLOOR, 0x77724f); slab(b, [C0, at(612, 300), at(575, 372)], FLOOR + .06, 0xbdb6a6);
  { const K = [at(640, 298), at(708, 340), at(661, 442), at(608, 346)], c = at(655, 345), y = FLOOR + 1; prism(b, K, FLOOR, y, WHITE, { top: false });
    K.forEach((p, i) => { const q = K[(i + 1) % 4], n = 5; b.pushTri(GLASS, [p[0], y, p[1]], [q[0], y, q[1]], [c[0], y + 3, c[1]], i % 2 ? 0x5a8296 : 0x64899b); ribbon(b, [[p[0], y + .1, p[1]], [q[0], y + .1, q[1]]], .5, WHITE, { across: [.7, 0, .7] }); for (let k = 0; k < n; k++) { const m = mid(p, q, k / n); ribbon(k ? d : b, [[m[0], y + .06, m[1]], [c[0], y + 3.06, c[1]]], .16, WHITE, { across: [.7, 0, .7] }); } }); }
  // Cross wing between the arms: lower flat roof, plant boxes, stair drum, long glazed front to the court.
  const bar = [W0, WI, C0, C1, EI, E0, at(878, 142), at(412, 176)], H = 14.5;
  walls(bar, (e, i) => { if (i === 1 || i === 3) { e.quad(b, 0, e.len, FLOOR, H + .7, 0, SILVER[0]); return; } const n = Math.max(2, Math.round(e.len / 5)); if (i === 0 || i === 4) return;
    if (i === 5 || i === 7) { e.quad(b, 0, e.len, -9, H + .7, 0, SILVER[1]); return; }
    const y0 = i === 2 ? FLOOR : -9; e.quad(b, 0, e.len, y0, i === 2 ? FLOOR + .5 : -1, 0, STONE); e.bar(b, 0, e.len, H - 1.2, H + .7, 0, .3, WHITE);
    for (let c = 0; c < n; c++) for (const [a, z] of i === 2 ? [[FLOOR + .5, 10], [10, H - 1.2]] : [[-1, 4], [4, 8.6], [8.6, H - 1.2]]) { const w = e.len / n, on = (c * 5 + a * 2 | 0) % 7 === 0; e.quad(b, c * w, c * w + w, a, z, 0, on ? 0x8f8a78 : (c + (a | 0)) % 2 ? 0x4f6875 : 0x466070, on ? GLOW : GLASS); e.bar(b, c * w, c * w + .25, a, z, 0, .25, WHITE); e.bar(d, c * w, c * w + w, a, a + .3, 0, .18, WHITE); } });
  slab(b, bar, H, 0x8f9089);
  prism(b, [at(575, 270), at(658, 262), at(660, 298), at(577, 303)], H, H + 3.4, 0x9fa19c, { top: 0x7f827d }); lathe(b, ...at(688, 268), [[4.6, H], [4.6, H + 4.4], [0, H + 4.6]], WHITE, { sides: 18 });
  prism(b, [at(735, 250), at(778, 246), at(782, 272), at(738, 278)], H, H + 2.2, 0xa3664f); prism(b, [at(590, 214), at(690, 206), at(692, 226), at(592, 234)], H, H + 1.6, 0x9ea29f);
  // Open white frame along the north front, stepped where the entrance bridge meets it.
  const fr = [at(410, 166), at(628, 146), at(634, 160), at(720, 152), at(888, 136), at(890, 120), at(712, 138), at(655, 142), at(646, 130), at(410, 150)]; prism(b, fr, 12.8, 14.6, WHITE, { bottom: 0xb9bcba });
  for (let k = 0; k <= 9; k++) { const p = at(414 + k * 51.8, 157 - k * 3.1); tube(b, [[p[0], -9, p[1]], [p[0], 12.8, p[1]]], .42, WHITE, { sides: 6 }); }
  // North east block with four ranks of roof lights, joined by a link.
  const NE = [at(712, 78), at(748, -8), at(884, -8), at(872, 72)], HN = 15; prism(b, NE, -9, HN, SILVER[2], { top: ROOF }); prism(b, [at(646, 130), at(712, 74), at(728, 90), at(664, 142)], 4, 12.8, WHITE);
  walls(NE, (e, i) => { const n = Math.round(e.len / 3.4); for (const y of [.5, 4.7, 8.9]) for (let c = 0; c < n; c++) { const w = e.len / n, on = (c * 5 + y * 3 | 0) % 8 === 0; e.quad(b, c * w + .35, c * w + w - .35, y, y + 2.5, .05, on ? 0x8f8a78 : 0x46606e, on ? GLOW : GLASS); e.bar(d, c * w + .3, c * w + w - .3, y - .14, y, .02, .3, 0xb0b5b3); } e.bar(b, 0, e.len, HN, HN + .8, -.3, .2, WHITE); });
  for (let r = 0; r < 4; r++) { const z = 4 + r * 17, x0 = 738 - r * 4, p = (x, y, q) => { const g = at(x, q); return [g[0], y, g[1]]; }; b.pushQuad(GLASS, p(x0, HN + 1.5, z), p(864, HN + 1.5, z), p(864, HN + .1, z + 12), p(x0, HN + .1, z + 12), 0x3f5362, [0, 1, 0]); b.pushQuad(0, p(x0, HN, z), p(864, HN, z), p(864, HN + 1.5, z), p(x0, HN + 1.5, z), WHITE); for (const x of [x0, 864]) b.pushTri(0, p(x, HN, z), p(x, HN + 1.5, z), p(x, HN, z + 12), WHITE); }
  // Curved timber deck between the west arm and the dome.
  const dk = [[340, 142], [408, 166], [398, 190], [526, 424], [456, 447], [440, 415], [398, 378], [409, 344], [411, 312], [402, 276], [380, 225]].map(p => at(...p)), HD = 4.6;
  slab(b, dk, HD, DECK); walls(dk, (e, i) => { if (i === 2) return; e.quad(b, 0, e.len, -8, .4, -.5, STONE); const n = Math.max(1, Math.round(e.len / 4)); for (let c = 0; c < n; c++) e.quad(b, c * e.len / n, (c + 1) * e.len / n - .2, .4, HD - .7, -.4, (c + i) % 4 ? 0x4c6470 : 0x8f8a78, (c + i) % 4 ? GLASS : GLOW); e.bar(b, 0, e.len, HD - .7, HD + .12, -.4, .1, WHITE); ribbon(b, [e.p(0, HD + 1.1, 0), e.p(e.len, HD + 1.1, 0)], .1, STEEL); for (let s = 0; s < e.len; s += 2) ribbon(d, [e.p(s, HD, 0), e.p(s, HD + 1.1, 0)], .07, STEEL, { across: [e.dx, 0, e.dz] }); });
  for (let k = 0; k < 22; k++) { const e = edge(mid(at(398, 190), at(526, 424), k / 22), mid(at(380, 225), at(456, 447), k / 22)); ribbon(d, [e.p(.5, HD + .03), e.p(e.len - .6, HD + .03)], .07, 0x6a5849, { across: [.7, 0, .7] }); }
  // Entrance: glazed box under the west arm, broad canopy.
  { const e = edge(mid(W0, TIP, .5), mid(W0, TIP, .66), 1), s = e.p(0, 0, 1), sg = 1; void s; prism(b, [[0, .2], [e.len, .2], [e.len, 7], [0, 7]].map(([u, o]) => { const p = e.p(u, 0, o * sg); return [p[0], p[2]]; }), 5, 5.6, WHITE, { bottom: 0xb8bdbc });
    for (const u of [1, e.len / 2, e.len - 1]) { const p = e.p(u, 0, 6.2); tube(b, [[p[0], -4, p[2]], [p[0], 5, p[2]]], .22, STEEL, { sides: 6 }); } for (let c = 0; c < 8; c++) e.quad(b, c * e.len / 8 + .1, (c + 1) * e.len / 8, -1, 5, .9, c % 3 ? 0x54717e : 0x938c78, c % 3 ? GLASS : GLOW); }

  // Planetarium: glass ring, broad eaves, ribbed silver dome, little entry box.
  const [cx, cz, R] = DOME; lathe(b, cx, cz, [[R + .6, -8], [R + .6, -.6]], STONE, { sides: 32 }); lathe(b, cx, cz, [[R - .6, -.6], [R - .6, 4]], 0x4b6470, { sides: 32, bucket: GLASS }); lathe(b, cx, cz, [[R + .6, -.6], [R - .6, -.6]], STONE, { sides: 32 });
  lathe(b, cx, cz, [[R - .6, 4], [R + 1, 4], [R + 1, 4.8], [R - .4, 4.9]], WHITE, { sides: 32 });
  const arc = (t, o = 0) => [(R - .4 + o) * cos(t * PI / 2), 4.9 + (12.6 + o) * sin(t * PI / 2)];
  for (let k = 0; k < 7; k++) lathe(b, cx, cz, [arc(k / 7), arc((k + 1) / 7)], k % 2 ? 0xc3c9ca : 0xcbd0cf, { sides: 28 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI, A = { across: [-sin(a), 0, cos(a)] }; ribbon(b, [[cx + (R - .5) * cos(a), -.6, cz + (R - .5) * sin(a)], [cx + (R - .5) * cos(a), 4, cz + (R - .5) * sin(a)]], .3, WHITE, A); ribbon(d, Array.from({ length: 8 }, (_, k) => { const [r, y] = arc(k / 8, .06); return [cx + r * cos(a), y, cz + r * sin(a)]; }), .12, 0x9aa3a6, A); }
  prism(b, [at(420, 402), at(450, 412), at(440, 436), at(410, 424)], -4, 9.4, WHITE);
  const f1 = r => r.map(p => p.map(v => +v.toFixed(1))), io = (p, k) => { const c = at(660, 400); const l = hypot(p[0] - c[0], p[1] - c[1]); return [p[0] - (p[0] - c[0]) / l * k, p[1] - (p[1] - c[1]) / l * k]; };
  return { L, coll: [{ pts: f1([io(W0, 1), io(TIP, 8), WJ, WI]), h: 21 }, { pts: f1([io(E0, 1), io(TIP, 8), EJ, EI]), h: 21 }, { pts: f1([W0, C0, C1, E0]), h: 14.5 }, { pts: f1([C0, C1, EJ, WJ]), h: 6 }, { pts: f1(NE), h: 15 }, { pts: f1(dk), h: 4.6 },
    { pts: f1(Array.from({ length: 12 }, (_, i) => [cx + (R + .6) * cos(i / 6 * PI), cz + (R + .6) * sin(i / 6 * PI)])), h: 17 }] };
}
