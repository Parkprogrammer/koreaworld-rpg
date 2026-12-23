// Haedong Yonggungsa, seaside temple in Gijang. Plan: OpenStreetMap footprints (ODbL) of the main hall,
// the flank hall, the bell pavilion and a lower hall; the main hall faces the sea to the north-east.
// Known: main hall on a stone terrace above the rocks, stone pagoda held by lions, gilt Budai and pigs
// in the court, white standing Gwaneum on the hill behind. Estimated: all heights, bays, colours,
// the exact places of statue, pagoda and stairs.
import { createLeveled, addBox, addPolyFrustum, addTaperedBox, edge, slab, tube, addBlob } from '../leveled-kit.mjs';
import { hall, place, flight, cheek, masonry, spread, stoneRail, steps, gable, frame, stoneBase, PAINT, C } from './hanok.mjs';
import { ball, both, block, rocks, lantern } from './stone.mjs';
import { form, standing, seated, lotus } from './figures.mjs';

const RY = 127.04 * Math.PI / 180, F = 2.2, GOLD = 0xc99a3a, ST = 0xb3ada1, STD = 0x8f8a80;
export const frameOf = { x: 0, z: 0, ry: RY };

/** Three storey stone pagoda with four sitting lions in the base. */
function pagoda(L, x, y, z) {
  const Q = both(L, { x, y, z, s: 1.05 }), { b, d } = Q;
  block(b, 0, -.2, 0, 3, .5, 3, STD); block(b, 0, .3, 0, 2.5, .45, 2.5, ST); block(b, 0, .75, 0, 2.7, .14, 2.7, ST);
  for (const [k, m] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const q = both(Q, { x: k * .78, y: .89, z: m * .78, ry: Math.atan2(k, m) });
    form(q.b, [[0, .3, .36, 0, -.05], [.45, .24, .26], [.78, .2, .2, 0, .08]], ST, { nu: 6, nv: 3 }); ball(q.b, 0, .92, .12, .21, .2, .21, ST, 0);
  }
  addPolyFrustum(b, { y0: .89, y1: 1.95, r0: .3, r1: .24, sides: 6, hex: ST });
  block(b, 0, 1.95, 0, 2.3, .22, 2.3, ST);
  let yy = 2.17, w = 1.3, bh = .95;
  for (let i = 0; i < 3; i++) {
    block(b, 0, yy, 0, w, bh, w, ST, { top: false }); for (const s of [-1, 1]) for (const e of [edge([-w / 2, s * w / 2], [w / 2, s * w / 2], s)]) e.bar(d, .12, w - .12, yy + .1, yy + bh - .1, 0, .03, 0xa39d92);
    yy += bh; const r = w * .92; addTaperedBox(b, -w * .58, w * .58, -w * .58, w * .58, -r, r, -r, r, yy, yy + .2, ST, false); addTaperedBox(b, -r, r, -r, r, -w * .42, w * .42, -w * .42, w * .42, yy + .2, yy + .5, 0xa8a298);
    yy += .5; w *= .84; bh *= .55;
  }
  addPolyFrustum(b, { y0: yy, y1: yy + .2, r0: .3, r1: .34, sides: 6, hex: ST }); addPolyFrustum(b, { y0: yy + .2, y1: yy + 1.15, r0: .08, r1: .05, sides: 4, hex: STD });
  for (let i = 0; i < 3; i++) addPolyFrustum(d, { y0: yy + .35 + i * .22, y1: yy + .43 + i * .22, r0: .22 - i * .04, r1: .22 - i * .04, sides: 6, hex: ST });
}
function pig(L, o) {
  const { b, d } = both(L, o);
  addBlob(b, { x: 0, y: .62, z: 0, rx: .52, ry: .5, rz: .85, hex: GOLD, jit: 0, sub: 1, flattenBottom: .9 }); ball(b, 0, .78, .78, .36, .36, .34, GOLD, 0); addPolyFrustum(both({ b, d }, { y: .72, z: 1 }).b, { y0: -.12, y1: .12, r0: .16, r1: .16, sides: 6, hex: 0xa87c28 });
  for (const k of [-1, 1]) { ball(d, k * .24, 1.08, .72, .13, .16, .07, GOLD, 0); for (const m of [-.45, .45]) block(b, k * .3, -.05, m, .22, .4, .24, GOLD); }
  block(b, 0, -.75, .1, 1.5, .72, 2.4, ST);
}

export function build() {
  const L = createLeveled({ flat: true, seed: 6 }), { b, d } = L;
  place(L, frameOf, () => {
    // Court on a high stone wall, open to the sea side.
    const ring = [[-17, 18], [13.4, 18], [13.4, -10], [-17, -10]], stair = [6, 10];
    slab(b, ring, F, 0xb1a894);
    for (let x = -15; x < 13; x += 2.5) d.pushQuad(0, [x - .02, F + .01, 8.6], [x - .02, F + .01, 18], [x + .02, F + .01, 18], [x + .02, F + .01, 8.6], 0x8f8878, [0, 1, 0]);
    for (let z = 10; z < 18; z += 2) d.pushQuad(0, [-17, F + .012, z - .02], [-17, F + .012, z + .02], [13.4, F + .012, z + .02], [13.4, F + .012, z - .02], 0x8f8878, [0, 1, 0]);
    masonry(b, edge([13.4, 18], [-17, 18], 1), { y0: -9.6, y1: F - .3, course: 1.5, len: 3.3, hex: 0x9d9484, vary: .16, gap: .05, seed: 8 });
    masonry(d, edge([-17, 18], [-17, -10], 1), { y0: -7, y1: F - .3, course: 1.35, len: 3.2, hex: 0x9d9484, o: .03, vary: .16, gap: .05, seed: 9 });
    masonry(d, edge([13.4, -10], [13.4, 18], 1), { y0: -8.5, y1: F - .3, course: 1.35, len: 3.2, hex: 0x9d9484, o: .03, vary: .16, gap: .05, seed: 10 });
    edge([13.4, 18], [-17, 18], 1).bar(b, -.1, 30.5, F - .3, F + .02, -.5, .12, 0xb8b1a4); edge([-17, 18], [-17, -10], 1).bar(b, 0, 28, F - .3, F + .02, -.5, .12, 0xb8b1a4); edge([13.4, -10], [13.4, 18], 1).bar(b, 14, 28, F - .3, F + .02, -.5, .12, 0xb8b1a4);
    stoneRail(L, [[-16.8, F, -2], [-16.8, F, 17.8], [stair[0], F, 17.8]], { gap: 3 }); stoneRail(L, [[stair[1], F, 17.8], [13.2, F, 17.8], [13.2, F, 12.6]], { gap: 3 });
    // Stairs down to the shore path.
    flight(b, stair[0], stair[1], 18, 31, -6.8, F, 20);
    for (const x of [stair[0] - .4, stair[1]]) cheek(b, x, x + .4, 18.1, 31, -6.8, F, -9.5, .5);
    // Main hall.
    const xs = spread(5, 15.4, 1.15), zs = [-5.3, -1.8, 1.8, 5.3];
    hall(L, { xs, zs, y: F + 1.3, h: 4.1, over: 2.7, rise: 4.8, r: .27, bracket: 1.1, out: .8, gapB: 1.45, base: { out: 1.5, y0: F - 1.5 }, leaves: 4, roof: { lift: .75, gap: 1.25, rafters: 1.4, ridgeH: .6, ornament: .9, nu: 6 },
      sides: { front: 'door', back: 'plain', left: ['door', 'plain', 'plain'], right: ['door', 'plain', 'plain'] } });
    addBox(b, -1.3, 1.3, F + 5.05, F + 5.85, 5.75, 5.9, 0x2b2f33); addBox(d, -1.18, 1.18, F + 5.15, F + 5.75, 5.9, 5.93, 0xc8a24a);
    steps(b, -2.6, 2.6, 6.8, 8.9, F, F + 1.3, 5); for (const x of [-3, 2.6]) addBox(b, x, x + .4, F - .1, F + .75, 6.8, 9, 0xb8b2a6);
    for (const x of xs) addPolyFrustum(b, { cx: x, cz: 7.2, y0: F + 4.25, y1: F + 4.75, r0: .2, r1: .2, sides: 5, hex: 0xe9c98c, bucket: 2 });
    // Court: lion pagoda, gilt Budai and pigs, lanterns.
    pagoda(L, -5.4, F, 13); for (const x of [-11.5, .8]) lantern({ b: d }, x, F, 15.6, 1.05);
    const B = both(L, { x: 12, y: F, z: 10.4, ry: -.6 }); block(B.b, 0, 0, 0, 2.6, .7, 2, ST); const bd = both(B, { y: .7 });
    form(bd.b, [[0, 1.15, .85], [.5, 1.2, .95, 0, .05], [1.15, .85, .7], [1.6, .6, .45], [1.75, .25, .24]], GOLD, { nu: 9, nv: 5 }); ball(bd.b, 0, 2.02, .04, .38, .4, .38, GOLD, 0); for (const k of [-1, 1]) { ball(bd.b, k * .95, .95, .25, .3, .5, .3, GOLD, 0); ball(bd.d, k * .36, 1.98, .02, .09, .24, .1, GOLD, 0); ball(bd.d, k * .13, 2.1, .4, .05, .03, .03, 0x5c4316, 0); }
    pig({ b: d, d }, { x: -13.6, y: F + .72, z: 12, ry: .35 }); pig({ b: d, d }, { x: -11.2, y: F + .72, z: 11.4, ry: .1 });
  });
  // Flank hall beside the court, long side to it.
  place(L, { ...at2(19.1, 3.55), y: 0, ry: RY - Math.PI / 2 }, () => {
    stoneBase(L, -8.2, 8.2, -3.6, 3.6, -5.5, F + .5);
    const xs = spread(5, 14.4), zs = [-2.7, 2.7];
    hall(L, { xs, zs, y: F + .5, h: 3.1, over: 1.75, sideOver: 1.5, rise: 2.7, kind: 'matbae', bracket: 0, r: .18, round: 4, leaves: 2, sides: { front: 'door', back: 'plain', left: 'plain', right: 'plain' }, roof: { gap: 1.6, nu: 3, rafters: 2.4, ornament: .4 } });
  });
  // Bell pavilion.
  place(L, { ...at2(-21.4, -.4), y: 0, ry: RY }, () => {
    stoneBase(L, -2.7, 2.7, -2.7, 2.7, -3, 4.2);
    hall(L, { xs: [-1.9, 1.9], zs: [-1.9, 1.9], y: 4.2, h: 3, over: 1.45, rise: 2.5, bracket: .6, out: .5, r: .2, g: .55, sides: {}, roof: { gap: 1, nu: 4, rafters: 1.2, ornament: .4 } });
    stoneRail(L, [[-2.5, 4.2, -2.5], [-2.5, 4.2, 2.5], [2.5, 4.2, 2.5], [2.5, 4.2, -2.5], [-2.5, 4.2, -2.5]], { gap: 2.5, h: .8, hex: 0x7d3d2f });
    form(b, [[4.7, .72, .72], [5.1, .72, .72], [5.9, .66, .66], [6.35, .5, .5], [6.5, .1, .1]], 0x4d5a50, { nu: 10, nv: 4 }); addBox(b, -.08, .08, 6.4, 7, -.08, .08, 0x3a3f3a);
  });
  // A lower hall by the shore.
  const low = (o, X, Z, y0, y1, n) => place(L, o, () => {
    stoneBase(L, -X + 1, X - 1, -Z + 1, Z - 1, y0, y1);
    frame(L, { xs: spread(n, 2 * X - 2.8), zs: [-Z + 1.3, Z - 1.3], y0: y1, y1: y1 + 2.9, r: .16, wood: 0x7a5a45, sides: { front: 'window', back: 'window', left: 'plain', right: 'plain' }, opt: { paper: C.paper, plaster: 0xd3cbb9 } });
    gable(L, { X, Z, y: y1 + 2.75, h: Z * .52, wx: X - 1.4, wz: Z - 1.3, nu: 2, gap: 2 });
  });
  low({ ...at2(-40.6, 11.2), y: 0, ry: RY - Math.PI / 2 - .25 }, 10.5, 4, -5.5, -.6, 5);
  // White standing Gwaneum on the hill behind the hall.
  place(L, { ...at2(3, -25), y: 0, ry: RY }, () => {
    const W = 0xd2cfc6, y = 9.6;
    addPolyFrustum(b, { y0: y - 6, y1: y + .5, r0: 4.6, r1: 4.2, sides: 10, hex: 0xa39c90 }); addPolyFrustum(b, { y0: y + .5, y1: y + 1.7, r0: 2.7, r1: 2.5, sides: 8, hex: ST });
    lotus(L, 0, y + 1.7, 0, 2.6, 2.4, 1.1, W, 0xa9a498, 8);
    standing(both(L, { y: y + 2.75 }), 10, W, { kind: 'attendant', dark: 0xaaa69b });
    stoneRail(L, Array.from({ length: 9 }, (_, i) => [Math.sin(i * Math.PI / 4) * 4, y + .5, Math.cos(i * Math.PI / 4) * 4]), { gap: 9 });
    rocks(b, [[-4.4, y - .9, 2.4, 1.9], [4.2, y - 1.1, 2.2, 1.7], [1, y - 1.6, 4.4, 1.8]]);
  });
  return L;
}
/** Point of the temple frame in world axes. */
export const at2 = (a, c) => ({ x: a * Math.cos(RY) + c * Math.sin(RY), z: -a * Math.sin(RY) + c * Math.cos(RY) });
