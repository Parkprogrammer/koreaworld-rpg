// Yangyang International Airport terminal: long arched hall on its bank, airside concourse and three boarding bridges.
// Model axes: +Z is the landside kerb (south-west), +X runs south-east along the building. Height 0 is the departure floor.
// The plan follows the mapped footprint; heights, facade rhythm and roof section are estimates.
import { C, Kit, glazing, hash, isMain, letters, mul } from './gen-yangyang-naksansa-uisangdae.mjs';

const WHITE = [.66, .68, .69], PANEL = [.5, .53, .55], STEEL = [.36, .39, .41], DARK = [.1, .115, .125], CONC = [.4, .39, .37], ROOF = [.52, .56, .59], ASPH = [.1, .1, .105], YEL = [.65, .42, .05];

if (isMain(import.meta.url)) {
  const k = new Kit(2002);
  const quad = (a, b, c, d, col, o) => k.face([a, b, c, d], col, o);
  // Panelled wall facing local +Z between x0 and x1
  const panels = (x0, x1, y0, y1, z, nx, ny, col = PANEL) => { quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], mul(col, .5)); const w = (x1 - x0) / nx, h = (y1 - y0) / ny; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const c = k.v(col, .06); quad([x0 + i * w + .03, y0 + j * h + .03, z + .03], [x0 + (i + 1) * w - .03, y0 + j * h + .03, z + .03], [x0 + (i + 1) * w - .03, y0 + (j + 1) * h - .03, z + .03], [x0 + i * w + .03, y0 + (j + 1) * h - .03, z + .03], [mul(c, .88), mul(c, .88), c, c]); } };

  // Hall
  const X0 = -94.8, X1 = 90.6, ZF = 37.5, ZB = -4.1;
  const roofY = z => { const t = (z + 9) / 55; return 9.4 + 5.9 * Math.sin(Math.PI * Math.min(1, t * .86 + .06)) ** .9 + .5 * t; };
  const RZ = Array.from({ length: 13 }, (_, i) => -9 + 55 * i / 12), nR = 62, rw = (X1 - X0 + 5) / nR;
  for (let i = 0; i < nR; i++) {
    const x = X0 - 2.5 + i * rw, sky = i % 8 === 4, c = k.v(ROOF, .05);
    for (let j = 0; j < 12; j++) {
      const a = RZ[j], b = RZ[j + 1], ya = roofY(a), yb = roofY(b), g = sky && j > 2 && j < 10;
      quad([x + .16, yb, b], [x + rw, yb, b], [x + rw, ya, a], [x + .16, ya, a], g ? mul(DARK, 1.2) : c, { glow: g });
      quad([x, yb + .16, b], [x + .16, yb, b], [x + .16, ya, a], [x, ya + .16, a], mul(c, 1.35)); quad([x - .1, yb, b], [x, yb + .16, b], [x, ya + .16, a], [x - .1, ya, a], mul(c, .75));
    }
  }
  // Roof edges and soffit
  for (let j = 0; j < 12; j++) { const a = RZ[j], b = RZ[j + 1], ya = roofY(a), yb = roofY(b); for (let i = 0; i < 19; i++) { const x = X0 - 2.5 + i * nR * rw / 19, e = x + nR * rw / 19; if (j > 9 || j < 2 || i === 0 || i === 18) quad([x, ya - .55, a], [e, ya - .55, a], [e, yb - .55, b], [x, yb - .55, b], mul(WHITE, i % 2 ? .62 : .56), { n: [0, -1, 0] }); } for (const [x, s] of [[X0 - 2.5, -1], [X1 + 2.5, 1]]) { const q = [[x, ya - .6, a], [x, yb - .6, b], [x, yb + .1, b], [x, ya + .1, a]]; k.face(s < 0 ? q : q.reverse(), WHITE); } }
  k.box(X0 - 2.5, X1 + 2.5, roofY(46) - .75, roofY(46) + .12, 45.9, 46.15, WHITE, { lo: .8, skip: '' }); k.box(X0 - 2.5, X1 + 2.5, roofY(-9) - .7, roofY(-9) + .1, -9.2, -8.95, WHITE, { skip: '' });
  // Landside glass front between fins, with four entrances
  const FH = roofY(ZF) - .55, doors = [-68, -24, 20, 64];
  k.box(X0, X1, -.2, .5, ZF - .3, ZF + .12, CONC, { skip: 'b' }); glazing(k, X0 + .4, X1 - .4, .5, FH, ZF - .15, 74, 5, { frame: WHITE, depth: .16, lit: .8, seed: 3 });
  for (let i = 0; i <= 18; i++) { const x = X0 + (X1 - X0) * i / 18; k.box(x - .13, x + .13, .3, FH, ZF, ZF + .85, WHITE, { lo: .85, skip: 'btn' }); }
  k.box(X0, X1, 4.55, 5.15, ZF, ZF + .35, PANEL, { skip: 'n' });
  for (const x of doors) {
    k.box(x - 4.2, x + 4.2, 0, 3.7, ZF, ZF + 3.1, DARK, { skip: 'bn' }); k.at(x, 0, ZF + 3.12, 0, () => { glazing(k, -4, 4, .05, 2.75, 0, 6, 1, { frame: STEEL, depth: .1, seed: x }); k.box(-4.2, 4.2, 2.8, 3.6, .02, .1, [.05, .16, .24], { skip: 'n' }); for (let i = 0; i < 5; i++) k.box(-1.6 + i * .7, -1.2 + i * .7, 3.05, 3.35, .1, .12, C.white, { glow: true, skip: 'nbtew' }); });
    for (const s of [-1, 1]) k.at(x + s * 4.2, 0, ZF + 1.55, s * Math.PI / 2, () => glazing(k, -1.45, 1.45, .1, 3.5, .02, 2, 2, { frame: STEEL, depth: .08, seed: x + s }));
    k.box(x - 7.5, x + 7.5, 3.75, 4.1, ZF, ZF + 9.6, WHITE, { lo: .8, skip: '' }); for (const s of [-1, 1]) for (const z of [ZF + 8.6]) k.post(x + s * 6.4, z, [[0, .19], [3.78, .19]], 8, STEEL);
    for (let i = 0; i < 4; i++) k.box(x - 5.1 + i * 3.2, x - 4.5 + i * 3.2, 3.71, 3.76, ZF + 4.6, ZF + 5.6, C.white, { glow: true, skip: 'tnsew' });
  }
  // Raking columns under the front eave
  for (let i = 0; i < 18; i++) { const x = X0 + (X1 - X0) * (i + .5) / 18; k.box(x - .5, x + .5, 0, .5, 43, 44, CONC, { skip: 'b' }); k.post(x, 43.5, [[.45, .24, .85], [6.4, .21]], 9, WHITE); for (const s of [-1, 1]) for (const z of [40.2, 45.2]) k.beam([x, 6.3, 43.5], [x + s * 2.7, roofY(z) - .55, z], .17, .17, WHITE, { end: false }); }
  // Name in plain strokes on the upper fascia
  k.at(-2, 0, 0, 0, () => { k.box(-17.5, 17.5, FH - 3.65, FH - .4, ZF + .9, ZF + 1.05, WHITE, { skip: '' }); letters(k, '양양국제공항', 0, FH - 3.2, ZF + 1.09, 2.35, [.03, .13, .26], { glow: false, w: .13 }); });
  // End walls follow the arch
  for (const s of [-1, 1]) k.at(s < 0 ? X0 : X1, 0, 0, s * Math.PI / 2, () => {
    const m = s < 0 ? 1 : -1; for (let i = 0; i < 12; i++) { const a = ZB + (ZF - ZB) * i / 12, b = ZB + (ZF - ZB) * (i + 1) / 12, [p, q] = m > 0 ? [a, b] : [-b, -a], [yp, yq] = m > 0 ? [a, b] : [b, a]; quad([p, 0, 0], [q, 0, 0], [q, roofY(yq) - .5, 0], [p, roofY(yp) - .5, 0], k.v(PANEL, .05)); if (i > 1 && i < 11) glazing(k, p + .2, q - .2, 1, 8.4, .03, 2, 4, { frame: WHITE, depth: .1, lit: .7, seed: i + s * 20 }); }
    });
  // Rear clerestory of the hall above the middle block
  k.at(0, 0, ZB, Math.PI, () => { glazing(k, -X1, -X0, 7.6, roofY(ZB) - .5, 0, 60, 1, { frame: WHITE, depth: .1, lit: .6, seed: 8 }); panels(75, 94.8, 0, 7.6, 0, 6, 3); panels(-90.6, -75, 0, 7.6, 0, 5, 3); });

  // Middle block
  const M0 = -83.7, M1 = 75.1, MZ = -26, MH = 7.4;
  quad([M0, MH, ZB], [M1, MH, ZB], [M1, MH, MZ], [M0, MH, MZ], mul(CONC, .8)); for (const [x, s] of [[M0, -1], [M1, 1]]) { k.at(x, 0, -15, s * Math.PI / 2, () => panels(-11, 11, 0, MH + .7, 0, 7, 3)); k.box(x - .3, x + .3, MH, MH + .75, MZ, ZB, WHITE, { skip: 'b' }); }
  for (let i = 0; i < 16; i++) { const x = M0 + 7 + i * 9.6, w = 1.5 + hash(i, 1), d = 1.2 + 1.2 * hash(i, 2), z = -14 + 5 * hash(i, 3), h = 1.3 + hash(i, 4); k.box(x - w, x + w, MH, MH + h, z - d, z + d, k.v([.45, .47, .47], .1), { lo: .7, skip: 'b' }); for (let j = 0; j < 2; j++) k.post(x + (j - .5) * w, z, [[MH + h, .5], [MH + h + .25, .5]], 8, DARK, { cap: true }); if (i % 3 === 0) k.box(x + w, x + 9.6 - w, MH + .4, MH + .9, z - .35, z + .35, STEEL, { skip: 'ew' }); }
  // Airside concourse: glazed upper floor over a panelled service level
  const P0 = -108.4, P1 = 109.5, PZ = -34.2, PH = 6.4, LO = -5.2;
  k.box(P0 - .5, P1 + .5, PH, PH + .7, PZ - 1.2, MZ + .3, WHITE, { lo: .8, skip: '' }); quad([P0, PH + .72, MZ], [P1, PH + .72, MZ], [P1, PH + .72, PZ], [P0, PH + .72, PZ], mul(CONC, .9));
  k.at(0, 0, PZ, Math.PI, () => {
    glazing(k, -P1, -P0, .9, PH, 0, 88, 3, { frame: WHITE, depth: .14, lit: .75, seed: 21 }); k.box(-P1, -P0, -.5, .9, -.2, .2, PANEL, { lo: .8, skip: 'n' }); panels(-P1, -P0, LO, -.5, 0, 56, 2, mul(PANEL, .85));
    for (let i = 0; i <= 22; i++) { const x = -P1 + (P1 - P0) * i / 22; k.box(x - .28, x + .28, LO - 5, PH, .1, .75, i % 2 ? CONC : mul(CONC, 1.1), { lo: .8, skip: 'btn' }); }
    for (let i = 0; i < 11; i++) { const x = -P1 + 14.9 + i * 19.8; k.box(x - 1.9, x + 1.9, LO, LO + 3.3, .02, .1, mul(STEEL, .8), { skip: 'nb' }); for (let j = 1; j < 6; j++) k.box(x - 1.85, x + 1.85, LO + j * .55, LO + j * .55 + .05, .1, .13, DARK, { skip: 'nbtew' }); k.box(x - 2.3, x + 2.3, LO + 3.5, LO + 3.7, 0, 1.5, STEEL, { skip: 'n' }); k.box(x - .3, x + .3, LO + 3.42, LO + 3.5, .8, 1.1, C.white, { glow: true, skip: 't' }); }
    });
  for (const [x, s] of [[P0, -1], [P1, 1]]) k.at(x, 0, (PZ + MZ) / 2, s * Math.PI / 2, () => { panels(-4.1, 4.1, LO, .6, 0, 3, 2); glazing(k, -3.9, 3.9, .7, PH - .1, 0, 4, 3, { frame: WHITE, seed: x }); });
  // Landside faces of the concourse where it runs past the middle block
  panels(P0, M0, -.2, PH, MZ, 10, 3); panels(M1, P1, -.2, PH, MZ, 13, 3);

  // Foundations down the bank
  const base = (x0, x1, z0, z1, y1, y0, skip = 'bt') => k.box(x0, x1, y0, y1, z0, z1, mul(CONC, .85), { lo: .7, skip });
  base(X0, X1, ZB, ZF, 0, -11); base(M0, M1, MZ, ZB, 0, -11, 'btsn'); base(P0, P1, PZ + .02, MZ, LO, -13);  k.box(P0, P1, LO, 0, MZ - .3, MZ, CONC, { skip: 'btn' });
  // Departure kerb deck, carried over the falling ground at both ends
  const K0 = -98, K1 = 94, KZ = 50;
  quad([K0, .02, 46.2], [K1, .02, 46.2], [K1, .02, ZF], [K0, .02, ZF], mul(C.stone, 1)); for (let i = 0; i < 32; i++) quad([K0 + i * 6, .035, 41.8], [K0 + i * 6 + 5.94, .035, 41.8], [K0 + i * 6 + 5.94, .035, ZF + .1], [K0 + i * 6, .035, ZF + .1], k.v(C.stone, .1));
  k.box(K0, K1, -.1, .035, 46, 46.3, mul(C.stone, 1.2), { skip: 'b' }); quad([K0, -.12, KZ], [K1, -.12, KZ], [K1, -.12, 46.2], [K0, -.12, 46.2], ASPH); for (let i = 0; i < 24; i++) quad([K0 + 2 + i * 8, -.1, 48.9], [K0 + 6 + i * 8, -.1, 48.9], [K0 + 6 + i * 8, -.1, 48.75], [K0 + 2 + i * 8, -.1, 48.75], C.white);
  k.box(K0, K1, -1.3, -.13, ZF, KZ, CONC, { lo: .7, skip: 't' }); for (const x of [-92, -80, -68, -56, 62, 74, 86]) k.box(x - .5, x + .5, -10, -1.2, 46.5, 47.5, CONC, { skip: 'bt' });
  for (const x of doors) for (let i = 0; i < 8; i++) k.post(x - 7 + i * 2, 45.6, [[0, .09], [.8, .09]], 6, STEEL, { cap: true });
  for (let i = 0; i < 10; i++) { const x = K0 + 9 + i * 19.4; k.box(x - 1.3, x + 1.3, .38, .48, 42.6, 43.1, C.wood, { skip: '' }); for (const s of [-1, 1]) k.box(x + s - .05, x + s + .05, 0, .38, 42.65, 43.05, STEEL, { skip: 'bt' }); }

  // Three boarding bridges, swung toward the stands
  for (const [ax, bx, bz] of [[32.7, 25.2, -77], [93.9, 88.8, -75], [-37, -44, -73]]) {
    const az = PZ - .7, L = Math.hypot(bx - ax, bz - az), ry = Math.atan2(bx - ax, bz - az), y0 = -1.4, y1 = -6.4;
    k.box(ax - 2.2, ax + 2.2, y0 - .5, y0 + 3.2, az - 4, az + .8, PANEL, { lo: .8, skip: 's' });
    k.at(ax, 0, az, ry, () => {
      // rotunda, outer tunnel, inner tunnel and cab
      k.post(0, 4.6, [[y0 - .6, 2.3, .8], [y0 + 3.3, 2.3]], 14, WHITE, { cap: true }); k.post(0, 4.6, [[-13.5, .75, .8], [y0 - .6, .7]], 10, CONC); const yy = z => y0 + (y1 - y0) * (z - 6) / (L - 9);
      const tube = (z0, z1, w, h, col) => { const a = yy(z0), b = yy(z1); for (const s of [-1, 1]) { const q = [[s * w, a, z0], [s * w, b, z1], [s * w, b + h, z1], [s * w, a + h, z0]]; k.face(s < 0 ? q : q.reverse(), [mul(col, .8), mul(col, .8), col, col]); const n = Math.round((z1 - z0) / 2.6); for (let i = 0; i < n; i++) { const u = z0 + (z1 - z0) * (i + .16) / n, v = z0 + (z1 - z0) * (i + .84) / n, g = [[s * (w + .03), yy(u) + h * .4, u], [s * (w + .03), yy(v) + h * .4, v], [s * (w + .03), yy(v) + h * .8, v], [s * (w + .03), yy(u) + h * .8, u]]; k.face(s < 0 ? g : g.reverse(), DARK, { glow: true }); } } quad([-w, a + h, z0], [-w, b + h, z1], [w, b + h, z1], [w, a + h, z0], mul(col, 1.1)); quad([-w, a, z0], [w, a, z0], [w, b, z1], [-w, b, z1], mul(col, .5)); for (const [z, y, s] of [[z0, a, -1], [z1, b, 1]]) { const q = [[-w, y, z], [w, y, z], [w, y + h, z], [-w, y + h, z]]; k.face(s > 0 ? q : q.reverse(), mul(col, .7)); } };
      tube(6, L * .58, 1.75, 2.95, WHITE); tube(L * .5, L - 3, 1.5, 2.6, PANEL);
      k.post(0, L - 2.2, [[y1 - .3, 2, .8], [y1 + 3, 2]], 12, WHITE, { cap: true }); k.box(-1.7, 1.7, y1 - .1, y1 + 2.9, L - 2, L + .6, DARK, { skip: '' }); for (let i = 0; i < 4; i++) k.box(-1.95 + i * .02, 1.95 - i * .02, y1 - .25, y1 + 3.1 - i * .05, L + i * .3, L + .15 + i * .3, i % 2 ? DARK : [.2, .2, .21], { skip: '' });
      const wz = L * .74; for (const s of [-1, 1]) { k.box(s * 1.9 - .22, s * 1.9 + .22, -12.6, yy(wz) + .4, wz - .25, wz + .25, YEL, { skip: 'bt' }); k.tube([[s * 2.4 - .28, -12.6, wz], [s * 2.4 + .28, -12.6, wz]], .62, 10, [.03, .03, .032]); } k.box(-2.1, 2.1, -12.6, -11.9, wz - .3, wz + .3, YEL, { skip: '' }); k.box(-2.2, 2.2, yy(wz) - .35, yy(wz) - .02, wz - .3, wz + .3, STEEL, { skip: '' });
    });
  }
  console.log(k.count()); await k.save('airport-yangyang-terminal');
}
