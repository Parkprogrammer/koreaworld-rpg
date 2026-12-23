// Dongporu, the rebuilt east watch pavilion of the Tongyeong navy town wall on top of Dongpirang mural village.
// Facts: one of three hilltop watch posts of the naval headquarters, on the summit of Dongpirang; murals since 2007:
//   https://knnews.co.kr/news/articleView.php?idxno=1106008 , https://www.famtimes.co.kr/news/articleView.html?idxno=705342
// Position: empty summit beside the end of the hilltop path in OpenStreetMap (ODbL).
// Estimated: 3 by 2 bays, all sizes and heights, colours, the stone base, and the painted garden wall, which stands for the village murals.
import { createLeveled, addBox, ribbon, addPolyFrustum, mulberry32, addStrut } from '../leveled-kit.mjs';
import { place, faces, tone, lamp, bench } from './parts.mjs';
import { giwa, beams } from './hanok.mjs';
import { flight, post, beam, RED, GREEN, TIMBER } from './halls.mjs';

/** Rough stone base with stones of mixed size. */
function base(L, x0, x1, z0, z1, y0, y1, hex, seed) {
  const rng = mulberry32(seed); addBox(L.b, x0, x1, y0, y1 - .16, z0, z1, tone(hex, .82), 0, { top: false }); addBox(L.b, x0 - .08, x1 + .08, y1 - .16, y1, z0 - .08, z1 + .08, tone(hex, 1.08), 0, { bottom: true });
  for (const e of faces(x0, x1, z0, z1)) for (let y = Math.max(y0, -.5), r = 0; y < y1 - .3; r++) { const h = Math.min(.46, y1 - .16 - y); for (let s = 0; s < e.len - .05;) { let q = Math.min(e.len, s + .5 + rng() * .75); if (e.len - q < .3) q = e.len; e.quad(L.d, s + .025, q - .025, y + .02, y + h - .02, .025 + rng() * .03, tone(hex, .84 + rng() * .3)); s = q; } y += h; }
}

export function dongporu() {
  const L = createLeveled({ flat: true, matte: { rough: .84 }, emissive: [1, .82, .55], seed: 27 }), { b, d } = L;
  place(L, { ry: -.12 }, () => {
    const X = 4.05, Z = 2.75, xs = [-X, -1.35, 1.35, X], zs = [-Z, 0, Z], B = 1.25, F = 1.95, E = 4.75;
    base(L, -7.4, 7.4, -5.9, 6.1, -4, .35, 0xa89f8f, 5); base(L, -5.35, 5.35, -4.05, 4.05, .3, B, 0xb0a797, 9);
    for (let i = 1; i < 8; i++) ribbon(d, [[-7.4 + i * 1.85, .362, -5.9], [-7.4 + i * 1.85, .362, 6.1]], .03, 0x7f7769, { across: [1, 0, 0] }); for (const z of [-5, 5]) ribbon(d, [[-7.4, .362, z], [7.4, .362, z]], .03, 0x7f7769, { across: [0, 0, 1] });
    flight(L, 0, 2.6, 6.1, .35, -.75, .32); flight(L, 0, 2.2, 4.05, B, .36, .3); // front steps in two runs
    for (const x of xs) for (const z of zs) { const rim = z || Math.abs(x) === X; post(b, x, z, B, rim ? E : F, .19, RED, 8); }
    // Raised timber floor with joists and boards.
    addBox(b, -X - .5, X + .5, F - .14, F, -Z - .5, Z + .5, 0x9a7650, 0, { bottom: true }); for (const z of zs) beam(b, -X - .45, X + .45, F - .4, F - .14, z - .11, z + .11, TIMBER); for (const x of xs) beam(d, x - .1, x + .1, F - .34, F - .14, -Z - .45, Z + .45, TIMBER);
    for (let i = 1; i < 22; i++) { const x = -X - .5 + i * (2 * X + 1) / 22; ribbon(d, [[x, F + .008, -Z - .48], [x, F + .008, Z + .48]], .018, 0x6d5136, { across: [1, 0, 0] }); }
    addBox(b, -.75, .75, B, B + .36, Z + .62, Z + 1.05, 0xa79e90); // stepping stone
    // Railing with cloud legs, open at the front middle bay.
    const f = faces(-X - .4, X + .4, -Z - .4, Z + .4);
    f.forEach((e, k) => { for (const [s0, s1] of k ? [[0, e.len]] : [[0, e.len / 2 - 1.2], [e.len / 2 + 1.2, e.len]]) {
      e.bar(b, s0, s1, F + .66, F + .75, -.05, .05, RED); e.bar(b, s0, s1, F + .4, F + .46, -.03, .03, RED);
      const n = Math.max(2, Math.round((s1 - s0) / .8)); for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n; e.bar(b, Math.max(s0, s - .045), Math.min(s1, s + .045), F, F + .7, -.04, .04, RED); if (i < n) { const a = s + .06, c = s + (s1 - s0) / n - .06, m = (a + c) / 2; e.quad(d, a, c, F + .06, F + .4, 0, 0x7f5f45); e.quad(d, m - .15, m + .15, F + .14, F + .3, .012, 0x35281f); e.quad(d, m - .15, m + .15, F + .14, F + .3, -.012, 0x35281f); addPolyFrustum(d, { cx: e.p(m, 0)[0], cz: e.p(m, 0)[2], y0: F + .46, y1: F + .66, r0: .03, r1: .1, sides: 4, hex: GREEN, capTop: false }); } } } });
    beams(L, { X, Z, xs, zs: [0], y0: E - .5, y1: E + .3 });
    for (const x of [-1.35, 1.35]) beam(b, x - .13, x + .13, E - .32, E - .02, -Z, Z, GREEN); // cross beams
    b.pushQuad(0, [-X, E + .3, -Z], [X, E + .3, -Z], [X, E + .3, Z], [-X, E + .3, Z], 0x8b7458, [0, -1, 0]); for (let i = 1; i < 14; i++) { const x = -X + 2 * X * i / 14; ribbon(d, [[x, E + .285, -Z], [x, E + .285, Z]], .1, 0x5d8070, { across: [1, 0, 0] }); }
    giwa(L, { eaveX: X + 1.45, eaveZ: Z + 1.45, ridgeX: 3.15, eaveH: E + .3, ridgeH: E + 2.75, colX: X, colZ: Z, lift: .55, roll: .42 });
    for (const s of [-1, 1]) { addBox(b, s * 3.2 - .15, s * 3.2 + .15, E + 2.9, E + 3.55, -.2, .2, 0x353b41); }
    addBox(b, -.95, .95, E - .72, E - .12, Z + .17, Z + .25, 0x2d322f, 0, { bottom: true }); addBox(d, -.87, .87, E - .65, E - .19, Z + .25, Z + .262, 0x44504a, 0, { bottom: true }); // blank board
    // Garden wall with painted sea, hills and flowers on the slope side.
    const wx = -8.6, H = 1.25; addBox(b, -10.4, -7.6, -4, .02, 1, 7.4, 0x9d9585);
    const e = faces(-9.6, -9.25, 1.2, 7.2); e.forEach((w, k) => { w.quad(b, 0, w.len, -4, H, 0, 0xd2cdbf); });
    addBox(b, -9.7, -9.15, H, H + .1, 1.1, 7.3, 0x9b8f7d, 0, { bottom: true });
    const w = e[1], sea = [0x5f94ab, 0x6fa6b4, 0x86b7bb]; // face toward the pavilion
    sea.forEach((c, k) => { const n = 10; for (let i = 0; i < n; i++) { const Y = s => .62 - k * .17 + Math.sin(s * 1.5 + k) * .06, a = w.len * i / n, g = w.len * (i + 1) / n; b.pushQuad(0, w.p(a, .02, .01 + k * .006), w.p(g, .02, .01 + k * .006), w.p(g, Y(g), .01 + k * .006), w.p(a, Y(a), .01 + k * .006), c, [1, 0, 0]); } });
    const petals = [0xc96a55, 0xd6a748, 0xb7698a, 0xd98a5a]; for (let i = 0; i < 9; i++) { const s = .4 + i * .65, y = .78 + (i * 7 % 4) * .09, c = petals[i % 4]; for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; d.pushTri(0, w.p(s, y, .034), w.p(s + Math.cos(a - .45) * .15, y + Math.sin(a - .45) * .15, .034), w.p(s + Math.cos(a + .45) * .15, y + Math.sin(a + .45) * .15, .034), c, [1, 0, 0]); } w.quad(d, s - .03, s + .03, y - .03, y + .03, .04, 0xe2c768); w.quad(d, s - .012, s + .012, y - .5, y - .14, .032, 0x5c7d56); }
    // Feathered wings on the outer face, the best known kind of mural here.
    const g = e[3], mid = g.len / 2; g.quad(b, .3, g.len - .3, .12, 1.18, .01, 0x7fa9b8);
    for (const q of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 8; i++) { // long feathers, then short ones over them
      const f = i / 7, x = .14 + f * (.95 - r * .2), y = .72 + Math.sin(f * 2.6) * .24, a = -1.4 + f * .95, R = (r ? .24 : .42) + f * .16, w0 = .085, o = .02 + r * .006, P = (t, k) => g.p(mid + q * (x + Math.cos(a) * t - Math.sin(a) * k), y + Math.sin(a) * t + Math.cos(a) * k, o);
      b.pushQuad(0, P(0, -w0), P(R, -w0 * .5), P(R, w0 * .5), P(0, w0), i % 2 ? 0xd9d7ce : 0xc6c7c0, [-1, 0, 0]); }
    bench(L, 5.9, 5.1, .35, 1.7); bench(L, -5.6, 5.1, .35, 1.7); lamp(L, 6.7, -5.2, .35, 2.8); lamp(L, -6.7, -5.2, .35, 2.8);
    addBox(b, 4.2, 5.1, -.6, .2, 7.2, 7.55, 0x8f887b); b.pushQuad(0, [4.15, .75, 7.05], [5.15, .75, 7.05], [5.15, 1.15, 7.35], [4.15, 1.15, 7.35], 0x5d5a52, [0, .6, -.8]); addStrut(b, [4.65, .1, 7.35], [4.65, .95, 7.22], .06, 0x55524b); // reading board
  });
  return L;
}
