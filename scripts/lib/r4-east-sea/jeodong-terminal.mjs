// Jeodong passenger terminal, Ulleungdo. Plan 39.5 x 26 m, bearing and 9.5 m height: OpenStreetMap footprint
// on the wharf south of the harbour (ODbL). Estimated: two storeys, fronts, canopy, curved metal roof, terrace,
// stair, colours, lettering. The hill rises behind it, so the rear ground floor is a blank retaining wall.
import { createLeveled, addBox, addPolyFrustum, surface, ribbon, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, win, rail, south, north, east, west, plate, write, lamp } from './common.mjs';

const W = 0xd3d2cc, SH = 0xb0b2af, CON = 0x9f9d95, G = 0x47616e, F = 0xbfc4c4, ROOF = 0x6f8795, NAVY = 0x36566b, ST = 0x7f898d;
export const FRAME = { ry: -.2689 };
const X = 19.75, Z0 = -11, Z1 = 13, T = 7.6, H1 = 4.4, H2 = 8.3;
const roofY = x => 8.45 + 1.15 * Math.cos((x + 9) / 28 * 1.5) ** 2;

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .66 }, emissive: [1, .87, .64], seed: 11 }), { b, d } = L;
  place(L, FRAME, () => {
    // Quay plinth with a step along the front.
    plate(b, -X, X, -5, .15, -12.6, Z1, CON, false);
    // Ground floor: glazed waiting hall behind columns, freight bay at the west end.
    const f = north(-X, X, Z0), n = 8, w = f.len / n;
    f.quad(b, 0, f.len, .15, .5, 0, CON); f.quad(b, 0, f.len, H1 - .7, H1, 0, W);
    f.quad(b, 0, w * 6, .5, H1 - .7, 0, G, GLASS); f.quad(b, w * 6, f.len, .5, H1 - .7, 0, W);
    for (const k of [6, 7]) { f.quad(b, k * w + .5, (k + 1) * w - .5, .15, 3.4, .04, 0x8b979c); for (let y = .5; y < 3.3; y += .32) f.quad(d, k * w + .5, (k + 1) * w - .5, y, y + .05, .06, 0x747f84); f.bar(b, k * w + .4, (k + 1) * w - .4, 3.4, 3.62, 0, .22, ST); }
    for (let k = 0; k <= 24; k++) { const s = k * w / 4; f.quad(k % 2 ? d : b, Math.max(0, s - .045), s + .045, .5, H1 - .7, .05, F); }
    f.quad(b, 0, w * 6, 2.75, 2.85, .055, F);
    for (const k of [1, 3, 4]) { // Doorways: lit lobby, dark frames, a push bar.
      const s = (k + .5) * w; f.quad(b, s - 1.5, s + 1.5, .15, 2.75, .06, 0x69695e, GLOW);
      for (const q of [-1.5, -.75, 0, .75, 1.5]) f.quad(b, s + q - .05, s + q + .05, .15, 2.8, .085, 0x4d585d);
      f.quad(b, s - 1.55, s + 1.55, 2.72, 2.9, .09, 0x4d585d); for (const q of [-.16, .1]) f.quad(d, s + q, s + q + .05, .95, 1.6, .12, 0xc9ccca);
    }
    for (const k of [0, 2, 5]) f.quad(b, k * w + .2, (k + 1) * w - .2, 1, 2.6, .02, 0x5e6e6d, GLOW);
    // Canopy over the pavement, on slim columns.
    plate(b, -X, X, 3.95, 4.25, -12.9, Z0, W); b.pushQuad(0, [-X, 4.26, -12.92], [X, 4.26, -12.92], [X, 3.94, -12.92], [-X, 3.94, -12.92], NAVY, [0, 0, -1]);
    for (let k = 0; k <= n; k++) addPolyFrustum(b, { cx: -X + .4 + (2 * X - .8) * k / n, cz: -12.4, y0: .15, y1: 3.95, r0: .13, r1: .13, sides: 8, hex: ST, capTop: false });
    for (let k = 0; k < n; k++) lamp(b, -X + (k + .5) * w, 3.93, -11.9);
    for (const x of [-9.5, 3.2, 14]) { plate(b, x - 1.1, x + 1.1, .55, .63, -11.7, -11.25, 0x8a6d50); for (const q of [-.9, .85]) addBox(b, x + q, x + q + .08, .15, .55, -11.65, -11.3, ST); }
    // Side walls. The hill hides most of the rear.
    for (const [e, stair] of [[west(Z0, Z1, -X), 0], [east(Z0, Z1, X), 1]]) {
      e.quad(b, 0, e.len, .15, H1, 0, W); e.quad(b, 0, e.len, .15, .7, .02, CON);
      for (const s of stair ? [17.5, 20.8] : [3, 9]) win(L, e, s, 1.3, 2.6, 1.9, { bars: [1, 1], frame: F });
    }
    south(-X, X, Z1).quad(b, 0, 2 * X, .15, H1, 0, CON);
    // Upper floor, 27 m long, pushed out over the canopy line. The rest is a terrace.
    const U0 = -12.4, u = north(-X, T, U0), sl = 10.9;
    const uw = west(U0, Z1, -X), ue = east(U0, Z1, T), us = south(-X, T, Z1);
    for (const e of [u, uw, ue, us]) e.quad(b, 0, e.len, H1 - .15, H2, 0, e === u ? W : 0xcbcbc6);
    b.pushQuad(0, [-X, H1 - .15, U0], [T, H1 - .15, U0], [T, H1 - .15, Z0], [-X, H1 - .15, Z0], SH, [0, -1, 0]);
    // Long harbour window in a projecting frame.
    const y0 = 6.05, y1 = 7.85;
    u.quad(b, .9, u.len - .9, y0, y1, .02, G, GLASS);
    for (const [a, c, p, q] of [[.7, u.len - .7, y0 - .2, y0], [.7, u.len - .7, y1, y1 + .2], [.7, .9, y0, y1], [u.len - .9, u.len - .7, y0, y1]]) u.bar(b, a, c, p, q, 0, .3, NAVY);
    for (let k = 1; k < 18; k++) u.quad(k % 3 ? d : b, .9 + k * (u.len - 1.8) / 18 - .04, .9 + k * (u.len - 1.8) / 18 + .04, y0, y1, .06, F);
    for (const k of [2, 3, 8, 9, 13]) u.quad(b, .95 + k * (u.len - 1.8) / 18, .85 + (k + 1) * (u.len - 1.8) / 18, y0 + .1, y1 - .1, .035, 0x6a6e64, GLOW);
    write(b, u, '저동항여객선터미널', { s: (u.len - 9 * 1.2 * 1.02) / 2, y: 4.72, size: 1.02, w: .06, o: .07, hex: NAVY });
    for (const y of [5.9, 8.1]) u.quad(d, 0, u.len, y, y + .03, .012, SH);
    for (const [e, ss] of [[uw, [2, 8, 14, 19.5]], [us, [3, 9, 15, 21]], [ue, [3, 9.5]]]) for (const s of ss) win(L, e, s, 5.6, 2.8, 1.5, { bars: [1, 0], frame: F });
    // Terrace door wall.
    ue.quad(b, 17, 24.5, H1 + .1, 7.3, .03, G, GLASS); for (let k = 0; k <= 5; k++) ue.quad(b, 17 + k * 1.5 - .05, 17 + k * 1.5 + .05, H1 + .1, 7.3, .06, F); ue.bar(b, 16.8, 24.7, 7.3, 7.5, 0, 1.1, W); ue.quad(b, 18.6, 21.4, H1 + .15, 7.1, .045, 0x6a6e64, GLOW);
    // Curved standing seam roof with a deep front eave.
    const R0 = -20.6, R1 = 8.5, V0 = -13.7, V1 = 13.6, gx = t => R0 + (R1 - R0) * t;
    surface(b, (t, v) => [gx(t), roofY(gx(t)), V1 + (V0 - V1) * v], 12, 1, ROOF);
    surface(b, (t, v) => [gx(t), roofY(gx(t)) - .3, V0 + (V1 - V0) * v], 12, 1, 0xc2c2bc);
    for (const z of [V0, V1]) surface(b, (t, v) => [gx(t), roofY(gx(t)) - .3 * v, z], 12, 1, 0xa8b2b6);
    for (const x of [R0, R1]) b.pushQuad(0, [x, roofY(x), V0], [x, roofY(x), V1], [x, roofY(x) - .3, V1], [x, roofY(x) - .3, V0], 0xa8b2b6, [Math.sign(x), 0, 0]);
    for (let i = 1; i < 36; i++) { const x = gx(i / 36); d.pushQuad(0, [x - .03, roofY(x) + .035, V0], [x + .03, roofY(x) + .035, V0], [x + .03, roofY(x) + .035, V1], [x - .03, roofY(x) + .035, V1], 0x5f7684, [0, 1, 0]); }
    for (const [e, dir] of [[u, 0], [us, 1]]) for (let k = 0; k < 6; k++) { // wall up to the curve
      const a = e.len * k / 6, c = e.len * (k + 1) / 6, xs = s => dir ? -X + s : T - s;
      b.pushQuad(0, e.p(a, H2), e.p(a, roofY(xs(a)) - .25), e.p(c, roofY(xs(c)) - .25), e.p(c, H2), dir ? 0xcbcbc6 : W);
    }
    for (const [e, x] of [[uw, -X], [ue, T]]) e.quad(b, 0, e.len, H2, roofY(x) - .25, 0, 0xcbcbc6);
    // Terrace: deck, parapet, rail, benches, plant boxes and cooling units.
    b.pushQuad(0, [T, H1 + .02, Z0], [X, H1 + .02, Z0], [X, H1 + .02, Z1], [T, H1 + .02, Z1], 0xa09484, [0, 1, 0]);
    for (let z = Z0 + .6; z < 2; z += .6) d.pushQuad(0, [T, H1 + .035, z], [X, H1 + .035, z], [X, H1 + .035, z + .05], [T, H1 + .035, z + .05], 0x83786a, [0, 1, 0]);
    for (const [e, l] of [[north(T, X, Z0), X - T], [east(Z0, Z1, X), 0], [south(T, X, Z1), X - T]]) { if (l) e.bar(b, 0, l, H1, H1 + .35, -.2, .08, W); else { e.bar(b, 0, 14, H1, H1 + .35, -.2, .08, W); e.bar(b, 16, e.len, H1, H1 + .35, -.2, .08, W); } }
    rail(L, [[T + .1, H1 + .3, Z0 + .1], [X - .1, H1 + .3, Z0 + .1], [X - .1, H1 + .3, -3]], { h: .85, hex: ST });
    rail(L, [[X - .1, H1 + .3, -.8], [X - .1, H1 + .3, Z1 - .1], [T + .1, H1 + .3, Z1 - .1]], { h: .85, hex: ST });
    for (const z of [-8.5, -5]) { plate(b, 12, 15, H1 + .45, H1 + .55, z, z + .5, 0x8a6d50); for (const x of [12.2, 14.6]) addBox(b, x, x + .15, H1 + .02, H1 + .45, z + .05, z + .45, ST); }
    for (const z of [5, 7.4, 9.8]) { plate(b, 9.5, 11.6, H1 + .15, H1 + 1.65, z, z + 1.1, 0xb9bcb8); for (const x of [10, 11.05]) for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, c = a + Math.PI / 4; d.pushTri(0, [x, H1 + 1, z - .02], [x + Math.cos(a) * .42, H1 + 1 + Math.sin(a) * .42, z - .02], [x + Math.cos(c) * .42, H1 + 1 + Math.sin(c) * .42, z - .02], 0x5b6468, [0, 0, -1]); } }
    // Outside stair up the east side to the terrace gate, inside the plan line of the wharf.
    const S = 22, dz = .3, rise = (H1 - .15) / S, zs = z => 8.6 - z;
    for (let k = 0; k < S; k++) { const z = 5.8 - k * dz, y = .15 + (k + 1) * rise; b.pushQuad(0, [X, y, z], [X + 1.5, y, z], [X + 1.5, y, z - dz], [X, y, z - dz], 0xb3b1a9, [0, 1, 0]); b.pushQuad(0, [X, y, z], [X + 1.5, y, z], [X + 1.5, y - rise, z], [X, y - rise, z], 0x8c8a83, [0, 0, 1]); }
    { const z0 = 5.8, z1 = 5.8 - S * dz; b.pushQuad(0, [X + 1.5, -4, z0], [X + 1.5, .15, z0], [X + 1.5, H1, z1], [X + 1.5, -4, z1], W, [1, 0, 0]); plate(b, X, X + 1.5, -4, H1, z1 - 1.8, z1, W, false); plate(b, X, X + 1.5, -4, .1, z0, z0 + 1.2, CON, false);
      rail(L, [[X + 1.42, .2, z0], [X + 1.42, H1, z1], [X + 1.42, H1, z1 - 1.72], [X, H1, z1 - 1.72]], { h: 1, hex: ST }); }
    // Boarding queue rails, a notice board and downpipes.
    for (const x of [-15.4, -4.9]) ribbon(d, [[x, .15, Z0 - .12], [x, H1, Z0 - .12]], .12, SH, { across: [1, 0, 0] });
    addBox(b, 16.2, 18.6, 1, 2.5, -11.12, -11.02, NAVY); d.pushQuad(0, [16.35, 1.12, -11.14], [16.35, 2.38, -11.14], [18.45, 2.38, -11.14], [18.45, 1.12, -11.14], 0xcfd2cd, [0, 0, -1]);
  });
  return L;
}
