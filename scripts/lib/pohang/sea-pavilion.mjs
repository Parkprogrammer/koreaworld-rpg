// Yeongildae sea pavilion off the Pohang beach. Published at planning (Seoul Shinmun, April 2013):
// 80 m footbridge, 738 m2 viewing deck, 123 m2 traditional pavilion. Plan, angle and position of
// the 20 m by 11.5 m roof: OpenStreetMap (ODbL). Estimated: two storeys of five by three bays,
// heights, eaves, brackets, colours, piles, balustrade, lamps and stair.
// Deck (27 m by 26 m, the pavilion on its sea side) and bridge length: aerial imagery (viewed only).
// y = 0 is the sea. Local frame: x along the ridge (north-east), -z toward the beach.
import { addBox, addPolyFrustum, addTaperedBox, ribbon, GLOW } from '../leveled-kit.mjs';
import { createLeveled } from './common.mjs';
import { place, at, boxPts, steps } from '../andong/hanok.mjs';
import { paljak, column, gyeja } from '../changwon/giwa.mjs';

const RED = 0x86402f, GREEN = 0x4f7a68, BLUE = 0x4f6c8c, CREAM = 0xd2c8ae, WOOD = 0x9a7c5e, STONE = 0xbab4a8, PALE = 0xc9c5bb, LAMP = 0xffe0a8;
const RY = Math.atan2(15.2, 13), Y = 3.5, HX = 13.6, HN = 17, HZ = 9.4, BW = 2.3, END = -103;
const span = (a, c, n) => Array.from({ length: n + 1 }, (_, i) => a + (c - a) * i / n);

/** Stone post balustrade along x or z with two rails, a sill and panels up close. */
function balustrade({ b, d }, x0, z0, x1, z1, y, lamps = 0) {
  const l = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(l / 2.9)), ux = (x1 - x0) / l, uz = (z1 - z0) / l;
  const w = Math.abs(uz) * .09, q = Math.abs(ux) * .09, X = [Math.min(x0, x1), Math.max(x0, x1)], Z = [Math.min(z0, z1), Math.max(z0, z1)];
  addBox(b, X[0] - w, X[1] + w, y + .98, y + 1.1, Z[0] - q, Z[1] + q, RED);
  addBox(b, X[0] - w, X[1] + w, y + .14, y + .26, Z[0] - q, Z[1] + q, RED, 0, { top: true });
  ribbon(b, [[x0, y + .66, z0], [x1, y + .66, z1]], .08, RED);
  for (let i = 0; i <= n; i++) {
    const x = x0 + ux * l * i / n, z = z0 + uz * l * i / n;
    addBox(b, x - .13, x + .13, y - .1, y + 1.24, z - .13, z + .13, PALE); 
    if (i < n) for (let k = 1; k < 5; k++) { const s = l * (i + k / 5) / n, a = [x0 + ux * s, y + .26, z0 + uz * s]; ribbon(d, [a, [a[0], y + .98, a[2]]], .07, GREEN, { across: [ux, 0, uz] }); }
    if (lamps && i % lamps === 1) {
      addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.24, y1: y + 3.3, r0: .07, r1: .05, sides: 5, hex: 0x4a4e4c, capTop: false });
      addTaperedBox(b, x - .13, x + .13, z - .13, z + .13, x - .2, x + .2, z - .2, z + .2, y + 3.3, y + 3.72, LAMP, false, GLOW);
      addTaperedBox(b, x - .29, x + .29, z - .29, z + .29, x - .05, x + .05, z - .05, z + .05, y + 3.72, y + 3.98, 0x4b5054);
    }
  }
}

/** Lintel, bracket sets and wall plate over the columns. */
function frieze({ b, d }, xs, zs, y, h) {
  const hx = xs.at(-1), hz = zs.at(-1), a = y + h * .34, c = y + h * .8;
  for (const s of [-1, 1]) {
    for (const [y0, y1, t, hex] of [[y, a, .13, GREEN], [a, c, .04, CREAM], [c, y + h, .17, RED]]) {
      addBox(b, -hx, hx, y0, y1, s * hz - t, s * hz + t, hex, 0, { bottom: t > .1 }); addBox(b, s * hx - t, s * hx + t, y0, y1, -hz, hz, hex, 0, { bottom: t > .1 });
    }
    // White and red stripe on the lintel ends.
    for (const x of xs) for (const [o, w, hex] of [[.34, .05, 0xd8d0ba], [.44, .05, 0xa3472f]]) for (const m of [-1, 1]) if (Math.abs(x + m * o) < hx) d.pushQuad(0, [x + m * o - w, y + .02, s * (hz + .135)], [x + m * o + w, y + .02, s * (hz + .135)], [x + m * o + w, a - .02, s * (hz + .135)], [x + m * o - w, a - .02, s * (hz + .135)], hex, [0, 0, s]);
    const set = (k, x, z, ox, oz) => { for (const [L, y0, y1, w, hex] of [[.5, a - .06, a + .2, .13, BLUE], [.85, a + .2, c, .11, RED]]) addBox(k, x + (ox ? Math.min(0, ox * L) : -w), x + (ox ? Math.max(0, ox * L) : w), y0, y1, z + (oz ? Math.min(0, oz * L) : -w), z + (oz ? Math.max(0, oz * L) : w), hex, 0, { bottom: true }); };
    xs.forEach((x, i) => { set(b, x, s * hz, 0, s); if (i) set(d, (x + xs[i - 1]) / 2, s * hz, 0, s); });
    zs.forEach((z, i) => { set(b, s * hx, z, s, 0); if (i) set(d, s * hx, (z + zs[i - 1]) / 2, s, 0); });
  }
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .8, metal: 0 }, emissive: [1, .8, .5], seed: 4 }), f = { ry: RY };
  const F = Y + .75, U = F + 3.55, T = U + 2.75, hx = 7.6, hz = 3.75, xs = span(-hx, hx, 5), zs = span(-hz, hz, 3);
  place(L, f, L => {
    const { b, d } = L;
    // Deck on round piles, boards along the shore, pale edge beam.
    addBox(b, -HX, HX, Y - .55, Y, -HN, HZ, PALE, 0, { bottom: true });
    b.pushQuad(0, [-HX + .35, Y + .012, -HN + .35], [-HX + .35, Y + .012, HZ - .35], [HX - .35, Y + .012, HZ - .35], [HX - .35, Y + .012, -HN + .35], WOOD, [0, 1, 0]);
    for (let z = -HN + 1; z < HZ - .5; z += .8) d.pushQuad(0, [-HX + .35, Y + .022, z], [-HX + .35, Y + .022, z + .04], [HX - .35, Y + .022, z + .04], [HX - .35, Y + .022, z], 0x6f5945, [0, 1, 0]);
    for (const x of [-11.6, -3.9, 3.9, 11.6]) { addBox(b, x - .5, x + .5, Y - 1.2, Y - .55, -16, 8.4, 0xaaa79f, 0, { bottom: true }); for (const z of [-14.4, -3.8, 6.8]) addPolyFrustum(b, { cx: x, cz: z, y0: -7, y1: Y - 1.2, r0: .52, r1: .52, sides: 9, hex: 0xa19f98, capTop: false }); }
    // Footbridge.
    addBox(b, -BW, BW, Y - .7, Y, END, -HN, PALE, 0, { bottom: true });
    b.pushQuad(0, [-BW + .3, Y + .012, END], [-BW + .3, Y + .012, -HN + .35], [BW - .3, Y + .012, -HN + .35], [BW - .3, Y + .012, END], WOOD, [0, 1, 0]);
    for (let z = END + 1; z < -HN; z += 1) d.pushQuad(0, [-BW + .3, Y + .022, z], [-BW + .3, Y + .022, z + .05], [BW - .3, Y + .022, z + .05], [BW - .3, Y + .022, z], 0x6f5945, [0, 1, 0]);
    for (let z = -23; z > END + 6; z -= 11.4) { addBox(b, -2.3, 2.3, Y - 1.4, Y - .7, z - .5, z + .5, 0xaaa79f, 0, { bottom: true }); for (const x of [-1.6, 1.6]) addPolyFrustum(b, { cx: x, cz: z, y0: -6, y1: Y - 1.4, r0: .42, r1: .42, sides: 8, hex: 0xa19f98, capTop: false }); }
    addBox(b, -BW - .5, BW + .5, -1, Y - .02, END - .8, END + 1, STONE);
    for (const s of [-1, 1]) {
      balustrade(L, s * (BW - .15), END, s * (BW - .15), -HN + .15, Y, 4);
      balustrade(L, s * (HX - .2), -HN + .2, s * (HX - .2), HZ - .2, Y, 4);
      balustrade(L, s * (HX - .2), -HN + .2, s * (BW - .15), -HN + .2, Y);
      // Gate posts at the beach.
      addBox(b, s * BW - .38, s * BW + .38, -.5, Y + 2.1, END - .5, END + .26, STONE); addTaperedBox(b, s * BW - .52, s * BW + .52, END - .64, END + .4, s * BW - .1, s * BW + .1, END - .22, END - .02, Y + 2.1, Y + 2.55, 0x565b61);
      // Warm line under the bridge edge.
      b.pushQuad(GLOW, [s * (BW + .01), Y - .3, END + 1], [s * (BW + .01), Y - .3, -HN], [s * (BW + .01), Y - .2, -HN], [s * (BW + .01), Y - .2, END + 1], LAMP, [s, 0, 0]);
    }
    balustrade(L, -HX + .2, HZ - .2, HX - .2, HZ - .2, Y);
    // Stone base with stairs on both long sides.
    addBox(b, -hx - 1.5, hx + 1.5, Y, F - .2, -hz - 1.45, hz + 1.45, 0xaaa499); addBox(b, -hx - 1.62, hx + 1.62, F - .2, F, -hz - 1.57, hz + 1.57, STONE);
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) d.pushQuad(0, [-8 + i * 1.45, Y, s * (hz + 1.46)], [-7.97 + i * 1.45, Y, s * (hz + 1.46)], [-7.97 + i * 1.45, F - .2, s * (hz + 1.46)], [-8 + i * 1.45, F - .2, s * (hz + 1.46)], 0x7f7a71, [0, 0, s]);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const z = hz + 1.57, o = z + 1.4 - i * .35; addBox(b, -1.7, 1.7, Y, Y + .19 * (i + 1) - .01, s > 0 ? z : -o, s > 0 ? o : -z, i % 2 ? STONE : 0xaea89c); }
    // Lower storey: round columns on base stones, no walls.
    for (const x of xs) for (const z of zs) { column(b, x, z, F + .1, U - .35, .25, RED, 8); addPolyFrustum(d, { cx: x, cz: z, y0: F, y1: F + .32, r0: .42, r1: .33, sides: 6, hex: STONE }); }
    for (const z of zs) addBox(b, -hx, hx, U - .75, U - .3, z - .13, z + .13, GREEN, 0, { bottom: true });
    for (const x of xs) addBox(b, x - .12, x + .12, U - .62, U - .3, -hz - .9, hz + .9, RED, 0, { bottom: true });
    // Upper floor with a rail all round.
    addBox(b, -hx - 1.05, hx + 1.05, U - .3, U, -hz - 1.05, hz + 1.05, WOOD, 0, { bottom: true });
    addBox(d, -hx - 1.1, hx + 1.1, U - .2, U - .06, -hz - 1.1, hz + 1.1, GREEN);
    gyeja(L, [[-hx - .95, -hz - .95], [hx + .95, -hz - .95], [hx + .95, hz + .95], [-hx - .95, hz + .95]], U, { h: 1, hex: 0x8d4432, closed: true });
    // Inside stair to the upper floor.
    for (let i = 0; i < 9; i++) addBox(b, 3.2 + i * .36, 3.56 + i * .36, F + .2 + i * .36, F + .36 + i * .36, -.75, .75, WOOD, 0, { bottom: true });
    for (const s of [-1, 1]) b.pushQuad(0, [3.1, F, s * .77], [3.1, F + .42, s * .77], [6.5, U - .3, s * .77], [6.5, U - .72, s * .77], 0x7b5a42, [0, 0, s]);
    for (const x of xs) for (const z of zs) if (Math.abs(x) > 7 || Math.abs(z) > 3) column(b, x, z, U, T + .1, .2, RED, 8);
    // Hanging frieze under the lintel and slim door frames folded open.
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { addBox(d, xs[i] + .2, xs[i + 1] - .2, T - .34, T - .28, s * hz - .04, s * hz + .04, GREEN, 0, { bottom: true }); for (let k = 1; k < 8; k++) { const x = xs[i] + (xs[i + 1] - xs[i]) * k / 8; ribbon(d, [[x, T - .3, s * hz], [x, T, s * hz]], .05, GREEN, { across: [1, 0, 0] }); } }
    frieze(L, xs, zs, T, 1.25);
    b.pushQuad(0, [-hx, T + 1.1, -hz], [hx, T + 1.1, -hz], [hx, T + 1.1, hz], [-hx, T + 1.1, hz], 0x6e4a3a, [0, -1, 0]);
    for (const x of xs.slice(1, -1)) addBox(b, x - .16, x + .16, T + .4, T + .85, -hz, hz, GREEN, 0, { bottom: true });
    paljak(L, { ex: 10.1, ez: 6.1, gx: 6.7, vg: .44, y0: T + .75, y1: T + 4.3, lift: .8, bx: hx + .16, bz: hz + .16, yb: T + 1.25, nu: 12, step: .7, ridgeW: .42, ridgeH: .55, gable: 0x8d4b39, soffit: 0x7a4637, tile: 0x4b5056, rib: 0x646a70 });
    // Name board, dark with a pale rim, on the beach and sea fronts.
    for (const s of [-1, 1]) { addBox(b, -1.35, 1.35, T - .12, T + .88, s * (hz + .92), s * (hz + 1), 0xc3a566, 0, { bottom: true }); addBox(b, -1.2, 1.2, T, T + .76, s * (hz + .98), s * (hz + 1.05), 0x23303a); }
    // Lamps between the lower columns and a warm line behind the upper lintel.
    for (const s of [-1, 1]) { addBox(b, -hx + .3, hx - .3, T - .14, T - .06, s * (hz - .3) - .05, s * (hz - .3) + .05, LAMP, GLOW, { bottom: true }); b.pushQuad(GLOW, [-hx - 1, U - .29, s * (hz + 1.07)], [hx + 1, U - .29, s * (hz + 1.07)], [hx + 1, U - .22, s * (hz + 1.07)], [-hx - 1, U - .22, s * (hz + 1.07)], LAMP, [0, 0, s]);
      b.pushQuad(GLOW, [s * (hx + 1.07), U - .29, -hz - 1], [s * (hx + 1.07), U - .29, hz + 1], [s * (hx + 1.07), U - .22, hz + 1], [s * (hx + 1.07), U - .22, -hz - 1], LAMP, [s, 0, 0]);
      b.pushQuad(GLOW, [-hx, T + 1.2, s * (hz + .2)], [hx, T + 1.2, s * (hz + .2)], [hx, T + 1.12, s * (hz + .5)], [-hx, T + 1.12, s * (hz + .5)], LAMP, [0, -1, 0]);
      b.pushQuad(GLOW, [s * (hx + .2), T + 1.2, -hz], [s * (hx + .2), T + 1.2, hz], [s * (hx + .5), T + 1.12, hz], [s * (hx + .5), T + 1.12, -hz], LAMP, [0, -1, 0]); }
    for (const x of [-4.56, 0]) { addBox(b, x - .22, x + .22, U - .62, U - .32, -.22, .22, LAMP, GLOW, { bottom: true }); }
  });
  L.coll = [[-HX, HX, -HN, HZ, Y, 0], [-BW, BW, END - .8, -HN, Y, 0], [-hx - 1.62, hx + 1.62, -hz - 1.57, hz + 1.57, F, Y]].map(([x0, x1, z0, z1, h]) => ({ pts: boxPts(f, x0, x1, z0, z1), h }));
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { const z = hz + 1.57, o = z + 1.4 - i * .7; L.coll.push({ pts: boxPts(f, -1.7, 1.7, s > 0 ? z : -o, s > 0 ? o : -z), h: Y + .38 * (i + 1) - .1 }); }
  for (const x of xs) for (const z of zs) L.coll.push({ pts: boxPts(f, x - .25, x + .25, z - .25, z + .25), h: U - .4 });
  L.exPoly = boxPts(f, -HX - 1, HX + 1, -HN - 1, HZ + 1);
  L.top = T + 5.1;
  return L;
}
