// Suseong Lake, lakeside square: deck over the water, stage, boat pier, music fountain and heron islet.
import { createLeveled, addBox, addStrut, tube, surface, lathe, ribbon } from '../leveled-kit.mjs';
import { edge, walls, slab, grow, loft, GLASS, GLOW } from './facade.mjs';
import { steps, polar, TAU, mix } from './shapes.mjs';

const DY = 1, WL = -.35; // deck level and expected water level
export function suseongLake() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: .02 }, emissive: [.86, .93, 1], seed: 7 }), { b, d } = L;
  const C = { wood: 0xa1805f, wood2: 0x92724f, pile: 0x77716a, stone: 0xb0aba0, rail: 0x6b7378, white: 0xd6d5cf, sail: 0xdbd9d2, water: 0xd2dee2, steel: 0xb5bdc0 };
  const board = (ring, y = DY, t = .35) => { slab(b, ring, y, C.wood); slab(b, ring, y - t, C.pile, { down: true }); walls(ring, e => e.quad(b, 0, e.len, y - t, y, 0, C.wood2)); };
  const pile = (x, z, y = DY - .3) => addStrut(b, [x, -5, z], [x, y, z], .16, C.pile);
  const rail = (pts, y = DY) => { for (let i = 0; i + 1 < pts.length; i++) { const p = pts[i], q = pts[i + 1], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.8)); ribbon(b, [[p[0], y + 1.08, p[1]], [q[0], y + 1.08, q[1]]], .09, C.rail); for (const h of [.35, .6, .84]) ribbon(d, [[p[0], y + h, p[1]], [q[0], y + h, q[1]]], .03, C.rail); for (let k = 0; k <= n; k++) { const [x, z] = mix(p, q, k / n); (k % 3 ? d : b).pushQuad(0, [x - .04, y, z - .04], [x + .04, y, z + .04], [x + .04, y + 1.1, z + .04], [x - .04, y + 1.1, z - .04], C.rail); } } };
  // Shore square: half round stone paving with low seat steps, open to the walk behind.
  const arc = (r, a0, a1, n) => Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + (a1 - a0) * i / n, 0, 4));
  // Main deck: a shallow bow over the water, 62 m wide.
  const bow = Array.from({ length: 17 }, (_, i) => { const x = -31 + 62 * i / 16; return [x, 13 + 9 * Math.cos(x / 31 * Math.PI / 2)]; }), deck = [[31, 0], [-31, 0], ...bow]; board(deck);
  for (let i = 1; i < 22; i++) { const z = i; const w = z <= 13 ? 31 : 31 * Math.acos(Math.min(1, (z - 13) / 9)) / (Math.PI / 2); d.pushQuad(0, [-w, DY + .012, z], [w, DY + .012, z], [w, DY + .012, z + .05], [-w, DY + .012, z + .05], 0x7f6246, [0, 1, 0]); }
  for (let i = 0; i <= 16; i += 2) { const [x, z] = bow[i]; pile(x * .97, z - .7); if (i && i < 16) pile(x * .97, z - 8); }
  slab(b, [[-31, -4], [31, -4], [31, 0], [-31, 0]], DY - .02, C.stone); walls([[-31, -4], [31, -4], [31, 0], [-31, 0]], (e, i) => i !== 2 && e.quad(b, 0, e.len, -3, DY - .02, 0, C.stone));
  // Openings in the rail lead to the stage and the pier.
  rail([[-31, 0], [-31, 13], ...bow.slice(1, 7)]); rail([...bow.slice(10, 14)]); rail([...bow.slice(15), [31, 0]].map((p, i, a) => p));
  // Round floating stage under a tensile roof.
  { const cx = 0, cz = 30, r = 7.4, R = Array.from({ length: 24 }, (_, i) => polar(r, i / 24 * TAU, cx, cz)); board(R, DY + .25, .5); for (let k = 0; k < 6; k++) pile(...polar(r - .8, k / 6 * TAU + .3, cx, cz)); board([[-3.4, 20.5], [3.4, 20.5], [3.4, 24.2], [-3.4, 24.2]], DY + .02);
    const back = Array.from({ length: 13 }, (_, i) => { const a = -.15 + i / 12 * (Math.PI + .3); return polar(r - .3, a, cx, cz); }); rail(back, DY + .25);
    // Shell roof: opens toward the deck, springs from two masts.
    surface(b, (u, v) => { const a = -.25 + u * (Math.PI + .5), rr = 7 * (1 - v * .92), h = 4.6 + 3.4 * v ** .7 + 1.1 * Math.sin(u * Math.PI); return [cx + Math.cos(a) * rr, DY + h - .9 * Math.sin(u * Math.PI * 4) ** 2 * (1 - v), cz - 1.2 + Math.sin(a) * rr]; }, 16, 3, C.sail);
    for (const u of [0, .25, .5, .75, 1]) { const a = -.25 + u * (Math.PI + .5), p = polar(7, a, cx, cz - 1.2); addStrut(b, [p[0], DY, p[1]], [p[0], DY + 4.7 + 1.1 * Math.sin(u * Math.PI), p[1]], .11, C.steel); }
    addStrut(b, [cx, DY + 7.6, cz - 1.2], [cx, DY + 9.6, cz - 1.2], .07, C.steel); for (let k = 0; k < 8; k++) { const p = polar(r + .02, .2 + k / 7 * 2.74, cx, cz); addBox(b, p[0] - .3, p[0] + .3, DY - .02, DY + .1, p[1] - .06, p[1] + .1, 0xcfd9de, GLOW); } }
  // Lamps and benches on the deck, spectator steps at the shore.
  for (const x of [-29, -18, 18, 29]) { tube(b, [[x, DY, 1.2], [x, DY + 4.4, 1.2], [x, DY + 4.8, 2.1]], .06, C.rail, { sides: 5 }); addBox(b, x - .14, x + .14, DY + 4.68, DY + 4.8, 1.9, 2.6, 0xd5dde0, GLOW); }
  for (const x of [-25, -13.5, 13.5, 25]) { addBox(b, x - 1.5, x + 1.5, DY + .38, DY + .48, 6, 6.55, C.wood2); for (const k of [-1.2, 1.2]) addBox(d, x + k - .06, x + k + .06, DY, DY + .38, 6.05, 6.5, C.rail); }
  // Boat pier to the east: ticket house, L-shaped jetty, boats.
  board([[22, 16], [25, 16], [25, 44], [22, 44]], .55, .3); board([[25, 41], [51, 41], [51, 44], [25, 44]], .55, .3); for (const z of [22, 30, 38]) { pile(22.4, z, .3); pile(24.6, z, .3); } for (const x of [29, 36, 43, 50]) { pile(x, 41.4, .3); pile(x, 43.6, .3); }
  rail([[22, 19], [22, 44], [51, 44]], .55); steps(b, edge([25, 14], [22, 14], -1), 0, 3, DY, 3, { o: 2.2, hex: C.wood2, rise: .15, run: .4 });
  { const x0 = 21, x1 = 30, z0 = 6, z1 = 11; walls([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], (e, i) => { e.quad(b, 0, e.len, DY, DY + 3, 0, C.white); e.quad(b, .6, e.len - .6, DY + 1, DY + 2.5, .03, 0x55707f, GLASS); for (let k = 0; k <= 3; k++) e.quad(b, .6 + (e.len - 1.3) * k / 3, .7 + (e.len - 1.3) * k / 3, DY + 1, DY + 2.5, .06, C.rail); if (i % 2 === 0) e.quad(b, .8, e.len - .8, DY + 2.62, DY + 2.84, .05, 0xd5dde0, GLOW); }); const R = [[x0 - .9, z0 - .9], [x1 + .9, z0 - .9], [x1 + .9, z1 + .9], [x0 - .9, z1 + .9]]; slab(b, R, DY + 3.35, 0x7e9097); slab(b, R, DY + 3.05, C.white, { down: true }); walls(R, e => e.quad(b, 0, e.len, DY + 3.05, DY + 3.35, 0, C.white)); }
  // Duck boats: hull, body, neck, head, canopy.
  const duck = (x, z, a, tone) => { const ca = Math.cos(a), sa = Math.sin(a), W = (u, y, v) => [x + u * ca - v * sa, WL + y, z + u * sa + v * ca];
    surface(b, (u, v) => { const t = u * TAU, r = Math.sin(.25 + v * 1.32); return W(1.65 * r * Math.cos(-t) - .1, 1.05 - 1.35 * Math.cos(.25 + v * 1.32) , .92 * r * Math.sin(-t)); }, 10, 3, tone); slab(b, Array.from({ length: 12 }, (_, i) => { const p = W(1.6 * Math.cos(i / 12 * TAU) - .1, 0, .9 * Math.sin(i / 12 * TAU)); return [p[0], p[2]]; }), WL + .72, 0x8d949a);
    tube(b, [W(1.35, .7, 0), W(1.75, 1.3, 0), W(1.7, 1.95, 0), W(1.85, 2.3, 0)], k => .3 - k * .06, tone, { sides: 5 }); const h = W(1.95, 2.42, 0); lathe(b, h[0], h[2], [[.02, h[1] - .32], [.24, h[1] - .2], [.34, h[1]], [.24, h[1] + .22], [.02, h[1] + .33]], tone, { sides: 6 }); addStrut(b, W(2.2, 2.38, 0), W(2.62, 2.3, 0), .1, 0xd08a34); for (const v of [-.28, .28]) addStrut(d, W(2.12, 2.52, v), W(2.2, 2.52, v * 1.1), .045, 0x2d2f31);
    for (const [u, v] of [[-1.1, -.7], [-1.1, .7], [.75, -.7], [.75, .7]]) addStrut(d, W(u, .7, v), W(u, 2.05, v), .035, C.rail); const R = [[-1.45, -.95], [1.05, -.95], [1.05, .95], [-1.45, .95]].map(([u, v]) => { const p = W(u, 0, v); return [p[0], p[2]]; }); slab(b, R, WL + 2.14, tone === C.white ? 0xc9b25e : C.white); slab(b, R, WL + 2.05, C.white, { down: true }); walls(R, e => e.quad(b, 0, e.len, WL + 2.05, WL + 2.14, 0, C.white)); };
  for (let k = 0; k < 6; k++) duck(28.5 + k * 3.9, 38.4, -Math.PI / 2 + (k % 2 ? .06 : -.05), k % 3 === 1 ? 0xd9bc55 : C.white); duck(-22, 62, .5, C.white); duck(34, 72, 2.6, 0xd9bc55);
  // Music fountain, 90 m by 12 m: float frames, nozzles, a low pattern of jets.
  const FZ = 98, FX = -10; for (const z of [-6, 0, 6]) for (let k = 0; k < 9; k++) addBox(b, FX - 45 + k * 10 + .1, FX - 35 + k * 10 - .1, WL - .5, WL + .3, FZ + z - .3, FZ + z + .3, 0x5d666b); for (let k = 0; k <= 9; k++) addBox(b, FX - 45.2 + k * 10, FX - 44.8 + k * 10, WL - .4, WL + .22, FZ - 6, FZ + 6, 0x5d666b);
  // One column of water: thin at the nozzle, breaking into a blunt head. The foot can be lit.
  const jet = (x, z, h, r, zl = 0, n = 5, bk = 0) => { const R = [[0, .4], [.45, .7], [.9, 1.15]], at = (k, a) => { const [t, w] = R[k]; return [x + Math.cos(a) * r * w, WL + .3 + h * t, z + zl * t * t + Math.sin(a) * r * w]; };
    for (let i = 0; i < n; i++) { const a = i / n * TAU, e = (i + 1) / n * TAU; for (const k of [0, 1]) b.pushQuad(k ? 0 : bk, at(k, a), at(k, e), at(k + 1, e), at(k + 1, a), C.water); b.pushTri(0, at(2, a), at(2, e), [x, WL + .3 + h, z + zl], 0xdfe6e8); } };
  // Between shows only low water runs: the tall jets (70 m) would look like posts when they stand still.
  for (let k = 0; k < 19; k++) { const u = k / 18, x = FX - 42 + 84 * u, m = Math.sin(u * Math.PI); jet(x, FZ, 2.2 + 3.2 * m ** 2, .17, 0, 4, k % 2 ? 0 : GLOW); if (k % 2) for (const s of [-1, 1]) jet(x + 1.2, FZ + 6 * s, 1.8 + 1.1 * m, .11, -1.9 * s, 3); }
  for (let k = 0; k < 18; k++) { const x = FX - 42.5 + k * 5; addBox(b, x - .18, x + .18, WL + .3, WL + .5, FZ - .95, FZ - .6, 0xc7d6de, GLOW); addBox(d, x - .1, x + .1, WL + .3, WL + .75, FZ + 5.7, FZ + 5.9, 0x7a8388); }
  // Heron islet: stone edge, grass and a stand of trees (place in the lake estimated).
  { const cx = 92, cz = 92, O = Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU; return [cx + Math.cos(a) * (15 + 1.6 * Math.sin(3 * a)), cz + Math.sin(a) * (10.5 + 1.2 * Math.cos(2 * a))]; }), I = O.map(p => mix(p, [cx, cz], .14)), T = O.map(p => mix(p, [cx, cz], .6)); loft(b, O, -4, O, WL + .45, 0x8a857b); loft(b, O, WL + .45, I, .9, 0x8f9560); loft(b, I, .9, T, 1.8, 0x71894f); slab(b, T, 1.8, 0x71894f);
    const tree = (x, z, h, r, hex) => { tube(b, [[x, 1, z], [x + .2, 1 + h * .55, z + .1]], k => .24 - k * .1, 0x6a5a48, { sides: 5 }); for (const [u, v, w, s] of [[0, 0, .72, 1], [.55, .25, .58, .72], [-.45, .4, .55, .7], [.05, -.55, .6, .68]]) lathe(b, x + u * r, z + v * r, [[.05, 1 + h * w - r * s * .75], [r * s * .8, 1 + h * w - r * s * .4], [r * s, 1 + h * w + r * s * .05], [r * s * .68, 1 + h * w + r * s * .6], [.05, 1 + h * w + r * s * .88]], hex, { sides: 6 }); };
    [[-8, 1, 8, 2.8, 0x5f7a45], [-3, -4, 9.5, 3.2, 0x6b8550], [2.5, 3, 10.5, 3.4, 0x587442], [7, -2.5, 8.5, 3, 0x66814b], [-3.5, 4.5, 7.2, 2.5, 0x708a52], [10, 2.5, 6.8, 2.3, 0x5f7a45]].forEach(([x, z, h, r, c]) => tree(cx + x, cz + z, h, r, c)); }
  const r1 = v => +v.toFixed(1), rg = r => r.map(p => p.map(r1));
  L.coll = [[21, 30, 6, 11, 4.3]];
  L.plat = [{ pts: rg([[31, -4], [-31, -4], ...bow.filter((_, i) => i % 2 === 0)]), h: DY }, { pts: rg(Array.from({ length: 12 }, (_, i) => polar(7.4, i / 12 * TAU, 0, 30))), h: DY + .25 }, { pts: [[-3.4, 20], [3.4, 20], [3.4, 24.5], [-3.4, 24.5]], h: DY + .02 }, { pts: [[22, 14], [25, 14], [25, 44], [22, 44]], h: .55 }, { pts: [[25, 41], [51, 41], [51, 44], [25, 44]], h: .55 }];
  L.site = [[-32, -5], [32, -5], [32, 16], [52, 40], [52, 45], [-32, 45]];
  return L;
}
