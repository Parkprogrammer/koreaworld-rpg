// Dokdo observatory, upper cable car station on Manghyangbong above Dodong, Ulleungdo. Plan 26.5 x 18.3 m, bearing
// and 20.5 m height: OpenStreetMap footprint (ODbL); it points straight at the lower station by the mineral spring
// park. Published: line 488 m long (https://www.ktriptips.com/kor/tourspot/128825), cabins repainted orange in 2026
// (https://www.segye.com/newsView/20260602514778). White roof, skylight strip and the wide ridge deck follow aerial imagery (viewed only). Estimated: storeys, fronts, dock, pylon, cabin shape, colours.
import { createLeveled, addBox, addPolyFrustum, addStrut, surface, tube, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, win, rail, south, north, east, west, plate, lamp } from './common.mjs';

const W = 0xd2d0c9, CON = 0xa5a39b, DARK = 0x7d7c76, G = 0x4a6673, F = 0x5f6a6e, WOOD = 0x96745a, WOOD2 = 0x7b5e49, ST = 0x7f898d, ORG = 0xc9742c;
export const FRAME = { ry: -.7725 };
const X = 13.2, Z = 9.1;

function cabin(L, x, y, z) {
  const { b, d } = L, w = 1.15, l = 1.75;
  addBox(b, x - l, x + l, y, y + .85, z - w, z + w, ORG); addBox(b, x - l + .06, x + l - .06, y + .85, y + 1.85, z - w + .06, z + w - .06, G, GLASS);
  addBox(b, x - l, x + l, y + 1.85, y + 2.15, z - w, z + w, 0xd2cfc6); addBox(b, x - l * .8, x + l * .8, y + 2.15, y + 2.25, z - w * .8, z + w * .8, ST);
  for (const q of [-l + .06, -.6, .6, l - .06]) for (const s of [-1, 1]) addBox(b, x + q - .06, x + q + .06, y + .85, y + 1.85, z + s * (w - .05) - .04, z + s * (w - .05) + .04, ORG);
  for (const s of [-1, 1]) { ribbon(d, [[x - .02, y + .1, z + s * (w + .01)], [x - .02, y + 1.8, z + s * (w + .01)]], .03, 0x6b3f1b, { across: [1, 0, 0] }); ribbon(d, [[x - l, y + .45, z + s * (w + .012)], [x + l, y + .45, z + s * (w + .012)]], .12, 0xd8d2c2); }
  addStrut(b, [x, y + 2.2, z], [x + .35, y + 3.05, z + .15], .08, ST); addStrut(b, [x + .35, y + 3.05, z + .15], [x, y + 3.45, z], .08, ST); addBox(b, x - 1, x + 1, y + 3.36, y + 3.6, z - .1, z + .1, 0x4e575b);
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .72 }, emissive: [1, .87, .64], seed: 12 }), { b, d } = L;
  place(L, FRAME, () => {
    // Two solid lower storeys stepping into the ridge.
    const H0 = .1, H1 = 5.2, H2 = 9.6, H3 = 14.2, HT = 17.6;
    for (const [e, k] of [[south(-X, X, Z), 0], [north(-X, X, -Z), 1], [east(-Z, Z, X), 2], [west(-Z, Z, -X), 3]]) {
      e.quad(b, 0, e.len, -8.5, H1, 0, k === 2 ? W : CON);
      for (const y of [-3, 1.4]) e.quad(d, 0, e.len, y, y + .04, .012, DARK);
      if (k < 3) e.quad(b, 0, e.len, H1, H2, 0, W);
      e.bar(b, 0, e.len, H1 - .15, H1 + .2, 0, .14, W);
    }
    // Buttress piers under the dock on the valley side.
    for (const z of [-7, -2.4, 2.4, 7]) addBox(b, -X - .9, -X, -9, H1 - .15, z - .4, z + .4, W);
    // Dock mouth facing the town: open bay between wing walls with two cable lanes.
    const w = west(-Z, Z, -X), D = 7.5;
    w.quad(b, 0, 2.2, H1, H2, 0, W); w.quad(b, w.len - 2.2, w.len, H1, H2, 0, W);
    for (const z of [-6.9, 6.9]) b.pushQuad(0, [-X, H1, z], [-X, H2, z], [-X + D, H2, z], [-X + D, H1, z], 0x9c9b95, [0, 0, -Math.sign(z)]);
    b.pushQuad(0, [-X + D, H1, -6.9], [-X + D, H2, -6.9], [-X + D, H2, 6.9], [-X + D, H1, 6.9], 0x8b8a84, [-1, 0, 0]);
    b.pushQuad(0, [-X, H1 + .02, -6.9], [-X + D, H1 + .02, -6.9], [-X + D, H1 + .02, 6.9], [-X, H1 + .02, 6.9], 0x8d8c86, [0, 1, 0]);
    b.pushQuad(0, [-X, H2 - .01, -6.9], [-X + D, H2 - .01, -6.9], [-X + D, H2 - .01, 6.9], [-X, H2 - .01, 6.9], 0xb0aea6, [0, -1, 0]);
    for (const z of [-3.4, 3.4]) { // dock slots, guide rails, sheaves and lamps
      addBox(b, -X - 1.6, -X + 5, H1 + .02, H1 + .5, z - 1.7, z - 1.45, 0xb79a3c); addBox(b, -X - 1.6, -X + 5, H1 + .02, H1 + .5, z + 1.45, z + 1.7, 0xb79a3c);
      const c = [-X + 6.2, H2 - .75, z]; tube(b, Array.from({ length: 14 }, (_, i) => [c[0] + Math.cos(i / 7 * Math.PI) * .95, c[1] - .45 + .0 * i, z + Math.sin(i / 7 * Math.PI) * .95]), .1, 0x4e575b, { sides: 4, closed: true });
      addPolyFrustum(b, { cx: c[0], cz: z, y0: c[1] - .5, y1: H2, r0: .16, r1: .16, sides: 6, hex: ST });
      lamp(b, -X + 2.6, H2 - .12, z, 0xd8cfae, .3);
      addBox(b, -X - 1.7, -X, H1 - .2, H1 + .02, z - 1.75, z + 1.75, CON);
    }
    addBox(b, -X + .3, -X + 5, H1 + .02, H1 + .22, -1.6, 1.6, 0xa9a69c); rail(L, [[-X + .35, H1 + .22, -1.5], [-X + .35, H1 + .22, 1.5]], { hex: ST });
    b.pushQuad(0, [-X + D - .03, H1, -1.2], [-X + D - .03, H1 + 2.4, -1.2], [-X + D - .03, H1 + 2.4, 1.2], [-X + D - .03, H1, 1.2], 0x55666c, [-1, 0, 0]);
    // Long windows of the waiting floor.
    for (const [e, ss] of [[south(-X, X, Z), [9.5, 14.5, 19.5]], [north(-X, X, -Z), [2.2, 7.2, 12.2]], [east(-Z, Z, X), [2, 11]]])
      for (const [i, s] of ss.entries()) win(L, e, s, H1 + 1.1, 4.2, 2.1, { bars: [2, 0], frame: F, glass: G, glow: i === 1 });
    // Service doors below, louvres, a drain pipe.
    { const e = east(-Z, Z, X); e.quad(b, 7.4, 10.8, H1 + .2, H1 + 2.6, .03, 0x68685c, GLOW); for (const s of [7.35, 9.05, 10.75]) e.quad(b, s, s + .1, H1 + .2, H1 + 2.7, .06, F); e.bar(b, 6.6, 11.6, H1 + 2.8, H1 + 3.05, 0, 1.9, W); }
    for (const e of [south(-X, X, Z), north(-X, X, -Z)]) for (const s of [5, 12, 19]) { e.quad(b, s, s + 2.6, 1.9, 3.6, .03, DARK); for (let y = 2; y < 3.6; y += .2) e.quad(d, s + .05, s + 2.55, y, y + .06, .05, 0xb9b7ae); }
    // Observation hall: glass box under a thin oversailing roof, open terrace on the town side.
    const A = -6.4;
    for (const [e, on] of [[south(A, X - .8, Z - .8), 1], [north(A, X - .8, -Z + .8), 1], [east(-Z + .8, Z - .8, X - .8), 0], [west(-Z + .8, Z - .8, A), 1]]) {
      e.quad(b, 0, e.len, H2, H2 + .5, 0, CON); e.quad(b, 0, e.len, H2 + .5, H3 - .5, 0, G, GLASS); e.quad(b, 0, e.len, H3 - .5, H3, 0, W);
      const n = Math.round(e.len / 1.75); for (let k = 0; k <= n; k++) { const s = Math.min(e.len - .06, Math.max(.06, e.len * k / n)); e.quad(b, s - .06, s + .06, H2 + .5, H3 - .5, .05, F); }
      e.quad(b, 0, e.len, H2 + 1.55, H2 + 1.62, .055, F); if (on) for (const k of [1, 2, 5, 6]) if (k < n) e.quad(b, e.len * k / n + .12, e.len * (k + 1) / n - .12, H2 + 1.7, H3 - .7, .02, 0x636a62, GLOW);
    }
    plate(b, -X, X, H2 - .3, H2 + .02, -Z, Z, 0xa89a88); for (const [e] of [[south(-X, X, Z)], [north(-X, X, -Z)], [east(-Z, Z, X)], [west(-Z, Z, -X)]]) e.bar(b, 0, e.len, H2 - .45, H2 + .25, 0, .2, W);
    rail(L, [[A, H2 + .2, Z - .05], [-X + .05, H2 + .2, Z - .05], [-X + .05, H2 + .2, -Z + .05], [A, H2 + .2, -Z + .05]], { h: 1.05, hex: ST });
    for (let x = -X + .5; x < A; x += .45) d.pushQuad(0, [x, H2 + .035, -Z + .1], [x + .04, H2 + .035, -Z + .1], [x + .04, H2 + .035, Z - .1], [x, H2 + .035, Z - .1], WOOD2, [0, 1, 0]);
    for (const z of [-6, -1.5, 3, 7]) scope(L, -X + 1, H2 + .04, z);
    plate(b, A - 2.4, X + .3, H3, H3 + .4, -Z - .3, Z + .3, W);
    // Plain white roof after aerial imagery: kerb, seams, a slightly bowed skylight along the ridge side, a hatch.
    const RX0 = A - 2.4, RX1 = X + .3, RY = H3 + .4;
    for (const [x0, x1, z0, z1] of [[RX0, RX1, -Z - .3, -Z], [RX0, RX1, Z, Z + .3], [RX0, RX0 + .3, -Z, Z], [RX1 - .3, RX1, -Z, Z]]) addBox(b, x0, x1, RY, RY + .22, z0, z1, W);
    b.pushQuad(0, [RX0 + .3, RY + .02, -Z], [RX1 - .3, RY + .02, -Z], [RX1 - .3, RY + .02, Z], [RX0 + .3, RY + .02, Z], 0xdcdbd5, [0, 1, 0]);
    for (let x = RX0 + 2; x < RX1 - 1; x += 1.6) d.pushQuad(0, [x, RY + .035, -Z], [x + .05, RY + .035, -Z], [x + .05, RY + .035, Z], [x, RY + .035, Z], 0xc3c3bd, [0, 1, 0]);
    const sky = t => [-4.5 + 16 * t, -7.3 + 1.5 * (2 * t - 1) ** 2 * .8], n = 10;
    for (let k = 0; k < n; k++) {
      const [x0, z0] = sky(k / n), [x1, z1] = sky((k + 1) / n), y0 = RY + .02, y1 = RY + .55;
      b.pushQuad(GLASS, [x0, y1, z0], [x1, y1, z1], [x1, y1, z1 + 1.5], [x0, y1, z0 + 1.5], G, [0, 1, 0]);
      for (const [o, q] of [[0, -1], [1.5, 1]]) b.pushQuad(0, [x0, y0, z0 + o], [x1, y0, z1 + o], [x1, y1, z1 + o], [x0, y1, z0 + o], F, [0, 0, q]);
      ribbon(d, [[x0, y1 + .02, z0], [x0, y1 + .02, z0 + 1.5]], .09, F);
    }
    for (const t of [0, 1]) { const [x, z] = sky(t); b.pushQuad(0, [x, RY, z], [x, RY + .55, z], [x, RY + .55, z + 1.5], [x, RY, z + 1.5], F, [t * 2 - 1, 0, 0]); }
    addBox(b, -6.9, -5.3, RY, RY + 1.1, 1, 2.6, 0x59666b); addBox(b, 6.4, 8.8, RY, RY + 1.2, 4.6, 6.8, 0xb9bcb8); addStrut(b, [-7.6, RY, 7.4], [-7.6, RY + 4.4, 7.4], .06, ST);
    // Brown deck across the whole ridge end, on posts, with telescopes and a map board.
    const dk = [[X, X + 7.6, -9.6, 9.2]], y = 5.25;
    for (const [x0, x1, z0, z1] of dk) {
      plate(b, x0, x1, y - .22, y, z0, z1, WOOD); for (let z = z0 + .3; z < z1; z += .45) d.pushQuad(0, [x0, y + .012, z], [x1, y + .012, z], [x1, y + .012, z + .04], [x0, y + .012, z + .04], WOOD2, [0, 1, 0]);
      for (let k = 1; k <= 3; k++) for (const z of [z0 + .3, (z0 + z1) / 2, z1 - .3]) addPolyFrustum(b, { cx: x0 + (x1 - x0) * k / 3 - .3, cz: z, y0: -4, y1: y - .2, r0: .12, r1: .12, sides: 5, hex: ST, capTop: false });
      rail(L, [[x0 + .1, y, z0 + .06], [x1 - .06, y, z0 + .06], [x1 - .06, y, z1 - .06], [x0 + .1, y, z1 - .06]], { hex: WOOD, wide: .1, post: .1 });
      scope(L, x1 - 1, y, z0 + 1.6); scope(L, x1 - 1, y, z0 + 4.4); scope(L, x1 - 1, y, z1 - 2); addBox(b, x0 + 3, x0 + 5.6, y + .7, y + 1.1, z0 + .25, z0 + .5, 0x4f6673); for (const q of [3.2, 5.3]) addBox(b, x0 + q, x0 + q + .1, y, y + .7, z0 + .3, z0 + .42, ST);
      for (const q of [4, 7]) { plate(b, x0 + q, x0 + q + 1.8, y + .4, y + .48, z1 - 1.1, z1 - .65, WOOD2); for (const u of [.1, 1.55]) addBox(b, x0 + q + u, x0 + q + u + .12, y, y + .4, z1 - 1.05, z1 - .7, ST); }
    }
    // Line: track and haul ropes to a pylon on the slope, one cabin coming in.
    const P = [-34, -2.6], yt = 6.4, rope = (z, u) => [[-X + 6, 8.9], [-X - 1, 8.75], [-X - 7.6, 7.7], [-X - 15, 6.8], [P[0], yt]].map(([x, y]) => [x, y + u, z]);
    for (const z of [-3.4, 3.4]) for (const [q, u, r] of [[-.25, 0, .09], [.25, 0, .09], [0, -.5, .05]]) { ribbon(b, rope(z + q, u), r, 0x464d50); ribbon(d, rope(z + q, u), r, 0x464d50, { across: [0, 0, 1] }); }
    cabin(L, -X - 7.6, 4.24, 3.4); cabin(L, -X + 1.8, 5.38, -3.4);
    for (const z of [-2.6, 2.6]) addStrut(b, [P[0], -19.8, z * 1.5], [P[0], yt - .3, z], .32, ST, 0);
    for (const [y0, z] of [[-14, 3.6], [-7, 3.2], [-1, 2.85]]) addStrut(b, [P[0], y0, -z], [P[0], y0 + 5.6, z - .2], .12, ST);
    addBox(b, P[0] - .4, P[0] + .4, yt - .5, yt - .1, -4.4, 4.4, 0x6c777b); for (const z of [-3.4, 3.4]) addBox(b, P[0] - 1.5, P[0] + 1.5, yt - .12, yt + .02, z - .35, z + .35, 0x4e575b);
  });
  return L;
}
function scope({ b, d }, x, y, z) {
  addPolyFrustum(b, { cx: x, cz: z, y0: y, y1: y + 1.15, r0: .11, r1: .07, sides: 6, hex: 0x59666b });
  addBox(b, x - .3, x + .28, y + 1.15, y + 1.45, z - .14, z + .14, 0x3f6076); addBox(d, x - .3, x + .3, y, y + .05, z - .3, z + .3, 0x7f898d);
}
