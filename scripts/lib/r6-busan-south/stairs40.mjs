// The 40-step stairs of the refugee years, between the upper and lower lanes of Donggwang-dong.
// Published: forty steps, a monument stone of 1993, a street of refugee-era figures renewed in 2004. The place
// between the two lanes is from https://en.wikipedia.org/wiki/40-step_stairway and the OSM lanes (ODbL).
// Estimated: width, landing, walls, planting, lamps and the accordion player; the rise follows the terrain model,
// so it is flatter than the real stairs.
import { createLeveled, addBox, addPolyFrustum, addBlob, lathe, ribbon, tube } from '../leveled-kit.mjs';
import { turn, tone, GLOW } from './kit.mjs';

export const RY = 1.21;
const GR = 0xaaa69b, GR2 = 0x949086, BK = 0x8d6a5a, BZ = 0x5c5140, IR = 0x3f4547;
export function build() {
  const L = createLeveled({ flat: true, seed: 64, emissive: [1, .82, .54], matte: { rough: .84, metal: 0 } }), { b, d } = L;
  const N = 40, Z0 = 6.45, TR = .3, LAND = 1.2, R = .1025, Y0 = -1.9, W = 2.6;
  // y of the walking line at a distance from the foot.
  const top = Y0 + N * R, zAt = i => Z0 - i * TR - (i >= 20 ? LAND : 0);
  for (let i = 0; i < N; i++) {
    const z = zAt(i), y = Y0 + i * R, run = i === 19 ? TR + LAND : TR, c = i % 2 ? GR : tone(GR, .965);
    b.pushQuad(0, [-W, y, z], [W, y, z], [W, y + R, z], [-W, y + R, z], tone(GR2, .85), [0, 0, 1]); b.pushQuad(0, [-W, y + R, z], [W, y + R, z], [W, y + R, z - run], [-W, y + R, z - run], c, [0, 1, 0]);
    d.pushQuad(0, [-W, y + R + .004, z - .03], [W, y + R + .004, z - .03], [W, y + R + .004, z - .07], [-W, y + R + .004, z - .07], 0x77736a, [0, 1, 0]);
  }
  const zT = zAt(N - 1) - TR, line = [[Z0 + .1, Y0], [zAt(19) - TR, Y0 + 20 * R], [zAt(20), Y0 + 20 * R], [zT, top]];
  // Side walls stepping with the flights, brick below and a stone cap, iron handrails; one more rail in the middle.
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const [a, c] = [line[k], line[k + 1]], x0 = s * W, x1 = s * (W + .42), h = .62, q = (x, [z, y], o) => [x, y + o, z];
    for (const x of [x0, x1]) b.pushQuad(0, q(x, a, -4), q(x, c, -4), q(x, c, h), q(x, a, h), BK, [x === x1 ? s : -s, 0, 0]);
    for (const [o, w] of [[h, .06]]) { b.pushQuad(0, q(x0 - s * w, a, o + .12), q(x1 + s * w, a, o + .12), q(x1 + s * w, c, o + .12), q(x0 - s * w, c, o + .12), GR, [0, 1, 0]); for (const x of [x0 - s * w, x1 + s * w]) b.pushQuad(0, q(x, a, o), q(x, c, o), q(x, c, o + .12), q(x, a, o + .12), GR, [x === x1 + s * w ? s : -s, 0, 0]); }
    for (let y = -1.4; y < h - .05; y += .24) { const m = u => u.map((v, i) => i ? v : v + s * .012); d.pushQuad(0, m(q(x1, a, y)), m(q(x1, c, y)), m(q(x1, c, y + .03)), m(q(x1, a, y + .03)), tone(BK, .8), [s, 0, 0]); }
    const xm = s * (W + .21); tube(b, [q(xm, a, 1.45), q(xm, c, 1.45)], .03, IR, { sides: 5 }); ribbon(b, [q(xm, a, 1.1), q(xm, c, 1.1)], .04, IR); const n = k === 1 ? 1 : 4; for (let i = 0; i <= n; i++) { const z = a[0] + (c[0] - a[0]) * i / n, y = a[1] + (c[1] - a[1]) * i / n; tube(b, [[xm, y + .7, z], [xm, y + 1.45, z]], .024, IR, { sides: 4 }); } }
  for (const s of [-1, 1]) for (const [z, y] of [line[0], line[3]]) { const x = s * (W + .21); addBox(b, x - .34, x + .34, y - 3.4, y + 1.55, z - .34, z + .34, BK); addBox(b, x - .42, x + .42, y + 1.55, y + 1.72, z - .42, z + .42, GR, 0, { bottom: true }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 1.72, y1: y + 1.98, r0: .3, r1: .05, sides: 4, hex: GR }); }
  for (const k of [0, 2]) { const [a, c] = [line[k], line[k + 1]]; tube(b, [[0, a[1] + .95, a[0] - .2], [0, c[1] + .95, c[0]]], .028, 0x8c9294, { sides: 5 }); for (let i = 0; i <= 3; i++) { const z = a[0] + (c[0] - a[0]) * i / 3 - (i ? 0 : .2), y = a[1] + (c[1] - a[1]) * i / 3; tube(b, [[0, y, z], [0, y + .95, z]], .026, 0x8c9294, { sides: 4 }); } }
  // Planted terraces on both sides, walls of dressed stone. The ground drops to the north-east.
  const bed = (x0, x1, z0, z1, y) => { addBox(b, x0, x1, -5, y, z0, z1, GR2); addBox(b, x0 - .05, x1 + .05, y, y + .12, z0 - .05, z1 + .05, GR); addBox(b, x0 + .3, x1 - .3, y + .12, y + .16, z0 + .3, z1 - .3, 0x6f5d49);
    for (let v = y - .45; v > y - 1.6; v -= .42) for (const z of [z1 + .012]) d.pushQuad(0, [x0, v, z], [x1, v, z], [x1, v + .035, z], [x0, v + .035, z], 0x77736a, [0, 0, 1]);
    const n = Math.max(2, Math.round((x1 - x0) / 1.05)); for (let i = 0; i < n; i++) { const x = x0 + .65 + (x1 - x0 - 1.3) * i / (n - 1), r = .5 + (i * 7 % 3) * .06; addBlob(b, { x, y: y + .4, z: (z0 + z1) / 2 + (i % 2 ? .12 : -.12), rx: r, ry: .45, rz: Math.min(.62, (z1 - z0) / 2 - .3), hex: i % 2 ? 0x57603f : 0x626746, jit: .12, seed: 5 + i }); } };
  bed(3.35, 7.7, 3.3, 5.1, -1.35); bed(3.35, 7.9, .2, 2.6, -.35); bed(3.35, 7.9, -3.6, -.6, .75); bed(-6.4, -3.35, 1.6, 4, .3); bed(-6.4, -3.35, -3.2, .8, 1.35);
  // Monument stone of 1993 at the foot, on a two-step base; name board on a post opposite.
  { const x = -4.9, z = 5.2, y = -1.15; addBox(b, x - 1.1, x + 1.1, y - 2, y + .18, z - .6, z + .6, GR); addBox(b, x - .85, x + .85, y + .18, y + .4, z - .42, z + .42, GR2); const P = [[-.62, .4], [.62, .4], [.7, 1.4], [.5, 2.15], [.05, 2.42], [-.44, 2.2], [-.68, 1.35]], f = (p, o) => [x + p[0], y + p[1], z + o]; for (const o of [.17, -.17]) for (let i = 1; i < 6; i++) b.pushTri(0, f(P[0], o), f(P[i], o), f(P[i + 1], o), 0xb7b2a5, [0, 0, o]); P.forEach((p, i) => { const q = P[(i + 1) % 7]; b.pushQuad(0, f(p, .17), f(q, .17), f(q, -.17), f(p, -.17), GR2, [p[1] + q[1] > 3.6 ? 0 : p[0] + q[0], p[1] + q[1] > 3.6 ? 1 : 0, 0]); }); addBox(b, x - .42, x + .42, y + .75, y + 1.85, z + .17, z + .19, 0x3c4042); for (let i = 0; i < 6; i++) d.pushQuad(0, [x - .32, y + 1.68 - i * .15, z + .195], [x + (i === 5 ? .05 : .32), y + 1.68 - i * .15, z + .195], [x + (i === 5 ? .05 : .32), y + 1.72 - i * .15, z + .195], [x - .32, y + 1.72 - i * .15, z + .195], 0xb9b3a0, [0, 0, 1]); }
  // Old-style street lamps at the foot and on top.
  for (const [x, z, y] of [[3.45, 5.8, -2.2], [-3.45, -5.7, 1.8], [3.45, -5.7, 1.2]]) { addPolyFrustum(b, { cx: x, cz: z, y0: y - 1.5, y1: y + .5, r0: .16, r1: .13, sides: 6, hex: IR }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .5, y1: y + 3.5, r0: .07, r1: .05, sides: 6, hex: IR }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 3.5, y1: y + 3.92, r0: .13, r1: .21, sides: 6, hex: 0xc9c1a6, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: y + 3.92, y1: y + 4.14, r0: .28, r1: .04, sides: 6, hex: IR }); for (const q of [0, 1, 2]) ribbon(d, [[x + Math.cos(q * 2.1) * .13, y + 3.5, z + Math.sin(q * 2.1) * .13], [x + Math.cos(q * 2.1) * .215, y + 3.92, z + Math.sin(q * 2.1) * .215]], .03, IR, { across: [-Math.sin(q * 2.1), 0, Math.cos(q * 2.1)] }); }
  // Bronze accordion player seated on a block on the landing, facing the street.
  { const x = 1.55, z = zAt(20) + .62, y = Y0 + 20 * R, P = (a, h, c) => [x + a, y + h, z + c]; addBox(b, x - .42, x + .42, y, y + .46, z - .3, z + .2, GR2);
    const T = (pts, r, to = d) => tube(to, pts.map(p => P(...p)), r, BZ, { sides: 6 });
    lathe(b, x, z - .06, [[.2, y + .44], [.23, y + .62], [.19, y + .8], [.24, y + 1.0], [.2, y + 1.08], [.07, y + 1.12]], BZ, { sides: 8 }); lathe(b, x, z - .02, [[.05, y + 1.1], [.06, y + 1.16], [.1, y + 1.22], [.115, y + 1.3], [.1, y + 1.38], [0, y + 1.43]], BZ, { sides: 8 }); lathe(d, x, z, [[.17, y + 1.355], [.17, y + 1.37], [.11, y + 1.38], [.1, y + 1.47], [0, y + 1.48]], tone(BZ, .85), { sides: 8 });
    for (const s of [-1, 1]) { T([[s * .11, .52, 0], [s * .17, .54, .36], [s * .18, .1, .42]], t => .09 - t * .03); addBox(d, x + s * .18 - .05, x + s * .18 + .05, y, y + .09, z + .36, z + .6, BZ); T([[s * .23, 1.0, -.05], [s * .36, .76, .08], [s * .33, .74, .27]], t => .065 - t * .02); lathe(d, x + s * .34, z + .28, [[.02, y + .69], [.05, y + .74], [0, y + .79]], BZ, { sides: 5 }); addBox(d, x + s * .27 - .045, x + s * .27 + .045, y + .6, y + .98, z + .13, z + .33, tone(BZ, 1.25)); }
    for (let i = 0; i < 9; i++) { const f = u => -.225 + .45 * u / 9, o = u => u % 2 ? .02 : 0; for (const [ya, yb, za, zb, n] of [[.62, .96, .31, .31, [0, 0, 1]], [.96, .96, .31, .15, [0, 1, 0]], [.62, .62, .31, .15, [0, -1, 0]]]) d.pushQuad(0, P(f(i), ya, za - (n[2] ? o(i) : 0)), P(f(i + 1), ya, za - (n[2] ? o(i + 1) : 0)), P(f(i + 1), yb, zb - (n[2] ? o(i + 1) : 0)), P(f(i), yb, zb - (n[2] ? o(i) : 0)), tone(BZ, i % 2 ? .75 : 1.1), n); } }
  return turn(L, RY);
}
