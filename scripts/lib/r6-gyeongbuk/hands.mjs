// Hand of Harmony at Homigot, Pohang: a left hand on the sunrise square and a right hand rising from the sea, palms facing each other.
// Known: put up in 1999, bronze, sea hand 8.5 m and land hand 5.5 m high (https://www.famtimes.co.kr/news/articleView.html?idxno=706313).
// Estimated: exact spots (the map has neither; the sea hand from its usual map point about 40 m off the shore, the land hand on the
// open square west of the shore road), finger pose, sizes across, the round stone base and the surface colours.
import { createLeveled, lathe, addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { addHand, bronze } from './hand-shape.mjs';
import { tone } from './hanok.mjs';

const SEA = { x: 86, z: -3, y: -4.4 };
export const SITE = { lat: 36.076518, lon: 129.569137, dem: 5.7, h: 6.1, near: 1500, r: 95 };
export const POLY = [[-6, -6], [6, -6], [6, 6], [-6, 6]];

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .55, metal: .15 } }), { b, d } = L;
  // Unit x (thumb) runs south for both, the palm looks at the other hand.
  const hand = (H, x, y, z, face, opt) => addHand(b, p => [x + p[2] * H * face, y + p[1] * H, z + p[0] * H], g => [g[2] * face, g[1], g[0]], opt);
  const h1 = 5.5 / .99, h2 = 8.5 / .99;
  hand(h1, 0, .55, 0, 1, { base: -.1, tone: bronze({ base: 0x6f604a, light: 0x94835f }) });
  hand(h2, SEA.x, SEA.y, SEA.z, -1, { base: -.14, tone: bronze({ base: 0x655946, dark: 0x37342e, light: 0x857862, gulls: .75 }) });
  // Land: round granite steps and a low ring.
  const g = 0xaaa59a;
  lathe(b, 0, 0, [[4.6, -1.6], [4.6, .18], [3.6, .18], [3.6, .36], [2.3, .36], [2.2, .56], [0, .56]], g, { sides: 28 });
  for (let i = 0; i < 28; i++) { const a = i / 28 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = (r0, r1, y) => { const w = .012; d.pushQuad(0, [c * r0 - s * w, y, s * r0 + c * w], [c * r1 - s * w, y, s * r1 + c * w], [c * r1 + s * w, y, s * r1 - c * w], [c * r0 + s * w, y, s * r0 - c * w], 0x7c776e, [0, 1, 0]); }; q(3.62, 4.58, .19); if (i % 2) q(2.32, 3.58, .37); }
  // Low name stone beside the steps, left blank.
  addBox(b, 3.4, 3.8, -.8, .95, 4.4, 5.9, tone(g, .85)); d.pushQuad(0, [3.81, .3, 5.75], [3.81, .85, 5.75], [3.81, .85, 4.55], [3.81, .3, 4.55], 0x3d3f41, [1, 0, 0]);
  // Sea: the concrete footing just breaks the surface.
  addPolyFrustum(b, { cx: SEA.x, cz: SEA.z, y0: SEA.y - 5, y1: SEA.y + .22, r0: 2.5, r1: 2.3, sides: 10, hex: 0x6f6d64 });
  return L;
}
export const COLL = () => [[-1.1, 1.1, -1.4, 1.6, 6], [-3.6, 3.6, -3.6, 3.6, .36], [3.4, 3.8, 4.4, 5.9, 1], [SEA.x - 1.6, SEA.x + 1.6, SEA.z - 2, SEA.z + 2, 4.3]];
