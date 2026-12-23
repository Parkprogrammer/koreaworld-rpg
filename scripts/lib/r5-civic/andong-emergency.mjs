// Regional emergency medical centre in Susang-dong, Andong: the hospital tower that holds it. Published
// (https://wiki.onul.works, article on the hospital, itself marked as unchecked): two basement and fourteen
// floors, emergency rooms on the first floor, helicopter pad on top, in use since 2007.
// Plan 72.6 by 75 m, angle, about 54 m of height and the 4 m canopy at the south-east corner: OpenStreetMap /
// open building data (ODbL). Estimated: podium of four floors, two ward blocks with a link between, windows,
// colours, entrances and size of the pad. No operator name is shown.
// Local x along the road front, z toward the road in the north-east; turned by RY into world axes.
import { createLeveled, addBox, addPolyFrustum, lathe, ribbon, slab } from '../leveled-kit.mjs';
import { faces, rect, tone, rows, curtain, parapet, solid, plant, units, doors, letters, joints, rail, apron, turn, fin, GLASS, GLOW } from './kit.mjs';

export const RY = 2.1969;
export const POLY = [[-38.5, -37.3], [38.5, -37.3], [38.5, 37.3], [4.2, 37.3], [4.2, 43.6], [-15, 43.6], [-15, 37.3], [-20, 37.3], [-20, 47], [-38.5, 47]];
export const COLL = [[-28.5, 37.5, -36.3, 36.3, 19.6], [-37.5, -28.5, -36.3, 27, 19.6], [-31, 35, 10, 29, 54], [-31, 35, -30, -11, 54], [-8, 12, -11, 10, 54]];
/** Ward storeys: continuous window bands, upright piers, mullions running behind the bands. */
function strips({ b, d }, e, s0, s1, ys, { piers, wall, band, glass = 0x52666f, frame = 0xb4babb, depth = .22, sill = 1, head = .8, lit = [], step = 1.6, pw = .5 }) {
  let y = ys[0]; const n = Math.round((s1 - s0) / step), w = (s1 - s0) / n;
  for (let r = 0; r + 1 < ys.length; r++) { const a = ys[r] + sill, t = ys[r + 1] - head; e.quad(b, s0, s1, y, a, 0, band); y = t; e.quad(b, s0, s1, a, t, -depth, glass, GLASS); b.pushQuad(0, e.p(s0, a, 0), e.p(s0, a, -depth), e.p(s1, a, -depth), e.p(s1, a, 0), frame, [0, 1, 0]);
    for (const [c, q, m] of lit) if (q === r && c + m <= n) e.quad(b, s0 + c * w + .06, s0 + (c + m) * w - .06, a + .06, t - .06, -depth + .02, 0x9c977f, GLOW); }
  e.quad(b, s0, s1, y, ys.at(-1), 0, band);
  for (let i = 0; i <= piers; i++) { const m = s0 + pw / 2 + (s1 - s0 - pw) * i / piers; e.quad(b, m - pw / 2, m + pw / 2, ys[0], ys.at(-1), .03, wall); }
  for (let i = 1; i < n; i++) e.quad(d, s0 + i * w - .035, s0 + i * w + .035, ys[0] + sill, ys.at(-1) - head, -depth + .04, frame);
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .6, metal: .05 }, emissive: [1, .9, .74], seed: 14 }), { b, d } = L;
  const WH = 0xd3cfc5, BG = 0xb7a48f, ST = 0x958d82, FR = 0xb4babb, GN = 0x4d7468, RD = 0xa63a32, J = 0xa9a498;
  const PY = [.2, 5.2, 9.7, 14.2, 18.7], TY = Array.from({ length: 11 }, (_, i) => 18.7 + i * 3.53);
  // Podium: stone ground floor, pale upper floors; its left front corner is cut back for the ambulance bay.
  const P = faces(-37.5, 37.5, -36.3, 36.3), N = faces(-37.5, -28.5, 20, 27), lo = { wall: ST, band: tone(ST, .96), sill: .9, head: 1, frame: FR, depth: .3 }, up = { wall: WH, sill: 1, head: .95, frame: FR, depth: .25, transom: 0 };
  // The ground rises toward the north corner: no ground floor windows where `skip` says so.
  const wall = (e, s0, s1, n, skip, lit) => { rows(L, e, s0, s1, [PY[0], PY[1]], { ...lo, cols: n, pier: 1.6, end: 1, skip }); joints(d, e, s0, s1, [2.1, 3.6], [], 0x7d756b); rows(L, e, s0, s1, PY.slice(1), { ...up, cols: n, pier: 1.3, end: 1, lit }); e.quad(b, s0, s1, -4, .22, .06, 0x77726a); fin(b, e, s0, s1, 4.95, 5.3, 0, .15, WH); joints(d, e, s0, s1, [9.7, 14.2], [], J); };
  wall(P.f, 9, 22, 3, null, (c, r) => (c + r * 2) % 6 === 1); wall(P.f, 42, 75, 9, () => true, (c, r) => (c + r) % 5 === 2); wall(P.k, 0, 75, 17, null, (c, r) => (c * 3 + r * 5) % 19 === 1); wall(P.l, 0, 63.3, 14, null, (c, r) => (c * 3 + r * 5) % 17 === 1); wall(P.r, 0, 72.6, 16, c => c < 7, (c, r) => (c * 3 + r * 5) % 17 === 1);
  // Ambulance corner: walls of the notch, wide doors, canopy with the lit centre name.
  const V = faces(-28.5, 0, 27, 36.3); rows(L, N.f, 0, 9, PY.slice(1), { ...up, cols: 2, pier: 1.3, end: 1, lit: () => true }); rows(L, V.l, 0, 9.3, PY.slice(1), { ...up, cols: 2, pier: 1.3, end: 1, lit: (c, r) => r < 2 });
  for (const [e, w] of [[N.f, 9], [V.l, 9.3]]) { curtain(L, e, .6, w - .6, .2, 4.2, { cols: 5, levels: [2.8], glass: 0x5f737c, depth: .25, lit: (c, r) => r === 0 && c !== 2 }); doors(L, e, w / 2, .2, { w: 2.6, h: 2.5, o: -.18 }); e.quad(b, 0, .6, -4, 5.2, 0, WH); e.quad(b, w - .6, w, -4, 5.2, 0, WH); e.quad(b, .6, w - .6, 4.2, 5.2, 0, WH); e.quad(b, .6, w - .6, -4, .2, 0, 0x77726a); }
  addBox(b, -38, -20.4, 4.25, 5.6, 27, 40.6, WH, 0, { bottom: true }); const K = faces(-38, -20.4, 27, 40.6); K.f.quad(b, 0, 17.6, 4.25, 5.6, .02, RD); K.l.quad(b, 0, 13.6, 4.25, 5.6, .02, RD); K.r.quad(b, 0, 4.3, 4.25, 5.6, .02, RD);
  letters(b, K.f, '권역응급의료센터', 3.6, 4.44, .98, .05, 0xefe9dc, { weight: .12, gap: 1.2, bucket: GLOW }); for (const e of [K.f, K.l]) { const s = e === K.f ? 1.9 : 6.8; e.quad(b, s - .16, s + .16, 4.45, 5.4, .05, 0xefe9dc, GLOW); e.quad(b, s - .48, s + .48, 4.77, 5.09, .06, 0xefe9dc, GLOW); }
  for (const [x, z] of [[-37.4, 40], [-29, 40], [-21, 40], [-37.4, 33.5]]) addBox(b, x - .25, x + .25, -.5, 4.25, z - .25, z + .25, 0xc9c6bd); apron(b, -38, -20.4, 27, 40.6, .1, 0x96938b, -4); for (const x of [-34, -29.6, -25.2]) for (const z of [30, 34, 38]) if (x < -28.6 || z > 36.5) d.pushQuad(GLOW, [x - .5, 4.24, z - .3], [x + .5, 4.24, z - .3], [x + .5, 4.24, z + .3], [x - .5, 4.24, z + .3], 0xefe9dc, [0, -1, 0]);
  for (const z of [30.5, 35]) b.pushQuad(0, [-37.4, .115, z], [-29.4, .115, z], [-29.4, .115, z + .14], [-37.4, .115, z + .14], RD, [0, 1, 0]);
  // Main entrance: two storey glass hall, round-ended canopy on posts.
  P.f.quad(b, 22, 42, -4, .2, .02, 0x77726a); P.f.quad(b, 22, 23, .2, 18.7, 0, BG); P.f.quad(b, 41, 42, .2, 18.7, 0, BG); P.f.quad(b, 23, 41, 9.9, 18.7, 0, BG); joints(d, P.f, 22, 42, [2.6, 5.2, 7.6, 9.9, 12.1, 14.3, 16.5], [], 0x93816e);
  curtain(L, P.f, 23, 41, .2, 9.9, { cols: 10, levels: [2.9, 7.5], slabs: [5.2], glass: 0x5b7683, depth: .4, lit: (c, r) => (r === 0 && c !== 4 && c !== 5) || (r === 2 && c > 5) }); for (const s of [30.2, 33.8]) doors(L, P.f, s, .2, { w: 2, h: 2.4, o: -.32 });
  P.f.bar(b, 25.6, 38.4, 11.4, 16.9, 0, .35, 0x30383c); addBox(b, -14.4, 3.4, 4.6, 5.15, 36.3, 43, 0xd8d5cc, 0, { bottom: true }); addBox(d, -14.45, 3.45, 4.5, 4.62, 42.85, 43.05, GN); for (const x of [-13.4, -8.1, -2.9, 2.4]) lathe(b, x, 42, [[.26, -.4], [.26, 4.6]], 0xc3c4bf, { sides: 8 }); apron(b, -14.6, 3.6, 36.3, 43.2, .15);
  // Drive up to the ambulance bay, falling with the ground.
  b.pushQuad(0, [-38, .1, 40.6], [-20.4, .1, 40.6], [-20.4, -.75, 46.6], [-38, -1.35, 46.6], 0x8f8c85, [0, 1, .15]); for (const [x, y, k] of [[-38, -1.35, -1], [-20.4, -.75, 1]]) b.pushQuad(0, [x, -4, 40.6], [x, .1, 40.6], [x, y, 46.6], [x, -4, 46.6], 0x7f7c75, [k, 0, 0]); b.pushQuad(0, [-38, -4, 46.6], [-20.4, -4, 46.6], [-20.4, -.75, 46.6], [-38, -1.35, 46.6], 0x7f7c75, [0, 0, 1]);
  // Podium roof, then the two ward blocks and the link that carries the lifts.
  const RP = [[-37.5, -36.3], [37.5, -36.3], [37.5, 36.3], [-28.5, 36.3], [-28.5, 27], [-37.5, 27]]; parapet(b, RP, 18.7, 1, WH, 0x858a80);
  const A = faces(-31, 35, 10, 29), B = faces(-31, 35, -30, -11), C = faces(-8, 12, -11, 10), glow = k => Array.from({ length: 13 }, (_, i) => [(i * 11 + k * 7) % 37, (i * 3 + k) % 10, 1 + (i + k) % 2]);
  const s = { wall: BG, band: WH, frame: FR }, T = 54;
  strips(L, A.f, 0, 25, TY, { ...s, piers: 4, lit: glow(1) }); strips(L, A.f, 37, 66, TY, { ...s, piers: 5, lit: glow(2) }); A.f.quad(b, 25, 26.2, 18.7, T + 1.4, .3, BG); A.f.quad(b, 35.8, 37, 18.7, T + 1.4, .3, BG); for (const [p, k] of [[25, -1], [26.2, 1], [35.8, -1], [37, 1]]) b.pushQuad(0, A.f.p(p, 18.7, -.1), A.f.p(p, T + 1.4, -.1), A.f.p(p, T + 1.4, .3), A.f.p(p, 18.7, .3), tone(BG, .9), [k, 0, 0]);
  curtain(L, A.f, 26.2, 35.8, 18.7, 53, { cols: 6, levels: TY.slice(1, 10).map(y => y + .9), slabs: TY.slice(1, 10), glass: 0x587784, depth: 0, lit: (c, r) => (c * 3 + r * 5) % 13 === 1 }); A.f.quad(b, 26.2, 35.8, 53, T + 1.4, .1, BG); A.f.quad(b, 30.5, 31.5, 53.4, 55.2, .13, GN); A.f.quad(b, 30.1, 31.9, 53.9, 54.7, .14, GN);
  strips(L, B.k, 0, 66, TY, { ...s, piers: 11, lit: glow(3) }); strips(L, A.k, 0, 23, TY, { ...s, piers: 4, step: 3.2, lit: [] }); strips(L, A.k, 43, 66, TY, { ...s, piers: 4, step: 3.2 }); strips(L, B.f, 0, 23, TY, { ...s, piers: 4, step: 3.2 }); strips(L, B.f, 43, 66, TY, { ...s, piers: 4, step: 3.2 });
  for (const e of [A.l, A.r, B.l, B.r]) { e.quad(b, 0, 7, 18.7, T, 0, BG); e.quad(b, 12, 19, 18.7, T, 0, BG); strips(L, e, 7, 12, TY, { ...s, piers: 1, pw: .2, lit: [[1, 3, 1], [0, 7, 2]] }); joints(d, e, .1, 6.9, TY.slice(1, 10), [3.5], 0x988470); joints(d, e, 12.1, 18.9, TY.slice(1, 10), [15.5], 0x988470); }
  for (const e of [C.l, C.r]) strips(L, e, 0, 21, TY, { ...s, piers: 3, step: 3, lit: [[2, 2, 1], [4, 6, 1]] });
  const RT = [[-31, 10], [-8, 10], [-8, -11], [-31, -11], [-31, -30], [35, -30], [35, -11], [12, -11], [12, 10], [35, 10], [35, 29], [-31, 29]]; parapet(b, RT, T, 1.2, WH, 0x8b8e88);
  // Lift and machine rooms, and the raised helicopter pad with its net and ramp.
  solid(b, -6, 10, -9, 8, T, T + 5.4, WH); solid(b, -24, -14, -26, -16, T, T + 3.4, tone(WH, .96)); plant(L, 22, -21, T, 9, 5, 2.6); plant(L, 8, -22, T, 6, 4, 2.4); plant(L, -22, 19, T, 7, 4, 2.4); for (const [x, z] of [[27, -2], [27, 3], [-27, -4], [-27, 3], [-19, 0], [30, 33], [22, 33]]) plant(L, x, z, 18.7, 3, 2.4, 1.8); units(d, [[-12, 33], [-13.6, 33], [-15.2, 33], [-16.8, 33], [32, -33], [30.4, -33]], 18.7);
  const hx = 20.5, hz = 19.5, hy = T + 3.2, R = 11.2; lathe(b, hx, hz, [[R - .6, hy - .7], [R, hy - .5], [R, hy]], 0x9da19f, { sides: 24, hard: false }); const ring = (r, n = 24) => Array.from({ length: n }, (_, i) => [hx + Math.cos(i / n * Math.PI * 2) * r, hz + Math.sin(i / n * Math.PI * 2) * r]); slab(b, ring(R), hy, 0x4f6a60); slab(b, ring(R - .6), hy - .7, 0x70746f, { down: true });
  const o = ring(8), q = ring(7.5); for (let i = 0; i < 24; i++) { const j = (i + 1) % 24, U = p => [p[0], hy + .04, p[1]]; b.pushQuad(0, U(o[i]), U(o[j]), U(q[j]), U(q[i]), 0xd8d6cc, [0, 1, 0]); }
  for (const [x0, x1, z0, z1] of [[-2.6, -1.7, -3.4, 3.4], [1.7, 2.6, -3.4, 3.4], [-1.7, 1.7, -.45, .45]]) b.pushQuad(0, [hx + x0, hy + .05, hz + z0], [hx + x1, hy + .05, hz + z0], [hx + x1, hy + .05, hz + z1], [hx + x0, hy + .05, hz + z1], 0xd8d6cc, [0, 1, 0]);
  const net = ring(R + 1.3); for (let i = 0; i < 24; i++) { const j = (i + 1) % 24, r = ring(R); b.pushQuad(0, [r[i][0], hy - .15, r[i][1]], [r[j][0], hy - .15, r[j][1]], [net[j][0], hy + .1, net[j][1]], [net[i][0], hy + .1, net[i][1]], 0x8f9492, [0, 1, 0]); if (i % 3 === 0) addBox(b, r[i][0] * .97 + hx * .03 - .12, r[i][0] * .97 + hx * .03 + .12, hy, hy + .22, r[i][1] * .97 + hz * .03 - .12, r[i][1] * .97 + hz * .03 + .12, 0xefe9dc, GLOW); }
  for (const [x, z] of [[-6, -5.5], [0, -5.5], [6, -5.5], [-6, 5.5], [0, 5.5], [6, 5.5]]) addBox(b, hx + x - .25, hx + x + .25, T, hy - .7, hz + z - .25, hz + z + .25, 0x83888a, 0, { top: false }); addBox(b, 9.4, 11.4, hy - .35, hy - .1, 5, 13, 0x9da19f, 0, { bottom: true }); addBox(b, 10.4, 13.6, hy - .35, hy - .1, 11.4, 13.4, 0x9da19f, 0, { bottom: true }); addBox(b, 10.2, 10.6, T, hy - .3, 9, 9.4, 0x83888a); rail(d, [[9.4, 5.2], [9.4, 13]], hy - .1);
  for (const a of [[1, 0, 0], [0, 0, 1]]) ribbon(b, [[-3, T + 5.4, -6], [-3, T + 11, -6]], .18, 0xa5aaab, { across: a });
  for (const [p, t] of [[A.f, 66], [B.k, 66]]) p.bar(b, 0, t, T - .1, T + .3, 0, .3, WH);
  addPolyFrustum(d, { cx: 6, cz: 39.6, y0: -.4, y1: 2.6, r0: .5, r1: .5, sides: 4, hex: GN });
  return turn(L, RY);
}
