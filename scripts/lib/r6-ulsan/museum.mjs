// Ulsan Museum (2011) in Ulsan Grand Park: a stone front wall with the Bangudae carvings over a
// reflecting pool, a garden roof that runs into the hill, and a long box coming out of the hill.
// Sources: 4,368 m2 building area, 16.4 m high, two floors and a basement, granite and stainless
// sheet, the carved front, pool, roof garden, courtyards and the box with its open window:
// https://www.jungle.co.kr/magazine/7415 . Plan: OpenStreetMap footprint (ODbL).
// The front is taken as the north edge, which looks down the slope towards Dalcheon as the text says.
// Wall heights, box size and place, courtyards, door layout, carvings chosen and colours are estimated.
import { ShapeUtils, Vector2 } from 'three';
import { addBox, createLeveled, edge, railing, ribbon, slab, walls, GLASS, GLOW } from '../leveled-kit.mjs';
import { grow, lerp, part, prism, range, ringWall, stair } from './shared.mjs';

export const ANGLE = Math.atan2(-.498, -.867);
export const PLAN = [[-34.4, 0], [34.4, 0], [6.2, -103.3], [-63.9, -84.2], [-40.6, -33.3]];
const ROOF = 10.6, G1 = 0xb5ac9d, G2 = 0xaaa192, ROUGH = 0x8d867a, STEEL = 0xa4aaad, DARK = 0x565d61, LAWN = 0x7d7e58, GLAZE = 0x4a5f69, PECK = 0xded6c6;

// Silhouettes in the manner of the Bangudae figures, about one unit long.
const WHALE = [[0, .5], [.13, .4], [.19, .2], [.3, .12], [.2, .06], [.17, -.12], [.07, -.33], [.22, -.5], [0, -.43], [-.22, -.5], [-.07, -.33], [-.17, -.12], [-.2, .06], [-.3, .12], [-.19, .2], [-.13, .4]];
const DEER = [[-.5, .18], [-.42, .1], [-.36, -.42], [-.3, -.42], [-.27, -.06], [.12, -.06], [.17, -.42], [.23, -.42], [.26, .06], [.36, .24], [.5, .26], [.48, .34], [.36, .38], [.38, .58], [.31, .4], [.2, .18]];
const BOAT = [[-.55, .12], [-.42, -.08], [.42, -.08], [.55, .12], [.4, .04], [.3, .04], [.3, .2], [.24, .2], [.24, .04], [.08, .04], [.08, .2], [.02, .2], [.02, .04], [-.14, .04], [-.14, .2], [-.2, .2], [-.2, .04], [-.4, .04]];
const MAN = [[-.06, .5], [.06, .5], [.07, .34], [.3, .42], [.3, .34], [.08, .2], [.08, 0], [.22, -.45], [.13, -.45], [0, -.08], [-.13, -.45], [-.22, -.45], [-.08, 0], [-.08, .2], [-.3, .34], [-.3, .42], [-.07, .34]];

function figure(b, shape, x, y, k, turn, z) {
  const c = Math.cos(turn) * k, s = Math.sin(turn) * k, pts = shape.map(([u, v]) => [x + u * c - v * s, y + u * s + v * c, z]);
  for (const t of ShapeUtils.triangulateShape(shape.map(p => new Vector2(...p)), [])) b.pushTri(0, ...t.map(i => pts[i]), PECK, [0, 0, 1]);
}

/** Stone wall with panel joints, close up only. */
function stone(L, e, y0, y1, hex = G1, dx = 1.5, dy = 1.1) {
  e.quad(L.b, 0, e.len, y0, y1, 0, hex);
  const at = (s, y) => e.p(s, y, .012);
  for (let y = 1.1; y < y1; y += dy) ribbon(L.d, [at(0, y), at(e.len, y)], .035, 0x837b6e);
  for (let s = dx * 2; s < e.len; s += dx * 2) ribbon(L.d, [at(s, 0), at(s, y1)], .035, 0x837b6e, { across: [e.dx, 0, e.dz] });
}

function museum(L) {
  const { b, d } = L;
  const yard = [[[-29, -30], [-15, -30], [-15, -46], [-29, -46]], [[-34, -62], [-20, -62], [-20, -74], [-34, -74]]];
  // Shell on a rough stone base that follows the slope down.
  walls(PLAN, (e, i) => {
    e.bar(b, 0, e.len, -7, .7, 0, .18, ROUGH);
    if (i === 0) return;                                  // the front is built below
    stone(L, e, .7, ROOF + .9, i % 2 ? G2 : G1);
    // Tall slots in the side walls, in uneven groups.
    const n = Math.floor(e.len / 9);
    for (let k = 1; k < n; k++) if (i !== 2) for (const o of k % 3 === 1 ? [0, 1.3, 2.6] : k % 3 ? [0] : []) {
      const s = k * 9 + o; e.quad(b, s, s + .6, 6.2, ROOF - .6, .02, GLAZE, GLASS);
      e.bar(d, s - .1, s, 6.1, ROOF - .5, 0, .14, STEEL); e.bar(d, s + .6, s + .7, 6.1, ROOF - .5, 0, .14, STEEL);
    }
  });
  const inner = grow(PLAN, -.6);
  slab(b, inner, ROOF, LAWN, { holes: yard });
  ringWall(b, inner.slice().reverse(), ROOF, ROOF + .9, G2);
  slab(b, PLAN, ROOF + .9, 0xc0b8aa, { holes: [inner] });
  for (const y of yard) {
    walls(y.slice().reverse(), e => {
      const f = edge(e.p(e.len, 0).filter((_, i) => i !== 1), e.p(0, 0).filter((_, i) => i !== 1), 1);
      f.quad(b, 0, f.len, 1, ROOF - .5, -.01, GLAZE, GLASS);
      f.quad(b, 0, f.len, ROOF - .5, ROOF + .5, -.02, STEEL);
      for (let s = 2; s < f.len; s += 2) { ribbon(d, [f.p(s, 1, .05), f.p(s, ROOF - .5, .05)], .1, STEEL, { across: [f.dx, 0, f.dz] }); ribbon(d, [f.p(s, 1, -.05), f.p(s, ROOF - .5, -.05)], .1, STEEL, { across: [f.dx, 0, f.dz] }); }
    });
    slab(b, y, 1, 0xa29a8c);
    slab(b, grow(y, .35), ROOF + .5, STEEL, { holes: [y] });
    ringWall(b, grow(y, .35), ROOF, ROOF + .5, STEEL);
  }
  // Roof garden: paths, planting beds and glazed rooflights.
  const path = (x0, x1, z0, z1, hex = 0xb1a897) => slab(b, [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], ROOF + .06, hex);
  path(-12.5, -9.5, -90, -2.5); path(-31, -12.5, -26.5, -24); path(-42, -12.5, -53, -50.5); path(-9.5, 3, -53, -50.5);
  for (const [x, z, w, l] of [[-26, -8, 6, 3], [-26, -15, 6, 3], [-40, -80, 7, 3], [-22, -84, 7, 3]]) { addBox(b, x - w, x + w, ROOF, ROOF + .55, z - l, z + l, 0x9b9284); slab(b, [[x - w + .3, z - l + .3], [x + w - .3, z - l + .3], [x + w - .3, z + l - .3], [x - w + .3, z + l - .3]], ROOF + .57, 0x71764a); }
  for (const s of [0, 1, 2]) { const z = -34 - s * 5.4; addBox(b, -6, 1, ROOF, ROOF + .9, z - 1.4, z + 1.4, STEEL); slab(b, [[-5.7, z - 1.1], [.7, z - 1.1], [.7, z + 1.1], [-5.7, z + 1.1]], ROOF + .93, GLAZE, { bucket: GLASS }); }
  railing(d, [[-33, ROOF + .85, -.3], [2, ROOF + .85, -.3]], { h: .5, gap: 3, hex: STEEL, bars: 1 });

  // Front: carved wall on the left, glazed hall under the box, plain wall on the right.
  const X0 = 2, X1 = 21;
  const F = (x0, x1, y0, y1, z, hex, k = 0, to = b) => to.pushQuad(k, [x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], hex, [0, 0, 1]);
  F(-34.4, X0, .7, ROOF + .9, 0, G1); F(X1, 34.4, .7, ROOF + .9, 0, G2);
  // The carved wall steps forward as a slab of its own with uneven stone courses.
  addBox(b, -33, -.5, 1.2, ROOF + 1.7, 0, .9, 0xb9ae9c, 0, { bottom: true });
  for (let i = 0; i < 9; i++) { const y = 1.2 + (i + 1) * 1.1; ribbon(d, [[-33, y, .915], [-.5, y, .915]], .04, 0x8b8172); for (let k = 0; k < 11; k++) ribbon(d, [[-33 + (k + (i % 2 ? .5 : .9)) * 2.95, y - 1.1, .915], [-33 + (k + (i % 2 ? .5 : .9)) * 2.95, y, .915]], .04, 0x8b8172, { across: [1, 0, 0] }); }
  const R = b.rng, z = .93;
  for (const [shape, x, y, k, a] of [
    [WHALE, -29.5, 8.4, 4.6, .35], [WHALE, -25.4, 6.2, 5.6, -.2], [WHALE, -21.4, 9.2, 3.6, .5], [WHALE, -20.6, 4.7, 4.4, .1], [WHALE, -17, 7.7, 5.2, -.35], [WHALE, -30.2, 3.9, 3.4, -.5],
    [DEER, -13, 9.6, 2.9, 0], [DEER, -9, 8.9, 2.6, .05], [DEER, -12.6, 6.4, 3.1, 0], [DEER, -4.2, 9.9, 2.6, -.05], [DEER, -7.6, 3.6, 2.8, 0], [DEER, -3.6, 6.3, 3, .08],
    [BOAT, -24.9, 2.6, 3.8, 0], [BOAT, -15.4, 3.4, 3.4, .05], [MAN, -8.4, 6.4, 1.7, 0], [MAN, -11.6, 3.9, 1.6, .1], [MAN, -33 + 1.4, 6.3, 1.7, 0], [MAN, -2.6, 3.4, 1.7, 0],
  ]) figure(b, shape, x, y, k, a + (R() - .5) * .05, z);
  // Pool that mirrors the wall.
  const pool = [[-34, .95], [-.2, .95], [-.2, 8.2], [-34, 8.2]], in2 = grow(pool, -.45);
  ringWall(b, pool, -5, .55, ROUGH); slab(b, pool, .55, 0x9e968a, { holes: [in2] });
  ringWall(b, in2.slice().reverse(), .3, .55, ROUGH); slab(b, in2, .38, 0x3f565f, { bucket: GLASS });
  F(-33, -.5, .4, 1.2, .3, DARK);
  // Entrance hall.
  const Z = -3.2;
  F(X0, X1, .7, 8.4, Z, GLAZE, GLASS);
  for (const x of [X0, X1]) b.pushQuad(0, [x, .7, 0], [x, .7, Z], [x, ROOF + .9, Z], [x, ROOF + .9, 0], G2, [x === X0 ? 1 : -1, 0, 0]);
  F(X0, X1, 8.4, ROOF + .9, Z, STEEL);
  for (let i = 0; i <= 12; i++) { const x = lerp(X0, X1, i / 12); ribbon(i % 3 ? d : b, [[x, .7, Z + .07], [x, 8.4, Z + .07]], .12, STEEL, { across: [1, 0, 0] }); }
  for (const y of [3.3, 5.9]) ribbon(b, [[X0, y, Z + .08], [X1, y, Z + .08]], .14, STEEL);
  addBox(b, 7.4, 15.6, 3.1, 3.35, Z, .6, STEEL, 0, { bottom: true });
  for (const x of [8.6, 11.5, 14.4]) for (const s of [-1, 1]) ribbon(d, [[x + s * .08, .8, Z + .12], [x + s * .08, 3, Z + .12]], .05, 0xd5d9da, { across: [1, 0, 0] });
  F(X0 + .3, X1 - .3, 7.9, 8.2, Z + .05, 0xffe3b4, GLOW);
  prism(b, [[X0, Z], [X1, Z], [X1, 5], [X0, 5]], -4, .7, 0x9b9386, { top: 0xb4ac9f });
  stair(b, (X0 + X1) / 2, 5, [0, 1], X1 - X0 - 1, -.6, .7, 2.6, 0xaaa294, { cheek: .4 });
  for (const x of [X0 + 4.6, X1 - 4.6]) railing(d, [[x, .7, 5], [x, -.5, 7.6]], { h: .9, gap: 1.3, hex: STEEL, bars: 1 });

  // The long box from the hill, open at the front.
  const bx = [4.4, 18.6], by = [8.9, 16.4], z0 = -78, z1 = 10.5, th = .7;

  const Q = (p, q, r, s, hex, n, k = 0, to = b) => to.pushQuad(k, p, q, r, s, hex, n);
  for (const [x, s] of [[bx[0], -1], [bx[1], 1]]) {
    Q([x, by[0], z0], [x, by[0], z1], [x, by[1], z1], [x, by[1], z0], s > 0 ? STEEL : 0x9da3a6, [s, 0, 0]);
    Q([x - s * th, by[0] + th, z1 - 7], [x - s * th, by[0] + th, z1], [x - s * th, by[1] - th, z1], [x - s * th, by[1] - th, z1 - 7], 0xb7a88f, [-s, 0, 0]);
    for (let zz = z0 + 3; zz < z1; zz += 3) ribbon(d, [[x + s * .015, by[0], zz], [x + s * .015, by[1], zz]], .05, 0x7e8588, { across: [0, 0, 1] });
    for (const y of [11.4, 13.9]) ribbon(d, [[x + s * .015, y, z0], [x + s * .015, y, z1]], .05, 0x7e8588);
    // Strip window in the long sides.
    Q([x + s * .03, 12, -52], [x + s * .03, 12, -14], [x + s * .03, 13.4, -14], [x + s * .03, 13.4, -52], GLAZE, [s, 0, 0], GLASS);
  }
  Q([bx[0], by[1], z0], [bx[1], by[1], z0], [bx[1], by[1], z1], [bx[0], by[1], z1], 0x959b9d, [0, 1, 0]);
  Q([bx[0], by[0], z0], [bx[1], by[0], z0], [bx[1], by[0], z1], [bx[0], by[0], z1], 0x8b8f90, [0, -1, 0]);
  Q([bx[0], by[0], z0], [bx[1], by[0], z0], [bx[1], by[1], z0], [bx[0], by[1], z0], STEEL, [0, 0, -1]);
  const [ix0, ix1, iy0, iy1] = [bx[0] + th, bx[1] - th, by[0] + th, by[1] - th];
  for (const [x0, x1, y0, y1] of [[bx[0], bx[1], by[0], iy0], [bx[0], bx[1], iy1, by[1]], [bx[0], ix0, iy0, iy1], [ix1, bx[1], iy0, iy1]]) F(x0, x1, y0, y1, z1, 0xb3b8ba);
  Q([ix0, iy0, z1 - 7], [ix1, iy0, z1 - 7], [ix1, iy0, z1], [ix0, iy0, z1], 0x94806a, [0, 1, 0]);
  Q([ix0, iy1, z1 - 7], [ix1, iy1, z1 - 7], [ix1, iy1, z1], [ix0, iy1, z1], 0xb7a88f, [0, -1, 0]);
  F(ix0, ix1, iy0, iy1, z1 - 7, GLAZE, GLASS);
  for (let i = 1; i < 6; i++) ribbon(b, [[lerp(ix0, ix1, i / 6), iy0, z1 - 6.92], [lerp(ix0, ix1, i / 6), iy1, z1 - 6.92]], .14, STEEL, { across: [1, 0, 0] });
  F(ix0 + .2, ix1 - .2, 14.9, 15.35, z1 - 6.95, 0xffe3b4, GLOW);
  ribbon(b, [[ix0, 13.6, z1 - 6.9], [ix1, 13.6, z1 - 6.9]], .14, STEEL);
  for (const s of [.25, .75]) Q([lerp(ix0, ix1, s) - .25, iy1 - .02, z1 - 6.5], [lerp(ix0, ix1, s) + .25, iy1 - .02, z1 - 6.5], [lerp(ix0, ix1, s) + .25, iy1 - .02, z1 - .5], [lerp(ix0, ix1, s) - .25, iy1 - .02, z1 - .5], 0xffe3b4, [0, -1, 0], GLOW);
  railing(d, [[ix0, iy0, z1 - .3], [ix1, iy0, z1 - .3]], { h: 1.1, gap: 2, hex: STEEL, bars: 2 });
  for (const x of [bx[0] + 1, bx[1] - 1]) addBox(b, x - .35, x + .35, -4, by[0], 8.6, 9.3, 0x9a9f9f, 0, { top: false });
  // Blank name panel.
  addBox(b, 23.5, 32.5, 4.6, 6, 0, .14, DARK, 0, { bottom: true });
  for (const x of range(5)) ribbon(d, [[24.2 + x * 1.7, 5.3, .16], [25.4 + x * 1.7, 5.3, .16]], .7, 0xc9ccca);
}

export function build() {
  const L = createLeveled({ flat: true, seed: 63, emissive: [1, .84, .6] });
  part(L, museum, ANGLE, 0, 0);
  return L;
}
