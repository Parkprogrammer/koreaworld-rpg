// Upper station of the Eoreumgol valley cable car, Miryang, about 1,020 m up.
// Published: 1,751 m line opened 2012, two 50-person cabins, upper stop at 1,020 m, timber walk to the
// Noksandae lookout (news-wa.com 2026-12-07). Plan 26 by 16 m, height 15 m, angle and position:
// OpenStreetMap footprint (ODbL); it lies 1,751 m along the slope from the lower station footprint.
// Estimated: arched roof, floors, wall cladding, windows, deck, cabin shape and colours, first support.
// Frame: +z uphill toward the ridge walk, -z down the line.
import { createLeveled, addBox, addStrut, lathe, ribbon, surface, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts, faces, glazing, rail, bench, floor, steps, tone } from './parts.mjs';

export const F = { ry: .5636 };
const PANEL = 0xc6c7c2, CONC = 0xa29d94, ROOF = 0x5d6c73, DARK = 0x3a4043, STEEL = 0x8b9396, WOOD = 0x93704e, RED = 0xb9483a;
const P = 5.2, EAVE = 11.3, X = 8, Z0 = -13, Z1 = 13, arch = x => EAVE + 3.5 * (1 - (x / 8.9) ** 2);

/** Large tram cabin with its hanger and carriage; rope at y. */
function cabin(L, x, z, y, body) {
  const { b, d } = L, w = 1.35, l = 2.6, y0 = P + .02, ring = [[-w, -l + .5], [-w + .45, -l], [w - .45, -l], [w, -l + .5], [w, l - .5], [w - .45, l], [-w + .45, l], [-w, l - .5]];
  const lv = [[.9, 0], [1, .3], [1, 1.05], [.98, 2.2], [.94, 2.5]], hex = [DARK, body, 0x51656f, 0xe0dfd8];
  for (let k = 0; k < 4; k++) for (let i = 0; i < 8; i++) { const p = ring[i], q = ring[(i + 1) % 8], [r, u] = lv[k], [s, v] = lv[k + 1]; b.pushQuad(0, [x + p[0] * r, y0 + u, z + p[1] * r], [x + q[0] * r, y0 + u, z + q[1] * r], [x + q[0] * s, y0 + v, z + q[1] * s], [x + p[0] * s, y0 + v, z + p[1] * s], hex[k], [p[0] + q[0], .05, (p[1] + q[1]) / 2]); }
  for (const [u, n, h] of [[2.5, 1, 0xd8d8d2], [0, -1, DARK]]) for (let i = 1; i < 7; i++) b.pushTri(0, ...[0, i, i + 1].map(j => [x + ring[j][0] * .93, y0 + u, z + ring[j][1] * .93]), h, [0, n, 0]);
  for (const s of [-1, 1]) { for (let t = -1.5; t <= 1.6; t += 1) addBox(d, x + s * (w - .01), x + s * (w + .02), y0 + 1.05, y0 + 2.2, z + t - .04, z + t + .04, 0xe0dfd8); ribbon(d, [[x + s * (w + .015), y0 + .8, z - l + .5], [x + s * (w + .015), y0 + .8, z + l - .5]], .12, 0xe8e4d8); }
  addBox(d, x - .04, x + .04, y0 + 1.05, y0 + 2.2, z - l - .03, z - l + .03, 0xe0dfd8);
  for (const s of [-1, 1]) addStrut(b, [x + s * .75, y0 + 2.45, z], [x, y0 + 4.2, z], .07, STEEL); addStrut(b, [x, y0 + 4.1, z], [x, y - .1, z], .11, STEEL);
  addBox(b, x - .42, x + .42, y - .02, y + .3, z - 1.7, z + 1.7, DARK, 0, { bottom: true }); for (let i = 0; i < 6; i++) addBox(d, x - .5, x + .5, y + .02, y + .34, z - 1.5 + i * .6 - .16, z - 1.5 + i * .6 + .16, 0x2a2d2f);
}

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .74, metal: .06 }, emissive: [1, .82, .55], seed: 51 });
  place(L, F, L => {
    const { b, d } = L, fc = faces(-X, X, Z0, Z1), [f, r, k, l] = fc;
    // Concrete base down the slope, with piers and a lower service floor on the valley side.
    for (const e of [r, l]) { const side = e === r; e.quad(b, 0, e.len, -11, P, 0, CONC); for (let i = 0; i <= 5; i++) { const s = Math.min(e.len - .6, i * e.len / 5); e.bar(b, s, s + .6, -11, P - .3, 0, .35, tone(CONC, .92)); }
      for (let i = side ? 2 : 0; i < (side ? 5 : 3); i++) { const s = (i + .5) * e.len / 5 + .3; glazing(L, e, { s0: s - 1.3, s1: s + 1.3, y0: 1.9, y1: 3.5, n: 2, o: .03, lit: j => i === 2 && j === 0, rows: [] }); }
      for (let y = -4; y < P; y += 1.5) e.quad(d, 0, e.len, y, y + .04, .012, tone(CONC, .8)); }
    f.quad(b, 0, f.len, -1, P, 0, CONC);
    k.quad(b, 0, k.len, -11, 1.6, 0, CONC); for (const s of [0, 5, 10.4, 15.4]) k.bar(b, s, s + .6, -11, 1.5, 0, .35, tone(CONC, .92));
    for (const e of [f, r, l]) e.bar(b, 0, e.len, P - .3, P, 0, .28, tone(CONC, 1.12));
    // Upper hall walls: light panels, wide windows toward both valleys.
    for (const e of [r, l]) { const s0 = e === r ? 0 : 9.4, s1 = e === r ? 16.6 : 26; e.quad(b, 0, e.len, P, EAVE, 0, PANEL);
      glazing(L, e, { s0: s0 + .8, s1: s1 - .8, y0: P + 1, y1: P + 3.5, n: 8, o: .04, lit: j => [1, 2, 5].includes(j), rows: [.7] }); e.bar(b, s0 + .5, s1 - .5, P + 3.55, P + 3.75, 0, .7, ROOF);
      glazing(L, e, { s0: s0 + .8, s1: s1 - .8, y0: P + 4.5, y1: P + 5.6, n: 8, o: .04, rows: [] });
      const t0 = e === r ? 16.9 : 1, t1 = e === r ? 25 : 9.1; for (let s = t0; s < t1; s += .36) e.bar(b, s, s + .13, P + .3, EAVE - .3, 0, .1, WOOD); // timber slats beside the dock
      for (let s = .9; s < e.len; s += .9) e.quad(d, s, s + .025, P, P + .95, .01, tone(PANEL, .8)); }
    // Ridge side: glazed waiting hall under the arch.
    f.quad(b, 0, f.len, P, EAVE, 0, PANEL); glazing(L, f, { s0: 2, s1: 14, y0: P + .03, y1: P + 3.4, n: 8, o: .04, lit: j => j > 0 && j < 7 && j !== 3, rows: [.68] }); f.bar(b, 1.6, 14.4, P + 3.45, P + 3.75, 0, 2.4, ROOF);
    for (const s of [2.2, 13.8]) addStrut(b, [s - X, P, Z1 + 2.2], [s - X, P + 3.5, Z1 + 2.2], .09, STEEL); for (const s of [7.85, 8.15]) f.bar(d, s - .02, s + .02, P + .9, P + 1.6, .1, .16, 0xd0d2d0);
    f.bar(b, 4.6, 11.4, P + 4.1, P + 5, 0, .12, 0x46565c); // blank name board
    const seg = 10; for (let i = 0; i < seg; i++) { const a = -X + i * 2 * X / seg, c = a + 2 * X / seg, g = i > 0 && i < seg - 1; for (const [z, n] of [[Z1, 1], [-5, -1]]) b.pushQuad(0, [a, EAVE, z], [c, EAVE, z], [c, arch(c), z], [a, arch(a), z], n > 0 && g ? 0x536771 : PANEL, [0, 0, n]); addBox(d, c - .05, c + .05, EAVE, arch(c), Z1, Z1 + .08, 0xd4d5d0); }
    f.bar(b, 0, 16, EAVE - .1, EAVE + .1, 0, .12, 0xd4d5d0);
    // Arched roof with thickness, standing seams, gutters.
    const R = 8.9, za = -15.2, zb = 14.6; surface(b, (u, v) => { const x = R * (1 - 2 * u); return [x, arch(x) + .28, za + (zb - za) * v]; }, 14, 1, ROOF); surface(b, (u, v) => { const x = R * (2 * u - 1); return [x, arch(x) - .02, za + (zb - za) * v]; }, 14, 1, 0xb09a7c);
    for (const [z, n] of [[za, -1], [zb, 1]]) for (let i = 0; i < 14; i++) { const x = -R + i * R / 7, y = x + R / 7; b.pushQuad(0, [x, arch(x) - .1, z], [y, arch(y) - .1, z], [y, arch(y) + .29, z], [x, arch(x) + .29, z], tone(ROOF, .62), [0, 0, n]); }
    for (const s of [-1, 1]) addBox(b, s * R - .14, s * R + .14, EAVE - .14, EAVE + .3, za, zb, tone(ROOF, .62), 0, { bottom: true }); for (let i = 1; i < 18; i++) { const x = -R + i * R / 9; addBox(d, x - .03, x + .03, arch(x) + .2, arch(x) + .37, za, zb, tone(ROOF, 1.12)); }
    // Dock open to the valley: pit, platforms, back wall, deflection wheels.
    const zi = -5; floor(b, -X, X, Z0, zi, 1.6, 0x77736c); b.pushQuad(0, [-X, 1.6, zi], [X, 1.6, zi], [X, EAVE, zi], [-X, EAVE, zi], 0x8b8d8a, [0, 0, -1]);
    for (const s of [-1, 1]) { b.pushQuad(0, [s * (X - .3), 1.6, Z0], [s * (X - .3), 1.6, zi], [s * (X - .3), arch(X - .3), zi], [s * (X - .3), arch(X - .3), Z0], 0xa9a8a1, [-s, 0, 0]); b.pushQuad(0, [s * X, 1.6, Z0], [s * (X - .3), 1.6, Z0], [s * (X - .3), arch(X), Z0], [s * X, arch(X), Z0], PANEL, [0, 0, -1]); }
    for (const [a, c] of [[-1.3, 1.3], [5, 7.7], [-7.7, -5]]) { addBox(b, a, c, 1.6, P, Z0 + .4, zi, CONC); ribbon(b, [[a, P - .1, Z0 + .38], [c, P - .1, Z0 + .38]], .2, 0xd2ab35); }
    for (const s of [-1, 1]) { rail(b, [[s * 7.6, P, Z0 + .5], [s * 5.1, P, Z0 + .5]], { hex: 0xd2ab35, gap: 1.2 }); addBox(b, s * 3.15 - 1.1, s * 3.15 + 1.1, P, P + 2.6, zi - .06, zi - .02, 0x50636c);
      lathe(b, s * 3.15, -6.2, [[1.05, 11.5], [1.3, 11.6], [1.3, 11.8], [1.05, 11.9]], DARK, { sides: 14 }); addBox(b, s * 3.15 - .16, s * 3.15 + .16, 11.2, arch(3.3), -7.6, -5.2, STEEL, 0, { bottom: true });
      addBox(b, s * 3.15 - .55, s * 3.15 + .55, 10.55, 10.85, Z0 - .9, Z0 + 1.1, DARK, 0, { bottom: true }); addStrut(b, [s * 3.15, 10.8, Z0], [s * 3.15, arch(3.15), Z0], .14, STEEL); }
    addBox(b, -8, 8, EAVE - .1, EAVE + .25, Z0 - .15, Z0 + .15, STEEL, 0, { bottom: true });
    rail(b, [[-1.2, P, Z0 + .5], [1.2, P, Z0 + .5]], { hex: 0xd2ab35, gap: 1.2 }); for (const x of [-6.4, 0, 6.4]) b.pushQuad(GLOW, [x - .5, EAVE - .12, -9.5], [x + .5, EAVE - .12, -9.5], [x + .5, EAVE - .12, -9.1], [x - .5, EAVE - .12, -9.1], 0xf0e2c0, [0, -1, 0]);
    cabin(L, 3.15, -10.2, 10.95, RED);
    // Track and haul ropes to the first support.
    const T = [-31, 2.6], ry = z => z > Z0 ? 10.95 : 10.95 + (T[1] - 10.95) * ((z - Z0) / (T[0] - Z0)) - 1.1 * 4 * ((z - Z0) / (T[0] - Z0)) * (1 - (z - Z0) / (T[0] - Z0)) * .4;
    for (const s of [-1, 1]) for (const [o, h] of [[-.3, 0], [.3, 0], [0, -.35]]) { const pts = [zi - .2, Z0, -17.5, -22, -26.5, T[0]].map(z => [s * 3.15 + o, ry(z) + h, z]); ribbon(b, pts, .1, 0x44494b); ribbon(b, pts, .1, 0x44494b, { across: [1, 0, 0] }); }
    for (const s of [-1, 1]) { addBox(b, s * 4.2 - .9, s * 4.2 + .9, -19.5, -14.5, T[0] - .9, T[0] + .9, CONC); addStrut(b, [s * 4.2, -15, T[0]], [s * 3, 2.2, T[0]], .3, STEEL); for (const z of [-1, 1]) ribbon(d, [[s * 4.1, -14, T[0]], [-s * 3.3, -5, T[0]]], .14, STEEL); addBox(b, s * 3.15 - .6, s * 3.15 + .6, T[1] - .35, T[1] - .06, T[0] - 1.3, T[0] + 1.3, DARK, 0, { bottom: true }); }
    addBox(b, -4.2, 4.2, 1.7, 2.25, T[0] - .28, T[0] + .28, STEEL, 0, { bottom: true }); for (const y of [-5, -12]) addBox(b, -4, 4, y - .18, y + .18, T[0] - .15, T[0] + .15, STEEL, 0, { bottom: true });
    // Timber deck on the ridge side, level with the hall floor.
    addBox(b, -9.4, 9.4, P - .22, P, Z1, 21, 0x9a7a58, 0, { bottom: true }); for (const x of [-9, -3, 3, 9]) for (const z of [17, 20.6]) addBox(b, x - .14, x + .14, -2.5, P - .2, z - .14, z + .14, 0x6d5944);
    for (let z = Z1 + .5; z < 21; z += .5) floor(d, -9.4, 9.4, z, z + .03, P + .006, 0x5f4a35);
    rail(b, [[-9.3, P, Z1 + .1], [-9.3, P, 20.9], [-1.6, P, 20.9]], { hex: 0x5c4c3c, gap: 2 }); rail(b, [[1.6, P, 20.9], [9.3, P, 20.9], [9.3, P, Z1 + .1]], { hex: 0x5c4c3c, gap: 2 }); steps(b, -1.5, 1.5, 21, 22.4, P - .8, P - .04, 4, 0x8a6d4e, 4.6);
    for (const x of [-6, 6]) { bench(L, x, 17.6, P); addStrut(b, [x * 1.3, P, 20.2], [x * 1.3, P + 1.15, 20.2], .06, STEEL); addBox(b, x * 1.3 - .16, x * 1.3 + .16, P + 1.15, P + 1.45, 19.9, 20.45, 0x52727c, 0, { bottom: true }); }
    // Altitude marker stone, blank.
    addBox(b, 3, 4.3, P, P + 1.5, 18.9, 19.3, 0x8f8b84); b.pushQuad(0, [3.12, P + .3, 19.31], [4.18, P + .3, 19.31], [4.18, P + 1.35, 19.31], [3.12, P + 1.35, 19.31], 0xc6c2b8, [0, 0, 1]);
  });
  const c = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h });
  return { L, plat: [{ pts: boxPts(F, -9.4, 9.4, 13, 21), h: P }], coll: [c(-8, 8, -13, 13, 14.5), c(-5.2, -3, -32, -30, 2.4), c(3, 5.2, -32, -30, 2.4)],
    poly: [[-10, 22.5], [-9.5, -16], [-5.5, -33], [5.5, -33], [9.5, -16], [10, 22.5]].map(p => at(F, p)) };
}
