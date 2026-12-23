// Wolsongjeong, Pyeonghae, Uljin: one of the eight views of Gwandong. The present building of 1980 follows
// Goryeo forms and replaced a concrete one of 1964 (https://www.ktriptips.com/kor/tourspot/126220).
// Position, bearing and the 16 by 7 m outline 9.5 m high: OpenStreetMap footprint (ODbL).
// Estimated: five by three bays, floor and column heights, painted beams, rail, stair, steps, which side is the front.
import { createLeveled, addPolyFrustum, addBox, slab, walls, GLOW } from '../leveled-kit.mjs';
import { place } from './common.mjs';
import { pavilion, flight, STONE } from './pavilion.mjs';

export const FRAME = { ry: -1.215 };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: 0 }, emissive: [1, .82, .55], seed: 10 });
  place(L, FRAME, L => {
    const { b, d } = L, X = 9.4, Z0 = -5.4, Z1 = 8.4, ring = [[-X, Z0], [X, Z0], [X, Z1], [-X, Z1]];
    // Low earth court edged with granite.
    walls(ring, e => { e.quad(b, 0, e.len, -3, .16, 0, 0x99938a); e.bar(b, 0, e.len, .02, .18, 0, .12, STONE); }); slab(b, ring, .16, 0xb3a68f);
    flight(b, d, { x0: -1.8, x1: 1.8, z: Z1 + .1, y0: -.55, y1: .16 });
    pavilion(L, { nx: 5, nz: 3, hx: 6.7, hz: 2.7, base: .55, F: 3.35, T: 5.75, ex: 8.3, ez: 4.25, y0: 6.35, y1: 8.95, gx: 6, lower: 'stone', r: .2, plaque: 2.6, stairW: 1.9 });
    for (const s of [-1, 1]) for (const z of [Z1 - .8, Z0 + .8]) { addPolyFrustum(b, { cx: s * 8.6, cz: z, y0: .16, y1: .62, r0: .1, r1: .1, sides: 6, hex: 0x54585a, capTop: false }); addBox(b, s * 8.6 - .13, s * 8.6 + .13, .62, .8, z - .13, z + .13, 0xc9bc98, GLOW); }
    addBox(b, 5.6, 7.1, .16, .42, 6.5, 7.3, 0x8f897f); addBox(b, 5.9, 6.8, .42, 1.9, 6.75, 7.05, STONE);
  });
  return L;
}
