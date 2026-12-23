// Andong Hyanggyo, Songcheon-dong. Published (encykorea E0034690): one walled group with shrine
// hall, lecture hall, east and west dormitories, the Cheongaru pavilion and a kitchen house,
// rebuilt in 1986 after the war; dapsa.kr 12696: lecture hall five bays wide with a gable roof,
// dormitory with a gable roof and a half bay porch, a fairly large pavilion. Place: address map
// (Hyanggyo-gil 65); the pavilion stands on the 16 by 8 m footprint beside the lane there and gives
// the angle (OpenStreetMap, ODbL). Ground: terrain model. Estimated: all sizes and heights, shrine
// hall and pavilion bays, terrace levels, inner gate, walls, colours. The kitchen house is left out.
// Local frame: x across the axis, z down the slope to the lane; y = 0 at the middle of the site.
import { createLeveled, addBox, addPolyFrustum, edge } from '../leveled-kit.mjs';
import { C, place, giwaRoof, steps, tone, outEdges, rewind, balustrade, frame, gable, stoneBase } from './hanok.mjs';

export const RY = -.658, F = { ry: RY };
export const LV = { shrine: 5, hall: .3, court: -1.2, low: -4.7 }; // terrace levels
export const Z = { back: -23, shrine: -7, hall: 10.6, court: 25.4 }, W = 18.6; // lower edge of each terrace, half width
const RED = 0x74463a, WOOD = 0x7b634c, PL = 0xd3ccbb, PAPER = 0xdad1ba, EARTH = 0xa39a84, WALL = [0x9d9686, 0x928b7c, 0xa8a191];
const line = (n, w) => Array.from({ length: n + 1 }, (_, i) => -w / 2 + w * i / n);

/** Big retaining wall face in long courses; thin joints up close. */
function face({ b, d }, x0, z0, x1, z1, y0, y1, out) {
  const e = edge([x0, z0], [x1, z1], out), n = Math.max(1, Math.round((y1 - y0) / .9)), h = (y1 - .22 - y0) / n;
  for (let r = 0; r < n; r++) {
    e.quad(b, 0, e.len, y0 + r * h, y0 + (r + 1) * h, 0, WALL[r % 3]);
    for (const k of [0, .5]) e.quad(d, 0, e.len, y0 + (r + k) * h - .015, y0 + (r + k) * h + .015, .012, C.joint);
    for (let k = 0; k < 2; k++) for (let s = .6 + (r + k) % 2 * .7; s < e.len; s += 3.1) e.quad(d, s - .015, s + .015, y0 + (r + k / 2) * h, y0 + (r + k / 2 + .5) * h, .012, C.joint);
  }
  e.bar(b, 0, e.len, y1 - .22, y1, -.5, .1, 0xb3ada2);
}
/** Yard wall: field stone, plaster and a tiled cap. */
function yard({ b, d }, x0, z0, x1, z1, y) {
  const l = Math.hypot(x1 - x0, z1 - z0);
  place({ b, d }, { x: x0, z: z0, y, ry: Math.atan2(-(z1 - z0), x1 - x0) }, ({ b, d }) => {
    for (const e of outEdges(0, l, -.2, .2).filter((_, k) => k % 2 === 0)) { e.quad(b, 0, l, -.3, .6, .03, 0x9b9486); e.quad(b, 0, l, .6, 1.4, 0, 0xc9bda2); for (const v of [.1, .35]) e.quad(d, 0, l, v, v + .025, .045, 0x7d766a); }
    for (const s of [-1, 1]) b.pushQuad(0, [0, 1.36, s * .46], [l, 1.36, s * .46], [l, 1.8, 0], [0, 1.8, 0], C.tile, [0, .8, s]);
    b.pushQuad(0, [0, 1.36, -.46], [l, 1.36, -.46], [l, 1.36, .46], [0, 1.36, .46], C.tileDark, [0, -1, 0]); addBox(b, 0, l, 1.76, 1.92, -.1, .1, C.tileDark);
    for (let x = .4; x < l; x += 1.7) for (const s of [-1, 1]) d.pushQuad(0, [x - .05, 1.41, s * .46], [x + .05, 1.41, s * .46], [x + .05, 1.83, s * .03], [x - .05, 1.83, s * .03], C.rib, [0, .8, s]);
    for (const x of [0, l]) { b.pushTri(0, [x, 1.36, -.46], [x, 1.36, .46], [x, 1.8, 0], 0xb8ad97, [x ? 1 : -1, 0, 0]); b.pushQuad(0, [x, -.3, -.23], [x, -.3, .23], [x, 1.36, .2], [x, 1.36, -.2], 0xa49a86, [x ? 1 : -1, 0, 0]); }
  });
}
const flat = (b, x0, x1, z0, z1, y, hex) => b.pushQuad(0, [x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0], hex, [0, 1, 0]);

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .85, metal: 0 }, seed: 9 });
  const roof = o => giwaRoof(L, { nu: 4, gap: .95, ribW: .11, flat: true, rafterR: .09, soffit: 0x94816a, rafter: 0x5f4c3a, gable: PL, ornament: .32, ridgeH: .5, ridgeW: .38, lift: .32, ridgeLift: .16, rafters: 1.5, ...o });
  place(L, F, L => {
    const { b, d } = L;
    // Three terraces stepping down the slope.
    for (const [z0, z1, y, base] of [[Z.back, Z.shrine, LV.shrine, -.6], [Z.shrine, Z.hall, LV.hall, -4.4], [Z.hall, Z.court, LV.court, -7]]) {
      flat(b, -W, W, z0, z1, y - .02, EARTH); face(L, -W, z1, W, z1, base, y, -1); face(L, W, z0, W, z1, base, y, 1); face(L, -W, z0, -W, z1, base, y, -1);
    }
    // Shrine hall: five by three bays, wing brackets, gable roof.
    place(L, { y: LV.shrine, z: -16.6 }, L => {
      const xs = line(5, 13), zs = [-3.6, -1.3, 1.3, 3.6], y = .95; stoneBase(L, -7.5, 7.5, -4.8, 4.9, -.3, y);
      for (const x of [-5.2, 5.2]) steps(L.b, x - .85, x + .85, 4.9, 6.2, .3, y, 4);
      frame(L, { xs, zs, y0: y, y1: y + 3.5, r: .21, wood: RED, round: 6, sides: { front: ['plank', 'door', 'door', 'door', 'plank'], back: 'plaster', left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: 0xb9a68a } });
      for (const s of [-1, 1]) { addBox(L.b, -6.7, 6.7, y + 3.5, y + 3.75, s * 3.55 - .15, s * 3.55 + .15, 0x4c6f5f); for (let i = 0; i <= 10; i++) addBox(L.d, -6.5 + i * 1.3 - .09, -6.5 + i * 1.3 + .09, y + 3.2, y + 3.66, s > 0 ? 3.6 : -4.15, s > 0 ? 4.15 : -3.6, i % 2 ? 0x6b4438 : 0x4c6f5f, 0, { bottom: true }); }
      roof({ X: 8, Z: 5.7, y: y + 3.55, h: 3.2, kind: 'matbae', wx: 6.6, wz: 3.6, rafter: 0x55705f, ridgeH: .55, ornament: .4 });
      addBox(L.b, -.95, .95, y + 2.95, y + 3.65, 3.85, 3.93, 0x2f3230);
    });
    // Inner gate at the head of the long stair, with walls to both sides.
    place(L, { y: LV.shrine, z: Z.shrine - 1.5 }, L => {
      const xs = [-2.9, -1, 1, 2.9]; stoneBase(L, -3.4, 3.4, -1.3, 1.35, -.3, .28); frame(L, { xs, zs: [-.85, .85], y0: .28, y1: 2.85, r: .14, wood: RED, round: 5, sides: { front: 'open', back: 'open', left: 'plaster', right: 'plaster' }, opt: { plaster: PL } });
      for (let i = 0; i < 3; i++) for (const s of [-1, 1]) { const a = (xs[i] + xs[i + 1]) / 2, q = (xs[i + 1] - xs[i]) / 2 - .13; if (i === 1) addBox(L.b, a + s * q - .04, a + s * q + .04, .42, 2.5, -q, 0, tone(RED, .9)); else addBox(L.b, a + (s < 0 ? -q : .02), a + (s < 0 ? -.02 : q), .42, 2.5, -.05, .05, RED); }
      gable(L, { X: 3.8, Z: 1.9, y: 2.8, h: 1.25, wx: 2.95, wz: .9 });
    });
    for (const s of [-1, 1]) yard(L, s < 0 ? -W + .3 : 3, Z.shrine - 1.5, s < 0 ? -3 : W - .3, Z.shrine - 1.5, LV.shrine);
    { const n = 22, z1 = Z.shrine + .1, run = .3, rise = (LV.shrine - LV.hall) / n; for (let i = 0; i < n; i++) addBox(b, -1.5, 1.5, LV.hall - .1, LV.shrine - rise * (i + 1), z1 + i * run, z1 + (i + 1) * run, i % 2 ? 0xb0aa9d : 0xa6a093);
      for (const s of [-1, 1]) { const x0 = s * 1.5, x1 = s * 1.82, zE = z1 + n * run; b.pushQuad(0, [x0, LV.shrine + .12, z1], [x1, LV.shrine + .12, z1], [x1, LV.hall + .2, zE], [x0, LV.hall + .2, zE], 0xb3ada2, [0, 1, .8]); for (const x of [x0, x1]) b.pushQuad(0, [x, LV.hall - .1, z1], [x, LV.shrine + .12, z1], [x, LV.hall + .2, zE], [x, LV.hall - .1, zE], 0x9d9686, [x === x1 ? s : -s, 0, 0]); } }
    // Lecture hall: five bays, open wooden floor between two rooms, gable roof.
    place(L, { y: LV.hall, z: 5.2 }, L => {
      const xs = line(5, 14.4), zs = [-3.2, 0, 3.2], y = .95; stoneBase(L, -8, 8, -4.1, 4.4, -.3, y - .4); addBox(L.b, -7.4, 7.4, y - .4, y, -3.4, 3.5, tone(WOOD, .95));
      frame(L, { xs, zs, y0: y, y1: y + 3, r: .19, wood: WOOD, round: 6, inner: true, sides: { front: ['door', 'open', 'open', 'open', 'door'], back: ['window', 'plank', 'plank', 'plank', 'window'], left: 'window', right: 'window' }, opt: { plaster: PL, paper: PAPER, leaves: 4 } });
      for (const s of [-1, 1]) { addBox(L.b, s * 4.32 - .06, s * 4.32 + .06, y, y + 2.9, -3.1, 3.1, PL); for (const v of [y + 1.1, y + 2.2]) addBox(L.d, s * 4.32 - .1, s * 4.32 + .1, v, v + .13, -3.1, 3.1, WOOD); steps(L.b, s * 2.9 - .8, s * 2.9 + .8, 4.4, 5.1, .1, y - .4, 2); }
      flat(L.b, -4.3, 4.3, -3.1, 3.1, y + .01, 0x9a7f60); for (let i = 1; i < 14; i++) L.d.pushQuad(0, [-4.3 + i * .614, y + .016, -3.1], [-4.28 + i * .614, y + .016, -3.1], [-4.28 + i * .614, y + .016, 3.1], [-4.3 + i * .614, y + .016, 3.1], 0x6d573f, [0, 1, 0]);
      for (const x of [-4.32, -1.44, 1.44, 4.32]) addBox(L.b, x - .15, x + .15, y + 2.7, y + 3.05, -3.3, 3.3, tone(WOOD, .9), 0, { bottom: true });
      roof({ X: 8.9, Z: 5.2, y: y + 3, h: 2.9, kind: 'matbae', wx: 7.3, wz: 3.25 });
      addBox(L.b, -1.15, 1.15, y + 2.75, y + 3.45, 3.5, 3.58, 0xcfc8b6); L.d.pushQuad(0, [-1.03, y + 2.84, 3.59], [1.03, y + 2.84, 3.59], [1.03, y + 3.36, 3.59], [-1.03, y + 3.36, 3.59], 0x2e2c29, [0, 0, 1]);
    });
    // Dormitories facing the court, with a half bay porch.
    for (const s of [-1, 1]) place(L, { x: s * 13.9, y: LV.court, z: 17.7, ry: -s * Math.PI / 2 }, L => {
      const xs = line(4, 10.4), y = .85; stoneBase(L, -5.8, 5.8, -2.3, 3, -.3, y - .3); addBox(L.b, -5.3, 5.3, y - .3, y, -1.8, 2.6, tone(WOOD, .92));
      frame(L, { xs, zs: [-1.7, 1.35], y0: y, y1: y + 2.4, r: .14, wood: WOOD, round: 4, head: .22, sides: { front: ['door', 'door', 'open', 'door'], back: ['window', 'window', 'plank', 'window'], left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: PAPER } });
      for (const x of xs) addPolyFrustum(L.b, { cx: x, cz: 2.45, y0: y, y1: y + 2.35, r0: .13, r1: .12, sides: 5, hex: WOOD, capTop: false }); addBox(L.b, -5.3, 5.3, y + 2.2, y + 2.4, 2.36, 2.54, WOOD, 0, { bottom: true });
      for (const x of [xs[2], xs[3]]) addBox(L.b, x - .05, x + .05, y, y + 2.3, -1.7, 1.3, PL);
      place(L, { z: .4 }, L => gable(L, { X: 6.2, Z: 3.4, y: y + 2.3, h: 1.95, wx: 5.3, wz: 2.05 }));
    });
    // Cheongaru: two storey pavilion over the entrance, floor level with the court.
    place(L, { x: -.6, y: LV.low, z: 30.2 }, L => {
      const xs = line(5, 13.6), zs = [-2.7, 0, 2.7], fl = LV.court - LV.low + .35, top = fl + 2.9;
      stoneBase(L, -7.3, 7.3, -3.3, 3.4, -2.6, .3);
      for (const x of xs) for (const z of zs) { addPolyFrustum(L.b, { cx: x, cz: z, y0: .3, y1: fl - .1, r0: .24, r1: .22, sides: 6, hex: tone(WOOD, .92), capTop: false }); addPolyFrustum(L.d, { cx: x, cz: z, y0: .28, y1: .52, r0: .42, r1: .34, sides: 5, hex: C.granite }); }
      addBox(L.b, -7.2, 7.2, fl - .32, fl, -3.2, 3.2, 0x8f7659, 0, { bottom: true });
      for (const z of zs) addBox(L.d, -7, 7, fl - .6, fl - .32, z - .12, z + .12, tone(WOOD, .85), 0, { bottom: true });
      frame(L, { xs, zs, y0: fl, y1: top, r: .18, wood: WOOD, round: 6, sides: { front: 'open', back: 'open', left: 'open', right: 'open' }, opt: {} });
      balustrade(L, [[-7.1, fl, -3.1], [-7.1, fl, 3.1], [7.1, fl, 3.1], [7.1, fl, -3.1]], { h: .75, wood: tone(WOOD, .95), gap: 1.36 });
      // Doors of the lower storey: plank leaves in the middle bay, plaster beside.
      for (let i = 0; i < 5; i++) { const a = xs[i] + .2, q = xs[i + 1] - .2; if (i === 2) for (const s of [-1, 1]) addBox(L.b, s < 0 ? a : q - .07, s < 0 ? a + .07 : q, .4, fl - .5, 0, 1.1, tone(WOOD, .8)); else { addBox(L.b, a, q, .3, fl - .32, -.06, .06, i % 4 ? PL : 0xa49b8b); addBox(L.d, a, q, 1.5, 1.65, -.1, .1, WOOD); } }
      for (const x of xs) addBox(L.b, x - .13, x + .13, top - .25, top + .05, -2.75, 2.75, tone(WOOD, .9), 0, { bottom: true });
      roof({ X: 8.3, Z: 4.3, y: top, h: 2.7, kind: 'paljak', g: .5, wx: 6.9, wz: 2.75, nu: 6 });
      addBox(L.b, -1.2, 1.2, top - .35, top + .4, 2.95, 3.03, 0x33363a); L.d.pushQuad(0, [-1.08, top - .26, 3.04], [1.08, top - .26, 3.04], [1.08, top + .31, 3.04], [-1.08, top + .31, 3.04], 0xcfc8b6, [0, 0, 1]);
      steps(L.b, -1.3, 1.3, 3.4, 5, -.75, .3, 4);
    });
    // Stairs: under the pavilion to the court, and court to the lecture hall.
    steps(b, -2, .8, Z.court, Z.court + 2.4, LV.low + .3, LV.court - .25, 9);
    for (const s of [-1, 1]) steps(b, s * 2.9 - .9, s * 2.9 + .9, Z.hall, Z.hall + 2.1, LV.court, LV.hall, 7);
    // Yard walls round the terraces.
    for (const s of [-1, 1]) { yard(L, s * (W - .3), Z.back + .3, s * (W - .3), Z.shrine - 1.5, LV.shrine); yard(L, s * (W - .3), Z.shrine, s * (W - .3), Z.hall, LV.hall); yard(L, s * (W - .3), Z.hall, s * (W - .3), Z.court - .3, LV.court); yard(L, s < 0 ? -W + .3 : 7.2, Z.court - .4, s < 0 ? -8.2 : W - .3, Z.court - .4, LV.court); }
    yard(L, -W + .3, Z.back + .3, W - .3, Z.back + .3, LV.shrine);
  });
  return rewind(L);
}
