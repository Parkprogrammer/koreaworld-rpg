// Resort marina at Donam, Tongyeong: club house on the small pier, two floating jetties and moored yachts.
// Sources: club house outline 14.5 x 14.5 m and 11 m height from OpenStreetMap (ODbL); the marina for yachts
// opened in 1995 (https://www.seoul.co.kr/news/1995/04/27/19950427014001). Estimated: that this footprint is the club house, its facade
// and storeys, the place, length and number of jetties and boats, and all colours. y = 0 is the sea, the quay is at 2.6 m.
import { createLeveled, addBox, addStrut, ribbon, tube, lathe, slab, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { placedL, facet, loft, rail, lampPost, TAU } from './parts.mjs';

const WHITE = 0xd8d6d0, OFF = 0xc6c5bf, NAVY = 0x36566f, WOOD = 0x9d8162, STEEL = 0xaab1b4, DARK = 0x3f4a50, PANE = 0x5f808d, CONC = 0xb0aba0, ALU = 0xc4c8c9;

/** Sailing boat, bow toward local +x, waterline at y = 0. */
function yacht(L, x, z, ry, len, { hull = WHITE, band = NAVY, cover = NAVY, wood = false } = {}) {
  const Y = placedL(L, { x, z, ry }), { b, d } = Y, w = len * .155, S = [[-.5, .72, .95], [-.2, 1, .9], [.15, .9, .95], [.36, .52, 1.05], [.52, .02, 1.2]];
  const p = (i, s, k) => { const [t, m, h] = S[i], f = k === 0 ? .55 : k === 1 ? .93 : 1; return [t * len - (i === 4 ? (1 - k / 2) * .7 : 0), k === 0 ? -.6 : k === 1 ? .22 : h * len * .095, s * w * m * f]; };
  for (let i = 0; i < 4; i++) { for (const s of [1, -1]) { const c = [0, .3, 0]; facet(b, [p(i, s, 0), p(i + 1, s, 0), p(i + 1, s, 1), p(i, s, 1)], c, band); facet(b, [p(i, s, 1), p(i + 1, s, 1), p(i + 1, s, 2), p(i, s, 2)], c, hull); } facet(b, [p(i, -1, 2), p(i + 1, -1, 2), p(i + 1, 1, 2), p(i, 1, 2)], [0, -3, 0], wood ? WOOD : 0xcac7bd); }
  facet(b, [p(0, -1, 0), p(0, 1, 0), p(0, 1, 2), p(0, -1, 2)], [0, 0, 0], hull);
  const D = len * .088;
  // Coach roof with a dark window line, cockpit well, wheel.
  loft(b, [[-.12 * len, D, w * .62], [.2 * len, D, w * .5], [.2 * len, D, -w * .5], [-.12 * len, D, -w * .62]], [[-.12 * len, D + .5, w * .55], [.12 * len, D + .42, w * .42], [.12 * len, D + .42, -w * .42], [-.12 * len, D + .5, -w * .55]], WHITE);
  for (const s of [1, -1]) facet(b, [[-.09 * len, D + .16, s * w * .612], [.1 * len, D + .16, s * w * .545], [.08 * len, D + .34, s * w * .51], [-.09 * len, D + .36, s * w * .585]], [0, 0, 0], 0x2c3b43);
  addBox(b, -.42 * len, -.14 * len, D + .02, D + .06, -w * .45, w * .45, 0x8f8a7e); addBox(d, -.42 * len, -.14 * len, D, D + .3, w * .45, w * .55, WHITE); addBox(d, -.42 * len, -.14 * len, D, D + .3, -w * .55, -w * .45, WHITE);
  tube(d, Array.from({ length: 10 }, (_, i) => [-.35 * len, D + .85 + Math.cos(i / 10 * TAU) * .42, Math.sin(i / 10 * TAU) * .42]), .025, STEEL, { sides: 4, closed: true }); addStrut(d, [-.35 * len, D, 0], [-.35 * len, D + .9, 0], .05, WHITE);
  if (len > 10.5) loft(b, [[-.16 * len, D + 1.25, w * .6], [-.08 * len, D + .5, w * .56], [-.08 * len, D + .5, -w * .56], [-.16 * len, D + 1.25, -w * .6]], [[-.2 * len, D + 1.32, w * .55], [-.1 * len, D + 1.3, w * .5], [-.1 * len, D + 1.3, -w * .5], [-.2 * len, D + 1.32, -w * .55]], cover); // spray hood
  // Mast, boom with the covered sail, furled jib and stays.
  const m = .1 * len, H = len * 1.32; addStrut(b, [m, D, 0], [m, H, 0], .075, ALU); addStrut(b, [m, D + 1.35, 0], [-.34 * len, D + 1.4, 0], .06, ALU);
  loft(b, [[m - .1, D + 1.4, .12], [m - .1, D + 1.4, -.12], [-.33 * len, D + 1.42, -.08], [-.33 * len, D + 1.42, .08]], [[m - .1, D + 1.95, .04], [m - .1, D + 1.95, -.04], [-.33 * len, D + 1.62, -.03], [-.33 * len, D + 1.62, .03]], cover);
  addStrut(b, [.5 * len, len * .12, 0], [m + .1, H - 1, 0], .06, 0xd3d1ca);
  ribbon(b, [[-.49 * len, len * .09, 0], [m, H, 0]], .035, STEEL, { across: [1, 0, 0] });
  for (const s of [1, -1]) { ribbon(d, [[m - .1, len * .09, s * w * .9], [m, H * .56, s * .55], [m, H - .3, 0]], .035, STEEL, { across: [1, 0, 0] }); addStrut(d, [m, H * .56, 0], [m, H * .56, s * .55], .03, ALU); ribbon(d, [[-.48 * len, D + .62, s * w * .7], [-.2 * len, D + .6, s * w * .97], [.15 * len, D + .62, s * w * .87], [.36 * len, D + .72, s * w * .5], [.5 * len, D + .95, s * w * .06]], .03, STEEL); for (const [t, k] of [[-.2, .97], [.15, .87], [.36, .5]]) addStrut(d, [t * len, D, s * w * k], [t * len, D + .65, s * w * k], .02, STEEL); }
  for (const s of [1, -1]) for (const t of [-.25, .05]) tube(d, [[t * len, .75, s * w * 1.06], [t * len, .2, s * w * 1.06]], .11, 0xd9d7cf, { sides: 5 });
}
/** Motor cruiser with a flying bridge. */
function cruiser(L, x, z, ry, len) {
  const { b, d } = placedL(L, { x, z, ry }), w = len * .17, R = (k, y, o = 0) => [[-.5, .85], [.12, 1], [.36, .6], [.52, .03], [.36, -.6], [.12, -1], [-.5, -.85]].map(([t, s]) => [t * len + (t > .3 ? o : 0), y + (t > .2 ? (t - .2) * o * 1.2 : 0), s * w * k]);
  loft(b, R(.7, -.5, -.6), R(.95, .3, -.2), NAVY, { top: false }); loft(b, R(.95, .3, -.2), R(1, 1.25, .35), WHITE);
  loft(b, [[-.3 * len, 1.25, w * .78], [.24 * len, 1.35, w * .6], [.24 * len, 1.35, -w * .6], [-.3 * len, 1.25, -w * .78]], [[-.3 * len, 2.45, w * .72], [.08 * len, 2.5, w * .55], [.08 * len, 2.5, -w * .55], [-.3 * len, 2.45, -w * .72]], 0x33454f, { bucket: GLASS });
  addBox(b, -.44 * len, .1 * len, 2.45, 2.62, -w * .82, w * .82, WHITE, 0, { bottom: true }); loft(b, [[-.2 * len, 2.62, w * .6], [.05 * len, 2.62, w * .5], [.05 * len, 2.62, -w * .5], [-.2 * len, 2.62, -w * .6]], [[-.2 * len, 3.1, w * .62], [.01 * len, 3.2, w * .5], [.01 * len, 3.2, -w * .5], [-.2 * len, 3.1, -w * .62]], WHITE);
  for (const s of [1, -1]) { addStrut(b, [-.26 * len, 2.6, s * w * .6], [-.2 * len, 4.1, s * w * .5], .06, WHITE); addStrut(b, [-.43 * len, 1.2, s * w * .75], [-.43 * len, 2.5, s * w * .75], .04, STEEL); ribbon(d, [[-.05 * len, 2.0, s * w * 1.0], [.2 * len, 2.1, s * w * .9], [.38 * len, 2.35, s * w * .5], [.5 * len, 2.5, 0]], .035, STEEL); } addBox(b, -.24 * len, -.17 * len, 4.05, 4.2, -w * .55, w * .55, WHITE, 0, { bottom: true });
}

export function marina() {
  const L = createLeveled({ seed: 61, flat: true, emissive: [1, .87, .6], matte: { rough: .7 } }), { b, d } = L, G = 2.6, O = [8, 58]; // metres from the club house to the model origin
  // Club house: three storeys that step back like decks toward the water (local +z).
  const C = placedL(L, { x: -O[0], y: G, z: -O[1], ry: -.346 }), H = 7.25, box = (z1, y0, y1, hex, x = H, o = 0) => addBox(C.b, -x - o, x + o, y0, y1, -H - o, z1 + o, hex, 0, { bottom: true });
  addBox(C.b, -H - 1, H + 1, -4, .15, -H - 1, H + 1, CONC);
  const floors = [[.15, 3.6, 7.0], [3.9, 7.1, 4.4], [7.4, 10.3, 1.2]];
  floors.forEach(([y0, y1, z1], f) => { const x = f === 2 ? 5.2 : H - .25, ring = [[-x, z1], [x, z1], [x, -H + .25], [-x, -H + .25]];
    ring.forEach((p, i) => { const e = edge(p, ring[(i + 1) % 4], -1), front = i === 0, n = front ? 6 : i === 2 ? 5 : 4, w = e.len / n, lo = front ? .1 : 1, hi = y1 - y0 - .45; e.quad(C.b, 0, e.len, y0, y0 + lo, 0, WHITE); e.quad(C.b, 0, e.len, y0 + hi, y1, 0, WHITE);
      for (let k = 0; k < n; k++) { const g = front ? .1 : .7, a = k * w + g, c = (k + 1) * w - g, lit = (k * 3 + i + f * 2) % 7 === 1; e.quad(C.b, k * w, a, y0 + lo, y0 + hi, 0, WHITE); e.quad(C.b, c, (k + 1) * w, y0 + lo, y0 + hi, 0, WHITE); e.quad(C.b, a, c, y0 + lo, y0 + hi, -.15, lit ? 0xffdda6 : PANE, lit ? GLOW : GLASS); e.bar(C.d, (a + c) / 2 - .035, (a + c) / 2 + .035, y0 + lo, y0 + hi, -.15, -.06, DARK); e.bar(C.d, a, c, y0 + hi - .75, y0 + hi - .69, -.15, -.06, DARK); if (!front) e.bar(C.d, a - .08, c + .08, y0 + lo - .1, y0 + lo, -.1, .1, OFF); } }); });
  // Floor plates that run out as terraces, navy edge line, rails.
  for (const [y, x, z] of [[3.6, H, H + .6], [7.1, H, 5.2], [10.3, 5.7, 2.4]]) { addBox(C.b, -x, x, y, y + .3, -H, z, WHITE, 0, { bottom: true }); addBox(C.b, -x - .03, x + .03, y + .08, y + .2, -H + .1, z + .03, NAVY); }
  for (const [y, z0, z1] of [[3.9, 4.4, H + .5], [7.4, 1.2, 5.1]]) { slab(C.b, [[-H + .1, z0], [H - .1, z0], [H - .1, z1], [-H + .1, z1]], y + .015, WOOD); rail(C, [[-H + .1, y, z0], [-H + .1, y, z1], [H - .1, y, z1], [H - .1, y, z0]], { hex: WHITE, bars: 3, gap: 1.8 }); }
  for (const x of [-6.6, -2.2, 2.2, 6.6]) { lathe(C.b, x, H + .25, [[.15, .15], [.15, 3.6]], WHITE, { sides: 8 }); lathe(C.b, x, 4.9, [[.13, 3.9], [.13, 7.1]], WHITE, { sides: 8 }); }
  for (const x of [-5, 0, 5]) addBox(C.b, x - .4, x + .4, 3.54, 3.6, 7.2, 7.5, 0xffdda6, GLOW, { bottom: true, top: false });
  addBox(C.b, -1.6, 1.6, .15, 2.7, 7.0, 7.06, DARK); C.b.pushQuad(GLASS, [-1.45, .25, 7.08], [1.45, .25, 7.08], [1.45, 2.5, 7.08], [-1.45, 2.5, 7.08], 0x3f5a66, [0, 0, 1]); for (const x of [-.05, .05]) addBox(C.d, x - .02, x + .02, 1, 1.6, 7.08, 7.16, ALU);
  // Lookout cab and signal mast on the roof.
  addBox(C.b, -1.9, 1.9, 10.6, 11.0, -5.6, -2.0, WHITE);
  tube(C.b, [[0, 11, -3.8], [0, 16.4, -3.8]], .07, WHITE, { sides: 6 }); addStrut(C.b, [-1.5, 14.3, -3.8], [1.5, 14.3, -3.8], .04, WHITE); for (const s of [1, -1]) ribbon(C.d, [[s * 1.45, 14.3, -3.8], [s * 1.75, 11, -3.8]], .025, DARK, { across: [1, 0, 0] });
  [0xb4483c, 0xd0b24a, 0x3f6d95, 0xd8d6d0].forEach((h, k) => C.d.pushQuad(0, [-1.35 + .02 * k, 13.8 - k * .5, -3.8], [-.8 + .02 * k, 13.85 - k * .5, -3.7], [-.8 + .02 * k, 14.15 - k * .5, -3.7], [-1.35 + .02 * k, 14.15 - k * .5, -3.8], h, [0, 0, 1]));

  // Quay edge along the west shore with fenders, bollards, a boat crane and lamps.
  const qx = -31, z0 = 8, z1 = 62; addBox(b, qx - 3.4, qx, -3, G + .12, z0, z1, CONC); addBox(b, qx - .35, qx + .06, G + .12, G + .3, z0, z1, 0xc3beb2);
  for (let k = 0; k < 9; k++) { const z = z0 + 3 + k * 6; tube(k % 2 ? d : b, [[qx + .16, .1, z], [qx + .16, G - .3, z]], .2, 0x2f3233, { sides: 6 }); if (k % 2) lathe(d, qx - .9, z, [[.16, G + .12], [.14, G + .42], [.24, G + .5], [0, G + .58]], 0x4a4f50, { sides: 8 }); } for (let k = 1; k < 6; k++) ribbon(d, [[qx - 3.4, G + .13, z0 + k * 9], [qx, G + .13, z0 + k * 9]], .04, 0x8b867b, { across: [0, 0, 1] });
  { const K = placedL(L, { x: qx - 1.8, y: G + .12, z: 33 }); lathe(K.b, 0, 0, [[.55, 0], [.55, .25], [.3, .25], [.26, 4.6], [0, 4.7]], 0xc7a040, { sides: 10 }); addStrut(K.b, [0, 4.4, 0], [5.6, 5.6, 0], .16, 0xc7a040); addStrut(K.b, [0, 2.4, 0], [2.7, 4.95, 0], .1, 0xc7a040); ribbon(K.b, [[5.5, 5.5, 0], [5.5, 2.6, 0]], .04, DARK, { across: [1, 0, 0] }); addBox(K.d, 5.35, 5.65, 2.3, 2.6, -.1, .1, 0xc7a040); }
  for (const z of [11, 45, 60]) lampPost(L, qx - 2.6, z, 4, G + .1);

  // Two floating jetties held by steel piles, reached by sloped gangways.
  const berth = (z, x1, fingers) => {
    addBox(b, -26, x1, .1, .55, z - 1.2, z + 1.2, 0x9a978f); slab(b, [[-26, z - 1.15], [x1, z - 1.15], [x1, z + 1.15], [-26, z + 1.15]], .565, WOOD); for (const s of [1, -1]) addBox(b, -26, x1, .38, .56, z + s * 1.2 - .06, z + s * 1.2 + .06, ALU);
    for (let k = 0, n = Math.round((x1 + 26) / 1.5); k < n; k++) ribbon(d, [[-26 + k * 1.5, .575, z - 1.12], [-26 + k * 1.5, .575, z + 1.12]], .03, 0x6f5a43, { across: [1, 0, 0] });
    facet(b, [[qx - .2, G + .3, z - .75], [qx - .2, G + .3, z + .75], [-24.4, .62, z + .75], [-24.4, .62, z - .75]], [-28, -9, z], ALU); for (const s of [1, -1]) { ribbon(b, [[qx - .2, G + .2, z + s * .75], [-24.4, .55, z + s * .75]], .22, STEEL); rail(L, [[qx - .2, G + .3, z + s * .75], [-24.4, .62, z + s * .75]], { h: 1, hex: STEEL, gap: 1.6, bars: 1 }); }
    for (const [x, s] of fingers) { addBox(b, x - .45, x + .45, .15, .54, z + (s > 0 ? 1.2 : -9.6), z + (s > 0 ? 9.6 : -1.2), 0xa8a295); addBox(b, x - .38, x + .38, .54, .56, z + (s > 0 ? 1.2 : -9.5), z + (s > 0 ? 9.5 : -1.2), WOOD); tube(b, [[x, -3, z + s * 9.9], [x, 3.1, z + s * 9.9]], .2, 0x5a6468, { sides: 7 }); lathe(d, x, z + s * 9.9, [[.24, 3.1], [0, 3.4]], WHITE, { sides: 7 }); addBox(d, x - .14, x + .14, .56, 1.5, z + s * 1.5 - .14, z + s * 1.5 + .14, WHITE); addBox(d, x - .15, x + .15, 1.5, 1.62, z + s * 1.5 - .15, z + s * 1.5 + .15, 0xffdda6, GLOW); }
    for (const x of [-18, x1 - 1]) tube(b, [[x, -3, z + 1.42], [x, 3.2, z + 1.42]], .2, 0x5a6468, { sides: 7 });
  };
  const A = 20, B = 48; berth(A, 24, [[-15, 1], [-4.5, 1], [6, 1], [16.5, 1], [-4.5, -1], [6, -1], [16.5, -1]]); berth(B, 22, [[-15, -1], [-4.5, -1], [6, -1], [16.5, -1], [-9.5, 1], [3, 1], [15.5, 1]]);
  const up = Math.PI / 2, dn = -Math.PI / 2; // bow toward -z or +z
  yacht(L, -12.6, A + 7.2, dn, 10, {}); yacht(L, -7.0, A + 7.6, up, 11.2, { cover: 0x8d3b36 }); yacht(L, 3.7, A + 7.3, dn, 10.4, { hull: 0x3f5d74, band: 0xb9b6ac }); yacht(L, 8.4, A + 7.8, dn, 12, { wood: true, cover: 0x4b6a58 });
  yacht(L, -2.1, A - 7.4, up, 11.4, { cover: 0x5b6d78 }); yacht(L, 8.4, A - 7.0, dn, 9.6, {}); cruiser(L, 19.4, A - 7.4, up, 11.5);
  yacht(L, -12.6, B - 7.1, up, 9.6, { cover: 0x8d3b36 }); yacht(L, 14.0, B - 7.2, up, 10.2, {}); yacht(L, -6.8, B + 7.5, dn, 11.6, { band: 0x7d3a34, cover: 0x5b6d78 }); yacht(L, 5.7, B + 7.2, up, 10.4, {}); cruiser(L, 18.6, B + 7.0, dn, 10.5);
  return L;
}
