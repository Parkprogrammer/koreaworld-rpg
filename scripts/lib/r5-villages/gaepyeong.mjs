// Iltu old house in Gaepyeong village, Hamyang. Published (encykorea.aks.ac.kr E0062205, dapsa.kr p=23095):
// raised gate with a row of honour plaques and rooms on both sides; to its north-east the L-shaped men's
// hall on a high stone base with a raised pavilion room thrust forward, corner props and a rock garden;
// a one-bay gate and a middle gate lead to the straight eight-bay women's house, a three-bay lower house
// on its left; storehouse, shrine and an inner men's house of four bays behind.
// Women's house, men's hall, inner men's house, storehouse and shrine stand on their OpenStreetMap
// outlines (ODbL, read as eave lines). Estimated: all heights, bay widths, which side the hall faces,
// and the gate, middle gate range, lower house and walls, which the map lacks.
// Local frame: x to the east end, z to the front (south); y = 0 at 171.9 m.
import { createLeveled, addBox, addPolyFrustum } from '../leveled-kit.mjs';
import { C, steps, tone, masonry, outEdges, body } from './hanok.mjs';
import { place, tileWall, wing, room, board, heights, line } from './parts.mjs';
import { shed } from './light.mjs';
import { pavilionRoom } from './hall.mjs';
import { gateRange, yardGate, jars, gardenRock } from './gate.mjs';

export const RY = -.196;
export const ground = heights(-36, -36, 8, [
  [2.3, 2.1, 2, 1.5, .9, .4, .1, -.3, -1.1, -2.2], [2.2, 2, 1.7, 1.1, .4, .2, .1, -.2, -.8, -1.7], [2.3, 1.8, 1.2, .6, .1, 0, 0, 0, -.2, -1], [2.3, 1.4, .7, .3, .1, 0, .1, .3, .4, 0], [2.2, 1.1, .4, .1, 0, .2, .4, .7, 1, .8],
  [2.1, 1.2, .5, .1, -.1, .1, .6, 1.1, 1.3, 1.1], [1.8, 1.2, .6, .3, 0, .1, .6, 1.1, 1.4, 1.2], [1.4, .8, .4, .2, .2, .1, .3, .8, 1.1, .9], [1.1, .5, 0, -.1, -.3, -.4, -.2, .3, .5, .4], [.9, .6, 0, -.4, -.8, -.9, -.8, -.3, -.1, -.3], [1, .8, .2, -.4, -.7, -.8, -.9, -.8, -.7, -.9]]);
export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, emissive: [.95, .74, .44], seed: 5 }), { b, d } = L, W = tone(C.wood, .94);
  place(L, { ry: RY }, () => {
    // Women's house: eight bays in one straight range, facing south.
    place(L, { x: -6.75, z: 2.35 }, () => { const y = 1.15; room(L, { bays: 8, w: 18.8, z: 4.6, y, h: 2.65, r: .15, deep: -1, out: [.4, .8], sides: { front: ['plank', 'door', 'door', 'open', 'open', 'door', 'door', 'window'], back: ['plaster', 'window', 'plaster', 'plank', 'plank', 'plaster', 'window', 'plaster'], left: 'plaster', right: 'window' }, opt: { bars: 3, lit: true } });
      for (const x of [-2.35, 2.35]) b.pushQuad(0, [x, y, -2.3], [x, y, 2.3], [x, y + 2.4, 2.3], [x, y + 2.4, -2.3], C.plaster, [1, 0, 0]);
      wing(L, 10.25, 3.3, y + 2.6, 2.25, { kind: 'paljak', nu: 4, wx: 9.4, wz: 2.35, g: .42, gap: 1.45, lift: .3 }); for (const x of [-4.7, 5]) steps(b, x - .8, x + .8, 3.12, 4, .05, y - .3, 2, 0x9d9587); });
    // Men's hall, facing east on a high base, its pavilion room thrust forward at the north end.
    place(L, { x: 9.15, z: 7, ry: Math.PI / 2 }, () => {
      const y = 2.75, x0 = 7.7, base = y - .5; outEdges(-8, 8, -3, 3.1).forEach((e, i) => { if (i === 0 || i === 3) masonry(b, e, { y0: .5, y1: base - .16, course: .62, len: 1.9, seed: 21 + i, hex: 0xa39b8c }); else e.quad(b, 0, e.len, .5, base - .16, 0, 0x968e80); e.quad(b, 0, e.len, -1.2, .5, 0, 0x8d8678); e.bar(b, -.06, e.len + .06, base - .16, base, -.4, .06, 0xb0a99b); });
      b.pushQuad(0, [-7.8, base - .01, -2.8], [-7.8, base - .01, 2.9], [7.8, base - .01, 2.9], [7.8, base - .01, -2.8], 0xb0a48c, [0, 1, 0]);
      const xs = line(6, x0 * 2), f = { round: 4, lite: true, wood: W, base: .02, head: .26 };
      addBox(b, -x0, x0, y - .2, y, -2.45, 2.4, W, 0, { bottom: true });
      body(L, { xs, zs: [-2.45, 1.15], y0: y, y1: y + 2.6, r: .14, ...f, sides: { front: ['door', 'open', 'open', 'door', 'door', 'door'], back: ['window', 'plank', 'plank', 'plaster', 'window', 'plaster'], left: 'plaster', right: 'window' }, opt: { bars: 3, lit: true } });
      b.pushQuad(0, [xs[1], y, -2.4], [xs[1], y, 1.1], [xs[1], y + 2.4, 1.1], [xs[1], y + 2.4, -2.4], C.plaster, [1, 0, 0]); b.pushQuad(0, [xs[3], y, -2.4], [xs[3], y, 1.1], [xs[3], y + 2.4, 1.1], [xs[3], y + 2.4, -2.4], C.plaster, [1, 0, 0]);
      for (const x of xs.slice(0, 5)) { addPolyFrustum(b, { cx: x, cz: 2.3, y0: base, y1: y + 2.6, r0: .15, r1: .14, sides: 5, hex: W, capTop: false }); addPolyFrustum(d, { cx: x, cz: 2.3, y0: base - .02, y1: base + .2, r0: .3, r1: .24, sides: 6, hex: C.granite }); }
      addBox(b, -x0 - .1, 2.7, y + 2.32, y + 2.6, 2.2, 2.4, W, 0, { bottom: true });
      wing(L, 8.85, 3.6, y + 2.5, 2.35, { kind: 'paljak', nu: 4, wx: x0, wz: 2.45, g: .44, gap: 1.45, lift: .34, ridgeLift: .18, rafters: 1.7 }); board(L, -2.6, y + 2.1, 1.3, 1.5, .5);
      steps(b, -4.2, -2.4, 3.14, 5.3, .75, base, 5, 0xa59d8e); addBox(b, -4, -2.6, base, base + .25, 2.5, 2.95, 0x958d7f);
      place(L, { x: 5.35, z: 4.1 }, () => pavilionRoom(L, { y, gap: 1.4 }));
    });
    // Inner men's house: four bays, facing east.
    place(L, { x: 17.8, z: -24.4, ry: Math.PI / 2 }, () => shed(L, { bays: 5, w: 13.6, z: 5, y: .9, h: 2.5, side: .95, over: 1.2, deep: -1.6, out: [.4, .8], front: ['door', 'plank', 'door', 'door', 'plank'], back: ['plaster', 'window'] }));
    // L-shaped storehouse behind the women's court.
    place(L, { x: 3.2, z: -27.6 }, () => shed(L, { bays: 4, w: 11.6, z: 4.6, y: .6, deep: -1.2, over: 1.05, front: ['plaster', 'plank', 'plank', 'plank'] }));
    place(L, { x: .4, z: -21.8, ry: Math.PI / 2 }, () => shed(L, { bays: 2, w: 5.4, z: 3.9, y: .6, h: 2.25, deep: -1.2, front: ['plank'], ends: [1, 0] }));
    // Shrine with its own wall.
    place(L, { x: 7.5, z: -13, ry: Math.PI / 2 }, () => shed(L, { bays: 3, w: 5, z: 2.5, y: 1, h: 2.3, deep: -1, over: .65, front: ['plank'], gap: .8 }));
    // Lower house on the left of the women's court, facing east.
    place(L, { x: -21, z: 13, ry: Math.PI / 2 }, () => shed(L, { bays: 3, w: 8.4, z: 3.7, y: 1.15, deep: -1, over: .9, out: [.3, .7], front: ['door', 'plank', 'door'], back: ['plaster', 'window'] }));
    // Middle gate range between the outer yard and the women's court.
    place(L, { x: -9, z: 21 }, () => gateRange(L, { y: .75, deep: -1.4, half: 1.15, t: 2.9, lift: 1.15, spikes: false, sign: false, left: { bays: 2, w: 5.4, front: ['plank', 'plaster'] }, right: { bays: 3, w: 8, front: ['open', 'door', 'window'] }, frontSteps: 0 }));
    // Raised gate facing the paved lane.
    place(L, { x: 12, z: 29.4 }, () => gateRange(L, { y: .75, deep: -1.6, t: 4.1, plaques: 5, sign: false, left: { bays: 2, w: 5.2 }, right: { bays: 2, w: 5.2, front: ['plaster', 'window'] } }));
    const g = ground;
    tileWall(L, [[5, 29.4], [-25, 29.4], [-25, 12], [-25, -11], [-6, -11], [-6, -32.5]], g, { seed: 1, h: 1.7, len: 15 }); tileWall(L, [[-6, -32.5], [23.5, -32.5], [23.5, 29.4], [18.9, 29.4]], g, { seed: 2, h: 1.7, len: 15 });
    tileWall(L, [[-16, 21], [-25, 21]], g, { seed: 3, h: 1.6, len: 15 }); tileWall(L, [[3.8, 17], [2.6, 17], [2.6, 22.5], [2.6, 27.9]], g, { seed: 4, h: 1.5, len: 7 }); tileWall(L, [[.3, 21], [2.6, 21]], g, { seed: 6, h: 1.5 });
    place(L, { x: 4.85, z: 17 }, () => yardGate(L, { y: .5 })); tileWall(L, [[5.9, 17], [7.5, 17]], g, { seed: 7, h: 1.5 });
    tileWall(L, [[12.6, -8], [23.5, -8]], g, { seed: 8, h: 1.5, len: 11 }); tileWall(L, [[4.6, -8.4], [4.6, -17.6], [11, -17.6]], g, { seed: 9, h: 1.4, len: 11 });
    for (const [x, z, r, h, s] of [[18.6, 12.6, .9, 1.3, 1], [19.7, 13.8, .7, .8, 2], [18.2, 14.4, .6, .6, 3]]) gardenRock(L, x, z, g(x, z), r, h, s);
    jars(L, -16, -4.6, .15, 2);
    // Flagstones from the gate to the hall and to the yard gate.
    for (let i = 0; i < 14; i++) { const [x, z] = i < 9 ? [12.6 + i * .5, 26.6 - i * 1.15] : [10.6 - (i - 9) * .95, 26 - (i - 9) * 1.15], y = g(x, z) + .1; b.pushQuad(0, [x - .55, y, z - .32], [x - .5, y, z + .34], [x + .52, y, z + .3], [x + .46, y, z - .36], tone(0x9c9587, .94 + .04 * (i % 4)), [0, 1, 0]); }
  });
  return L;
}
