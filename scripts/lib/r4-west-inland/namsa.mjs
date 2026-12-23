// Namsa Yedamchon: the alley of the two crossed pagoda trees and the old house of the Yi family behind it.
// Local frame: z toward the front (south-south-west), x to the right seen from the front. The alley comes in from -x.
import { addBox, addPolyFrustum, addStrut, edge, lathe, mulberry32, tube, GLOW } from '../leveled-kit.mjs';
import { C, balustrade, body, giwaRoof, place, tone } from './timber.mjs';

export const NAMSA = { x: 0, z: 0, ry: -.6435 };
const CLAY = 0x9d866a, STONE = 0x9a9285, WOOD = 0x735c47, LOW = -1.9;

/** Village wall: big river stones below, clay with rows of smaller stones above, tiled cap. Seen from both sides. */
function villageWall({ b, d }, p, q, h, seed, fine = true, half = .24) {
  const e = edge(p, q, 1), rng = mulberry32(seed), cap = h - .02;
  for (const s of [-1, 1]) {
    const o = s * half, face = (k, a, c, u, v, hex, off = 0) => { const n = e.p(0, 0, s).map((t, i) => t - e.p(0, 0, 0)[i]); k.pushQuad(0, e.p(a, u, o + s * off), e.p(a, v, o + s * off), e.p(c, v, o + s * off), e.p(c, u, o + s * off), hex, n); };
    face(b, 0, e.len, LOW, .62, tone(STONE, .72)); face(b, 0, e.len, .62, cap, CLAY);
    // Foot course of large stones, always there; the smaller rows only close by.
    for (let a = 0; a < e.len - .1;) { const w = Math.min(e.len - a, .7 + rng() * .8), t = .3 + rng() * .3; stone(b, a + .03, a + w - .03, .02, t, .035); if (t < .42) stone(d, a + .08, a + w * .8, t + .04, .64, .035); a += w; }
    for (let r = 0, y = .8; y < cap - .16; r++, y += .33) for (let a = rng() * .3; a < e.len - .3;) { const w = .26 + rng() * .32; stone(r === 1 ? b : d, a, Math.min(e.len, a + w), y - .1 - rng() * .03, y + .08 + rng() * .05, .02); a += w + (r === 1 ? .7 : fine ? .6 : 3) + rng() * .4; }
    function stone(k, a, c, u, v, off) { const n = e.p(0, 0, s).map((t, i) => t - e.p(0, 0, 0)[i]), j = (c - a) * (rng() - .3) * .3, hex = tone(STONE, .82 + rng() * .4); k.pushQuad(0, e.p(a, u + (v - u) * .15 * rng(), o + s * off), e.p(a + j, v, o + s * off), e.p(c - Math.abs(j) * .7, v - (v - u) * .12 * rng(), o + s * off), e.p(c, u, o + s * off), hex, n); }
    // Tile cap: a slope each side, its butt edge and ridge.
    b.pushQuad(0, e.p(-.05, cap + .02, s * (half + .22)), e.p(-.05, cap + .26, 0), e.p(e.len + .05, cap + .26, 0), e.p(e.len + .05, cap + .02, s * (half + .22)), C.tile, [e.p(0, 0, s)[0] - p[0], 1.6, e.p(0, 0, s)[2] - p[1]]);
    face(b, -.05, e.len + .05, cap - .06, cap + .02, C.rib, .22); b.pushQuad(0, e.p(0, cap - .06, s * (half + .22)), e.p(0, cap - .06, 0), e.p(e.len, cap - .06, 0), e.p(e.len, cap - .06, s * (half + .22)), 0x6b5a45, [0, -1, 0]);
    if (fine) for (let a = .15; a < e.len; a += .75) d.pushQuad(0, e.p(a, cap + .045, s * (half + .22)), e.p(a, cap + .285, 0), e.p(a + .2, cap + .285, 0), e.p(a + .2, cap + .045, s * (half + .22)), C.rib, [e.p(0, 0, s)[0] - p[0], 1.6, e.p(0, 0, s)[2] - p[1]]);
    face(b, 0, e.len, cap + .2, cap + .36, C.tileDark, .1 - half);
  }
  b.pushQuad(0, e.p(0, cap + .36, -.1), e.p(0, cap + .36, .1), e.p(e.len, cap + .36, .1), e.p(e.len, cap + .36, -.1), C.tileDark, [0, 1, 0]);
  for (const s of [0, e.len]) { const n = [e.dx * (s ? 1 : -1), 0, e.dz * (s ? 1 : -1)]; b.pushQuad(0, e.p(s, LOW, -half), e.p(s, cap, -half), e.p(s, cap, half), e.p(s, LOW, half), CLAY, n); b.pushTri(0, e.p(s, cap, -half - .2), e.p(s, cap + .3, 0), e.p(s, cap, half + .2), C.tileDark, n); }
}

/** Stone base, posts, wall bays and tiled roof. */
function house(L, { x, z, ry = 0, xs, zs, base = .55, T, over = 1.25, rise, kind = 'paljak', sides, wood = WOOD, lit = false, porch = .5, r = .13, floor = true, roof = {} }) {
  place(L, { x, z, ry }, L => {
    const { b, d } = L, X = xs.at(-1), Z = zs.at(-1);
    addBox(b, -X - porch, X + porch, LOW, base - .1, -Z - porch, Z + porch, tone(STONE, .95)); addBox(b, -X - porch - .06, X + porch + .06, base - .1, base, -Z - porch - .06, Z + porch + .06, 0xaaa396);
    for (let i = 0; i < 2 * (X + porch) / .8; i++) d.pushQuad(0, [-X - porch + i * .8, LOW, Z + porch + .008], [-X - porch + i * .8, base - .1, Z + porch + .008], [-X - porch + i * .8 + .035, base - .1, Z + porch + .008], [-X - porch + i * .8 + .035, LOW, Z + porch + .008], C.joint, [0, 0, 1]);
    body(L, { xs, zs, y0: base, y1: T, r, wood, sides, opt: { lit, bars: 4, plaster: 0xc9bfa9 }, round: 6, head: .24, lite: true });
    if (floor) addBox(b, -X, X, base + .3, base + .42, -Z, Z, 0x8d7355, 0, { bottom: true });
    b.pushQuad(0, [-X, T - .02, -Z], [X, T - .02, -Z], [X, T - .02, Z], [-X, T - .02, Z], tone(wood, .85), [0, -1, 0]);
    giwaRoof(L, { X: X + (kind === 'matbae' ? .8 : over), Z: Z + over, y: T - .12, h: rise, kind, wx: X, wz: Z, nu: 6, gap: 1, ribW: .14, rafters: kind === 'matbae' ? 0 : 1.2, rafterR: .07, lift: .34, ridgeLift: .16, ridgeH: .34, ridgeW: .28, ornament: .2, flat: true, soffit: tone(wood, .85), rafter: tone(wood, .75), gable: 0xc3b69c, tile: C.tile, vo: .25, ...roof });
  });
}

/** Old pagoda tree: leaning trunk along pts, limbs and loose crowns. */
function elder(L, pts, r0, seed, crowns) {
  const { b, d } = L, rng = mulberry32(seed);
  tube(b, pts, t => r0 * (1.15 - t * .72), 0x5d5145, { sides: 8 }); addPolyFrustum(b, { cx: pts[0][0], cz: pts[0][2], y0: -.6, y1: .55, r0: r0 * 1.9, r1: r0 * 1.12, sides: 8, hex: 0x574c41, capTop: false });
  for (const [i, x, y, z, r] of crowns) {
    const a = pts[i], m = [(a[0] + x) / 2 + (rng() - .5) * .5, (a[1] + y) / 2 - .25, (a[2] + z) / 2]; tube(b, [a, m, [x, y - r * .3, z]], t => r0 * (.42 - t * .26), 0x5d5145, { sides: 5 });
    for (let k = 0; k < 2; k++) { const q = seed + k * 2.6 + i, o = k ? r * .62 : 0, R = r * (k ? .62 : .86), c = [x + Math.cos(q) * o, y + (k ? -.25 + rng() * .5 : .2), z + Math.sin(q) * o], n = 7, t = tone(0x5f6848, .88 + rng() * .24), off = rng() * 2;
      const ring = [[R * .55, -.5], [R, -.12], [R * .84, .38], [R * .3, .68]]; for (let j = 0; j < 3; j++) addPolyFrustum(b, { cx: c[0], cz: c[2], y0: c[1] + ring[j][1] * R, y1: c[1] + ring[j + 1][1] * R, r0: ring[j][0], r1: ring[j + 1][0], sides: n, hex: tone(t, .84 + j * .12), altHex: tone(t, .92 + j * .12), capTop: j === 2, capBot: j === 0, angleOff: off + j * .3 }); }
  }
 
}

export function namsa(L) {
  place(L, NAMSA, L => {
    const { b, d } = L;
    // Women's quarters: seven by three bays, doors and an open wooden hall.
    const bays = (n, w) => Array.from({ length: n + 1 }, (_, i) => +(-n * w / 2 + i * w).toFixed(3));
    house(L, { x: 2.7, z: -13.8, xs: bays(7, 2.2), zs: [-3.3, -1.1, 1.1, 3.3], base: .75, T: 3.45, rise: 2.75, over: 1.2, sides: { front: ['window', 'door', 'open', 'open', 'door', 'door', 'window'], back: ['plaster', 'window', 'plank', 'plank', 'window', 'plaster', 'plaster'], left: ['plaster', 'window', 'plaster'], right: ['plaster', 'window', 'plaster'] } });
    place(L, { x: 2.7, z: -13.8 }, L => { for (const x of [-3.3, 1.1]) addBox(L.b, x - .06, x + .06, 1.17, 3.2, -3.2, 1.05, 0xc9bfa9); addBox(L.b, -3.3, 1.1, 1.17, 3.2, -3.15, -3.05, tone(WOOD, .9)); for (const x of [-5.6, 3.3]) addBox(L.b, x - 1, x + 1, 1.05, 1.15, 3.3, 3.75, 0x8d7355, 0, { bottom: true }); addBox(L.b, -2, -.2, -.6, .42, 3.8, 4.5, STONE); });
    // Men's quarters: four by three bays, open hall at one end with a low balustrade.
    house(L, { x: 3.9, z: 12.8, xs: bays(4, 2.2), zs: [-3.6, -1.2, 1.2, 3.6], base: .7, T: 3.4, rise: 2.9, over: 1.35, lit: true, sides: { front: ['open', 'open', 'open', 'open'], back: ['plaster', 'window', 'plaster', 'window'], left: ['open', 'open', 'plaster'], right: ['plaster', 'window', 'open'] }, roof: { g: .46 } });
    place(L, { x: 3.9, z: 12.8 }, L => { const { b } = L, e = edge([-2.2, 1.2], [4.4, 1.2], -1), f = e.p(1, 0, 1)[2] > 1.2 ? e : edge([-2.2, 1.2], [4.4, 1.2], 1);
      for (let k = 0; k < 3; k++) { const a = k * 2.2; f.quad(b, a, a + 2.2, 1.12, 3.2, 0, 0xc9bfa9); f.quad(b, a + .35, a + 1.85, 1.3, 2.9, .03, k === 1 ? 0xb8a985 : C.paper, k === 1 ? GLOW : 0); for (const s of [.35, 1.1, 1.85]) f.bar(b, a + s - .05, a + s + .05, 1.25, 2.95, .02, .08, WOOD); for (let j = 1; j < 9; j++) f.quad(L.d, a + .35 + j * .167 - .012, a + .35 + j * .167 + .012, 1.3, 2.9, .045, tone(WOOD, .8)); for (const y of [1.65, 2.1, 2.55]) f.quad(L.d, a + .35, a + 1.85, y - .012, y + .012, .05, tone(WOOD, .8)); f.bar(b, a, a + 2.2, 2.95, 3.1, 0, .07, WOOD); }
      addBox(b, -2.26, -2.14, 1.12, 3.2, -3.6, 1.2, 0xc9bfa9); balustrade(L, [[-4.3, 1.12, -3.5], [-4.3, 1.12, 3.5], [-.2, 1.12, 3.5]], { h: .55, gap: 1.1, wood: WOOD }); addBox(b, 1.3, 2.9, -.6, .4, 4.2, 4.9, STONE); });
    // Middle gate wing, stable and storehouse closing the square court.
    house(L, { x: 2.4, z: 2.1, xs: [-3.4, -1.1, 1.1, 3.4], zs: [-1.6, 1.6], base: .3, T: 2.75, rise: 1.6, over: .95, kind: 'matbae', porch: .3, floor: false, sides: { front: ['plaster', 'open', 'plaster'], back: ['plank', 'open', 'plaster'], left: ['plaster'], right: ['plaster'] } });
    place(L, { x: 2.4, z: 2.1 }, L => { for (const s of [-1, 1]) { addBox(L.b, s * 1.1 - .05, s * 1.1 + .05, .3, 2.6, -1.5, 1.5, 0xc9bfa9); addBox(L.b, s * 1, s * .92, .34, 2.45, .1, 1.05, 0x6a4f3a, 0, { bottom: true }); } });
    house(L, { x: -3.7, z: -5.1, ry: Math.PI / 2, xs: bays(3, 2.1), zs: [-1.4, 1.4], base: .3, T: 2.7, rise: 1.5, over: .75, kind: 'matbae', porch: .25, floor: false, sides: { front: ['open', 'plank', 'plank'], back: ['plaster', 'plaster', 'plaster'], left: ['plaster'], right: ['plaster'] } });
    house(L, { x: 9.4, z: -5.1, ry: -Math.PI / 2, xs: bays(3, 2.1), zs: [-1.4, 1.4], base: .4, T: 2.8, rise: 1.5, over: .75, kind: 'matbae', porch: .25, floor: false, sides: { front: ['plank', 'plank', 'plank'], back: ['plank', 'plaster', 'plank'], left: ['plaster'], right: ['plaster'] } });
    // Compound wall with a tiled gate where the alley ends.
    const A = -7.3, B = 14.8, N = -20.6, S = 20.6, g0 = 2.5, g1 = 5.1; let n = 1;
    for (const [p, q, h] of [[[A, N], [B, N], 1.85], [[B, N], [B, S], 1.85], [[B, S], [A, S], 1.75], [[A, S], [A, g1 + .2], 2], [[A, g0 - .2], [A, N], 2]]) villageWall(L, p, q, h, 100 + n++, false);
    place(L, { x: A, z: (g0 + g1) / 2 + .02, ry: -Math.PI / 2 }, L => { const { b, d } = L;
      for (const s of [-1, 1]) { addPolyFrustum(b, { cx: s * 1.25, cz: 0, y0: -.6, y1: .25, r0: .3, r1: .22, sides: 6, hex: C.granite }); addBox(b, s * 1.25 - .13, s * 1.25 + .13, .2, 2.85, -.13, .13, WOOD); addBox(b, s * 1.08 - .04, s * 1.08 + .04, .3, 2.4, -1.25, -.13, 0x6a4f3a, 0, { bottom: true }); for (const y of [.8, 1.9]) addBox(d, s * 1.03 - .03, s * 1.03 + .03, y, y + .1, -1.22, -.15, 0x4c382a, 0, { bottom: true }); }
      addBox(b, -1.4, 1.4, 2.4, 2.62, -.12, .12, WOOD, 0, { bottom: true }); addBox(b, -1.3, 1.3, .1, .3, -.1, .1, WOOD);
      giwaRoof(L, { X: 2, Z: 1.05, y: 2.72, h: .95, kind: 'matbae', wx: 1.3, wz: .14, nu: 4, gap: .4, ribW: .08, rafters: .4, rafterR: .045, lift: .16, ridgeLift: .08, ridgeH: .26, ridgeW: .24, ornament: 0, flat: true, soffit: tone(WOOD, .85), rafter: tone(WOOD, .75), gable: 0x8a6f55 }); });
    // Alley: two high walls about three and a half metres apart, following the mapped lane.
    const lane = (t, o) => [-30 + 22.3 * t + o * .12, 5.5 - 1.75 * t + o];
    villageWall(L, lane(.14, -2.35), lane(.47, -2.35), 2, 201); villageWall(L, lane(.53, -2.35), lane(1, -2.35), 2.05, 202); villageWall(L, lane(.14, 2.35), lane(.55, 2.35), 2.1, 203); villageWall(L, lane(.61, 2.35), lane(1, 2.35), 2.05, 204);
    // The couple: one tree from each side, trunks crossing in an X above head height.
    const [p, q] = [lane(.5, -2.3), lane(.58, 2.3)], mx = (p[0] + q[0]) / 2;
    elder(L, [[p[0], -.4, p[1]], [p[0] + .15, 1.7, p[1] + .7], [mx - .1, 4, 4.6 + .15], [mx + .2, 6.1, 4.6 + 2.3], [mx + .1, 7.6, 4.6 + 3.1]], .43, 5, [[3, mx - 2.4, 8.4, 6.4, 2], [4, mx + .6, 9.6, 8.3, 2.3], [3, mx + 2.8, 7.9, 7.3, 1.7], [2, mx - 1.8, 6.8, 5, 1.3]]);
    elder(L, [[q[0], -.4, q[1]], [q[0] - .1, 1.6, q[1] - .6], [mx + .45, 4.05, 4.6 - .3], [mx + .1, 6.3, 4.6 - 2.4], [mx - .2, 8, 4.6 - 3.2]], .4, 9, [[3, mx + 2.6, 8.7, 2.7, 2], [4, mx - .5, 10, .8, 2.3], [3, mx - 2.9, 8.1, 1.7, 1.8], [2, mx + 2, 7, 4, 1.3]]);
    // Jar terrace, chimneys, stepping stones and a juniper in the men's court.
    addBox(b, 9.6, 13.6, -.8, .4, -19.6, -17.2, STONE); const rng = mulberry32(4); for (let i = 0; i < 9; i++) { const x = 10.2 + (i % 5) * .72, z = -18.9 + (i > 4 ? .95 : 0), r = .22 + rng() * .1, h = .5 + rng() * .35; lathe(b, x, z, [[r * .65, .4], [r, .4 + h * .5], [r * .72, .4 + h], [0, .4 + h * 1.12]], 0x57402f, { sides: 7 }); }
    for (const [x, z, h] of [[-4, -18.6, 2.6], [8.6, -18.7, 2.6], [9.6, 17.2, 1.7]]) { addBox(b, x - .34, x + .34, -.6, h, z - .34, z + .34, 0x9d8468); addBox(b, x - .46, x + .46, h, h + .1, z - .46, z + .46, C.tileDark, 0, { bottom: true }); addBox(b, x - .2, x + .2, h + .1, h + .32, z - .2, z + .2, C.tile); }
    for (let i = 0; i < 9; i++) addPolyFrustum(b, { cx: -6 + i * .95, cz: 6.6 + Math.sin(i) * .15 + i * .06, y0: -.5, y1: .1, r0: .36, r1: .3, sides: 6, hex: tone(STONE, .95 + (i % 3) * .06) });
    tube(b, [[-4.4, -.4, 16.6], [-4.1, 1.3, 16.4], [-4.5, 2.7, 16.7]], t => .17 - t * .06, 0x6b5442, { sides: 6 }); for (const [x, y, z, r] of [[-4.5, 2.6, 16.7, 1.1], [-4.1, 3.7, 16.4, .95], [-4.6, 4.7, 16.7, .6]]) { addPolyFrustum(b, { cx: x, cz: z, y0: y - .5, y1: y + .1, r0: r * .6, r1: r, sides: 8, hex: 0x44543f, capTop: false, capBot: true }); addPolyFrustum(b, { cx: x, cz: z, y0: y + .1, y1: y + .95, r0: r, r1: r * .25, sides: 8, hex: 0x4e5e47 }); }
    void addStrut; void d;
    // The lane falls about a metre and a half toward the main road, as the ground does.
    for (const k of [...b.buckets, ...d.buckets]) for (let i = 0; i < k.pos.length; i += 3) if (k.pos[i] < -8) k.pos[i + 1] += (k.pos[i] + 8) * .075;
  });
}
