// Gimhae observatory on the Bunseongsan summit, opened 2002. Published (korean.visitkorea.or.kr
// article, knnews.co.kr 497769): giant egg shaped steel exhibition hall about 20 m across, a
// planetarium with an 8 m screen joined to it, a roof deck reached by a spiral stair, and an
// observation building with two domed rooms and a sliding roof room between them.
// OpenStreetMap (ODbL): the two domed blocks, the small north block, their angle and place.
// Estimated: the spot of the egg, planetarium and link (not in the map), all heights, panels.
import { addBox, addPolyFrustum, lathe, surface, tube, ribbon, edge, GLASS, GLOW } from '../leveled-kit.mjs';
import { kit, place, block, terrain } from './parts.mjs';

// Ground every 10 m from x -38, z -40; origin sits between egg and domes.
const G = [[363.1,362.9,362.3,361.6,361.1,360.3,358.8,357.3,355.4],[364.1,364.3,364.2,363.6,362.9,362,360.8,359.1,356.7],[364.7,365.3,365.8,365.5,364.4,363.3,362.6,361.1,358.7],[364.9,365.9,366.6,366.9,366.2,365,364.1,362.9,360.8],[364.4,366.2,367.5,368,367.8,366.8,365.5,364.2,362.3],[363,366.2,368.4,368.7,368.7,368.4,366.9,364.9,362.5],[361.6,365.4,368.1,369.3,369.6,369.2,367.6,365.3,362.7],[360.1,363.8,367,369.4,370.3,369.6,367.6,365.5,363.4],[357.6,361.9,365.9,368.9,370.1,369.7,368.1,365.8,363.4]];
export const DEM = 368.2, F = { x: 6.4, z: 4.85, ry: .2 }, EGG = [-25, 0];
export const ground = terrain(G, -38, -40, 10, DEM);
const WHITE = 0xd3d2cc, PALE = 0xc6c6c1, STEEL = 0x8d9498, SILVER = 0xb4babd, GL = 0x4a6070, LIT = 0xb5af98;

export function build() {
  const L = kit({ matte: { rough: .55, metal: .12 }, emissive: [1, .86, .62], seed: 2 }), { b, d } = L;
  const c = Math.cos(F.ry), s = Math.sin(F.ry), g = (x, z) => ground(F.x + x * c + z * s, F.z - x * s + z * c);
  place(L, F, L => {
    // ---- Egg: panelled shell, fat end down, on a ring of stone.
    const [ex, ez] = EGG, H = 16.6, f0 = .62, egg = (a, v, o = 0) => { const f = f0 + (Math.PI - f0) * v, r = (10 + o) * Math.sin(f) * (1 + .13 * Math.cos(f)); return [ex + Math.cos(a) * r, .5 + (H - .5 + o) * (Math.cos(f0) - Math.cos(f)) / (Math.cos(f0) + 1), ez + Math.sin(a) * r]; };
    const N = 32, V = 14, T = Math.PI * 2, nrm = (a, v) => { const p = egg(a, v), q = egg(a + .01, v), r = egg(a, Math.min(1, v + .005)), k = egg(a, Math.max(0, v - .005)), u = q.map((x, i) => x - p[i]), w = r.map((x, i) => x - k[i]); const m = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; const o = (m[0] * (p[0] - ex) + m[2] * (p[2] - ez)) < 0 ? -1 : 1; return v >= 1 ? [0, 1, 0] : m.map(x => x * o); };
    surface(b, (u, v) => egg(-u * T, v), N, V, (u, v) => { const i = Math.round(u * N), j = Math.round(v * V); return (i + j) % 2 ? WHITE : 0xcecdc7; });
    // Belt of triangular windows between crossed steel ribs, set a little proud.
    const v0 = .34, v1 = .5;
    for (let i = 0; i < N; i++) { const a = i / N * T, w = T / N, up = i % 2, K = 4, lit = i % 5 === 1, m = a + w / 2; for (let j = 0; j < K; j++) { const P = (k, o) => { const t = k / K; return egg(m + o * w / 2 * (up ? 1 - t : t) * .92, v0 + .008 + (v1 - v0 - .016) * t, .13); }; b.pushQuad(lit ? GLOW : GLASS, P(j, -1), P(j, 1), P(j + 1, 1), P(j + 1, -1), lit ? LIT : GL, nrm(m, .42)); } }
    for (const v of [v0, v1]) tube(b, Array.from({ length: N }, (_, i) => egg(i / N * T, v, .08)), .1, STEEL, { sides: 3, closed: true });
    for (let i = 0; i < 16; i++) tube(b, Array.from({ length: 9 }, (_, j) => egg(i / 16 * T, j / 8 * .97, .05)), .07, STEEL, { sides: 3 });
    for (const v of [.14, .24, .6, .7, .8, .9]) tube(d, Array.from({ length: N }, (_, i) => egg(i / N * T, v, .04)), .045, 0xa3a8a9, { sides: 3, closed: true });
    lathe(b, ex, ez, [[9.6, -6], [9.4, .3], [8.6, .3], [8.3, .62], [5.6, .62]], 0x9a948a, { sides: 32 });
    lathe(d, ex, ez, [[9.45, .0], [9.62, .0], [9.62, .12], [9.45, .12]], 0x847e74, { sides: 32 });
    // Entrance porch on the south, glass doors under a curved hood.
    place(L, { x: ex, z: ez + 8.4, y: 0 }, L => { const { b, d } = L, h = u => 3.1 + .9 * Math.sin(u * Math.PI);
      surface(b, (u, v) => { const a = Math.PI * u; return [-Math.cos(a) * 2.4, .3 + Math.sin(a) * 3.6, 3 * v - 1.6]; }, 12, 1, SILVER);
      for (let i = 0; i < 12; i++) { const P = k => { const a = Math.PI * k / 12; return [-Math.cos(a) * 2.38, .3 + Math.sin(a) * 3.58, .9]; }; b.pushTri(GLASS, P(i), P(i + 1), [0, .3, .9], GL, [0, 0, 1]); }
      b.pushQuad(GLOW, [-.95, .35, .93], [.95, .35, .93], [.95, 2.5, .93], [-.95, 2.5, .93], LIT, [0, 0, 1]); for (const x of [-.95, 0, .95]) ribbon(b, [[x, .32, .96], [x, x ? 3.3 : 3.8, .96]], .09, 0x5b6266, { across: [1, 0, 0] }); ribbon(b, [[-2.1, 2.5, .96], [2.1, 2.5, .96]], .1, 0x5b6266);
      block(b, 0, -3, 1.6, 5.2, 3.28, 3.4, 0xa29c91); for (let i = 0; i < 4; i++) block(b, 0, -3, 3.5 + i * .35, 4.6, 3.1 - i * .17, .36, 0xaaa499); });
    // ---- Planetarium: drum and dome joined to the egg by the link.
    const px = -11.5, pz = 11.2; lathe(b, px, pz, [[5.6, -5], [5.6, 4.1], [5.75, 4.1], [5.75, 4.5], [5.3, 4.5]], PALE, { sides: 28 });
    lathe(b, px, pz, Array.from({ length: 8 }, (_, i) => { const a = i / 7 * Math.PI / 2; return [5.3 * Math.cos(a), 4.5 + 4.6 * Math.sin(a)]; }), SILVER, { sides: 28 });
    for (let i = 0; i < 14; i++) { const a = i / 14 * T; ribbon(d, Array.from({ length: 6 }, (_, j) => { const f = j / 5 * 1.5; return [px + Math.cos(a) * 5.33 * Math.cos(f), 4.52 + 4.63 * Math.sin(f), pz + Math.sin(a) * 5.33 * Math.cos(f)]; }), .06, 0x8e9598, { across: [-Math.sin(a), 0, Math.cos(a)] }); ribbon(d, [[px + Math.cos(a) * 5.62, -.5, pz + Math.sin(a) * 5.62], [px + Math.cos(a) * 5.62, 4.1, pz + Math.sin(a) * 5.62]], .05, 0xa9a9a5, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
    // ---- Link with the viewing deck on its roof.
    const x0 = -16.6, x1 = -4.6, z0 = -5, z1 = 6.4; addBox(b, x0, x1, -5, 4, z0, z1, PALE); addBox(b, x0, x1 + .1, 4, 4.35, z0 - .25, z1 + .1, WHITE, 0, { bottom: true });
    const e = edge([x1 - .2, z0], [x0 + .5, z0], -1); for (let i = 0; i < 6; i++) { const a = .6 + i * 1.75; e.quad(b, a, a + 1.5, .9, 3.1, .03, i === 2 ? LIT : GL, i === 2 ? GLOW : GLASS); for (const y of [.86, 3.1]) e.bar(d, a - .05, a + 1.55, y, y + .07, 0, .09, 0x6b7175); e.bar(d, a + .72, a + .78, .9, 3.1, .03, .07, 0x6b7175); }
    const rail = (P, y) => { for (const h of [.35, .7, 1.08]) ribbon(h > 1 ? b : d, P.map(([x, z]) => [x, y + h, z]), h > 1 ? .07 : .035, STEEL); for (let i = 0; i + 1 < P.length; i++) { const l = Math.hypot(P[i + 1][0] - P[i][0], P[i + 1][1] - P[i][1]), n = Math.max(1, Math.round(l / 1.5)); for (let k = 0; k <= n; k++) { const x = P[i][0] + (P[i + 1][0] - P[i][0]) * k / n, z = P[i][1] + (P[i + 1][1] - P[i][1]) * k / n; addBox(b, x - .03, x + .03, y, y + 1.08, z - .03, z + .03, STEEL); } } };
    rail([[x0 + 1.6, z0], [-11.6, z0]], 4.35); rail([[-8.4, z0], [x1, z0], [x1, z1 - .2]], 4.35);
    // Spiral stair north of the link.
    const sx = -10, sz = z0 - 1.75, gy = g(sx, sz), st = 22, rise = (4.35 - gy) / st; tube(b, [[sx, gy - .5, sz], [sx, 5.4, sz]], .11, STEEL, { sides: 8 });
    for (let i = 0; i < st; i++) { const a = Math.PI * .5 - (st - 1 - i) * .3, w = a + .32, y = gy + (i + 1) * rise, P = (t, r, h) => [sx + Math.cos(t) * r, y + h, sz + Math.sin(t) * r]; b.pushQuad(0, P(a, .1, 0), P(a, 1.5, 0), P(w, 1.5, 0), P(w, .1, 0), 0x7b8286, [0, 1, 0]); b.pushQuad(0, P(a, .1, -rise), P(a, 1.5, -rise), P(a, 1.5, 0), P(a, .1, 0), 0x6c7377); ribbon(d, [P(a, 1.5, 0), P(a, 1.5, 1)], .03, STEEL, { across: [1, 0, 0] }); b.pushQuad(0, P(a, 1.5, .96), P(w, 1.5, .96 + rise), P(w, 1.5, 1.03 + rise), P(a, 1.5, 1.03), STEEL); b.pushQuad(0, P(a, 1.52, -.28), P(w, 1.52, -.28 + rise), P(w, 1.52, .04 + rise), P(a, 1.52, .04), WHITE); }
    // ---- Observation building: two square blocks with slit domes.
    for (const [z, h, r] of [[-8.95, 7.6, 4], [8.95, 6.4, 4]]) { addBox(b, -5, 5, g(3, z) - 4, h, z - 4.55, z + 4.55, WHITE); addBox(b, -5.15, 5.15, h, h + .5, z - 4.7, z + 4.7, SILVER, 0, { bottom: true }); addBox(b, -5.04, 5.04, -5, .9, z - 4.59, z + 4.59, 0x8f897f);
      lathe(b, 0, z, [[r, h + .5], [r, h + 1.5], [r + .12, h + 1.5], [r + .12, h + 1.75]], PALE, { sides: 28 });
      lathe(b, 0, z, Array.from({ length: 8 }, (_, i) => { const a = i / 7 * Math.PI / 2; return [r * Math.cos(a), h + 1.75 + r * Math.sin(a)]; }), SILVER, { sides: 28 });
      // shutter: dark slot with two raised cheeks from the rim to just past the crown
      const A = z < 0 ? .5 : 1.1, R = (f, w, o) => { const q = (r + o) * Math.cos(f); return [Math.cos(A) * q - Math.sin(A) * w, h + 1.75 + (r + o) * Math.sin(f), z + Math.sin(A) * q + Math.cos(A) * w]; };
      const M = 9, fs = Array.from({ length: M + 1 }, (_, i) => .05 + i / M * 1.75);
      for (let i = 0; i < M; i++) { const p = fs[i], q = fs[i + 1]; b.pushQuad(0, R(p, -.6, .05), R(p, .6, .05), R(q, .6, .05), R(q, -.6, .05), 0x9aa1a5, R((p + q) / 2, 0, 1).map((v, k) => v - R((p + q) / 2, 0, 0)[k])); for (const w of [-1, 1]) { b.pushQuad(0, R(p, w * .6, 0), R(q, w * .6, 0), R(q, w * .6, .22), R(p, w * .6, .22), 0x747c81); b.pushQuad(0, R(p, w * .6, .22), R(q, w * .6, .22), R(q, w * .75, .22), R(p, w * .75, .22), 0xc3c8ca); b.pushQuad(0, R(p, w * .75, 0), R(q, w * .75, 0), R(q, w * .75, .22), R(p, w * .75, .22), 0xa7adb0); } }
      for (let i = 0; i < 20; i++) { const a = i / 20 * T; ribbon(d, Array.from({ length: 6 }, (_, j) => { const f = j / 5 * 1.45; return [Math.cos(a) * (r + .02) * Math.cos(f), h + 1.76 + (r + .02) * Math.sin(f), z + Math.sin(a) * (r + .02) * Math.cos(f)]; }), .05, 0x8e9598, { across: [-Math.sin(a), 0, Math.cos(a)] }); }
      for (const k of [1, -1]) { const e = k > 0 ? edge([5, z + 4.55], [5, z - 4.55], -1) : edge([-5, z - 4.55], [-5, z + 4.55], -1); for (const [y0, y1] of h > 7 ? [[1.4, 2.9], [4.7, 6.2]] : [[1.4, 2.9], [4.4, 5.6]]) for (let i = 0; i < 3; i++) { const a = .9 + i * 2.6; if (k < 0 && y0 < 4 && z < 0) continue; const lit = i === 1 && k > 0 && y0 > 4; e.quad(b, a, a + 2.1, y0, y1, .03, lit ? LIT : GL, lit ? GLOW : GLASS); e.bar(b, a - .06, a + 2.16, y0 - .08, y0, 0, .12, 0x757c80); e.bar(d, a - .06, a + 2.16, y1, y1 + .07, 0, .1, 0x757c80); for (const q of [0, .7, 1.4, 2.04]) e.bar(d, a + q, a + q + .06, y0, y1, .03, .08, 0x757c80); }
        for (let i = 0; i < 4; i++) e.quad(d, 0, e.len, 1.1 + i * 1.8, 1.13 + i * 1.8, .012, 0xb5b4ae); } }
    // Sliding roof room between them, one leaf pushed half over the north block.
    addBox(b, -3.6, 3.6, -5, 5.2, -4.4, 4.4, PALE); for (const k of [-1, 1]) addBox(b, k * 3.35 - .12, k * 3.35 + .12, 5.2, 5.42, -4.4, 4.4, STEEL);
    for (const [q0, q1, y] of [[-4.4, .1, 5.75], [-.1, 4.4, 5.5]]) { surface(b, (u, v) => { const a = Math.PI * (u - .5); return [Math.sin(a) * 3.6, y + .95 * Math.cos(a), q1 + (q0 - q1) * v]; }, 10, 1, SILVER); for (const z of [q0, q1]) for (let i = 0; i < 10; i++) { const P = k => { const a = Math.PI * (k / 10 - .5); return [Math.sin(a) * 3.6, y + .95 * Math.cos(a), z]; }; b.pushTri(0, P(i), P(i + 1), [0, y, z], 0x9ea5a8, [0, 0, z === q0 ? -1 : 1]); } }
    { const e = edge([3.6, 4.4], [3.6, -4.4], -1); e.quad(b, 3.2, 5.6, .5, 2.9, .03, LIT, GLOW); for (const a of [3.14, 4.37, 5.57]) e.bar(b, a, a + .09, .5, 2.9, .02, .1, 0x5f666a); e.bar(b, 2.6, 6.2, 3.05, 3.2, 0, 1.5, WHITE); for (const a of [.5, 6.6]) { e.quad(b, a, a + 1.7, .9, 2.9, .03, GL, GLASS); e.bar(d, a - .05, a + 1.75, .82, .9, 0, .1, 0x757c80); } }
    // Small north block.
    const ny = g(0, -22.6); addBox(b, -4.8, 4.8, ny - 3, ny + 6.9, -27.7, -17.5, WHITE); addBox(b, -5, 5, ny + 6.9, ny + 7.4, -27.9, -17.3, STEEL, 0, { bottom: true }); addBox(b, -4.84, 4.84, ny - 3, ny + .7, -27.74, -17.46, 0x8f897f);
    for (const e of [edge([4.8, -17.5], [4.8, -27.7], -1), edge([-4.8, -27.7], [-4.8, -17.5], -1), edge([4.8, -27.7], [-4.8, -27.7], -1)]) for (const y of [1.1, 4.4]) for (let i = 0; i < 3; i++) { const a = 1 + i * 3, on = y > 4 && i === 1; e.quad(b, a, a + 2, ny + y, ny + y + 1.6, .03, on ? LIT : GL, on ? GLOW : GLASS); e.bar(b, a - .05, a + 2.05, ny + y - .08, ny + y, 0, .11, 0x757c80); e.bar(d, a + .97, a + 1.03, ny + y, ny + y + 1.6, .03, .08, 0x757c80); e.bar(d, a - .05, a + 2.05, ny + y + 1.6, ny + y + 1.67, 0, .09, 0x757c80); }
    // Low path lamps and paving toward the road end.
    surface(b, (u, v) => { const x = 7.2 + 2.6 * u, z = 13 - 40 * v; return [x, g(x, z) + .1, z]; }, 1, 24, (u, v) => Math.round(v * 24) % 2 ? 0xaaa499 : 0xa39d92);
    for (let i = 0; i < 6; i++) { const x = 10.2, z = 11 - i * 7, y = g(x, z); addBox(b, x - .07, x + .07, y - .6, y + .8, z - .07, z + .07, 0x54595c); addBox(b, x - .1, x + .1, y + .8, y + .95, z - .1, z + .1, LIT, GLOW); }
    // Side windows of the two domed blocks.
    for (const [e, y0, y1] of [[edge([-5, 13.5], [5, 13.5], -1), 4.2, 5.6], [edge([-5, 13.5], [5, 13.5], -1), 1.2, 2.8], [edge([5, -13.5], [-5, -13.5], -1), 4.7, 6.2]]) for (let i = 0; i < 3; i++) { const a = 1 + i * 2.9; e.quad(b, a, a + 2.1, y0, y1, .03, GL, GLASS); e.bar(b, a - .06, a + 2.16, y0 - .08, y0, 0, .12, 0x757c80); for (const q of [0, 1.02, 2.04]) e.bar(d, a + q, a + q + .06, y0, y1, .03, .08, 0x757c80); }
  });
  return L;
}
