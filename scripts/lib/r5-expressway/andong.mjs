// Andong rest area, Busan-bound side of the Jungang Expressway (36.55324, 128.64197).
// Mapped (OSM, ODbL): one hall of 70.5 x 30.5 m, 4.5 m to the eaves, long side toward the parking
// lot in the east. Estimated: the look of an Andong gentry house with a raised middle like a
// high gate, two parallel tiled roofs, bare timber, white plaster, stone footing, and fittings.
import { addBox, ribbon, GLOW } from '../leveled-kit.mjs';
import { newModel, place, glazed, stall, bench, planter, lamp, sides, tiled, ridge } from './parts.mjs';

export const AZ = Math.atan2(.970, .2425);
const PLASTER = 0xd4d0c5, WOOD = 0x7d5f46, DARK = 0x5f4735, STONE = 0xaaa498, TILE = 0x484d53;

/** Timber frame wall: stone footing, plaster, and per bay a lattice window, glass or plain plaster. */
function wall({ b, d }, e, top, n, kind, lit = -1) {
  const w = e.len / n;
  e.quad(b, 0, e.len, 0, top, 0, PLASTER);
  for (let i = 0; i < n; i++) {
    const a = i * w + .14, c = (i + 1) * w - .14, k = kind(i);
    if (k === 'glass' || k === 'door') glazed({ b, d }, e, a, c, .08, top - .95, { cols: 2, o: .05, frame: WOOD, doors: k === 'door' ? [0, 1] : [], sill: k === 'door' ? 0 : .4, lit: () => i === lit });
    else {
      e.quad(b, a, c, 0, .95, .05, STONE);
      for (let r = 0; r < 2; r++) for (let q = 0; q < 5; q++) e.quad(d, a + (q + (r % 2) * .4) * (c - a) / 5.6, a + (q + (r % 2) * .4 + .85) * (c - a) / 5.6, .1 + r * .42, .46 + r * .42, .07, [0x9c9689, 0xb4aea1, 0xa59f93][(q + r + i) % 3]);
      if (k === 'window') {
        const m = (a + c) / 2, h = Math.min(1.1, (c - a) * .36), y0 = 1.35, y1 = top - 1.15, on = i === lit;
        e.quad(b, m - h, m + h, y0, y1, .05, on ? 0xcfc6ae : 0xb9b3a2, on ? GLOW : 0);
        e.bar(b, m - h - .1, m + h + .1, y0 - .1, y0, 0, .12, WOOD);
        for (let q = 0; q <= 8; q++) e.quad(d, m - h + q * h / 4 - .025, m - h + q * h / 4 + .025, y0, y1, .08, DARK);
        for (let q = 1; q < 5; q++) e.quad(d, m - h, m + h, y0 + q * (y1 - y0) / 5 - .025, y0 + q * (y1 - y0) / 5 + .025, .09, DARK);
      }
    }
  }
  for (let i = 0; i <= n; i++) e.bar(b, Math.max(0, i * w - .14), Math.min(e.len, i * w + .14), 0, top, 0, .13, WOOD);
  e.quad(b, 0, e.len, top - .38, top, .14, WOOD);
  e.quad(b, 0, e.len, top - .92, top - .76, .1, WOOD);
}

/** Free-standing square posts with a beam, open to the parking lot. */
function porch({ b, d }, x0, x1, z, y, n) {
  for (let i = 0; i <= n; i++) {
    const x = x0 + (x1 - x0) * i / n;
    addBox(b, x - .15, x + .15, .2, y, z - .15, z + .15, WOOD, 0, { top: false }); addBox(b, x - .27, x + .27, 0, .24, z - .27, z + .27, STONE);
    addBox(d, x - .8, x + .8, y - .16, y, z - .1, z + .1, DARK);
  }
  addBox(b, x0 - .5, x1 + .5, y, y + .32, z - .12, z + .12, WOOD);
}

/** Low yard wall with a tiled coping. */
function yardWall({ b, d }, x0, x1, z) {
  addBox(b, x0, x1, -2.5, 1.35, z - .22, z + .22, 0xb0a58e);
  for (const s of [-1, 1]) b.pushQuad(0, [x0 - .1, 1.75, z], [x1 + .1, 1.75, z], [x1 + .1, 1.35, z + s * .5], [x0 - .1, 1.35, z + s * .5], TILE);
  ridge(b, [[x0 - .1, 1.72, z], [x1 + .1, 1.72, z]], .2, .16, 0x3b4046);
  for (let r = 0; r < 3; r++) for (let x = x0 + .3 + r % 2 * .35; x < x1 - .5; x += .8) d.pushQuad(0, [x, .2 + r * .38, z + .235], [x, .44 + r * .38, z + .235], [x + .5, .44 + r * .38, z + .235], [x + .5, .2 + r * .38, z + .235], 0x8f8a80, [0, 0, 1]);
}

export function build() {
  const L = newModel(15), { b, d } = L;
  addBox(b, -36.5, 37, -7.5, 0, -15.8, 21.5, STONE);
  addBox(b, -36.7, 37.2, -.16, .02, 21.4, 21.75, 0xbdb7aa);

  // Front range: two long wings and the raised middle.
  const wing = { hz: 9.4, eave: 4.45, ridgeY: 9, hip: false, lift: .3, tile: TILE, under: 0x8a6b4f, gable: PLASTER, over: 1.5, nx: 8, ribs: 1.25 };
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -33.8 : 10.5, w = sides(x0, x0 + 23.6, -2.5, 11);
    wall(L, w.front, 4.3, 6, i => ['glass', 'door', 'glass', 'glass', 'door', 'glass'][i], s < 0 ? 2 : 3);
    const g = s < 0 ? w.left : w.right;
    wall(L, g, 4.3, 4, i => i === 1 || i === 2 ? 'window' : 'plain', 2);
    // Posts and tie beam up the gable.
    g.quad(b, 0, g.len, 4.3, 5, .1, WOOD);
    tiled(L, { x: s * 22.9, z: 5.5, hx: 12.7, ...wing });
    porch(L, s < 0 ? -33.4 : 13.2, s < 0 ? -13.2 : 33.4, 13.5, 4.05, 6);
  }
  const m = sides(-10.5, 10.5, -2.5, 11.6);
  wall(L, m.front, 5.6, 5, i => i % 2 ? 'door' : 'glass', 2);
  for (const e of [m.left, m.right, m.back]) e.quad(b, 0, e.len, 0, 6, 0, PLASTER);
  tiled(L, { x: 0, z: 5.7, hx: 12.6, hz: 10.2, eave: 5.9, ridgeY: 11.4, ...{ hip: false, lift: .45, tile: TILE, under: 0x8a6b4f, gable: PLASTER, over: 1.7, nx: 8, ribs: 1.25 } });
  for (const s of [-1, 1]) { // timber pattern on the raised gables
    const x = s * 10.98;
    for (const [z0, z1, y] of [[.6, 10.8, 7.2], [3.4, 8, 8.9]]) b.pushQuad(0, [x, y, z0], [x, y + .3, z0], [x, y + .3, z1], [x, y, z1], WOOD, [s, 0, 0]);
    b.pushQuad(0, [x, 6.4, 5.55], [x, 10.4, 5.55], [x, 10.4, 5.85], [x, 6.4, 5.85], WOOD, [s, 0, 0]);
    const y = 34.02 * s;
    for (const [z0, z1, h] of [[1, 10, 5.5], [3.7, 7.3, 7]]) b.pushQuad(0, [y + s * .1, h, z0], [y + s * .1, h + .28, z0], [y + s * .1, h + .28, z1], [y + s * .1, h, z1], WOOD, [s, 0, 0]);
    b.pushQuad(0, [y + s * .1, 4.8, 5.36], [y + s * .1, 8.3, 5.36], [y + s * .1, 8.3, 5.64], [y + s * .1, 4.8, 5.64], WOOD, [s, 0, 0]);
  }
  porch(L, -10, 10, 14.2, 5.4, 4);
  // Name board under the raised eave.
  addBox(b, -2.6, 2.6, 5, 5.75, 14.36, 14.5, DARK); ribbon(b, [[-2.35, 5.38, 14.53], [2.35, 5.38, 14.53]], .5, 0xd9d3c0);
  for (const x of [-7.5, 7.5]) { addBox(b, x - .22, x + .22, 3.9, 4.6, 13.98, 14.42, 0xe2d3ab, GLOW); addBox(d, x - .28, x + .28, 4.6, 4.68, 13.92, 14.48, DARK); addBox(d, x - .02, x + .02, 4.68, 5.4, 14.18, 14.22, DARK); }

  // Rear range with kitchens and restrooms, a gutter in the valley between.
  const r = sides(-33.8, 33.8, -14.2, -2.5);
  wall(L, r.back, 4.1, 16, i => i % 5 === 2 ? 'plain' : 'window', 6);
  for (const [i, s] of [[2, 1], [7, 1], [12, 1]]) { const a = (i + .5) * r.back.len / 16; r.back.quad(b, a - .9, a + .9, .02, 2.4, .1, 0x6e5642); r.back.bar(d, a - 1.2, a + 1.2, 2.55, 2.68, 0, 1 * s, TILE); }
  for (const e of [r.left, r.right]) { wall(L, e, 4.1, 3, i => i === 1 ? 'window' : 'plain'); }
  tiled(L, { x: .2, z: -9.6, hx: 35.4, ...wing, hz: 6.1, eave: 4.2, ridgeY: 7.4, ribs: 1.5, nx: 10, lift: .3 });
  addBox(b, -35, 35.2, 3.9, 4.42, -4.3, -3.3, 0x8b8f90);
  for (const [x, z] of [[-24, -9.6], [6, -9.6], [22, -9.6]]) { addBox(b, x - .6, x + .6, 7, 9.1, z - .6, z + .6, 0xa98f78); addBox(b, x - .8, x + .8, 9.1, 9.3, z - .8, z + .8, TILE); }

  // Stalls in the open porch, seats and yard walls.
  for (const [i, x] of [-31.8, -24, -16.2, 16.2, 24, 31.8].entries()) stall(L, x, 11.3, 3.2, [0x8a6a4c, 0x6e7f68, 0xa88a50][i % 3], 0);
  for (const x of [-28, -20, -5, 5, 20, 28]) bench(L, x, 17, 2);
  yardWall(L, -36.2, -27, 20.4); yardWall(L, 27.5, 36.7, 20.4);
  planter(L, -23, -15, 19.4, 20.8); planter(L, 15, 23, 19.4, 20.8);
  // Row of storage jars by the south wall.
  for (let i = 0; i < 5; i++) { const x = -35 + (i % 3) * 1.1, z = 17 + Math.floor(i / 3) * 1.2; addBox(d, x - .28, x + .28, 0, .7, z - .28, z + .28, 0x5c4335); addBox(d, x - .34, x + .34, .7, .8, z - .34, z + .34, 0x4c382d); }
  for (const x of [-25.4, 25.6]) lamp(L, x, 20.6, 6.5);
  return place(newModel(15), L, 0, 0, 0, AZ);
}
