// Yongji lake: small glass reading room on the bank, timber deck and boardwalk to a round viewing deck, water jets on the lake.
import { addBox, addStrut, edge, walls, ribbon, slab, surface, tube, GLASS, GLOW } from '../leveled-kit.mjs';
import { panels, fin, curtain, rect } from './modern.mjs';
import { column, turn } from './giwa.mjs';

const WOOD = 0x95795b, WOOD2 = 0x7c634b, DARK = 0x4f5659, PALE = 0xd3d0c7, STONE = 0xa7a196, LAMP = 0xc4bda8, JET = 0xccd8dc;

/** Handrail: timber cap, thin cables and square posts along points on the deck. */
function rail({ b, d }, pts, y, gap = 1.8) {
  for (let i = 0; i + 1 < pts.length; i++) {
    const [x0, z0] = pts[i], [x1, z1] = pts[i + 1], l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / gap)), at = (t, v) => [x0 + (x1 - x0) * t, y + v, z0 + (z1 - z0) * t], nx = -(z1 - z0) / l, nz = (x1 - x0) / l;
    ribbon(b, [at(0, 1.12), at(1, 1.12)], .14, WOOD2, { across: [nx, 0, nz] }); ribbon(b, [at(0, 1.07), at(1, 1.07)], .1, WOOD2);
    for (const v of [.2, .42, .64, .86]) ribbon(d, [at(0, v), at(1, v)], .025, 0x9aa3a6);
    for (let k = 0; k < n; k++) { const p = at(k / n, 0); addBox(b, p[0] - .05, p[0] + .05, y - .1, y + 1.06, p[2] - .05, p[2] + .05, DARK, 0, { top: false }); }
  }
}
/** Bench of three planks on two feet. */
function bench({ b, d }, x, z, y, a = 0) {
  const c = Math.cos(a), s = Math.sin(a), p = (u, v, w) => [x + u * c - w * s, y + v, z + u * s + w * c];
  for (const w of [-.17, .05, .27]) b.pushQuad(0, p(-.9, .45, w - .1), p(-.9, .45, w + .08), p(.9, .45, w + .08), p(.9, .45, w - .1), WOOD, [0, 1, 0]);
  for (const w of [-.27, .35]) b.pushQuad(0, p(-.9, .37, w), p(-.9, .45, w), p(.9, .45, w), p(.9, .37, w), WOOD2, [-s * w, 0, c * w]);
  for (const u of [-.6, .6]) d.pushQuad(0, p(u, 0, -.25), p(u, .42, -.25), p(u, .42, .33), p(u, 0, .33), DARK, [c, 0, s]);
}

export function yongji(L) {
  const { b, d } = L, low = -5, Y = .3;
  // Reading room: 15 by 15 m, 4.5 m high in the map. Glass on the lake sides, timber on the land side.
  const [X0, X1, Z0, Z1] = [-10, 5, 7, 21.6];
  addBox(b, X0 - .3, X1 + .3, low, Y + .12, Z0 - .3, Z1 + .3, STONE);
  walls(rect(X0, X1, Z0, Z1), (e, i) => {
    if (i === 2) { panels(L, e, 0, e.len, Y, 4, WOOD, { w: e.len / 40, h: 9, line: .02, joint: 0x6e543c }); e.quad(b, 6, 8.2, Y + .12, 2.6, .04, 0x5c7480, GLASS); fin(b, e, 5.5, 8.7, 2.7, 2.9, 0, 1.3, DARK); return; }
    curtain(L, e, 0, e.len, Y + .12, 4, { step: 1.85, rows: 2, depth: 0, glass: 0x7c979f, frame: DARK, w: .04, lit: (c, r) => (c + i) % 3 === 0, glow: LAMP });
    for (let k = 0; k <= 4; k++) { const p = e.p(e.len * k / 4, 0, 0); if (k < 4) addBox(b, p[0] - .1, p[0] + .1, Y, 3.9, p[2] - .1, p[2] + .1, WOOD2, 0, { top: false }); }
  });
  // Shelves behind the glass, seen as dim warm blocks.
  addBox(b, X0 + 1, X1 - 1, Y + .1, 2.3, Z1 - 1.6, Z1 - .9, 0x7a644c); for (let i = 0; i < 12; i++) addBox(d, X0 + 1.1 + i * 1.08, X0 + 1.9 + i * 1.08, .7, 2.1, Z1 - 1.66, Z1 - 1.58, [0x7f5a4c, 0x5e6d70, 0x9a8a66][i % 3]);
  // Flat roof with a deep timber eave toward the water.
  addBox(b, X0 - 1.1, X1 + 1.6, 4, 4.5, Z0 - 3.2, Z1 + .8, PALE, 0, { bottom: false }); b.pushQuad(0, [X0 - 1.1, 4, Z0 - 3.2], [X1 + 1.6, 4, Z0 - 3.2], [X1 + 1.6, 4, Z1 + .8], [X0 - 1.1, 4, Z1 + .8], WOOD, [0, -1, 0]);
  for (let i = 0; i < 28; i++) addBox(d, X0 - .9 + i * .62, X0 - .82 + i * .62, 3.9, 4, Z0 - 3.1, Z0 - .05, WOOD2, 0, { bottom: true, top: false });
  for (const x of [X0 - .6, -5, 0, X1 + 1.1]) addBox(b, x - .09, x + .09, Y, 4, Z0 - 2.9, Z0 - 2.72, WOOD2, 0, { top: false }); for (const x of [-7.5, -2.5, 2.8]) addBox(b, x - .12, x + .12, 3.86, 3.9, Z0 - 1.6, Z0 - 1.36, LAMP, GLOW, { bottom: true, top: false });
  addBox(b, -7, -1, 4.5, 4.95, 11, 17, 0x8fa3a9, GLASS); for (let i = 1; i < 4; i++) addBox(d, -7.02 + i * 1.5, -6.94 + i * 1.5, 4.5, 5, 10.98, 17.02, DARK);

  // Terrace deck in front, then the boardwalk bending out over the water.
  const N = 14, mid = i => { const t = i / N; return [9 + 26 * t, -4 - 11 * t * t - 3 * Math.sin(t * Math.PI)]; }, side = (i, o) => { const [x, z] = mid(i), [u, v] = mid(Math.min(N, i + .5)), [p, q] = mid(Math.max(0, i - .5)), l = Math.hypot(u - p, v - q); return [x - (v - q) / l * o, z + (u - p) / l * o]; };
  const board = (ring, dir) => { slab(b, ring, Y, WOOD); walls(ring, e => { e.quad(b, 0, e.len, Y - .35, Y, 0, WOOD2); }); };
  const deck = [[-16, 7.2], [-16, -4], [-11, -8.5], [8, -8.5], [10.5, -6.2], [10.5, 7.2]]; board(deck);
  for (let z = -8; z < 7; z += .62) { const x0 = z < -4 ? -16 + (-4 - z) * 1.11 : -16, x1 = z < -6.2 ? 8 : 10.5; d.pushQuad(0, [x0, Y + .01, z], [x1, Y + .01, z], [x1, Y + .01, z + .05], [x0, Y + .01, z + .05], 0x7d6146, [0, 1, 0]); }
  for (const x of [-14.5, -9, -3, 3, 8.5]) for (const z of [-7, -2]) if (x > -14 || z > -4) addBox(b, x - .16, x + .16, low, Y - .3, z - .16, z + .16, WOOD2, 0, { top: false });
  for (let i = 0; i < N; i++) { const p = [side(i, -1.5), side(i + 1, -1.5), side(i + 1, 1.5), side(i, 1.5)], q = p.map(([x, z]) => [x, Y - .005, z]); b.pushQuad(0, ...q, WOOD, [0, 1, 0]);
    for (const [g, h] of [[p[0], p[1]], [p[2], p[3]]]) b.pushQuad(0, [g[0], Y - .35, g[1]], [g[0], Y, g[1]], [h[0], Y, h[1]], [h[0], Y - .35, h[1]], WOOD2);
    for (const f of [0, .25, .5, .75]) { const g = side(i + f, -1.5), h = side(i + f, 1.5), g1 = side(i + f + .03, -1.5), h1 = side(i + f + .03, 1.5); d.pushQuad(0, [g[0], Y + .008, g[1]], [h[0], Y + .008, h[1]], [h1[0], Y + .008, h1[1]], [g1[0], Y + .008, g1[1]], 0x7d6146, [0, 1, 0]); }
    if (i % 2) for (const o of [-1.2, 1.2]) { const [x, z] = side(i, o); addBox(b, x - .14, x + .14, low, Y - .3, z - .14, z + .14, WOOD2, 0, { top: false }); } }
  // Round viewing deck with a ring shaped shade.
  const [cx, cz] = [41, -17], R = 6.6, S = 20, P = (r, a) => [cx + Math.cos(a) * r, cz + Math.sin(a) * r], A = i => i / S * Math.PI * 2 + 2.88;
  board(Array.from({ length: S }, (_, i) => P(R, A(i)))); for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2, [x, z] = P(1.8, a), [u, v] = P(R - .1, a), [p, q] = P(R - .1, a + .008); d.pushTri(0, [x, Y + .01, z], [u, Y + .01, v], [p, Y + .01, q], 0x7d6146, [0, 1, 0]); }
  for (let i = 0; i < 8; i++) { const [x, z] = P(R - 1, i / 8 * Math.PI * 2 + .4); addBox(b, x - .17, x + .17, low, Y - .3, z - .17, z + .17, WOOD2, 0, { top: false }); }
  const ringY = u => 3.7 + .5 * Math.cos(u * Math.PI * 2 + .6), at = (r, u, y) => { const [x, z] = P(r, u * Math.PI * 2); return [x, ringY(u) + y, z]; };
  surface(b, (u, v) => at(2.4 + 3.4 * v, u, .18), 28, 1, PALE); surface(b, (u, v) => at(5.8 - 3.4 * v, u, 0), 28, 1, WOOD); surface(b, (u, v) => at(5.8, u, .18 * v), 28, 1, PALE); surface(b, (u, v) => at(2.4, 1 - u, .18 * v), 28, 1, PALE);
  for (let i = 0; i < 6; i++) { const u = i / 6 + .06, [x, z] = P(4.1, u * Math.PI * 2); column(b, x, z, Y, ringY(u) + .02, .11, DARK, 6); const [p, q] = P(4.1, (u + .083) * Math.PI * 2), h = ringY(u + .083); addBox(b, p - .14, p + .14, h - .06, h - .01, q - .14, q + .14, LAMP, GLOW, { bottom: true, top: false }); }
  for (const a of [-1.2, -.2, .8]) { const [x, z] = P(4.6, a); bench(L, x, z, Y, a + Math.PI / 2); } for (const x of [-12.5, -8.5, 7]) bench(L, x, -6.6, Y);
  // Rails, open where the boardwalk joins.
  rail(L, [[-16, 6.6], [-16, -4], [-11, -8.5], [8, -8.5], side(0, -1.5)], Y); rail(L, [side(0, 1.5), [10.5, 0], [10.5, 6.8]], Y); for (const o of [-1.45, 1.45]) rail(L, Array.from({ length: 8 }, (_, i) => side(i * 2, o)), Y, 1.9);
  rail(L, Array.from({ length: S - 1 }, (_, i) => P(R - .08, A(.65 + i * 18.5 / 18))), Y, 1.9);
  // Low bollard lights on the boardwalk and two post lamps by the room.
  for (let i = 1; i < N; i += 3) { const [x, z] = side(i, 1.25); addBox(b, x - .07, x + .07, Y, Y + .62, z - .07, z + .07, DARK); addBox(b, x - .075, x + .075, Y + .62, Y + .76, z - .075, z + .075, LAMP, GLOW); }
  for (const [x, z] of [[-15, 6], [9.6, 6]]) { addBox(b, x - .06, x + .06, low, 4.2, z - .06, z + .06, DARK); addBox(b, x - .28, x + .28, 4.2, 4.32, z - .28, z + .28, DARK); addBox(b, x - .22, x + .22, 4.12, 4.2, z - .22, z + .22, LAMP, GLOW, { bottom: true, top: false }); }

  // Water jets: floating ring of nozzles, arcs falling inward and a tall middle plume.
  const [fx, fz] = [63, -22], w = -1.4, F = (r, a, y) => [fx + Math.cos(a) * r, y, fz + Math.sin(a) * r];
  tube(b, Array.from({ length: 24 }, (_, i) => F(9, i / 24 * Math.PI * 2, w)), .22, DARK, { sides: 5, closed: true });
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, arc = Array.from({ length: 8 }, (_, k) => { const t = k / 7; return F(9 - 6.4 * t, a, w + .2 + 18 * t * (1 - t) - .4 * t); }), n = [-Math.sin(a), 0, Math.cos(a)];
    for (let k = 0; k < 7; k++) { const p = arc[k], q = arc[k + 1], g = .05 + k * .018, h = g + .018; b.pushQuad(GLOW, p.map((v, m) => v - n[m] * g), p.map((v, m) => v + n[m] * g), q.map((v, m) => v + n[m] * h), q.map((v, m) => v - n[m] * h), JET); }
    addBox(d, arc[0][0] - .12, arc[0][0] + .12, w - .1, w + .4, arc[0][2] - .12, arc[0][2] + .12, 0x7f888b); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, r = i ? 1.1 : 0, h = i ? 7 : 12; for (const k of [0, 1.57]) { const c = Math.cos(k + a) , s = Math.sin(k + a), o = F(r, a, 0), at2 = (m, y) => [o[0] + c * m, y, o[2] + s * m]; b.pushQuad(GLOW, at2(-.14, w), at2(.14, w), at2(.3, h * .8), at2(-.3, h * .8), JET); b.pushTri(GLOW, at2(-.3, h * .8), at2(.3, h * .8), at2(0, h), JET); } }
  for (let i = 0; i < 3; i++) { const p = F(9, i * 2.1 + .4, 0), q = F(1.3, i * 2.1 + .4, 0); addStrut(b, [p[0], w, p[2]], [q[0], w, q[2]], .1, DARK); addBox(b, p[0] - .3, p[0] + .3, low, w + .1, p[2] - .3, p[2] + .3, DARK); }
  turn(L, -15);
}
