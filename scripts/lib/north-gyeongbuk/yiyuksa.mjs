// Yi Yuksa Literature Museum, Woncheon-ri, Dosan-myeon, Andong. Plan, angle and position: OpenStreetMap
// (ODbL). Published (dh.aks.ac.kr Edu wiki, Yi Yuksa Literature Museum): opened July 2004, two exhibition
// floors, a viewing deck on the upper one, and outdoors the statue of the poet, the Jeoljeong poem stone
// and the rebuilt house Yugudang. Estimated: heights, wall and roof materials, openings, the deck's
// outline, places and shapes of the statue, the stone and the house.
import { createLeveled, addBox, addPolyFrustum, slab, walls, lathe } from '../leveled-kit.mjs';
import { C, place, giwaRoof, body, steps, terrace, tone } from './hanok.mjs';
import { face, edge, GLASS, ribbon } from './facade.mjs';

const G = [[-6.9, 11.2], [-10.7, -.2], [-9.2, -.8], [-10.9, -7.2], [-4.1, -9.4], [-3.1, -6.8], [-.7, -7.3], [1.2, -1.8], [17.3, 5.7], [15.1, 11.6], [17.4, 18], [8.2, 21.2], [7.2, 18]];
const U = [...G.slice(0, 8), [12.5, 3.47], [6, 17.42]];
const STONE = 0xb7b0a2, ZINC = 0x7b7f80, WOOD = 0x9a7350, F1 = 4.5, F2 = 8.9;
/** Ring moved outward by o along its corner bisectors. */
export function grow(ring, o) {
  const n = ring.length, a = ring.reduce((s, [x, z], i) => { const [u, v] = ring[(i + 1) % n]; return s + x * v - u * z; }, 0) > 0 ? 1 : -1;
  return ring.map((p, i) => { const q = ring[(i + n - 1) % n], r = ring[(i + 1) % n], N = (s, t) => { const l = Math.hypot(t[0] - s[0], t[1] - s[1]); return [(t[1] - s[1]) / l * a, -(t[0] - s[0]) / l * a]; }, m = N(q, p), k = N(p, r), c = 1 + m[0] * k[0] + m[1] * k[1]; return [p[0] + (m[0] + k[0]) / c * o, p[1] + (m[1] + k[1]) / c * o]; });
}
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: .02 }, emissive: [.95, .74, .45], seed: 4 }), { b, d } = L;
  // Lower storey: stone panels over a tall base that shows on the falling side.
  walls(G, (e, i) => {
    const o = { 0: [{ s0: 2.2, s1: 7.4, y0: .12, y1: 3.4, n: 4, lit: [1, 2], door: true }, { s0: 8.9, s1: 10.6, y0: 1.2, y1: 3.4, n: 1 }], 3: [{ s0: 2.4, s1: 4.7, y0: 1.6, y1: 3.4, n: 2 }],
      7: [{ s0: 2, s1: 8.6, y0: .9, y1: 3.4, n: 5, lit: [3] }, { s0: 10.8, s1: 15.8, y0: .9, y1: 3.4, n: 4 }], 8: [{ s0: 1, s1: 5.2, y0: .4, y1: 3.6, n: 3, lit: [1] }], 9: [{ s0: 1, s1: 5.8, y0: .4, y1: 3.6, n: 3 }], 10: [{ s0: 1, s1: 8.7, y0: .4, y1: 3.6, n: 5, lit: [0, 3] }],
      12: [{ s0: 1.4, s1: 7, y0: .5, y1: 3.4, n: 4, lit: [2] }, { s0: 9, s1: 14.2, y0: .5, y1: 3.4, n: 4 }] }[i] ?? [];
    face(L, e, 0, F1, STONE, o); 
    if (i >= 8 && i <= 12) { face(L, e, -4.2, 0, 0x9b958a, i === 10 ? [{ s0: 1.4, s1: 8.2, y0: -3.6, y1: -.9, n: 5, lit: [2] }] : i === 12 ? [{ s0: .9, s1: 6, y0: -2.9, y1: -.9, n: 4 }] : [], { jy: 1.4 }); e.quad(b, 0, e.len, -8, -4.2, 0, 0x8b867b); } else { e.quad(b, 0, e.len, -4.5, 0, 0, 0x9b958a); }
    e.bar(b, 0, e.len, F1 - .34, F1 + .02, 0, .1, 0x8f8a80); if (i > 7) e.bar(d, 0, e.len, -.12, .12, 0, .06, 0x8f8a80);
  });
  // Viewing deck with timber floor and glass rail.
  slab(b, G, F1, 0xa58d70);
  const deck = [[12.7, 3.56], [17.3, 5.7], [15.1, 11.6], [17.4, 18], [8.2, 21.2], [7.2, 18], [6.2, 17.5]];
  for (let i = 0; i + 1 < deck.length; i++) { const e = edge(deck[i], deck[i + 1], -1); e.bar(b, 0, e.len, F1, F1 + .22, -.22, .02, 0x8f8a80); e.quad(b, .05, e.len - .05, F1 + .22, F1 + 1.08, -.1, 0x9fb2b6, GLASS); e.bar(b, 0, e.len, F1 + 1.08, F1 + 1.15, -.14, -.05, 0x5b5f60); const n = Math.round(e.len / 1.5); for (let k = 1; k < n; k++) e.quad(d, e.len * k / n - .025, e.len * k / n + .025, F1 + .2, F1 + 1.1, -.06, 0x5b5f60); }
  for (let i = 0; i < 24; i++) { const t = i / 24, a = [12.6 - 6.5 * t, 3.7 + 13.7 * t], c = [Math.min(16.8, 17 - 2 * Math.min(1, t * 2.2) + Math.max(0, t - .45) * 4), 5.9 + 12 * t]; ribbon(d, [[a[0], F1 + .02, a[1]], [c[0], F1 + .02, c[1]]], .035, 0x7d6850, { across: [-.4, 0, .9] }); }
  // Upper storey: standing seam metal, a glazed end to the deck, deep flat eaves with timber below.
  walls(U, (e, i) => {
    const o = { 0: [{ s0: 1.5, s1: 10.5, y0: F1 + .9, y1: F1 + 3.2, n: 7, fins: 18, finHex: WOOD }], 7: [{ s0: 3, s1: 9.6, y0: F1 + 2.2, y1: F1 + 3.5, n: 6, lit: [2] }], 8: [{ s0: .7, s1: 14.7, y0: F1 + .12, y1: F1 + 3.6, n: 10, lit: [2, 3, 6] }], 9: [{ s0: 2, s1: 6.4, y0: F1 + 1, y1: F1 + 3.2, n: 3, lit: [1] }, { s0: 8, s1: 12.4, y0: F1 + 1, y1: F1 + 3.2, n: 3 }] }[i] ?? [];
    face(L, e, F1, F2, ZINC, o, { jy: 0, jx: .55, joint: 0x64686a });
  });
  const R = grow(U, .9); slab(b, R, F2 + .5, 0x84878a); slab(b, R, F2, WOOD, { down: true }); walls(R, e => { e.quad(b, 0, e.len, F2, F2 + .5, 0, 0x5c6062); e.quad(d, 0, e.len, F2 + .42, F2 + .47, .03, 0x8d9192); });
  // Raised roof light and plant screen.
  place(L, { x: 1.2, z: 6.6, ry: -.436 }, () => { const y = F2 + .5; for (const [x0, x1, z0, z1, h] of [[-6, 3.4, -2.6, 2.2, 1.5]]) { addBox(b, x0, x1, y, y + h, z0, z1, ZINC); addBox(b, x0 - .3, x1 + .3, y + h, y + h + .16, z0 - .3, z1 + .3, 0x5c6062, 0, { bottom: true }); const e = edge([x0, z1], [x1, z1], -1); e.quad(b, .4, x1 - x0 - .4, y + .4, y + h - .15, -.04, 0x51636b, GLASS); for (let k = 0; k <= 8; k++) e.quad(d, .4 + k * 1.07, .46 + k * 1.07, y + .4, y + h - .15, -.07, 0x4a4d4f); } });
  // Canopy, steps and blank name panel at the entrance.
  const f = edge(G[0], G[1], 1), out = f.p(0, 0, 1)[0] < G[0][0] ? 1 : -1, q = (s, y, o) => f.p(s, y, o * out);
  const sheet = (k, s0, s1, y, o0, o1, hex, n) => k.pushQuad(0, q(s0, y, o0), q(s1, y, o0), q(s1, y, o1), q(s0, y, o1), hex, n);
  const E = edge(G[0], G[1], out); sheet(b, 1.2, 8.4, 3.85, 0, 3, 0x5c6062, [0, 1, 0]); sheet(b, 1.2, 8.4, 3.62, 0, 3, WOOD, [0, -1, 0]); E.bar(b, 1.2, 8.4, 3.6, 3.85, 2.9, 3, 0x5c6062); for (const s of [1.2, 8.4]) b.pushQuad(0, q(s, 3.6, 0), q(s, 3.85, 0), q(s, 3.85, 3), q(s, 3.6, 3), 0x5c6062);
  for (const s of [1.5, 8.1]) { const [x, , z] = q(s, 0, 2.8); addPolyFrustum(b, { cx: x, cz: z, y0: -2, y1: 3.62, r0: .09, r1: .09, sides: 6, hex: 0x4a4d4f, capTop: false }); }
  E.bar(b, .8, 8.8, -3, .1, 0, 3.6, 0xa39d92); E.bar(d, 9.1, 10.4, 3.55, 4.05, .02, .08, 0x4a4d4f);
  // Statue of the poet on a low plinth, and the poem stone.
  place(L, { x: -17.5, y: .75, z: 11.5, ry: -.6 }, () => {
    addBox(b, -.95, .95, -2.5, .45, -.8, .8, 0xaaa499); addBox(d, -.6, .6, .12, .34, .8, .83, 0x54524d); const M = 0x5a4c3a; addBox(b, -.6, .6, .45, .95, -.55, .1, 0x8f897d); // seated on a stone
    place(L, { y: .45 }, () => { for (const s of [-1, 1]) { addPolyFrustum(b, { cx: s * .15, cz: .42, y0: .05, y1: .56, r0: .1, r1: .12, sides: 6, hex: M, capTop: false }); addBox(b, s * .15 - .08, s * .15 + .08, 0, .1, .34, .66, 0x463b2d); addBox(b, s * .15 - .12, s * .15 + .12, .5, .7, -.2, .53, M); }
      lathe(b, 0, -.08, [[.3, .55], [.27, .85], [.33, 1.15], [.3, 1.32], [.1, 1.4], [.09, 1.47]], M, { sides: 10 }); lathe(b, 0, -.05, [[.02, 1.44], [.12, 1.5], [.145, 1.62], [.13, 1.75], [.02, 1.82]], tone(M, 1.08), { sides: 10 });
      for (const s of [-1, 1]) { ribbon(b, [[s * .32, 1.25, -.08], [s * .42, .92, 0], [s * .18, .74, .32]], .14, M); ribbon(b, [[s * .32, 1.25, -.02], [s * .42, .92, .06], [s * .18, .78, .36]], .13, tone(M, .9), { across: [s * .7, 0, -.7] }); }
      addBox(d, -.16, .16, .72, .75, .24, .5, 0x8a7a5c); for (const s of [-1, 1]) ribbon(d, [[s * .02, 1.38, .06], [s * .1, 1.2, .24], [s * .05, .95, .25]], .03, 0x3c3226); });
  });
  place(L, { x: -14.5, y: .9, z: 17.5, ry: -.35 }, () => { addBox(b, -1.7, 1.7, -2.5, .3, -.6, .6, 0x9b958a); const r = [[-1.3, .3], [1.35, .3], [1.45, 1.2], [1.1, 2.1], [.2, 2.45], [-.8, 2.2], [-1.35, 1.4]]; r.forEach(([x, y], i) => { const [u, v] = r[(i + 1) % 7]; b.pushQuad(0, [x, y, -.28], [u, v, -.28], [u, v, .28], [x, y, .28], 0x817c72, [v - y, x - u, 0]); for (const z of [-.28, .28]) b.pushTri(0, [0, 1.2, z], [x, y, z], [u, v, z], i % 2 ? 0x8f8a7f : 0x969186, [0, 0, z]); });
    b.pushQuad(0, [-.95, .7, .3], [1.0, .7, .3], [1.0, 1.75, .3], [-.95, 1.75, .3], 0x3b3a38, [0, 0, 1]); for (let i = 0; i < 7; i++) d.pushQuad(0, [.7 - i * .24, .95 + (i % 3) * .1, .31], [.76 - i * .24, .95 + (i % 3) * .1, .31], [.76 - i * .24, 1.62, .31], [.7 - i * .24, 1.62, .31], 0xb5b0a2, [0, 0, 1]); });
  // Yugudang: two parallel four-bay houses with tiled roofs.
  const H = (o, sides) => place(L, o, () => { const xs = [-4.8, -2.4, 0, 2.4, 4.8], y = .75; terrace(b, -5.6, 5.6, -2.5, 2.8, -2.2, y - .3, { course: .6, len: 1.5 }); steps(b, -.7, .7, 2.8, 3.5, 0, y - .3, 2); addBox(b, -4.9, 4.9, y - .3, y, -1.75, 1.9, tone(C.wood, .9));
    body(L, { xs, zs: [-1.7, 1.7], y0: y, y1: y + 2.45, r: .13, round: 4, lite: true, base: .02, head: .22, sides, opt: { bars: 4 } });
    giwaRoof(L, { X: 6, Z: 3, y: y + 2.4, h: 1.9, kind: 'matbae', nu: 3, gap: .75, ribW: .12, flat: true, wx: 4.95, wz: 1.75, rafters: 1.1, rafterR: .06, ornament: .2, ridgeH: .32, ridgeW: .3, lift: .2, ridgeLift: .12 }); });
  H({ x: -27.5, y: 2.9, z: 6.5, ry: -.28 }, { front: ['door', 'open', 'door', 'door'], back: 'window', left: 'plaster', right: 'plaster' });
  H({ x: -25, y: 3.4, z: -2.6, ry: -.28 }, { front: ['door', 'door', 'open', 'plank'], back: 'plaster', left: 'plaster', right: 'plaster' });
  return L;
}
