// Jeongamnu: raised pavilion of three by two bays (1935) on the hill at the old Jeongam ferry,
// with the cauldron rock (Sotbawi) standing at the water's edge below it. Front (local +z) looks at the river.
import { addBox, addPolyFrustum, addStrut, surface, mulberry32, GLOW } from '../leveled-kit.mjs';
import { C, place, giwaRoof, strip, steps, terrace, outEdges, masonry, tone } from './timber.mjs';

export const FRAME_OF = { x: 0, z: 0, ry: 52 * Math.PI / 180 };
export const ROCK = { x: 26.4, y: -6.3, z: 40.2, ry: .5 };
const RED = 0x7a4436, GREEN = 0x4f7466, BLUE = 0x50687f, CREAM = 0xcfc4a9, WOOD = 0x93775a, OCHRE = 0xb4834b;

/** Lumpy rock, flat facets, wider at the shoulder than at the foot when under is less than one. */
function rock(b, x, z, y, rx, rz, h, seed, under = 1, hex = 0x837e74) {
  const rng = mulberry32(seed), n = 11, m = 5, j = Array.from({ length: (n + 1) * (m + 1) }, () => .74 + rng() * .5), pt = (i, k) => { const v = k / m, a = (i % n) / n * Math.PI * 2, prof = (v < .45 ? under + (1 - under) * v / .45 : Math.sqrt(Math.max(0, 1 - ((v - .45) / .55) ** 1.9))) * j[(i % n) * (m + 1) + k]; return [x + Math.cos(a) * rx * prof, y + v * h * (k === m ? .97 : .9 + j[(i % n) * (m + 1) + k] * .1), z + Math.sin(a) * rz * prof]; };
  for (let i = 0; i < n; i++) for (let k = 0; k < m; k++) { const [p, q, r, s] = [pt(i, k), pt(i + 1, k), pt(i + 1, k + 1), pt(i, k + 1)], o = [p[0] + r[0] - 2 * x, .2 + (k >= 3 ? 3 * rx : 0), p[2] + r[2] - 2 * z]; for (const t of [[p, q, r], [p, r, s]]) { const u = t[1].map((v, w) => v - t[0][w]), v = t[2].map((c, w) => c - t[0][w]), f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], g = f[0] * o[0] + f[1] * o[1] + f[2] * o[2] < 0; b.pushTri(0, t[0], g ? t[2] : t[1], g ? t[1] : t[2], tone(hex, .72 + j[i * (m + 1) + k] * .28)); } }
}

export function jeongamnu(L) {
  const { b, d } = L;
  place(L, FRAME_OF, L => {
    const X = 3.9, Z = 2.6, xs = [-X, -1.45, 1.45, X], zs = [-Z, 0, Z], F = 2.75, T = 5.35, g = .35;
    // Hill terrace of rough stone with kerb, stairs up from the rear and west.
    terrace(b, -6.6, 6.6, -5, 5.2, -4.5, g, { course: .5, len: 1.0, hex: 0x989286, vary: .12, cap: 0xaca69a, floor: 0xa49b86 });
    steps(b, -1.3, 1.3, -7.2, -5, -1, g, 1, 0xa29c90); steps(b, -1.2, 1.2, -6.2, -5, g - .32, g - .02, 2, 0xa29c90);
    for (const x of xs) for (const z of zs) {
      addPolyFrustum(b, { cx: x, cz: z, y0: g - .05, y1: g + .75, r0: .36, r1: .27, sides: 8, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: z, y0: g + .75, y1: F - .25, r0: .21, r1: .2, sides: 8, hex: RED, capTop: false });
      if (z || Math.abs(x) === X) addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: T + .3, r0: .185, r1: .17, sides: 8, hex: RED, capTop: false });
    }
    // Floor frame: girders, joist ends, boards.
    for (const z of zs) addBox(b, -X - .9, X + .9, F - .52, F - .2, z - .13, z + .13, RED, 0, { bottom: true }); for (const x of xs) addBox(b, x - .12, x + .12, F - .46, F - .2, -Z - .9, Z + .9, RED, 0, { bottom: true });
    addBox(b, -X - .95, X + .95, F - .2, F, -Z - .95, Z + .95, WOOD, 0, { bottom: true }); for (let i = 1; i < 26; i++) { const x = -X - .95 + i * .37; addBox(d, x - .012, x + .012, F, F + .006, -Z - .95, Z + .95, 0x65503c); }
    for (let i = 0; i <= 16; i++) for (const s of [-1, 1]) addBox(d, -X - .7 + i * .575, -X - .56 + i * .575, F - .36, F - .2, s * (Z + .55) - .38, s * (Z + .55) + .38, 0x5f7f6f, 0, { bottom: true });
    // Balustrade with turned posts and pierced panels, open at the stair.
    const rail = (p, q) => { const n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / .8)), at = (t, y) => [p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t]; strip(b, [at(0, F + .86), at(1, F + .86)], .11, .1, RED); strip(b, [at(0, F), at(1, F)], .07, .34, RED); strip(d, [at(0, F + .5), at(1, F + .5)], .06, .07, GREEN);
      for (let k = 0; k <= n; k++) { const [x, , z] = at(k / n, 0); addBox(k % 2 ? d : b, x - .05, x + .05, F, F + .86, z - .05, z + .05, GREEN); if (k < n) { const [u, , w] = at((k + .5) / n, 0); addBox(d, u - .11, u + .11, F + .12, F + .22, w - .045, w + .045, OCHRE); } } };
    const rx = X + .8, rz = Z + .8; rail([-rx, rz], [rx, rz]); rail([rx, rz], [rx, -rz]); rail([-rx, -rz], [-rx, rz]); rail([-rx, -rz], [-.8, -rz]); rail([.8, -rz], [rx, -rz]);
    // Plank stair at the rear.
    for (let i = 0; i < 10; i++) { const y = g + (F - g) * (i + 1) / 11, z = -5.9 + i * .252 + .02; addBox(b, -.68, .68, y - .05, y, z - .15, z + .15, WOOD, 0, { bottom: true }); } for (const s of [-1, 1]) { strip(b, [[s * .72, g, -6.1], [s * .72, F - .22, -3.5]], .08, .22, RED, [1, 0]); strip(b, [[s * .72, g + .85, -6.1], [s * .72, F + .82, -3.42]], .07, .08, RED, [1, 0]); addBox(b, s * .72 - .05, s * .72 + .05, g, g + .95, -6.15, -6.05, RED); }
    // Painted beams, wing brackets and flower blocks under the eaves.
    outEdges(-X, X, -Z, Z).forEach((e, i) => { const cut = i % 2 ? [0, Z, 2 * Z] : [0, X - 1.45, X + 1.45, 2 * X];
      e.bar(b, -.35, e.len + .35, T - .1, T + .3, -.12, .12, GREEN); e.quad(b, -.35, e.len + .35, T - .1, T + .3, -.12, GREEN); e.quad(b, 0, e.len, T + .3, T + .72, 0, CREAM); e.bar(b, -.45, e.len + .45, T + .72, T + .95, -.13, .15, RED); e.quad(b, 0, e.len, T + .3, T + .72, -.02, CREAM);
      for (let k = 0; k + 1 < cut.length; k++) { const [a, c] = [cut[k], cut[k + 1]]; for (const [s, q] of [[a + .2, 1], [c - .2, -1]]) for (const [o, w, hex] of [[0, .16, OCHRE], [.18, .1, BLUE], [.3, .07, CREAM]]) e.quad(d, Math.min(s + q * o, s + q * (o + w)), Math.max(s + q * o, s + q * (o + w)), T - .08, T + .28, .13, hex);
        for (const t of [1 / 3, 2 / 3]) { const m = a + (c - a) * t; e.bar(b, m - .16, m + .16, T + .3, T + .72, 0, .09, BLUE); e.bar(d, m - .09, m + .09, T + .4, T + .62, .09, .12, OCHRE); } }
      cut.forEach((s, k) => { e.bar(b, s - .09, s + .09, T + .02, T + .34, .12, .72, GREEN); e.bar(b, s - .09, s + .09, T + .34, T + .72, 0, .52, BLUE); e.bar(d, s - .1, s + .1, T + .06, T + .3, .72, .75, CREAM); }); });
    for (const x of xs.slice(1, 3)) addBox(b, x - .15, x + .15, T + .3, T + .66, -Z, Z, GREEN, 0, { bottom: true }); addBox(b, -X, X, T + .3, T + .6, -.13, .13, GREEN, 0, { bottom: true });
    b.pushQuad(0, [-X, T + .94, -Z], [X, T + .94, -Z], [X, T + .94, Z], [-X, T + .94, Z], 0x7b5844, [0, -1, 0]);
    giwaRoof(L, { X: X + 1.75, Z: Z + 1.7, y: T + .72, h: 2.75, g: .46, lift: .58, ridgeLift: .24, wx: X, wz: Z, nu: 10, gap: .42, ribW: .075, vo: .3, rafters: .42, rafterR: .065, ridgeH: .42, ridgeW: .3, ornament: .42, flat: true, soffit: 0x7f5342, rafter: 0x587c6c, gable: 0x9c6f56, tile: 0x4b4f54 });
    // Blank name boards front and rear, three hanging lamps.
    for (const s of [1, -1]) { addBox(b, -1, 1, T - .12, T + .58, s * (Z + .84) - .05, s * (Z + .84) + .05, 0xb9ad8d, 0, { bottom: true }); addBox(b, -.88, .88, T - .02, T + .48, s * (Z + .87) - .04, s * (Z + .87) + .04, 0x2f3235); }
    for (const x of [-2.65, 0, 2.65]) { addBox(b, x - .13, x + .13, T - .42, T - .1, -.13, .13, 0xf3d9a4, GLOW, { bottom: true }); addBox(d, x - .015, x + .015, T - .1, T + .3, -.015, .015, C.woodDark); }
    // Bedrock breaking out round the terrace, stone lantern free yard, low stele and path slabs.
    for (const [x, z, y, a, c, h, s] of [[-7.4, 4.4, -3.6, 1.9, 1.6, 3.5, 3], [-4.2, 6.1, -4.2, 2.2, 1.5, 3.2, 5], [1.5, 6.3, -4.6, 2.6, 1.6, 3.1, 7], [6.3, 5.5, -4, 1.8, 1.7, 3.6, 9], [8, 1, -3.2, 1.4, 1.9, 2.9, 11], [-1.5, 8.2, -5, 1.7, 1.2, 2.4, 13]]) rock(b, x, z, y, a, c, h, s);
    addBox(b, 4.6, 5.8, g - .02, g + .3, -4.4, -3.6, 0x979084); addBox(b, 4.9, 5.5, g + .3, g + 1.75, -4.12, -3.88, 0x77736b); addBox(b, 4.78, 5.62, g + 1.75, g + 1.98, -4.25, -3.75, 0x979084, 0, { bottom: true });
    for (let k = 0; k < 6; k++) addBox(d, -.55 + (k % 2) * .1, .5 + (k % 2) * .1, -.9, -.55 - (k > 2 ? .02 : 0), -7.8 - k * .62, -7.32 - k * .62, 0xa09a8e);
  });
  // Cauldron rock: a rounded body on narrower footing, cleft on top.
  place(L, ROCK, L => { const { b } = L; rock(b, 0, 0, -2.5, 3.9, 3.1, 6.6, 21, .68, 0x8f897d); rock(b, -2.6, 1.2, -2.5, 1.9, 1.7, 4.4, 23, .8, 0x858075); rock(b, 2.7, -1, -2.5, 1.7, 1.8, 3.7, 25, .8, 0x979184); });
}
