// Bonri village of the Nampyeong Mun clan, Dalseong: Subongjeongsa and the earth-walled lanes.
// Published (korean.visitkorea.or.kr, Subongjeongsa): first building at the middle front of
// the village, gate and hall on one axis, six by two bays, double-eave hip-and-gable roof,
// open floor of two bays with rooms on both sides. encykorea.aks.ac.kr E0012223: planned
// grid of lanes and earth walls. Plan, sizes, position of the four houses and the lanes:
// OpenStreetMap (ODbL). Estimated: which outline is which hall, heights, joinery, colours,
// wall height, gates, which side the library faces. Frame: x along the hall, +z its front.
import { createLeveled, addBox, addPolyFrustum, mulberry32 } from '../leveled-kit.mjs';
import { C, place, boxPts, at, giwaRoof, steps, tone, ramp } from './hanok.mjs';
import { PL, terrace, body, gable } from './court.mjs';
import { facing } from './rampart.mjs';

export const F = { ry: -.686 };
const WOOD = 0x7b634c, PAPER = 0xd8cfb8, EARTH = 0xb59c7b, STONE = 0x9d978b;
const line = (n, w) => Array.from({ length: n + 1 }, (_, i) => -w / 2 + w * i / n);
/** Walls as runs of points; gaps are gates. All in the hall frame. */
const YARD = [[[-3.9, 19], [-10.3, 19], [-13, 10], [-14, -7.2], [14, -7.2], [14, 19], [3.9, 19]]];
const NORTH = [[[-9.6, -12.2], [-21, -12.2], [-21, -52], [3.6, -52], [3.6, -12.2], [-7.2, -12.2]], [[18.2, -12.8], [9, -12.8], [9, -43], [32.6, -43], [32.6, -12.8], [20.6, -12.8]]];
export const RUNS = [...YARD, ...NORTH];

/** Earth wall with stones laid in it and a small tiled cap. */
function earthWall({ b, d }, pts, seed) {
  const rng = mulberry32(seed), H = 1.95, T = .24, mid = [0, 1].map(k => pts.reduce((v, p) => v + p[k], 0) / pts.length);
  for (let i = 0; i + 1 < pts.length; i++) {
    const [p, q] = [pts[i], pts[i + 1]], n = [-(q[1] - p[1]), q[0] - p[0]];
    for (const s of [1, -1]) {
      const e = facing(p, q, [p[0] + n[0] * s * 9, p[1] + n[1] * s * 9]), S0 = -T, S1 = e.len + T, lane = s * (n[0] * (p[0] - mid[0]) + n[1] * (p[1] - mid[1])) > 0;
      e.quad(b, S0, S1, -2, .42, T + .03, STONE); e.quad(b, S0, S1, .42, H, T, EARTH);
      const lay = (k, a, c, u, v, o, hex) => k.pushQuad(0, e.p(a, u, o[0]), e.p(c, u, o[0]), e.p(c, v, o[1]), e.p(a, v, o[1]), hex, e.p(0, 1, .8).map((x, j) => x - e.p(0, 0, 0)[j]));
      lay(b, S0 - .1, S1 + .1, H, H + .34, [T + .27, .07], C.tile); e.quad(b, S0 - .1, S1 + .1, H - .08, H, T + .26, C.tileDark);
      b.pushQuad(0, e.p(S0, H - .08, T + .26), e.p(S1, H - .08, T + .26), e.p(S1, H - .02, 0), e.p(S0, H - .02, 0), C.tileDark, [0, -1, 0]);
      for (let a = .2; a < e.len; a += lane ? .8 : 1.6) lay(d, a - .07, a + .07, H + .03, H + .36, [T + .27, .08], C.rib);
      if (!lane) continue; // the yard side stays plain
      // Stones in rough rows, warm and grey.
      for (let r = 0; r < 3; r++) for (let a = .15 + rng() * .4 + r * .3; a < e.len - .4; a += 1 + rng() * .8) { const w = .2 + rng() * .24, h = .13 + rng() * .1, v = .55 + r * .44 + rng() * .1; d.pushQuad(0, e.p(a, v + .03, T + .012), e.p(a + w * .8, v, T + .012), e.p(a + w, v + h * .7, T + .012), e.p(a + w * .2, v + h, T + .012), tone(STONE, .82 + rng() * .3), e.p(0, 0, 1).map((x, j) => x - e.p(0, 0, 0)[j])); }
      for (let a = .4 + rng(); a < e.len; a += 1.3 + rng() * .9) e.quad(d, a, a + .025, -.1, .4, T + .04, C.joint);
    }
    const e = facing(p, q, [p[0] + n[0] * 9, p[1] + n[1] * 9]); e.bar(b, -T - .1, e.len + T + .1, H + .28, H + .46, -.1, .1, C.tileDark); e.quad(b, -T - .1, e.len + T + .1, H + .28, H + .46, -.1, C.tileDark);
    for (const [s, k] of [[-T, -1], [e.len + T, 1]]) { const N = [e.dx * k, 0, e.dz * k]; b.pushQuad(0, e.p(s, -2, -T), e.p(s, -2, T), e.p(s, H, T), e.p(s, H, -T), EARTH, N); b.pushTri(0, e.p(s, H - .05, -T - .24), e.p(s, H - .05, T + .24), e.p(s, H + .33, 0), tone(EARTH, .9), N); }
  }
}
/** Small tiled gate between two posts, 2.4 m clear. */
function lanegate(L, x, z, y = 0) {
  place(L, { x, y, z }, L => {
    for (const s of [-1, 1]) { addBox(L.b, s * 1.2 - .12, s * 1.2 + .12, -.4, 2.45, -.12, .12, WOOD); addBox(L.b, s * .56 - .5, s * .56 + .5, .1, 2.1, -.05, .03, tone(WOOD, .92)); for (const v of [.5, 1.6]) addBox(L.d, s * .56 - .5, s * .56 + .5, v, v + .1, .03, .07, tone(WOOD, .7)); }
    addBox(L.b, -1.35, 1.35, 2.1, 2.45, -.14, .14, WOOD); addBox(L.b, -1.2, 1.2, -.4, .12, -.2, .2, STONE);
    gable(L, { X: 1.75, Z: .95, y: 2.45, h: .62, wx: 1.35, wz: .1, nu: 1, gap: .5 });
  });
}
const roof = (L, o) => giwaRoof(L, { nu: 3, ribW: .11, flat: true, rafterR: .08, soffit: 0x94816a, rafter: 0x5f4c3a, gable: PL, rafters: 2, gap: 1, ridgeH: .5, ridgeW: .36, ornament: .3, lift: .4, ridgeLift: .16, ...o });
/** Plain family house behind the walls. */
function house(L, { x, y: lift = 0, z, X, Z, n, side, back, kind, ry = 0, lit = -1 }) {
  place(L, { x, y: lift, z, ry }, L => {
    const w = X - .95, xs = line(n, w * 2), zz = Z - 1.25, y = .95;
    terrace(L, -w - .5, w + .5, -zz - .6, zz + 1, -2.4, y - .4); addBox(L.b, -w, w, y - .4, y, -zz, zz + .55, tone(WOOD, .92));
    body(L, { xs, zs: [-zz, zz], y0: y, y1: y + 2.5, r: .14, wood: WOOD, head: .24, sides: { front: side, back, left: 'window', right: 'window' }, opt: { plaster: PL, paper: PAPER, lit: (i, k) => !i && k === lit } });
    for (let i = 0; i < n; i++) if (side[i] === 'open') for (const u of [xs[i], xs[i + 1]]) addBox(L.b, u - .05, u + .05, y, y + 2.3, -zz, zz, PL);
    steps(L.b, -.8, .8, zz + 1, zz + 1.7, -.3, y - .4, 2);
    if (kind) roof(L, { X, Z, y: y + 2.5, h: Z * .66, wx: w, wz: zz }); else gable(L, { X, Z, y: y + 2.45, h: Z * .64, wx: w, wz: zz });
  });
}

export function bonri() {
  const L = createLeveled({ flat: true, matte: { rough: .86, metal: 0 }, emissive: [.95, .68, .36], seed: 41 });
  place(L, F, L => {
    const { b, d } = L;
    RUNS.forEach((r, i) => place(L, { y: i === 1 ? .4 : 0 }, L => earthWall(L, r, 11 + i))); lanegate(L, -8.4, -12.2, .2); lanegate(L, 19.4, -12.8);
    { // Subongjeongsa: six by two bays, row of front posts, double eaves.
      const w = 8.6, xs = line(6, w * 2), y = 1.3, t = y + 2.95, zf = 3.15;
      terrace(L, -w - .85, w + .85, -3.75, 4.1, -2.4, .85); addBox(b, -w, w, .85, y, -3.1, zf + .25, tone(WOOD, .95));
      for (let x = -w; x < w; x += .6) d.pushQuad(0, [x, y + .006, 1.6], [x + .03, y + .006, 1.6], [x + .03, y + .006, zf + .25], [x, y + .006, zf + .25], tone(WOOD, .6), [0, 1, 0]);
      body(L, { xs, zs: [-3.1, 1.55], y0: y, y1: t, r: .16, wood: WOOD, round: 6, sides: { front: ['door', 'door', 'open', 'open', 'door', 'door'], back: ['window', 'window', 'plank', 'plank', 'window', 'window'], left: 'window', right: 'window' }, opt: { plaster: PL, paper: PAPER, leaves: 4, lit: (i, k) => !i && (k === 1 || k === 4) } });
      for (const x of [xs[2], xs[4]]) addBox(b, x - .06, x + .06, y, t - .1, -3, 1.5, PL);
      addBox(b, xs[3] - .14, xs[3] + .14, t - .45, t, -3, zf, tone(WOOD, .85), 0, { bottom: true });
      for (const x of xs) { addPolyFrustum(b, { cx: x, cz: zf, y0: .8, y1: t, r0: .17, r1: .155, sides: 6, hex: WOOD, capTop: false }); addPolyFrustum(b, { cx: x, cz: zf + .05, y0: .8, y1: 1.02, r0: .34, r1: .27, sides: 6, hex: C.granite }); addBox(d, x - .07, x + .07, t - .4, t - .16, 1.55, zf, tone(WOOD, .85), 0, { bottom: true }); addBox(d, x - .06, x + .06, t - .25, t + .1, zf, zf + .5, tone(WOOD, .8), 0, { bottom: true }); }
      addBox(b, -w - .1, w + .1, t - .28, t, zf - .1, zf + .1, WOOD, 0, { bottom: true }); addBox(b, -w, w, t - .02, t + .02, -3.1, zf, tone(PL, .9), 0, { bottom: true });
      for (const s of [-1, 1]) steps(b, s * 2.9 - .75, s * 2.9 + .75, 4.1, 5.3, -.3, .85, 3);
      const top = roof(L, { X: 10.25, Z: 4.85, y: t + .2, h: 3.05, wx: w, wz: zf, gap: .62, rafters: .9, nu: 5, ridgeH: .6, ornament: .45 });
      // Second row of short rafters under the eaves edge.
      for (const s of [-1, 1]) for (let x = -9.8; x < 9.9; x += 1.4) d.pushQuad(0, [x - .06, t + .08 + .4 * Math.abs(x / 10.25) ** 3, s * 4.7], [x + .06, t + .08 + .4 * Math.abs(x / 10.25) ** 3, s * 4.7], [x + .06, t + .3, s * 3.9], [x - .06, t + .3, s * 3.9], 0x83694e, [0, -1, 0]);
      addBox(b, -.95, .95, t - .42, t + .22, zf + .12, zf + .2, 0xd2cbb9); d.pushQuad(0, [-.85, t - .34, zf + .21], [.85, t - .34, zf + .21], [.85, t + .14, zf + .21], [-.85, t + .14, zf + .21], 0x2f2d2a, [0, 0, 1]);
      bonri.top = top.top;
    }
    place(L, { z: 19 }, L => { // Gate building on the axis: open middle bay with plank doors, a room on each side.
      const xs = [-3.9, -1.5, 1.5, 3.9]; terrace(L, -4.2, 4.2, -1.8, 1.8, -2.4, .3); 
      body(L, { xs, zs: [-1.4, 1.4], y0: .3, y1: 3, r: .15, wood: WOOD, sides: { front: ['plaster', 'open', 'plaster'], back: ['door', 'open', 'door'], left: 'plaster', right: 'plaster' }, opt: { plaster: PL, paper: PAPER } });
      for (const s of [-1, 1]) { addBox(L.b, s * 1.5 - .05, s * 1.5 + .05, .3, 2.9, -1.4, 1.4, PL); addBox(L.b, Math.min(s * 1.42, s * 1.3), Math.max(s * 1.42, s * 1.3), .35, 2.65, -1.2, .1, tone(WOOD, .85)); steps(L.b, -1.3, 1.3, s > 0 ? 1.8 : -2.4, s > 0 ? 2.4 : -1.8, -.4, .16, 1); }
      gable(L, { X: 4.75, Z: 2.5, y: 3, h: 1.55, wx: 3.9, wz: 1.45, gap: .8 });
    });
    house(L, { x: -8.3, y: .5, z: -44.4, X: 9.4, Z: 4.25, n: 5, kind: 1, side: ['door', 'open', 'open', 'door', 'door'], back: ['window', 'plank', 'plank', 'window', 'window'], lit: 3 });
    house(L, { x: 21.4, z: -36, X: 6.75, Z: 4.1, n: 4, side: ['door', 'open', 'door', 'door'], back: ['window', 'plank', 'window', 'plaster'], lit: 2 });
    house(L, { x: 36.3, y: .8, z: 10.1, X: 8.45, Z: 4.6, n: 5, kind: 1, ry: -Math.PI / 2, side: ['door', 'door', 'open', 'door', 'door'], back: ['plank', 'window', 'plank', 'window', 'plank'] });
  });
  const box = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h }), coll = [box(-8.7, 8.7, -3.3, 1.7, 8), box(-3.9, -1.5, 17.5, 20.5, 5), box(1.5, 3.9, 17.5, 20.5, 5), box(-16.8, .2, -47.5, -41.2, 6.5), box(15.6, 27.2, -39, -33.1, 6), box(32.9, 39.7, 2.6, 17.6, 7)];
  for (const r of RUNS) for (let i = 0; i + 1 < r.length; i++) { const [p, q] = [r[i], r[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l * .27, nz = (q[0] - p[0]) / l * .27; coll.push({ pts: [[p[0] + nx, p[1] + nz], [q[0] + nx, q[1] + nz], [q[0] - nx, q[1] - nz], [p[0] - nx, p[1] - nz]].map(v => at(F, v)), h: 2.3 }); }
  const plat = [{ pts: boxPts(F, -9.45, 9.45, -3.75, 4.1), h: .85 }, { pts: boxPts(F, -8.6, 8.6, 1.5, 3.4), h: 1.3 }, { pts: boxPts(F, -4.2, 4.2, 17.2, 20.8), h: .3 }, ...[-2.9, 2.9].map(x => ramp(boxPts(F, x - .75, x + .75, 4.1, 5.3), at(F, [x, 4.1]), .85, at(F, [x, 5.3]), -.1))];
  return { L, plat, coll, top: bonri.top, poly: [[-21.6, -12], [-21.6, -52.6], [4.6, -52.6], [4.6, -43.6], [33.2, -43.6], [33.2, 0], [42, 0], [42, 20], [31, 20], [15, 20], [4, 21.4], [-4, 21.4], [-10.8, 19.5], [-14.6, -7]].map(p => at(F, p)) };
}
