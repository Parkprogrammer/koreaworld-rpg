// Seolli skywalk: 79.4 m deck, 36 m back span from the round hilltop court and 43 m free over the slope, with the swing at its tip.
// Published: 79.4 m long, 4.5 m wide, 43 m free, about 36 m over the slope (weekly.khan.co.kr 202304071145001). Plan of the court,
// direction, pylon place, side frames at the tip and the second footbridge follow an aerial view (viewed only). Pylon form, stays and heights over the deck are estimated.
import { createLeveled, addBox, addStrut, tube, lathe, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, lamp } from './kit.mjs';

export const RY = Math.atan2(-.9905, .138), PIER = { x: -37.7, y: -7.5, z: -10.5 }; // the free end points west to the sea; local z runs along the deck, 0 at the pylon
const WHITE = 0xd2d3d0, STEEL = 0xb6bdc1, GREY = 0x858f95, CONC = 0xaaa69c, WOOD = 0xa98360, Y = 14, HW = 2.25, TAU = Math.PI * 2;

export function seolliSkywalk() {
  const R = createLeveled({ seed: 14, emissive: [.78, .9, 1] }), L = placedL(R, { ...PIER, ry: RY }), { b, d } = L;
  // Twin haunched box girders, deepest at the round pier.
  const depth = z => .75 + 2.7 * Math.max(0, 1 - Math.abs(z) / (z > 0 ? 42 : 34)) ** 1.5, zs = Array.from({ length: 27 }, (_, i) => -36 + 79 * i / 26);
  for (let i = 0; i + 1 < zs.length; i++) { const p = zs[i], q = zs[i + 1], y0 = Y - .3, a = Y - .3 - depth(p), c = Y - .3 - depth(q);
    for (const s of [1, -1]) { const X = s * (HW - .15), I = s * (HW - .95);
      const f = (x, k) => { const g = [[x, a, p], [x, c, q], [x, y0, q], [x, y0, p]]; b.pushQuad(0, ...(k < 0 ? g : g.reverse()), k * s > 0 ? WHITE : 0xc2c6c5); };
      f(X, s); f(I, -s); const u = [[X, a, p], [X, c, q], [I, c, q], [I, a, p]]; b.pushQuad(0, ...(s > 0 ? u : u.reverse()), 0xb9bfc0, [0, -1, 0]); }
    addBox(i % 2 ? d : b, -HW + .9, HW - .9, Y - .62, Y - .34, p - .1, p + .1, STEEL, 0, { bottom: true }); 
    if (i % 2 === 0) addStrut(d, [-HW + .95, a + .3, p], [HW - .95, Math.min(y0 - .3, c + .3), q], .06, STEEL); }
  for (const s of [1, -1]) { addBox(b, s * HW - .12, s * HW + .12, Y - .42, Y + .12, -36, 43, WHITE, 0, { bottom: true }); addBox(b, s * (HW + .13) - .015, s * (HW + .13) + .015, Y - .28, Y - .14, -8, 43, 0xcfe6ff, GLOW, { bottom: true }); }
  addBox(b, -HW, HW, Y - .42, Y + .12, 42.8, 43, WHITE, 0, { bottom: true });
  // Floor: timber walk on both sides, laminated glass down the middle beyond the pier.
  addBox(b, -HW + .12, HW - .12, Y - .1, Y, -36, -3.4, WOOD, 0, { bottom: true });
  for (const s of [1, -1]) addBox(b, Math.min(s * 1.45, s * (HW - .12)), Math.max(s * 1.45, s * (HW - .12)), Y - .1, Y, 3.4, 42.8, WOOD, 0, { bottom: true });
  b.pushQuad(GLASS, [-1.45, Y - .02, 42.8], [1.45, Y - .02, 42.8], [1.45, Y - .02, 4.5], [-1.45, Y - .02, 4.5], 0x86b3c0, [0, 1, 0]); 
  for (let k = 0; k <= 20; k++) addBox(b, -1.45, 1.45, Y - .06, Y, 7 + k * 1.79 - .04, 7 + k * 1.79 + .04, STEEL); addBox(b, -.04, .04, Y - .06, Y, 7, 42.8, STEEL);
  for (let k = 0; k < 60; k++) addBox(d, -HW + .12, HW - .12, Y, Y + .005, -35.5 + k * .48, -35.48 + k * .48, 0x7d5f45);
  // Glass parapets with a steel handrail.
  const guard = (p, q, B = b) => { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.9)), at = (t, y) => [p[0] + (q[0] - p[0]) * t, Y + y, p[1] + (q[1] - p[1]) * t]; b.pushQuad(GLASS, at(0, .12), at(1, .12), at(1, 1.25), at(0, 1.25), 0x9cc0ca); addStrut(b, at(0, 1.32), at(1, 1.32), .05, STEEL); for (let k = 0; k <= n; k++) addStrut(k % 4 ? d : B, at(k / n, 0), at(k / n, 1.32), .04, STEEL); };
  for (const s of [1, -1]) { guard([s * HW, 4.1], [s * HW, 43]); guard([s * HW, -4.1], [s * HW, -25]); }
  guard([-HW, 42.95], [-.9, 42.95]); guard([.9, 42.95], [HW, 42.95]);
  // Round pier: lift core, fins, and the round viewing platform with a disc roof.
  lathe(b, 0, 0, [[4.4, -12], [4.4, .3], [3.3, .5], [3.3, Y - 3.2], [4.2, Y - 1.2], [4.75, Y - .5], [4.85, Y - .45], [4.85, Y]], CONC, { sides: 32 });
  slab(b, Array.from({ length: 32 }, (_, i) => [Math.cos(i / 32 * TAU) * 4.85, Math.sin(i / 32 * TAU) * 4.85]), Y + .01, WOOD);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, c = Math.cos(a), s = Math.sin(a); addStrut(b, [c * 3.75, .4, s * 3.75], [c * 3.75, Y - 3, s * 3.75], .11, WHITE); addStrut(d, [c * 3.75, Y - 3, s * 3.75], [c * 4.6, Y - .75, s * 4.6], .09, WHITE); }
  for (const y of [3.2, 6.4, 9.4]) tube(b, Array.from({ length: 28 }, (_, i) => [Math.cos(i / 28 * TAU) * 3.75, y, Math.sin(i / 28 * TAU) * 3.75]), .08, STEEL, { sides: 4, closed: true });
  { const n = 20, on = i => { const a = (i + .5) / n * TAU, x = Math.cos(a) * 4.7; return Math.abs(x) < HW + .1; }; for (let i = 0; i < n; i++) if (!on(i)) guard([Math.cos(i / n * TAU) * 4.7, Math.sin(i / n * TAU) * 4.7], [Math.cos((i + 1) / n * TAU) * 4.7, Math.sin((i + 1) / n * TAU) * 4.7], d); }
  // Pylon: two steel legs beside the deck, joined at the top, and stays to the tip, its side frames and the court.
  const TOP = Y + 16.5;
  for (const s of [1, -1]) { const X = s * 5.6; tube(b, [[X * 1.1, -12, -1.2], [X, Y - .4, -.4], [s * .75, TOP, .8]], t => .62 - .22 * t, WHITE, { sides: 8 });
    addStrut(b, [s * HW, Y - .8, -.4], [X, Y - .8, -.4], .28, WHITE); addBox(b, X * 1.1 - 1, X * 1.1 + 1, -12.4, -3.6, -2.2, -.2, CONC); }
  for (const t of [.42, .72]) { const w = 5.6 + (.75 - 5.6) * t, y = Y - .4 + (16.9) * t; addStrut(b, [-w, y, -.4 + 1.2 * t], [w, y, -.4 + 1.2 * t], .2, WHITE); }
  addBox(b, -1.05, 1.05, TOP - 1.6, TOP + .5, .1, 1.5, 0xb4553c, 0, { bottom: true }); addBox(b, -.12, .12, TOP + .5, TOP + .8, .7, .95, 0xff8a6a, GLOW);
  const stay = (p, q, B = b) => { const n = 1; for (const a of [[0, 1, 0], [1, 0, 0]]) B.pushQuad(0, ...[[p, -1], [q, -1], [q, 1], [p, 1]].map(([v, k]) => v.map((c, m) => c + a[m] * .045 * k)), STEEL, a[0] ? [0, 1, 0] : [1, 0, 0]); };
  for (const s of [1, -1]) { for (const [k, z] of [14, 23, 32, 40].entries()) stay([s * .7, TOP - .3 - k * .35, .9], [s * HW, Y + .1, z]); for (const [k, z] of [-13, -23, -34].entries()) stay([s * .7, TOP - .3 - k * .4, .6], [s * HW, Y + .1, z]); }
  // Side frames at the tip: slender triangles with nested ribs, hung from the pylon.
  for (const s of [1, -1]) { const A = [s * HW, Y - .25, 25.5], T = [s * 15.2, Y - .1, 31], C = [s * HW, Y - .25, 39.5], m = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t), g = [HW * s + s * 4.2, Y - .2, 32];
    for (let k = 0; k < 3; k++) { const f = k * .24, P = [A, T, C].map(p => m(p, g, f)); tube(k ? d : b, [P[0], P[1], P[2]], k ? .07 : .15, WHITE, { sides: k ? 4 : 6 }); if (k === 1) tube(b, [P[0], P[1], P[2]], .1, WHITE, { sides: 4 }); }
    const P = [A, T, C].map(p => m(p, g, .24)); b.pushTri(GLASS, P[0], P[1], P[2], 0xa9c6cf, [0, 1, 0]);
    for (const t of [.2, .4, .6, .8]) tube(d, [m(A, T, t), m(C, T, t)], .05, STEEL, { sides: 4 });
    for (const [k, t] of [1, .72, .44].entries()) stay([s * .6, TOP - .9 - k * .3, 1], m(k % 2 ? C : A, T, t)); }
  // Swing at the tip: a leaning portal reaches past the end, a seat on two garlanded ropes.
  const top = [Y + 6.4, 45.6];
  for (const s of [1, -1]) { tube(b, [[s * 2.0, Y - .3, 41], [s * 1.95, Y + 3.4, 42.9], [s * 1.75, top[0] - .35, 45.1], [s * 1.3, top[0], top[1]]], .17, WHITE, { sides: 8 }); addStrut(b, [s * 2.05, Y, 37.6], [s * 1.95, Y + 3.4, 42.9], .1, WHITE); }
  tube(b, [[-1.3, top[0], top[1]], [0, top[0] + .12, top[1]], [1.3, top[0], top[1]]], .17, WHITE, { sides: 8 });
  for (const s of [1, -1]) { const p = [s * .55, top[0], top[1]], q = [s * .45, Y + .75, 45.0], n = 9; tube(b, [p, q], .025, 0x8a7a5a, { sides: 4 }); for (let k = 1; k < n; k++) { const t = k / n, c = p.map((v, m) => v + (q[m] - v) * t); lathe(d, c[0], c[2], [[0, c[1] - .13], [.14, c[1]], [0, c[1] + .13]], [0x5f8a58, 0xc98a94, 0xd8cfae][k % 3], { sides: 5 }); } }
  addBox(b, -.6, .6, Y + .66, Y + .75, 44.75, 45.25, 0x9b7650, 0, { bottom: true }); for (const s of [1, -1]) addStrut(b, [s * .55, Y + .75, 45.22], [s * .55, Y + 1.35, 45.4], .03, 0x9b7650); addBox(b, -.6, .6, Y + 1.2, Y + 1.5, 45.34, 45.4, 0x9b7650);
  // Round hilltop court, level with the deck, with a crescent cafe house on its east side.
  const cx = 15, cz = -16, G = 6.5, r = 17, B = R.b, D = R.d, P = (a, q, y) => [cx + Math.cos(a) * q, y, cz + Math.sin(a) * q];
  lathe(B, cx, cz, [[r + .35, -9], [r, G - .5]], 0xa79f90, { sides: 40 }); lathe(B, cx, cz, [[r, G - .5], [r + .25, G - .45], [r + .25, G + .05], [0, G + .05]], 0xbab5a9, { sides: 40 });
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; D.pushQuad(0, P(a - .002, r + .33, G - 5), P(a + .002, r + .33, G - 5), P(a + .002, r + .1, G - .6), P(a - .002, r + .1, G - .6), 0x857d70); }
  for (const y of [1, 3, 5]) lathe(D, cx, cz, [[r + .36 - (y + 9) * .023, y], [r + .36 - (y + 9) * .023, y + .06]], 0x857d70, { sides: 40 });
  for (const q of [9.4, 12.6, 15.6]) lathe(D, cx, cz, [[q + .06, G + .07], [q, G + .07]], 0x8f897d, { sides: 40 });
  // Planted ring garden on the sea side.
  lathe(B, 4.8, -17, [[6.2, G + .05], [6.2, G + .5], [5.8, G + .5], [5.8, G + .32], [2.6, G + .36]], 0xc4bfb3, { sides: 28 }); lathe(B, 4.8, -17, [[5.8, G + .36], [2.7, G + .44], [2.6, G + .2]], 0x86845a, { sides: 24 }); lathe(B, 4.8, -17, [[1.5, G + .06], [1.4, G + .5], [0, G + .7]], 0x7c7d52, { sides: 14 });
  for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + .2; lathe(D, 4.8 + Math.cos(a) * 4.2, -17 + Math.sin(a) * 4.2, [[.1, G + .3], [.62, G + .6], [.5, G + 1], [0, G + 1.25]], k % 2 ? 0x6e7650 : 0x7e8259, { sides: 7 }); }
  // Cafe: glass front toward the sea along the inner arc, solid outer wall, thin roof.
  const a0 = -1.05, a1 = 1.75, ri = 10.4, ro = 16.4, N = 18, H = G + 4.1, at = i => a0 + (a1 - a0) * i / N;
  for (let i = 0; i < N; i++) { const p = at(i), q = at(i + 1), n = [-Math.cos((p + q) / 2), 0, -Math.sin((p + q) / 2)], lit = i % 4 === 1;
    B.pushQuad(lit ? GLOW : GLASS, P(p, ri, G + .1), P(q, ri, G + .1), P(q, ri, H - .5), P(p, ri, H - .5), lit ? 0xe6d9bd : 0x4d6974, n); B.pushQuad(0, P(p, ri, H - .5), P(q, ri, H - .5), P(q, ri, H), P(p, ri, H), WHITE, n);
    B.pushQuad(0, P(p, ro, G), P(q, ro, G), P(q, ro, H), P(p, ro, H), 0xc3beb2, n.map(v => -v)); if (i % 3 === 1) B.pushQuad(GLASS, P(p, ro + .04, G + 1.2), P(q, ro + .04, G + 1.2), P(q, ro + .04, G + 2.9), P(p, ro + .04, G + 2.9), 0x4d6974, n.map(v => -v));
    addStrut(i % 2 ? D : B, P(p, ri - .06, G + .05), P(p, ri - .06, H - .4), .07, STEEL); D.pushQuad(0, P(p, ri - .05, G + 2.5), P(q, ri - .05, G + 2.5), P(q, ri - .05, G + 2.58), P(p, ri - .05, G + 2.58), STEEL, n);
    B.pushQuad(0, P(p, ri - 1.3, H + .35), P(q, ri - 1.3, H + .35), P(q, ro + .3, H + .35), P(p, ro + .3, H + .35), 0xcfcbc1, [0, 1, 0]); B.pushQuad(0, P(p, ri - 1.3, H), P(q, ri - 1.3, H), P(q, ro + .3, H), P(p, ro + .3, H), 0xb9b4a8, [0, -1, 0]);
    B.pushQuad(0, P(p, ri - 1.3, H), P(q, ri - 1.3, H), P(q, ri - 1.3, H + .35), P(p, ri - 1.3, H + .35), WHITE, n); B.pushQuad(0, P(p, ro + .3, H), P(q, ro + .3, H), P(q, ro + .3, H + .35), P(p, ro + .3, H + .35), WHITE, n.map(v => -v)); }
  for (const [a, s] of [[a0, -1], [a1, 1]]) { const n = [-Math.sin(a) * s, 0, Math.cos(a) * s]; B.pushQuad(0, P(a, ri, G), P(a, ro, G), P(a, ro, H), P(a, ri, H), 0xc3beb2, n); B.pushQuad(0, P(a, ri - 1.3, H), P(a, ro + .3, H), P(a, ro + .3, H + .35), P(a, ri - 1.3, H + .35), WHITE, n); }
  // Railing round the open part of the court; gaps at the two bridges.
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU, c = a + TAU / 40, m = (a + c) / 2, x = Math.cos(m) * r, z = Math.sin(m) * r, sa = Math.atan2(z, x); if (sa > a0 - .05 && sa < a1 + .05 || Math.abs(z - .7) < 2.4 && x < 0 || Math.abs(sa + 2.13) < .16) continue;
    B.pushQuad(GLASS, P(a, r - .1, G + .1), P(c, r - .1, G + .1), P(c, r - .1, G + 1.15), P(a, r - .1, G + 1.15), 0x9cc0ca); addStrut(B, P(a, r - .1, G + 1.2), P(c, r - .1, G + 1.2), .045, STEEL); addStrut(D, P(a, r - .1, G), P(a, r - .1, G + 1.2), .04, STEEL); }
  // Second footbridge to the lift tower at the car park.
  const p0 = [5.6, -30.6], p1 = [-12, -55.5], l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), F = placedL(R, { x: p0[0], z: p0[1], y: G, ry: Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) });
  addBox(F.b, -1.9, 1.9, -.75, -.05, 0, l, WHITE, 0, { bottom: true }); addBox(F.b, -1.6, 1.6, -.05, .03, 0, l, 0xa39e93);
  for (const s of [1, -1]) { F.b.pushQuad(GLASS, [s * 1.75, .05, 0], [s * 1.75, .05, l], [s * 1.75, 1.15, l], [s * 1.75, 1.15, 0], 0x9cc0ca); addStrut(F.b, [s * 1.75, 1.2, 0], [s * 1.75, 1.2, l], .05, STEEL); for (let k = 0; k <= 16; k++) addStrut(k % 4 ? F.d : F.b, [s * 1.75, 0, l * k / 16], [s * 1.75, 1.2, l * k / 16], .04, STEEL); }
  tube(F.b, [[0, -13, l * .52], [0, -.7, l * .52]], .55, CONC, { sides: 10 });
  const E = placedL(R, { x: -14.5, z: -58.9, y: G, ry: Math.atan2(p1[0] - p0[0], p1[1] - p0[1]) });
  addBox(E.b, -2.6, 2.6, -14, 4.2, -2.4, 2.6, 0x45606b, GLASS); addBox(E.b, -2.9, 2.9, 4.2, 4.6, -2.7, 2.9, WHITE, 0, { bottom: true }); for (const [x, z] of [[-2.6, -2.4], [2.6, -2.4], [-2.6, 2.6], [2.6, 2.6]]) addBox(E.b, x - .16, x + .16, -14, 4.2, z - .16, z + .16, WHITE);
  for (let y = -12; y < 4; y += 1.9) for (const s of [1, -1]) { addBox(E.d, s * 2.62 - .03, s * 2.62 + .03, y, y + .1, -2.4, 2.6, STEEL); addBox(E.d, -2.6, 2.6, y, y + .1, (s > 0 ? 2.62 : -2.42) - .03, (s > 0 ? 2.62 : -2.42) + .03, STEEL); }
  lamp(E, 0, 3.9, -2.7, 1.6, .1, .3); addBox(E.b, 2.6, 7.6, -7.5, -7.2, -2, 2.2, WHITE, 0, { bottom: true }); for (const z of [-1.7, 1.9]) addBox(E.b, 7.2, 7.4, -13, -7.5, z - .1, z + .1, STEEL);
  return R;
}
