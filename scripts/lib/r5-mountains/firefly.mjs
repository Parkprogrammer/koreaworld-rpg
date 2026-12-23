// Yeongyang firefly observatory in Suha-ri, in the night sky park.
// Published: main and auxiliary observing rooms, a planetarium room, outdoor displays with a model of
// Cheomseongdae and an ancient view of the cosmos (map listing for Banditbul-ro 129, which also gives
// the position). Plan 27 by 9 m with a round tower at the east end, height 12 m and angle:
// OpenStreetMap footprint (ODbL). That this footprint is the observatory is read from the round end.
// Estimated: storeys, walls, windows, dome, sliding roof, canopy, the garden pieces and all colours.
// Frame: x along the building, +z toward the lane in the south.
import { createLeveled, addBox, addStrut, addPolyFrustum, lathe, ribbon, GLOW } from '../leveled-kit.mjs';
import { place, at, boxPts, faces, glazing, rail, bench, floor, steps, tone, dome, lamp } from './parts.mjs';

export const F = { ry: .112 };
const WALL = 0xd3ccbc, BASE = 0x8c6f5f, TRIM = 0x8f9698, DARK = 0x3b4246, GLASS = 0x4b616c;

export function build() {
  const L = createLeveled({ flat: true, matte: { rough: .76, metal: .05 }, emissive: [1, .74, .42], seed: 52 });
  place(L, F, L => {
    const { b, d } = L, x0 = -14, x1 = 8.6, z0 = -4.5, z1 = 4.5, H = 7.2, S = 3.6, fc = faces(x0, x1, z0, z1), [f, , k, l] = fc, B = -3.5;
    // Two storey wing: brick ground floor, light upper floor.
    for (const [i, e] of [[0, f], [2, k], [3, l]]) {
      e.quad(b, 0, e.len, B, .3, .05, 0x8c867c); e.quad(b, 0, e.len, .3, S, 0, BASE); e.quad(b, 0, e.len, S, H + .7, 0, WALL); e.bar(b, 0, e.len, S - .12, S + .16, 0, .1, 0xddd8cc); e.bar(b, 0, e.len, H + .62, H + .82, -.25, .1, TRIM);
      for (let y = .45; y < S - .2; y += .22) e.quad(d, 0, e.len, y, y + .022, .01, tone(BASE, .8)); for (let s = 2.8; s < e.len; s += 2.8) e.quad(d, s, s + .03, S + .2, H + .6, .01, tone(WALL, .84));
      const n = i === 3 ? 2 : 8, w = e.len / n;
      for (let j = 0; j < n; j++) { const s = (j + .5) * w; for (const [u, v] of [[1.1, 2.7], [S + 1, H - .7]]) { if (i === 0 && u < 2 && (j === 4 || j === 5)) continue; if (i === 2 && u < 2) continue; e.bar(b, s - .95, s + .95, u - .12, u, 0, .13, 0xddd8cc); glazing(L, e, { s0: s - .85, s1: s + .85, y0: u, y1: v, n: 2, o: .03, glass: GLASS, frame: 0x54606a, lit: q => i === 0 && u < 2 && j === 3 && q === 1, rows: [] }); } }
    }
    floor(b, x0, x1, z0, z1, H + .1, 0x8d8b84); for (const e of [f, k, l]) e.quad(b, 0, e.len, H + .1, H + .72, -.25, tone(WALL, .85));
    // Entrance: glazed doors, canopy on two posts, steps and ramp.
    glazing(L, f, { s0: 11.7, s1: 16.5, y0: .05, y1: 3, n: 4, o: .06, glass: GLASS, lit: j => j === 1 || j === 2, rows: [.76] }); addBox(b, -3, 3.2, 3.1, 3.42, z1 + .02, z1 + 3, TRIM, 0, { bottom: true }); for (const x of [-2.6, 2.8]) addBox(b, x - .13, x + .13, -.5, 3.1, z1 + 2.5, z1 + 2.76, 0xd6d1c4);
    addBox(b, -2.2, 2.4, 3.42, 4.05, z1 + 2.7, z1 + 2.8, 0x40525e, 0, { bottom: true }); addBox(b, -3.4, 3.6, -2.5, .02, z1, z1 + 3.1, 0xa8a297); steps(b, -3.4, 1.4, z1 + 3.1, z1 + 4.4, -.9, 0, 5, 0xa8a297, 1.5);
    b.pushQuad(0, [3.6, 0, z1 + 1.6], [9, -.75, z1 + 1.6], [9, -.75, z1 + 3.1], [3.6, 0, z1 + 3.1], 0xa8a297, [.1, 1, 0]); b.pushQuad(0, [3.6, -2, z1 + 3.1], [9, -2, z1 + 3.1], [9, -.75, z1 + 3.1], [3.6, 0, z1 + 3.1], 0x96908a, [0, 0, 1]); rail(d, [[3.6, 0, z1 + 3.05], [9, -.75, z1 + 3.05]], { hex: 0xb4b8b9 });
    b.pushQuad(GLOW, [-.3, 3.09, z1 + 1.3], [.5, 3.09, z1 + 1.3], [.5, 3.09, z1 + 1.6], [-.3, 3.09, z1 + 1.6], 0xf0dcb8, [0, -1, 0]);
    // Round tower with the main dome.
    const cx = 10.4, cz = 3, R = 4.4, sd = 24; lathe(b, cx, cz, [[R + .06, B], [R + .06, .3]], 0x8c867c, { sides: sd }); lathe(b, cx, cz, [[R, .3], [R, S - .12]], BASE, { sides: sd }); lathe(b, cx, cz, [[R + .1, S - .12], [R + .1, S + .16], [R, S + .16], [R, 8.1], [R + .22, 8.2], [R + .22, 8.55], [R - .3, 8.55]], WALL, { sides: sd });
    for (let y = .45; y < S - .2; y += .22) lathe(d, cx, cz, [[R + .012, y], [R + .012, y + .022]], tone(BASE, .8), { sides: sd });
    for (let i = 0; i < 9; i++) { const a = -.95 + i * .42, u = [Math.cos(a), Math.sin(a)], v = [-u[1], u[0]], p = (s, o) => [cx + u[0] * (R + o) + v[0] * s, cz + u[1] * (R + o) + v[1] * s]; if (a > 2.3) break;
      for (const [y0, y1] of [[S + .9, 7]]) { const q = (s0, s1, y0, y1, o, h) => { const [m, n] = [p(s0, o), p(s1, o)]; b.pushQuad(0, [m[0], y0, m[1]], [n[0], y0, n[1]], [n[0], y1, n[1]], [m[0], y1, m[1]], h, [u[0], 0, u[1]]); }; q(-.42, .42, y0 - .1, y1 + .1, .03, 0xddd8cc); q(-.32, .32, y0, y1, .06, GLASS); } }
    lathe(b, cx, cz, [[R - .3, 8.55], [R - .35, 8.95], [R - .55, 8.95]], TRIM, { sides: sd }); dome(L, cx, cz, 8.95, 3.75, .75, { hex: 0xd3d6d6, sides: 24, rows: 6 });
    // Sliding roof room for the auxiliary telescopes, rails running west on frames.
    const y = H + .1; addBox(b, -4.4, 2, y, y + 2, -3, 3, 0xc2c5c3, 0, { top: false }); for (const s of [-1, 1]) b.pushQuad(0, [-4.7, y + 2, s * 3.3], [2.3, y + 2, s * 3.3], [2.3, y + 2.9, 0], [-4.7, y + 2.9, 0], 0x6b7a84, [0, 3.3, s * .9]); for (const x of [-4.7, 2.3]) b.pushTri(0, [x, y + 2, -3.3], [x, y + 2, 3.3], [x, y + 2.9, 0], 0xc2c5c3, [Math.sign(x), 0, 0]);
    b.pushQuad(0, [-4.7, y + 1.99, -3.3], [2.3, y + 1.99, -3.3], [2.3, y + 1.99, 3.3], [-4.7, y + 1.99, 3.3], 0x7c8386, [0, -1, 0]); for (const s of [-1, 1]) { addBox(b, -11.4, -4.4, y + 1.82, y + 1.96, s * 3 - .08, s * 3 + .08, DARK, 0, { bottom: true }); for (const x of [-11.2, -7.8]) addBox(b, x - .08, x + .08, y, y + 1.82, s * 3 - .08, s * 3 + .08, DARK); }
    for (let x = -4; x < 2; x += .7) for (const s of [-1, 1]) d.pushQuad(0, [x, y, s * 3.012], [x + .05, y, s * 3.012], [x + .05, y + 2, s * 3.012], [x, y + 2, s * 3.012], 0x9ea3a3, [0, 0, s]); addBox(b, -.6, .5, y, y + 1.9, 3.005, 3.05, 0x5a6870);
    rail(b, [[-13.8, H + .8, 4.3], [6.6, H + .8, 4.3]], { h: .7, hex: 0xb0b5b6, bars: [1], gap: 2.4 }); rail(b, [[-13.8, H + .8, -4.3], [-13.8, H + .8, 4.3]], { h: .7, hex: 0xb0b5b6, bars: [1], gap: 2.4 });
    // Outdoor display: small Cheomseongdae in stone courses and a sphere of rings.
    place(L, { x: -10.5, y: -.6, z: 11 }, ({ b, d }) => { addBox(b, -1.1, 1.1, -1.5, .2, -1.1, 1.1, 0x9b9589); const pr = [[.98, .2], [.95, .7], [.86, 1.2], [.72, 1.7], [.6, 2.1], [.56, 2.45], [.6, 2.7]]; for (let i = 0; i < 6; i++) lathe(b, 0, 0, [pr[i], pr[i + 1]], i % 2 ? 0xa9a294 : 0xb1aa9c, { sides: 14 }); addBox(b, -.62, .62, 2.7, 2.86, -.62, .62, 0xa9a294, 0, { bottom: true }); addBox(b, -.5, .5, 2.86, 3, -.5, .5, 0xb1aa9c); addBox(b, -.2, .2, 1.35, 1.72, .5, .82, 0x35322d); for (let y = .36; y < 2.7; y += .17) { const i = pr.findIndex(q => q[1] >= y), t = (y - pr[i - 1][1]) / (pr[i][1] - pr[i - 1][1]), r = pr[i - 1][0] + (pr[i][0] - pr[i - 1][0]) * t + .012; lathe(d, 0, 0, [[r, y], [r, y + .018]], 0x746d62, { sides: 14 }); } });
    place(L, { x: -4.8, y: -.7, z: 12 }, ({ b, d }) => { addPolyFrustum(b, { y0: -2, y1: .9, r0: .75, r1: .5, sides: 8, hex: 0x9b9589 }); const ring = (t, h) => { const p = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2, x = Math.cos(a), y = Math.sin(a); p.push([x * Math.cos(t), 1.95 + y, x * Math.sin(t)]); } ribbon(b, p, .1, h, { across: [-Math.sin(t), 0, Math.cos(t)] }); }; ring(0, 0xb08a4a); ring(Math.PI / 2, 0xb08a4a); lathe(b, 0, 0, [[1, 1.9], [1, 2]], 0x9c7636, { sides: 18 }); lathe(b, 0, 0, [[.02, 1.68], [.2, 1.77], [.27, 1.95], [.2, 2.13], [.02, 2.22]], 0x54768a, { sides: 10 }); addStrut(d, [0, .9, 0], [0, 3, 0], .03, 0x7a5c2c); });
    bench(L, -7.6, 9.6, -.6); lamp(L, -13, 8.4, -.4, 1.1); lamp(L, 4.8, 10.4, -.8, 1.1);
  });
  const c = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h }), t = []; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .39; t.push(at(F, [10.4 + 4.7 * Math.cos(a), 3 + 4.7 * Math.sin(a)])); }
  return { L, plat: [{ pts: boxPts(F, -3.4, 3.6, 4.5, 7.6), h: .02 }], coll: [c(-14, 8.6, -4.5, 4.5, 10), { pts: t, h: 12.7 }, c(-11.6, -9.4, 9.9, 12.1, 3), c(-5.5, -4.1, 11.3, 12.7, 2.5)],
    poly: [[-15, -5.5], [14, -5.5], [15.8, 3], [13, 8.6], [4, 10], [-3, 13.5], [-13, 13.5], [-15, 5]].map(p => at(F, p)) };
}
