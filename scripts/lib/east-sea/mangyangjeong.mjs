// Mangyangjeong, Sanpo-ri, Uljin: one of the eight views of Gwandong, moved to this hill in 1860
// (https://www.ktriptips.com/kor/tourspot/126219). Position and the 12 by 8 m roof outline with its bearing:
// OpenStreetMap footprint (ODbL), 90 m from the published point. Height there 6.5 m.
// Estimated: three by two bays, floor and column heights, painted beams, rail, stone terrace, steps, which side is the front.
import { createLeveled, addPolyFrustum, addBox, GLOW } from '../leveled-kit.mjs';
import { place, rail } from './common.mjs';
import { pavilion, terrace, flight, STONE } from './pavilion.mjs';

export const FRAME = { ry: 1.998 };
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .82, metal: 0 }, emissive: [1, .82, .55], seed: 9 });
  place(L, FRAME, L => {
    const { b, d } = L, X = 7.6, Z0 = -6.2, Z1 = 7.6;
    terrace(L, [[-X, Z0], [X, Z0], [X, Z1], [-X, Z1]], -6, 0);
    flight(b, d, { x0: -1.6, x1: 1.6, z: Z1, y0: -4.2, y1: 0 });
    for (const s of [-1, 1]) rail(L, [[s * 2.1, 0, Z1 - .15], [s * (X - .15), 0, Z1 - .15], [s * (X - .15), 0, Z0 + .15]], { h: 1, gap: 1.7, hex: 0x8b7b69, wide: .09 });
    pavilion(L, { nx: 3, nz: 2, hx: 4.35, hz: 2.55, base: .4, F: 1.75, T: 4.15, ex: 6.05, ez: 4.05, y0: 4.75, y1: 7, gx: 3.75, lower: 'stone', plaque: 2.1 });
    // Stone marker and two ground lamps by the steps.
    addBox(b, 5.1, 6.3, 0, .28, 5.6, 6.3, 0x8f897f); addBox(b, 5.3, 6.1, .28, 1.55, 5.8, 6.1, STONE);
    for (const s of [-1, 1]) { addPolyFrustum(b, { cx: s * 3, cz: 6.7, y0: 0, y1: .5, r0: .1, r1: .1, sides: 6, hex: 0x54585a, capTop: false }); addBox(b, s * 3 - .12, s * 3 + .12, .5, .68, 6.58, 6.82, 0xc9bc98, GLOW); }
  });
  return L;
}
