// Fish auction hall of Jukbyeon harbour, Uljin. Plan 86 x 18.5 m, bearing and 7 m height: OpenStreetMap footprint of
// the long low building at the inner corner of the harbour (ODbL), made 2 m narrower and moved 2 m toward the yard
// because the mapped street runs along its north side. That it is the auction hall is inferred from its shape and place. Estimated: steel shed form, bays,
// shutters, office block, crab panel, crates, tanks, drying racks, lettering, colours.
import { createLeveled, addBox, addPolyFrustum, addStrut, ribbon, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { place, win, rail, south, north, east, west, plate, write, lamp, hash } from './common.mjs';

const W = 0xd0cfc9, CLAD = 0xb9c1c3, CLAD2 = 0x99a4a8, ROOF = 0x54788f, ROOF2 = 0x486a80, CON = 0x9a988f, FLOOR = 0x85857f, ST = 0x6d797e, BLUE = 0x2f5f84, G = 0x48616d;
export const FRAME = { ry: .5521 };
const X0 = -42.6, XM = 27.5, X1 = 42.6, Z = 8.3, EV = 5, RG = 6.75, N = 11, BW = (XM - X0) / N;
const rY = z => EV + (RG - EV) * (1 - Math.abs(z) / (Z + .9));

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .7 }, emissive: [.95, .95, .86], seed: 16 }), { b, d } = L;
  place(L, FRAME, () => {
    // Raised floor with a kerb and painted sale lanes.
    plate(b, X0, X1, -3, .12, -Z, Z, CON, false); b.pushQuad(0, [X0 + .3, .13, -Z + .4], [XM, .13, -Z + .4], [XM, .13, Z - .4], [X0 + .3, .13, Z - .4], FLOOR, [0, 1, 0]);
    for (const z of [-5.6, -1.4, 1.4, 5.6]) b.pushQuad(0, [X0 + 1, .142, z - .06], [XM - 1, .142, z - .06], [XM - 1, .142, z + .06], [X0 + 1, .142, z + .06], 0xc2a748, [0, 1, 0]);
    for (const z of [-3.5, 3.5]) d.pushQuad(0, [X0 + 1, .141, z - .15], [XM - 1, .141, z - .15], [XM - 1, .141, z + .15], [X0 + 1, .141, z + .15], 0x4c4f4d, [0, 1, 0]);
    // Loading apron on the yard side and steps to the office door.
    plate(b, X0, XM, -3, .02, Z, Z + 1.5, 0xa3a198, false); for (let k = 0; k < 6; k++) plate(b, XM + .3, XM + 7.5, -3, .1 - k * .2, Z + k * .24, Z + (k + 1) * .24, k % 2 ? CON : 0xa9a79e, false);
    // Steel frames: columns, eave ties, sloped rafters with a web of struts.
    for (let k = 0; k <= N; k++) {
      const x = X0 + .15 + (XM - X0 - .3) * k / N;
      for (const s of [-1, 1]) { addBox(b, x - .14, x + .14, .12, EV, s * (Z - .15) - .16, s * (Z - .15) + .16, ST); addBox(b, x - .24, x + .24, .12, 1, s * (Z - .15) - .26, s * (Z - .15) + .26, k % 2 ? 0xbd9f3a : 0x3c3f3e); addStrut(b, [x, EV - .1, s * Z], [x, RG - .25, 0], .1, ST); addStrut(d, [x, EV - .15, s * 5.2], [x, rY(5.2) - .15, s * 3.4], .04, ST); addStrut(d, [x, EV - .15, s * 1.8], [x, rY(1.8) - .15, s * 3.4], .04, ST); }
      addStrut(b, [x, EV - .15, -Z], [x, EV - .15, Z], .06, ST);
    }
    // Long sides: clad band over open bays, shutters in different positions, low splash wall.
    for (const [e, s] of [[south(X0, XM, Z), 1], [north(X0, XM, -Z), -1]]) {
      e.quad(b, 0, e.len, 3.75, EV + .1, .02, CLAD); e.quad(b, 0, e.len, 3.75, 4, .035, BLUE); e.quad(b, 0, e.len, 3.75, EV + .1, -.06, 0x8f989b);
      for (let q = .5; q < e.len; q += .5) e.quad(d, q, q + .05, 4, EV + .1, .03, CLAD2);
      for (let k = 0; k < N; k++) {
        const a = k * BW + .28, c = (k + 1) * BW - .28, h = hash(k, s, 5), low = h < .28 ? .15 : h < .6 ? 3.1 : 3.55;
        e.bar(b, a, c, 3.45, 3.75, -.2, .12, CLAD2); e.quad(b, a, c, low, 3.45, -.06, 0x9fa9ac); for (let y = low + .1; y < 3.45; y += .3) e.quad(d, a, c, y, y + .04, -.045, 0x828d91);
        if (low > 1 && k % 3 === 1) { e.quad(b, a, a + 1.7, .12, .95, -.1, W); }
      }
    }
    // Ends: gable walls. West one has two tall openings.
    { const w = west(-Z, Z, X0), g = (e, x, n) => { b.pushTri(0, [x, EV, -Z - .85], [x, RG - .05, 0], [x, EV, Z + .85], CLAD, [n, 0, 0]); };
      w.quad(b, 0, w.len, 3.9, EV, 0, CLAD); for (const [a, c] of [[0, 1.2], [7.1, 9.5], [15.4, 16.6]]) w.quad(b, a, c, .12, 3.9, 0, CLAD); w.quad(b, 0, w.len, 3.75, 4, .02, BLUE); g(w, X0, -1);
      write(b, w, '죽변항', { s: w.len / 2 - 2.35, y: 4.35, size: 1.35, o: .06, hex: BLUE, w: .07 }); for (const s of [1.2, 6.95, 9.5, 15.25]) w.bar(b, s, s + .15, .12, 3.9, 0, .1, 0xbd9f3a); for (let q = .4; q < w.len; q += .45) d.pushQuad(0, w.p(q, 4, .012), w.p(q, Math.min(rY(q - Z) - .1, 6.5), .012), w.p(q + .05, Math.min(rY(q - Z) - .1, 6.5), .012), w.p(q + .05, 4, .012), CLAD2, [-1, 0, 0]); }
    // Sheet roof with rooflights, ridge vents and gutters.
    const R0 = X0 - .7, R1 = XM + .02, ze = Z + .9;
    for (const s of [1, -1]) {
      b.pushQuad(0, [R0, EV, s * ze], [R1, EV, s * ze], [R1, RG, 0], [R0, RG, 0], ROOF, [0, ze, s * (RG - EV)]); b.pushQuad(0, [R0, EV - .1, s * ze], [R1, EV - .1, s * ze], [R1, RG - .1, 0], [R0, RG - .1, 0], 0xa3a7a4, [0, -ze, -s * (RG - EV)]);
      addBox(b, R0, R1, EV - .16, EV + .06, s * ze - .09, s * ze + .09, CLAD2);
      for (let k = 0; k < N; k++) { const x = X0 + (k + .5) * BW, f = t => [EV + (RG - EV) * t + .035, s * ze * (1 - t)], [ya, za] = f(.2), [yb, zb] = f(.78); b.pushQuad(0, [x - .55, ya, za], [x + .55, ya, za], [x + .55, yb, zb], [x - .55, yb, zb], 0xa9bcc0, [0, ze, s * (RG - EV)]); }
      for (let x = R0 + .7; x < R1; x += .7) d.pushQuad(0, [x, EV + .03, s * ze], [x + .06, EV + .03, s * ze], [x + .06, RG + .03, 0], [x, RG + .03, 0], ROOF2, [0, ze, s * (RG - EV)]);
      for (let k = 0; k <= N; k += 2) ribbon(d, [[X0 + .1 + (XM - X0 - .2) * k / N, EV - .1, s * (Z + .1)], [X0 + .1 + (XM - X0 - .2) * k / N, .1, s * (Z + .1)]], .12, CLAD2, { across: [1, 0, 0] });
    }
    b.pushQuad(0, [R0 - .01, EV - .1, ze], [R0 - .01, EV + .02, ze], [R0 - .01, RG + .02, 0], [R0 - .01, RG - .16, 0], BLUE, [-1, 0, 0]); b.pushQuad(0, [R0 - .01, EV - .1, -ze], [R0 - .01, EV + .02, -ze], [R0 - .01, RG + .02, 0], [R0 - .01, RG - .16, 0], BLUE, [-1, 0, 0]);
    addBox(b, R0, R1, RG - .05, RG + .08, -.35, .35, ROOF2); for (let k = 1; k < N; k += 2) { const x = X0 + k * BW; addBox(b, x - 1.1, x + 1.1, RG, RG + .55, -.5, .5, CLAD); addBox(b, x - 1.25, x + 1.25, RG + .55, RG + .65, -.75, .75, ROOF2); }
    // Working lights under the rafters.
    for (let k = 0; k < N; k++) for (const z of k % 2 ? [-3.5, 3.5] : [0]) addBox(b, X0 + (k + .5) * BW - .75, X0 + (k + .5) * BW + .75, 4.62, 4.72, z - .1, z + .1, 0xc3c5b8, GLOW);
    // Office block: two storeys, stair window, outside sign and a roof rail.
    const H = 7.4, fs = south(XM, X1, Z), fn = north(XM, X1, -Z), fe = east(-Z, Z, X1), fw = west(-Z, Z, XM);
    for (const e of [fs, fn, fe]) { e.quad(b, 0, e.len, .12, H, 0, W); e.quad(b, 0, e.len, .12, .75, .02, CON); e.bar(b, 0, e === fs ? 8.4 : e.len, 3.62, 3.82, 0, .08, BLUE); }
    fw.quad(b, 0, fw.len, .12, H, 0, W); b.pushQuad(0, [XM, H - .5, -Z], [X1, H - .5, -Z], [X1, H - .5, Z], [XM, H - .5, Z], 0xa3a198, [0, 1, 0]);
    for (const e of [fs, fn, fe, fw]) e.bar(b, 0, e.len, H - .1, H + .1, -.25, .1, W);
    for (const [e, ss] of [[fs, [.9, 4.4]], [fn, [1, 4.6, 8.2, 11.8]], [fe, [1.2, 5.4, 9.6, 13.8]]]) for (const [i, s] of ss.entries()) { win(L, e, s, 4.75, 2.3, 1.45, { bars: [1, 0], glow: i === 1 }); if (e !== fs) win(L, e, s, 1.35, 2.3, 1.45, { bars: [1, 0] }); }
    fs.quad(b, .8, 7, .3, 3, .03, G, GLASS); for (const s of [.8, 2.35, 3.9, 5.45, 6.95]) fs.quad(b, s - .05, s + .05, .3, 3, .06, 0xc3c7c6); fs.quad(b, .8, 7, 2.35, 2.43, .06, 0xc3c7c6); fs.quad(b, 2.4, 5.4, .3, 2.35, .045, 0x73756b, GLOW); fs.bar(b, .4, 7.4, 3.05, 3.25, 0, 1.5, BLUE);
    // Painted snow crab panel on the blank bay by the yard.
    { const cx = 11.4, cy = 5.35, C = 0xb4532f, o = .07; fs.quad(b, 8.5, 14.3, 1, 6.9, .03, 0xc9d3d6); for (const [a, c, p, q] of [[8.4, 14.4, .9, 1], [8.4, 14.4, 6.9, 7], [8.4, 8.5, 1, 6.9], [14.3, 14.4, 1, 6.9]]) fs.quad(b, a, c, p, q, .06, BLUE);
      const P = (x, y) => fs.p(cx + x, cy - 1 + y, o), out = [0, 0, 1], line = (p, w0, w1) => { for (let i = 0; i + 1 < p.length; i++) { const [x0, y0] = p[i], [x1, y1] = p[i + 1], l = Math.hypot(x1 - x0, y1 - y0), nx = -(y1 - y0) / l, ny = (x1 - x0) / l, a = w0 + (w1 - w0) * i / (p.length - 1), c = w0 + (w1 - w0) * (i + 1) / (p.length - 1); b.pushQuad(0, P(x0 + nx * a, y0 + ny * a), P(x1 + nx * c, y1 + ny * c), P(x1 - nx * c, y1 - ny * c), P(x0 - nx * a, y0 - ny * a), C, out); } };
      for (let k = 0; k < 14; k++) { const f = j => { const a = j / 7 * Math.PI, r = 1 + .12 * Math.sin(a); return P(Math.cos(a) * .88 * r, Math.sin(a) * .74 * (Math.sin(a) > 0 ? .85 : 1.05)); }; b.pushTri(0, P(0, 0), f(k), f(k + 1), C, out); }
      for (const s of [-1, 1]) { for (const [a, m, t] of [[.35, [1.75, 1.15], [2.5, .3]], [.1, [1.95, .5], [2.65, -.55]], [-.15, [1.9, -.15], [2.45, -1.3]], [-.4, [1.6, -.75], [1.85, -1.95]]]) line([[s * .7, a], [s * m[0], m[1]], [s * t[0], t[1]]], .13, .035); line([[s * .55, .5], [s * 1.25, 1.5], [s * .75, 2.05]], .13, .12); line([[s * .8, 2], [s * .45, 2.45]], .14, .03); line([[s * .75, 2], [s * .8, 2.5]], .1, .03); for (const q of [0]) fs.quad(b, cx + s * .28 - .07, cx + s * .28 + .07, cy - .6, cy - .44, .085, 0x2c2a28); } }
    write(b, fs, '죽변항', { s: 9.75, y: 1.35, size: 1, o: .06, hex: BLUE, w: .065 });
    addBox(b, 31, 34, H - .5, H + .9, -4, -1.6, 0xb9bcb8); addBox(b, 37, 40, H - .5, H + 1.6, 1, 4, CLAD); plate(b, 36.8, 40.2, H + 1.6, H + 1.75, .8, 4.2, W); rail(L, [[XM + .3, H + .1, Z - .2], [X1 - .2, H + .1, Z - .2], [X1 - .2, H + .1, -Z + .2], [XM + .3, H + .1, -Z + .2]], { h: .8, hex: ST, gap: 3 });
    // Catch on the floor: rows of crates, round tubs, live tanks, weighing scale.
    const COL = [0x3a6f96, 0xb99a3b, 0x9d4a35, 0xc4c6c1, 0x3f7a68];
    for (let k = 0; k < 24; k++) { const x = X0 + 2.5 + (k % 12) * 4.9 + hash(k) * .8, z = k < 12 ? 3.4 : -3.5; if (Math.abs(x - 6) < 4 && z < 0) continue; const n = 1 + Math.floor(hash(k, 3) * 3); for (let i = 0; i < 2; i++) for (let j = 0; j < (i ? Math.max(1, n - 1) : n); j++) { const y = .14 + j * .3, q = x + i * .92, c = COL[Math.floor(hash(k, i, 9) * 5)]; addBox(k % 2 && i ? d : b, q, q + .85, y, y + .27, z - .3, z + .3, c, 0, { bottom: false }); if (j === (i ? Math.max(1, n - 1) : n) - 1) d.pushQuad(0, [q + .06, y + .275, z - .24], [q + .79, y + .275, z - .24], [q + .79, y + .275, z + .24], [q + .06, y + .275, z + .24], hash(k, i) > .5 ? 0x8f9ba0 : 0xa8634a, [0, 1, 0]); } }
    for (let k = 0; k < 9; k++) { const x = -26 + k * 2.1; addPolyFrustum(k % 2 ? d : b, { cx: x, cz: 0, y0: .13, y1: .62, r0: .42, r1: .55, sides: 9, hex: 0x9b3f2e, capTop: false }); addPolyFrustum(k % 2 ? d : b, { cx: x, cz: 0, y0: .4, y1: .5, r0: .5, r1: .5, sides: 9, hex: k % 3 ? 0x7f9296 : 0xa8634a }); }
    for (const x of [2.5, 5.5, 8.5]) { plate(b, x, x + 2.6, .13, 1, -7.6, -5.9, 0x5a7f93); b.pushQuad(0, [x + .1, 1.01, -7.5], [x + 2.5, 1.01, -7.5], [x + 2.5, 1.01, -6], [x + .1, 1.01, -6], 0x6e9292, [0, 1, 0]); addStrut(d, [x + .4, 1, -7.55], [x + .4, 2.1, -7.55], .04, CLAD2); }
    addBox(b, 14, 15.2, .13, .25, -.6, .6, ST); addStrut(b, [15.1, .2, 0], [15.1, 1.35, 0], .05, ST); addBox(b, 14.95, 15.25, 1.3, 1.65, -.25, .25, 0x3c4a50);
    // Yard side: racks with split squid, net heap, floats. All inside 1.5 m of the wall.
    for (const x of [-24, -17.5]) { for (const q of [0, 5]) for (const s of [-.4, .4]) addStrut(b, [x + q, -.6, Z + .85 + s], [x + q, 1.85, Z + .85], .04, 0x7d654e); for (const y of [1.15, 1.8]) addStrut(b, [x - .2, y, Z + .85], [x + 5.2, y, Z + .85], .035, 0x7d654e); for (let k = 0; k < 15; k++) { const q = x + .25 + k * .33; b.pushTri(0, [q, 1.8, Z + .85], [q + .26, 1.8, Z + .85], [q + .13, 1.25, Z + .88], 0xc9b6a0, [0, 0, 1]); (k % 2 ? d : b).pushTri(0, [q, 1.14, Z + .85], [q + .26, 1.14, Z + .85], [q + .13, .62, Z + .88], 0xbfa992, [0, 0, 1]); } }
    for (const [x, r, h] of [[2, .72, .7], [3.4, .7, .5], [18.5, .8, .6]]) { addPolyFrustum(b, { cx: x, cz: Z + .75, y0: -.5, y1: h * .6, r0: r, r1: r * .85, sides: 9, hex: 0x3f6a5c }); addPolyFrustum(b, { cx: x, cz: Z + .75, y0: h * .6, y1: h, r0: r * .85, r1: r * .35, sides: 9, hex: 0x4a7867 }); } for (let k = 0; k < 7; k++) addPolyFrustum(b, { cx: 5 + k * .42, cz: Z + .4 + (k % 2) * .4, y0: -.3, y1: .32, r0: .17, r1: .17, sides: 6, hex: k % 3 ? 0xb8642f : 0xc7b04a });
    for (const x of [-36, -6, 20]) { addStrut(b, [x, 4.35, Z], [x, 4.75, Z + .855], .05, ST); lamp(b, x, 4.68, Z + 1.1, 0xc3c5b8, .17); }
  });
  return L;
}
