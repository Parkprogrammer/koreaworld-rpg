// Masan station: long white station house on the plaza side, hall raised over the tracks behind it.
import { addBox, addStrut, edge, walls, ribbon, slab, GLASS, GLOW } from '../leveled-kit.mjs';
import { panels, fin, parapet, plant, steps, poles, curtain, bands, rect } from './modern.mjs';
import { column, turn } from './giwa.mjs';

const WHITE = 0xd4d3cd, GREY = 0xa3a9ab, STONE = 0xaea99e, FRAME = 0xbcc3c5, PANE = 0x5e7c8b, BLUE = 0x3f6a8e, WARM = 0xa8a190;

// The three letters of the place name as strokes on a unit square, our own drawing.
const ring = (x, y, r) => Array.from({ length: 10 }, (_, i) => [i, i + 1].flatMap(k => [x + Math.cos(k * Math.PI / 5) * r, y + Math.sin(k * Math.PI / 5) * r]));
const NAME = [
  [[.1, .8, .52, .8], [.52, .8, .52, .28], [.52, .28, .1, .28], [.1, .28, .1, .8], [.78, .98, .78, .02], [.78, .52, .98, .52]],
  [[.32, .94, .08, .46], [.3, .8, .56, .46], [.78, .98, .78, .36], [.78, .7, .98, .7], [.2, .32, .2, .05], [.2, .05, .84, .05]],
  [...ring(.28, .72, .18), [.84, .98, .84, .42], [.54, .82, .84, .82], [.54, .62, .84, .62], [.2, .3, .84, .3], [.84, .3, .84, .02]],
];
function name(b, x, y, z, size) {
  NAME.forEach((g, i) => { for (const [x0, y0, x1, y1] of g) { const l = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / l * .06, uy = (y1 - y0) / l * .06, at = (u, v) => [x + (i * 1.25 + u) * size, y + v * size, z];
    b.pushQuad(GLOW, at(x0 - ux - uy, y0 - uy + ux), at(x1 + ux - uy, y1 + uy + ux), at(x1 + ux + uy, y1 + uy - ux), at(x0 - ux + uy, y0 - uy - ux), 0x2c5c86, [0, 0, 1]); } });
}

export function masan(L) {
  const { b, d } = L, low = -4, y0 = .45, B = 7, F = 23.4, lit = (c, f) => f === 0 ? c % 3 !== 1 : (c * 5 + f * 3) % 7 < 2;
  // Two storey wings with window ribbons and white piers.
  const W = { y0, floors: 2, h: 4.3, low, bay: 4.4, band: 1.25, wall: WHITE, pier: WHITE, pierW: .55, out: .45, glass: PANE, lit, frame: FRAME };
  for (const [p, q] of [[[-12, F], [-29.5, F]], [[81.5, F - 1.2], [30, F - 1.2]], [[30, B], [81.5, B]], [[-29.5, B], [-18, B]]]) bands(L, edge(p, q, 1), W);
  const top = y0 + 8.6;
  for (const [x, s, f] of [[81.5, 1, F - 1.2], [-29.5, -1, F]]) { const e = edge([x, s > 0 ? B : f], [x, s > 0 ? f : B], 1); panels(L, e, 0, e.len, low, top, WHITE, { w: 2.6, h: 1.1 }); for (const y of [1.7, 6]) { e.quad(b, 5.4, 9.4, y, y + 2, .04, PANE, GLASS); fin(d, e, 7.3, 7.42, y, y + 2, .04, .1, FRAME); } }
  parapet(b, rect(-29.5, -11.9, B, F), top, .9, WHITE); parapet(b, rect(29.9, 81.5, B, F - 1.2), top, .9, WHITE);
  // Lower annex at the south west end.
  const A = rect(-58.1, -29.4, 8, 17.8); walls(A, (e, i) => { if (i === 1) return; panels(L, e, 0, e.len, low, 5, 0xcac8c0, { w: 2.4, h: 1 }); const n = Math.round(e.len / 4.6); for (let k = 0; k < n; k++) { const s = e.len * (k + .5) / n; e.quad(b, s - 1.3, s + 1.3, 1.3, 3.4, .04, k % 3 ? PANE : WARM, k % 3 ? GLASS : GLOW); fin(d, e, s - .05, s + .05, 1.3, 3.4, .04, .1, FRAME); fin(b, e, s - 1.45, s + 1.45, 1.12, 1.3, 0, .16, GREY); } });
  parapet(b, A, 5, .7, WHITE);
  // Middle hall: glass front in a deep white frame, slim vertical blades, name on the roof.
  const X0 = -12, X1 = 30, T = 14.4, Z = F + 1.8, e = edge([X1 - 1.2, Z - .9], [X0 + 1.2, Z - .9], 1);
  e.quad(b, 0, e.len, low, y0, .1, STONE); curtain(L, e, 0, e.len, y0, 11.7, { step: 2.2, rows: 5, depth: 0, glass: 0x6b8c99, frame: FRAME, lit: (i, r) => r < 2 ? i % 4 !== 2 : r === 3 && i % 5 < 2, glow: WARM });
  for (let i = 0; i <= 9; i++) { const s = .2 + (e.len - .4) * i / 9; fin(b, e, s - .16, s + .16, 5, 11.7, 0, .75, WHITE); }
  for (const x of [X0, X1 - 1.2]) addBox(b, x, x + 1.2, low, T, B, Z, WHITE);
  addBox(b, X0, X1, 11.7, T, Z - 1.6, Z, WHITE, 0, { bottom: true }); addBox(b, X0 + .01, X1 - .01, 11.95, 12.35, Z - .02, Z + .05, BLUE); addBox(b, X0, X1, 11.7, T - 1, B, B + .5, WHITE); addBox(b, X0, X1, T - 1, T - .9, B, Z - 1.5, 0x9b9d99);
  // Track side of the ground floor: panelled wall with doors to the platforms.
  const k = edge([-18, B - .02], [X1, B - .02], 1); panels(L, k, 0, k.len, low, 11.7, 0xc6c5be, { w: 3, h: 1.4 }); for (let i = 0; i < 8; i++) { const s = 3 + i * 6; k.quad(b, s - 1.5, s + 1.5, y0, 3.1, .04, i % 3 ? PANE : WARM, i % 3 ? GLASS : GLOW); fin(d, k, s - .05, s + .05, y0, 3.1, .04, .12, FRAME); fin(b, k, s - 1.8, s + 1.8, 3.1, 3.35, 0, .7, GREY); }
  for (const x of [X0, X1]) { const s = x === X0 ? -1 : 1, f = edge([x, s > 0 ? B : Z], [x, s > 0 ? Z : B], 1); for (let y = 10; y < 14; y += 1.4) f.quad(d, 0, f.len, y, y + .05, .02, 0x9b9c98); }
  addBox(b, 1, 17, T, T + .35, Z - 1.3, Z - .5, GREY); name(b, 2.7, T + .5, Z - .8, 3.4); for (const x of [3, 6.4, 9.6, 12.8, 15.6]) { addBox(b, x - .06, x + .06, T + .3, T + 3.8, Z - 1.06, Z - .96, GREY); addStrut(d, [x, T + 3.4, Z - 1], [x, T, Z - 3.2], .05, GREY); } for (const y of [1.2, 3.1]) addBox(b, 2.6, 16, T + y, T + y + .1, Z - 1.02, Z - .92, GREY);
  // Entrance canopy across the hall with slender posts, then a lower one along the right wing.
  addBox(b, X0 + 2, X1 - 2, 4.5, 5, Z - .9, Z + 5.2, WHITE, 0, { bottom: true }); addBox(b, X0 + 1.98, X1 - 1.98, 4.62, 4.86, Z + 5.18, Z + 5.26, BLUE);
  for (let i = 0; i < 6; i++) { const x = X0 + 4 + i * 6.8; column(b, x, Z + 4.2, low, 4.5, .2, GREY, 8); addBox(b, x + 2.9, x + 3.9, 4.43, 4.48, Z + 2, Z + 2.3, WARM, GLOW, { bottom: true, top: false }); }
  addBox(b, 33, 79, 3.7, 3.95, F - 1.2, F + 2.6, 0xc7cbca, 0, { bottom: true }); for (let i = 0; i < 8; i++) column(b, 34 + i * 6.3, F + 2.2, low, 3.7, .1, GREY, 6);
  for (let i = 0; i <= 8; i++) fin(d, e, 6 + i * 3.2, 6.1 + i * 3.2, y0, 2.9, .02, .14, 0x6d7678);
  addBox(b, X0 + 1, X1 - 1, low, y0, Z - 1, Z + 5.6, STONE); steps(b, X0 + 1, X1 - 1, Z + 5.6, y0, 2, 1, 0xb7b2a7, .4, .15); for (let i = 1; i < 14; i++) addBox(d, X0 + 1 + i * 2.85, X0 + 1.04 + i * 2.85, y0, y0 + .012, Z, Z + 5.6, 0x8f8a80); for (let i = 0; i < 20; i++) addBox(d, X0 + 3 + i * 1.95, X0 + 4.6 + i * 1.95, y0, y0 + .02, Z + 4.6, Z + 4.95, 0xb99c4c);
  // Concourse over the tracks on piers that stand between them.
  const CX0 = -34.9, CX1 = 15, C0 = -55, y1 = 7.2, y2 = 14; const C = rect(CX0, CX1, C0, B);
  walls(C, (g, i) => { if (i === 2) { panels(L, g, 0, g.len, top - 1, y2, WHITE, { w: 3, h: 1.4 }); return; } g.quad(b, 0, g.len, y1 - 1.1, y1, 0, GREY); bands(L, g, { ...W, y0: y1, floors: 1, h: 5.4, low: y1, bay: 5.2, band: 1.5, lit: (c) => c % 3 === 1 }); fin(b, g, 0, g.len, y1 + 5.4, y2, -.25, .3, WHITE); fin(b, g, 0, g.len, y1 - .3, y1 - .02, 0, .3, GREY); });
  parapet(b, C, y2, .8, WHITE, 0xa3a5a1); slab(b, C, y1 - 1.1, 0x8b8e8c, { down: true });
  for (const z of [-45, -28.6, -12.2, 1]) { for (let i = 0; i < 6; i++) { const x = CX0 + 3 + i * 8.8; addBox(b, x - .45, x + .45, low, y1 - 2, z - .45, z + .45, 0xb6b4ac, 0, { top: false }); } addBox(b, CX0 + .5, CX1 - .5, y1 - 2.1, y1 - 1.05, z - .6, z + .6, 0xa9a8a1, 0, { bottom: true }); }
  for (const z of [-45, -28.6, -12.2]) for (const x of [-22, -4.4]) addBox(b, x - 1.5, x + 1.5, y1 - 2.25, y1 - 2.12, z - .15, z + .15, WARM, GLOW, { bottom: true, top: false });
  // Raised roof lights and machines.
  for (const x of [-26, -10, 6]) { addBox(b, x - 4, x + 4, y2, y2 + 1.7, -46, -20, FRAME); for (const s of [-4.03, 4.03]) addBox(b, x + Math.min(s, s * .99), x + Math.max(s, s * .99), y2 + .5, y2 + 1.4, -45, -21, PANE, GLASS); for (let i = 1; i < 8; i++) addBox(d, x - 4.06, x + 4.06, y2 + .4, y2 + 1.76, -46 + i * 3.25 - .06, -46 + i * 3.25 + .06, GREY); }
  plant(L, -24, -8, y2, 6, 5, 2.4); plant(L, -4, -6, y2, 5, 5, 2.4); plant(L, 9, 14, T - .9, 6, 4, 1.6); plant(L, 50, 14, top, 5, 5, 2); plant(L, 68, 14, top, 4, 4, 1.8);
  // Lift core on the right of the concourse, reaching the ground.
  addBox(b, 15, 19, low, y2 + 1.6, -4, 2.4, WHITE); addBox(b, 15.6, 18.4, .3, y2, -4.06, -3.96, PANE, GLASS); for (let i = 1; i < 9; i++) addBox(d, 14.96, 19.04, i * 1.6, i * 1.6 + .05, -4.08, 2.44, GREY, 0, { top: false });
  poles(L, [36, 38.6, 41.2], 33, 10); for (const x of [-24, 48, 66]) { addBox(b, x - .07, x + .07, -1, 5, 31, 31.14, 0x6c7072); addBox(b, x - .6, x + .6, 5, 5.12, 30.9, 31.24, 0x6c7072); addBox(b, x - .5, x + .5, 4.95, 5, 30.95, 31.2, WARM, GLOW, { bottom: true }); }
  turn(L, -49);
}
