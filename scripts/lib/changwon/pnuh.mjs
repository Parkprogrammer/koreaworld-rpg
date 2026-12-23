// University hospital in Yangsan: broad treatment block with a glass lobby, two ward slabs beside it and a rear research wing.
import { addBox, addStrut, edge, walls, ribbon, slab, ringArea, GLASS, GLOW } from '../leveled-kit.mjs';
import { panels, fin, parapet, plant, curtain, bands, rect } from './modern.mjs';
import { column, turn } from './giwa.mjs';

const WHITE = 0xd3d1ca, TILE = 0xb8a994, TAN = 0xc9bba6, GREY = 0xa4a9aa, STONE = 0xaca598, FRAME = 0xbcc2c3, PANE = 0x5d7887, WARM = 0xa9a493, low = -5, y0 = .4;

/** Window floors round a ring. Long sides get piers and full height mullions, short ends a wall with one window strip. */
function block(L, ring, floors, h, { wall = WHITE, pier = TAN, bay = 6.2, skip = [], ends = TILE, from = y0, seed = 0 } = {}) {
  const { b, d } = L, top = from + floors * h, lit = (c, f) => (c * 5 + f * 7 + c * f + seed) % 6 === 0;
  walls(ring, (e, i) => {
    if (skip.includes(i)) return;
    if (e.len < 32) { panels(L, e, 0, e.len, from === y0 ? low : from, top, ends, { w: 3.2, h: h / 2 }); if (e.len < 9) return; const m = e.len / 2;
      e.quad(b, m - 1.5, m + 1.5, from + 1, top - .9, .05, PANE, GLASS); for (let f = 1; f < floors; f++) fin(b, e, m - 1.5, m + 1.5, from + f * h - .2, from + f * h + .9, .05, .16, wall); fin(d, e, m - .05, m + .05, from + 1, top - .9, .05, .2, FRAME); return; }
    bands(L, e, { y0: from, floors, h, low: from === y0 ? low : from, bay, band: 1.5, wall, pier, pierW: .9, out: .3, glass: PANE, lit, mull: 1, frame: FRAME });
    const n = Math.round(e.len / bay), w = e.len / n; for (let c = 0; c < n; c++) for (const k of [1 / 3, 2 / 3]) fin(d, e, (c + k) * w - .05, (c + k) * w + .05, from + 1.5, top, -.25, -.08, FRAME);
  });
  return top;
}

export function pnuh(L) {
  const { b, d } = L;
  // Treatment block, 26 m in the map.
  const P = [[-10, -41.7], [40.6, -39.6], [41.1, -46.5], [54.2, -50.2], [53, 54.3], [-10.2, 52]], top = block(L, P, 6, 4.2, { skip: [], seed: 1 });
  parapet(b, P, top, 1.1, WHITE);
  // Ward slabs: 40 m on the hill side, 33 m on the street side.
  const A = rect(67.4, 91.8, -.6, 96.8), ta = block(L, A, 9, 4.1, { bay: 7, seed: 2 }); parapet(b, A, ta, 1.1, WHITE);
  const C = rect(-47.4, -19.2, -1.5, 91.3), tc = block(L, C, 7, 4.3, { bay: 7.1, seed: 4 }); parapet(b, C, tc, 1.1, WHITE);
  const R = rect(64.5, 90, -78, -12.4), tr = block(L, R, 4, 4.3, { bay: 6.5, seed: 3 }); parapet(b, R, tr, 1, WHITE);
  // Stair towers in tile break the long ward fronts.
  for (const [x0, x1, z0, z1, t] of [[64.6, 67.4, 42, 52, ta + 3], [91.8, 94, 42, 52, ta + 3], [-19.2, -17, 36, 46, tc + 3], [-49.6, -47.4, 36, 46, tc + 3]]) { walls(rect(x0, x1, z0, z1), e => { panels(L, e, 0, e.len, low, t, TILE, { w: 2.5, h: 2.05 }); if (e.len > 5) { e.quad(b, 4.1, 5.9, 2, t - 2, .05, PANE, GLASS); for (let y = 5; y < t - 3; y += 4.1) fin(b, e, 4.1, 5.9, y, y + .5, .05, .14, WHITE); } }); parapet(b, rect(x0, x1, z0, z1), t, .5, WHITE); }
  addBox(b, 67.4, 91.8, ta, ta + 3, 42, 52, TILE); addBox(b, -47.4, -19.2, tc, tc + 3, 36, 46, TILE);
  // Light crowns: thin roof frames over the ward slabs.
  for (const [x0, x1, z0, z1, y] of [[68.4, 90.8, 56, 95.8, ta], [-46.4, -20.2, 50, 90.3, tc]]) { for (const x of [x0, x1]) { addBox(b, x - .2, x + .2, y + 3, y + 3.5, z0, z1, WHITE, 0, { bottom: true }); for (let i = 0; i <= 5; i++) { const z = z0 + .3 + (z1 - z0 - .6) * i / 5; addBox(b, x - .15, x + .15, y, y + 3, z - .15, z + .15, WHITE, 0, { top: false }); } } addBox(b, x0, x1, y + 3, y + 3.5, z1 - .3, z1 + .1, WHITE, 0, { bottom: true }); }
  // Lobby fanning out to the street, three storeys of glass under a thick white roof.
  const F = [[47, 53.5], [47, 72.6], [32.1, 72.6], [24.3, 73.4], [2.8, 75.6], [-7.4, 77.4], [-10.7, 56.9], [-10.7, 51.5]], H = 14.6;
  walls(F, (e, i) => { if (i > 5 || i === 7) return; e.quad(b, 0, e.len, low, y0, .05, STONE);
    curtain(L, e, 0, e.len, y0, 12.6, { step: 2.4, rows: 5, depth: 0, glass: 0x6e8d98, frame: FRAME, lit: (c, r) => r < 2 ? (c + i) % 3 !== 1 : r === 3 && (c + i) % 4 === 0, glow: WARM }); fin(b, e, 0, e.len, 5.1, 5.7, 0, .35, WHITE); });
  const over = [[48.5, 53.5], [48.5, 75], [32, 75.3], [24.5, 76.1], [3, 78.3], [-9.6, 80.6], [-13.4, 56], [-13.4, 52]]; const s = ringArea(over) > 0 ? 1 : -1;
  over.forEach((p, i) => { if (i === 7) return; const e = edge(p, over[i + 1], s); e.quad(b, 0, e.len, 12.6, H, 0, WHITE); }); slab(b, over, 12.6, 0xbab6ad, { down: true }); slab(b, over, H, 0xa3a39d);
  for (const [x, z] of [[44, 73.9], [36, 74], [28, 74.6], [20, 75.4], [12, 76.2], [4, 77], [-6, 78.8]]) column(b, x, z, low, 12.6, .38, WHITE, 8);
  // Drop off canopy, doors, kerb and lamps.
  addBox(b, 8, 34, 4.4, 5, 75, 89, WHITE, 0, { bottom: true }); addBox(b, 7.98, 34.02, 4.55, 4.85, 88.98, 89.06, 0x4f7f8f); for (const x of [10, 21, 32]) for (const z of [81, 87.6]) column(b, x, z, low, 4.4, .3, GREY, 8); for (const x of [14, 21, 28]) for (const z of [79, 84.5]) addBox(b, x - .4, x + .4, 4.33, 4.38, z - .4, z + .4, WARM, GLOW, { bottom: true, top: false });
  addBox(b, 4, 38, low, .18, 73, 82, STONE); for (let i = 1; i < 12; i++) addBox(d, 4 + i * 2.8, 4.04 + i * 2.8, .18, .192, 76, 82, 0x8f897d); for (let i = 0; i < 16; i++) addBox(d, 5 + i * 2, 6.6 + i * 2, .18, .2, 81.2, 81.55, 0xb99c4c);
  // Rooftop: skylight over the inner hall, machines.
  addBox(b, 8, 34, top, top + 2.6, -20, 26, WHITE); addBox(b, 9, 33, top + 2.6, top + 3.6, -19, 25, 0x7e97a1, GLASS); for (let i = 0; i <= 11; i++) addBox(d, 8.9, 33.1, top + 2.6, top + 3.68, -19.05 + i * 4, -18.9 + i * 4, FRAME); for (let i = 1; i < 6; i++) addBox(d, 8.9 + i * 4, 9.05 + i * 4, top + 3.6, top + 3.7, -19, 25, FRAME);
  for (const [x, z, y] of [[-2, -28, top], [-2, 10, top], [45, -30, top], [45, 5, top], [45, 36, top], [0, 40, top], [80, 20, ta], [-33, 15, tc], [77, -30, tr], [77, -58, tr]]) plant(L, x, z, y, 6, 8, 2.8);
  // Glazed links between the blocks.
  for (const [x0, x1, z0, z1, y, h] of [[53, 67.5, 14, 20, 9, 7.6], [-19.3, -10, 20, 26, 9, 7.6], [73, 82, -12.6, -.4, 0, 8.4]]) { addBox(b, x0, x1, y, y + h, z0, z1, 0x688591, GLASS); for (const k of [0, h / 2, h]) addBox(b, x0, x1, y + k - .3, y + k + .3, z0 - .15, z1 + .15, WHITE, 0, { bottom: true }); const long = x1 - x0 > z1 - z0; for (let i = 1; i < 6; i++) { const t = i / 6; if (long || y) addBox(d, x0 + (x1 - x0) * t - .05, x0 + (x1 - x0) * t + .05, y, y + h, z0 - .08, z1 + .08, FRAME); else addBox(d, x0 - .08, x1 + .08, y, y + h, z0 + (z1 - z0) * t - .05, z0 + (z1 - z0) * t + .05, FRAME); } }
  // Emergency entrance at the end of the street side ward: low canopy with a red edge.
  addBox(b, -44, -24, 4.2, 4.7, 91.3, 99, WHITE, 0, { bottom: true }); addBox(b, -44.05, -23.95, 4.3, 4.6, 98.98, 99.06, 0xa8443c); for (const x of [-42.5, -25.5]) column(b, x, 97.8, low, 4.2, .28, GREY, 8); addBox(b, -39, -29, y0, 3.8, 91.3, 91.6, WARM, GLOW); for (let i = 0; i <= 5; i++) addBox(d, -39.05 + i * 2, -38.95 + i * 2, y0, 3.8, 91.6, 91.68, FRAME); for (const x of [-38, -30]) addBox(b, x - .4, x + .4, 4.12, 4.18, 95, 95.8, WARM, GLOW, { bottom: true, top: false });
  // Plain blue sign fields with a white cross, no lettering.
  for (const [x, z, y] of [[-33.3, 91.45, tc - 5.4], [79.6, 96.95, ta - 5.6]]) { addBox(b, x - 2.4, x + 2.4, y, y + 4.8, z - .1, z + .2, 0x3f7186); addBox(b, x - .5, x + .5, y + .9, y + 3.9, z + .2, z + .28, WHITE); addBox(b, x - 1.5, x + 1.5, y + 1.9, y + 2.9, z + .2, z + .27, WHITE); }
  turn(L, 225);
}
