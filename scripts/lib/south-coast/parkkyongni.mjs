// Park Kyongni Memorial Hall, Sanyang-eup, Tongyeong (opened 2010).
// Sources: footprint 35 x 20 m and its direction from OpenStreetMap (ODbL); opening and the hall's purpose from
// https://m.knnews.co.kr/mView.php?idxno=895976. Estimated: how the outline splits into wings, storey heights, roof
// form, window layout, brick and roof colours, and the garden pieces (bronze figure, stone slabs, jars).
import { createLeveled, addBox, addStrut, ribbon, tube, lathe, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, facet, loft, stairs, lampPost } from './parts.mjs';

const BRICK = 0x8d6250, BRICK2 = 0x7b5444, ZINC = 0x6a7276, SEAM = 0x565e62, WOOD = 0x93704f, STONE = 0xb9b3a6, FRAME = 0x3d4448, PANE = 0x587079, CONC = 0xc4c0b6;

/** Gable roof with ridge along x, deep eaves, timber soffit and standing seams. */
function gable(L, x0, x1, z0, z1, eave, ridge, over = 1.1, end = .9) {
  const { b, d } = L, zc = (z0 + z1) / 2, hz = (z1 - z0) / 2, k = (ridge - eave) / hz, lo = eave - k * over, X0 = x0 - end, X1 = x1 + end, t = .24;
  for (const s of [1, -1]) {
    const e = zc + s * (hz + over), mid = [(x0 + x1) / 2, eave - 1, zc];
    facet(b, [[X0, lo + t, e], [X1, lo + t, e], [X1, ridge + t, zc], [X0, ridge + t, zc]], mid, ZINC);
    facet(b, [[X0, lo, e], [X1, lo, e], [X1, ridge, zc], [X0, ridge, zc]], [mid[0], ridge + 9, zc], WOOD);
    facet(b, [[X0, lo, e], [X1, lo, e], [X1, lo + t, e], [X0, lo + t, e]], mid, SEAM);
    for (const x of [X0, X1]) facet(b, [[x, lo, e], [x, lo + t, e], [x, ridge + t, zc], [x, ridge, zc]], mid, SEAM);
    const n = Math.round((X1 - X0) / .75); for (let i = 1; i < n; i++) { const x = X0 + (X1 - X0) * i / n; ribbon(d, [[x, lo + t + .035, e], [x, ridge + t + .035, zc]], .08, SEAM); }
    tube(b, [[X0, lo + .08, e + s * .1], [X1, lo + .08, e + s * .1]], .11, SEAM, { sides: 5 }); // gutter
    for (const x of [x0 + .5, x1 - .5]) tube(d, [[x, lo, e + s * .1], [x, lo - .5, zc + s * (hz + .15)], [x, 0, zc + s * (hz + .15)]], .06, SEAM, { sides: 5 });
    for (let i = 0, m = Math.round((X1 - X0) / 1.5); i <= m; i++) { const x = X0 + .1 + (X1 - X0 - .2) * i / m; ribbon(d, [[x, lo - .05, e - s * .05], [x, eave - .05, zc + s * hz]], .12, 0x7c5c40); }
  }
  addBox(b, X0, X1, ridge + t - .05, ridge + t + .12, zc - .16, zc + .16, SEAM);
  for (const [x, s] of [[x0, -1], [x1, 1]]) facet(b, [[x, eave, z0], [x, eave, z1], [x, ridge, zc]], [x - s, eave, zc], BRICK);
}
const course = (d, e, s0, s1, y0, y1, o = .012) => { for (let y = y0 + .4; y < y1; y += .4) ribbon(d, [e.p(s0, y, o), e.p(s1, y, o)], .035, 0xa58a7b); };

export function parkkyongni() {
  const L = createLeveled({ seed: 51, flat: true, emissive: [1, .85, .58], matte: { rough: .82 } }), M = placedL(L, { ry: .307 }), { b, d } = M; // local +z faces the road
  // Stone base that evens out the slope, front court paving.
  addBox(b, -17.4, 17.4, -4, .3, -10, .6, STONE); addBox(b, -17.4, 3.4, -4, .3, .6, 9.6, STONE); addBox(b, 3.4, 17.4, -4, .12, .6, 9.6, 0xb3aca0);
  for (let k = 1; k < 7; k++) ribbon(d, [[3.5, .132, .6 + k * 1.3], [17.3, .132, .6 + k * 1.3]], .04, 0x958f84, { across: [0, 0, 1] }); for (let k = 1; k < 8; k++) ribbon(d, [[3.4 + k * 1.75, .132, .7], [3.4 + k * 1.75, .132, 9.5]], .04, 0x958f84, { across: [1, 0, 0] });
  const wall = (p, q, y1, fn) => { const e = edge(p, q, 1); fn(e, y1); return e; }, Y = .3;
  const plain = (e, s0, s1, y0, y1) => { e.quad(b, s0, s1, y0, y1, 0, BRICK); course(d, e, s0, s1, y0, y1); };
  const slots = (e, s0, s1, y1, n, w, lit = -1) => { // tall narrow windows in brick
    const g = (s1 - s0) / n; plain(e, s0, s1, Y, 1.0); plain(e, s0, s1, 3.5, y1);
    for (let i = 0; i < n; i++) { const a = s0 + g * i + (g - w) / 2, c = a + w; plain(e, s0 + g * i, a, 1.0, 3.5); plain(e, c, s0 + g * (i + 1), 1.0, 3.5); e.quad(b, a, c, 1.0, 3.5, -.22, i === lit ? 0xffdfa8 : PANE, i === lit ? GLOW : GLASS);
      for (const [p1, p2] of [[a, 1], [c, -1]]) facet(b, [e.p(p1, 1, 0), e.p(p1, 3.5, 0), e.p(p1, 3.5, -.22), e.p(p1, 1, -.22)], e.p(p1 - p2, 2, -.1), BRICK2); e.bar(b, a - .08, c + .08, .88, 1.0, -.22, .08, CONC); e.bar(d, a, c, 2.6, 2.67, -.22, -.14, FRAME); e.bar(d, (a + c) / 2 - .03, (a + c) / 2 + .03, 1.0, 3.5, -.22, -.14, FRAME); e.bar(d, a - .08, c + .08, 3.5, 3.72, 0, .04, BRICK2); }
  };
  // Rear wing: the exhibition hall. Walls run clockwise seen from above.
  const E = 4.3, F = 3.7;
  wall([-16.5, -9], [16.5, -9], E, (e, y) => slots(e, 0, e.len, y, 9, .9));
  wall([16.5, -9], [16.5, -.4], E, (e, y) => { plain(e, 0, e.len, Y, y); e.quad(b, 2.9, 5.7, 1.0, 3.6, .02, PANE, GLASS); for (const s of [2.9, 4.3, 5.7]) e.bar(d, s - .04, s + .04, 1, 3.6, .02, .1, FRAME); for (const y1 of [1, 3.6]) e.bar(b, 2.8, 5.8, y1 - .06, y1 + .06, 0, .12, FRAME); });
  wall([16.5, -.4], [4, -.4], E, (e, y) => { e.quad(b, 0, .9, Y, y, 0, BRICK); e.quad(b, 11.6, e.len, Y, y, 0, BRICK); e.quad(b, .9, 11.6, 3.75, y, 0, BRICK); // glazed front to the court
    e.quad(b, .9, 11.6, Y, 3.75, -.25, PANE, GLASS); for (let k = 0; k <= 8; k++) e.bar(k % 2 ? d : b, .9 + k * 1.3375 - .05, .9 + k * 1.3375 + .05, Y, 3.75, -.25, -.1, FRAME); e.bar(b, .9, 11.6, 2.55, 2.65, -.25, -.12, FRAME); e.bar(d, .9, 11.6, Y, Y + .12, -.25, -.12, FRAME); for (const s of [6.05, 6.45]) e.bar(d, s, s + .05, 1.2, 1.9, -.1, 0, CONC); e.quad(b, 1.2, 11.3, 3.45, 3.6, -.23, 0xffdfa8, GLOW); });
  wall([-16.5, -.4], [-16.5, -9], E, (e, y) => { plain(e, 0, e.len, Y, y); });
  gable(M, -16.5, 16.5, -9, -.4, E, 6.75);
  // Front wing: lobby, office and book room under a second gable.
  wall([2.6, .8], [2.6, 8.4], F, (e, y) => { plain(e, 0, 1.0, Y, y); plain(e, 6.6, e.len, Y, y); plain(e, 1.0, 6.6, 3.1, y); e.quad(b, 1, 6.6, Y, 3.1, -.25, PANE, GLASS); for (let k = 0; k <= 4; k++) e.bar(d, 1 + k * 1.4 - .045, 1 + k * 1.4 + .045, Y, 3.1, -.25, -.12, FRAME); e.bar(b, 1, 6.6, 2.35, 2.45, -.25, -.12, FRAME); });
  wall([2.6, 8.4], [-15.5, 8.4], F, (e, y) => slots(e, 0, e.len, y, 6, 1.3, 1));
  wall([-15.5, 8.4], [-15.5, .8], F, (e, y) => plain(e, 0, e.len, Y, y));
  gable(M, -15.5, 2.6, .8, 8.4, F, 5.75);
  addBox(b, -15.0, 2.4, 3.0, 4.6, -.5, 1.0, ZINC); // valley gutter between the wings
  addBox(b, -15.4, -15.1, .3, 3.0, -.5, 1.0, BRICK); addBox(b, 2.2, 2.5, .3, 3.0, -.5, 1.0, BRICK);
  // Porch over the entrance, carried by timber posts.
  addBox(b, 2.7, 7.0, 3.12, 3.34, 2.2, 7.2, WOOD, 0, { bottom: true }); addBox(b, 2.7, 7.15, 3.34, 3.44, 2.05, 7.35, ZINC); for (const z of [2.6, 6.8]) { addBox(b, 6.5, 6.75, .12, 3.12, z - .12, z + .12, WOOD); addBox(d, 6.4, 6.85, .12, .3, z - .22, z + .22, STONE); }
  for (const z of [3.6, 5.8]) addBox(b, 4.3, 5.3, 3.06, 3.12, z - .12, z + .12, 0xffdfa8, GLOW, { bottom: true, top: false }); addBox(b, 2.7, 3.6, .12, .24, 3.4, 6.2, STONE);
  // Front terrace edge with steps to the road side.
  stairs(b, { x: 10.2, y: -1.23, z: 9.6 + 8 * .34, n: 9, rise: .15, run: .34, w: 4.2, hex: STONE, foot: -3 });
  for (const [a, c] of [[3.4, 8.0], [12.4, 17.4]]) { addBox(b, a, c, .1, .62, 9.2, 9.6, STONE); addBox(d, a, c, .62, .7, 9.14, 9.66, CONC); } addBox(b, 17, 17.4, .1, .62, 1.0, 9.2, STONE);
  for (const s of [8.3, 12.1]) { addStrut(M.b, [s, .95, 9.6], [s, -.38, 12.6], .035, FRAME); for (const [y, z] of [[.1, 9.6], [-1.23, 12.6]]) addStrut(d, [s, y, z], [s, y + .87, z], .03, FRAME); }

  // Garden pieces: the writer in bronze on a low stone, two inscribed slabs left blank, jars on a stone bench.
  { const G = placedL(M, { x: 14.6, y: .12, z: 5.6, ry: -.5 }), BR = 0x5f5445; loft(G.b, [[-.7, 0, .55], [.7, 0, .55], [.75, 0, -.55], [-.7, 0, -.55]], [[-.6, .42, .5], [.62, .42, .45], [.62, .42, -.48], [-.62, .42, -.45]], 0x99938a);
    lathe(G.b, 0, 0, [[.33, .42], [.29, .7], [.22, 1.12], [.2, 1.3], [.25, 1.55], [.2, 1.72], [.08, 1.8], [.07, 1.88]], BR, { sides: 9 }); lathe(G.b, 0, .02, [[.05, 1.86], [.11, 1.92], [.125, 2.02], [.1, 2.12], [0, 2.17]], BR, { sides: 8 }); lathe(G.d, 0, -.11, [[.02, 1.98], [.08, 2.03], [.02, 2.09]], BR, { sides: 6 });
    for (const s of [1, -1]) tube(G.b, [[s * .23, 1.66, 0], [s * .29, 1.38, .04], [s * .1, 1.2, .24]], .055, BR, { sides: 5 }); addBox(G.d, -.13, .13, 1.17, 1.24, .2, .36, 0x4c4337); }
  for (const [x, z, r, h] of [[15.7, 2.6, -.9, 1.5], [6.1, 8.3, .35, .95]]) { const G = placedL(M, { x, y: .12, z, ry: r }); loft(G.b, [[-.85, 0, .22], [.8, 0, .24], [.85, 0, -.2], [-.8, 0, -.22]], [[-.7, h, .14], [.72, h * .92, .15], [.7, h * .92, -.13], [-.68, h, -.14]], 0x8c877d); facet(G.d, [[-.5, h * .25, .215], [.5, h * .25, .215], [.46, h * .78, .175], [-.46, h * .78, .175]], [0, h / 2, -1], 0x57534c); }
  addBox(b, -23.5, -18.4, -4, .35, 1.5, 5.6, STONE);
  [[-22.6, 2.4, .42], [-21.5, 2.5, .5], [-20.3, 2.4, .46], [-19.2, 2.6, .4], [-22.3, 3.6, .34], [-21.2, 3.8, .38], [-20.1, 3.7, .33], [-19.3, 3.8, .28], [-21.8, 4.8, .26], [-20.8, 4.9, .28], [-19.8, 4.8, .22]].forEach(([x, z, r], i) => { const B = i < 7 ? b : d, y = .35; lathe(B, x, z, [[r * .62, y], [r * .95, y + r * .9], [r, y + r * 1.35], [r * .82, y + r * 1.95], [r * .72, y + r * 2.05]], i % 3 ? 0x5a3d2e : 0x6a4833, { sides: 9 }); lathe(B, x, z, [[r * .84, y + r * 2.03], [r * .7, y + r * 2.2], [r * .16, y + r * 2.28], [r * .14, y + r * 2.42], [0, y + r * 2.45]], 0x4c3529, { sides: 9 }); });
  // Bench along the court, name board without lettering, lamps.
  addBox(b, 8.6, 12.6, .5, .58, 1.1, 1.6, WOOD, 0, { bottom: true }); for (const x of [9, 10.6, 12.2]) addBox(d, x - .08, x + .08, .12, .5, 1.15, 1.55, STONE);
  addBox(b, 13.2, 16.2, .12, 1.3, 9.8, 10.15, BRICK2); addBox(b, 13.1, 16.3, 1.3, 1.4, 9.72, 10.23, CONC); addBox(b, 13.2, 16.2, -3, .12, 9.8, 10.15, BRICK2); addBox(d, 13.5, 15.9, .5, 1.05, 10.15, 10.18, 0x4a4f50);
  for (const [x, z] of [[7.6, 9.0], [16.8, 1.4], [-17.9, 7.4]]) { const p = b.at([x, 0, z]); lampPost(L, p[0], p[2], 3.3, 0); }
  return L;
}
