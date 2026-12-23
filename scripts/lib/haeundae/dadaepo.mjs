// Dadaepo boardwalk: timber path winding through the reed bed behind the beach, rest deck, sunset lookout.
import { createLeveled, ribbon, tube, mulberry32, GLOW } from '../leveled-kit.mjs';
import { prism } from './frame.mjs';

const { cos, sin, PI, hypot } = Math;
const WOOD = 0xa38768, WOOD2 = 0x957a5c, POST = 0x7f6850, STEEL = 0xaab1b3, TOP = .5;
// Middle line of the walk (x east, z south). It follows the edge of grass and sand; the exact bends are estimated.
const KEY = [[-84, -14], [-58, -15], [-42, -3], [-27, 7], [-8, 4], [6, -9], [24, -13], [42, -3], [58, 7], [84, 3]];
const at = t => { const s = Math.min(.99999, Math.max(0, t)) * (KEY.length - 1), i = Math.floor(s), f = s - i, g = k => KEY[Math.min(KEY.length - 1, Math.max(0, k))];
  return [0, 1].map(m => { const [a, b, c, e] = [g(i - 1)[m], g(i)[m], g(i + 1)[m], g(i + 2)[m]]; return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - e) * f * f + (3 * b - a - 3 * c + e) * f ** 3); }); };
const LOOK = [-12, 26, 6.4], REST = [31, -18.5];
const octo = ([x, z, r], k = 0) => Array.from({ length: 8 }, (_, i) => { const a = (i + .5) / 8 * 2 * PI; return [x + (r + k) * cos(a), z + (r + k) * sin(a)]; });

export function dadaepo() {
  const L = createLeveled({ emissive: [1, .82, .52], matte: { rough: .85, metal: 0 }, seed: 61, flat: true }), { b, d } = L, rand = mulberry32(35047);
  const M = 72, mid = Array.from({ length: M + 1 }, (_, i) => at(i / M));
  // One stretch of deck: boards, edge beams, piles, rails. gaps(i, side) leaves an opening in the rail.
  const walk = (line, w, gaps = () => false) => {
    const n = line.length - 1, nr = line.map((p, i) => { const a = line[Math.max(0, i - 1)], c = line[Math.min(n, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]); return [-(c[1] - a[1]) / l, (c[0] - a[0]) / l]; });
    const q = (i, s, y) => [line[i][0] + nr[i][0] * s, y, line[i][1] + nr[i][1] * s];
    for (let i = 0; i < n; i++) {
      b.pushQuad(0, q(i, -w, TOP), q(i, w, TOP), q(i + 1, w, TOP), q(i + 1, -w, TOP), i % 3 ? WOOD : 0xab9071, [0, 1, 0]);
      for (const s of [-1, 1]) {
        b.pushQuad(0, q(i, s * w, TOP + .05), q(i + 1, s * w, TOP + .05), q(i + 1, s * w, TOP - .32), q(i, s * w, TOP - .32), WOOD2);
        if (gaps(i, s)) continue;
        const o = s * (w - .1); ribbon(b, [q(i, o, TOP + 1.12), q(i + 1, o, TOP + 1.12)], .12, WOOD); b.pushQuad(0, q(i, o - .08, TOP + 1.18), q(i, o + .08, TOP + 1.18), q(i + 1, o + .08, TOP + 1.18), q(i + 1, o - .08, TOP + 1.18), 0xb39877, [0, 1, 0]);
        for (const y of [.35, .72]) ribbon(y > .5 ? b : d, [q(i, o, TOP + y), q(i + 1, o, TOP + y)], .07, WOOD2);
        const p = q(i, o, 0); tube(b, [[p[0], TOP - .1, p[2]], [p[0], TOP + 1.12, p[2]]], .075, POST, { sides: 3 });
        const far = i % 2 === 0; if (far) tube(b, [[p[0], -3, p[2]], [p[0], TOP - .1, p[2]]], .12, POST, { sides: 4 });
        if (i % 4 === 2) { const g = q(i, s * (w - .22), 0); prism(b, [[g[0] - .06, g[2] - .06], [g[0] + .06, g[2] - .06], [g[0] + .06, g[2] + .06], [g[0] - .06, g[2] + .06]], TOP + .12, TOP + .26, 0xe3cb98, { bucket: GLOW }); }
      }
      for (let k = 1; k < 5; k++) { const f = k / 5, m = s => q(i, s, TOP + .006).map((v, j) => v + (q(i + 1, s, TOP + .006)[j] - v) * f), t = [line[i + 1][0] - line[i][0], 0, line[i + 1][1] - line[i][1]], l = hypot(t[0], t[2]); ribbon(d, [m(-w), m(w)], .035, 0x6f5a45, { across: t.map(v => v / l) }); }
    }
    return q;
  };
  const near = (p, r) => { let m = 0, e = 1e9; mid.forEach((c, i) => { const l = hypot(c[0] - p[0], c[1] - p[1]); if (l < e) { e = l; m = i; } }); return r ? e : m; };
  const js = near([LOOK[0], LOOK[1]]), jr = near(REST);
  walk(mid, 1.5, (i, s) => (s > 0 && Math.abs(i + .5 - js) < 1) || (s < 0 && Math.abs(i + .5 - jr) < 2.6));
  // Spur to the lookout over the sand, with an eight-sided deck facing the sunset.
  const a0 = mid[js], v = [LOOK[0] - a0[0], LOOK[1] - a0[1]], vl = hypot(...v), sp = t => [a0[0] + v[0] / vl * t, a0[1] + v[1] / vl * t], end = vl - LOOK[2] + .5;
  walk(Array.from({ length: 6 }, (_, i) => sp(1.45 + (end - 1.45) * i / 5)), 1.3);
  const O = octo(LOOK), back = Math.floor((Math.atan2(-v[1], -v[0]) / (2 * PI) + 1) * 8 - .5 + 8) % 8;
  prism(b, O, TOP - .4, TOP + .02, WOOD2, { top: 0xab9071 });
  for (let k = -11; k <= 11; k++) { const x = LOOK[0] + k * .54, h = Math.min(LOOK[2] * .92, LOOK[2] * 1.3 - Math.abs(x - LOOK[0]) * 1.0); ribbon(d, [[x, TOP + .03, LOOK[1] - h], [x, TOP + .03, LOOK[1] + h]], .035, 0x6f5a45, { across: [1, 0, 0] }); }
  O.forEach((p, i) => {
    tube(b, [[p[0], -3, p[1]], [p[0], TOP + 1.15, p[1]]], .12, POST, { sides: 5 }); const c = O[(i + 1) % 8]; if (i === back) return;
    const r = (y, k = .985) => [p, c].map(m => [LOOK[0] + (m[0] - LOOK[0]) * k, TOP + y, LOOK[1] + (m[1] - LOOK[1]) * k]);
    ribbon(b, r(1.12), .12, WOOD); { const [e, f] = [r(1.18, .97), r(1.18, 1)]; b.pushQuad(0, e[0], f[0], f[1], e[1], 0xb39877, [0, 1, 0]); }
    ribbon(b, r(.72), .07, WOOD2); ribbon(d, r(.35), .07, WOOD2); for (const t of [1 / 3, 2 / 3]) { const g = r(0).reduce((m, n) => m.map((x, j) => x + (n[j] - x) * t)); tube(d, [g, [g[0], TOP + 1.1, g[2]]], .05, POST, { sides: 3 }); }
    if (i !== back && (i + 4) % 8 !== back) { const e = r(.42, .9), f = r(.42, .8); b.pushQuad(0, e[0], f[0], f[1], e[1], WOOD, [0, 1, 0]); ribbon(b, r(.36, .8), .12, WOOD2); for (const k of [.15, .85]) { const g = e[0].map((x, j) => x + (f[1][j] - x) * k); tube(b, [[g[0], TOP, g[2]], [g[0], TOP + .4, g[2]]], .09, 0x8c9092, { sides: 4 }); } }
  });
  // Fixed binoculars and a bird board at the lookout.
  { const x = LOOK[0] - 3.4, z = LOOK[1] + 4; tube(b, [[x, TOP, z], [x, TOP + 1.25, z]], .06, STEEL, { sides: 5 }); tube(b, [[x + .22, TOP + 1.42, z - .28], [x - .2, TOP + 1.36, z + .3]], .13, 0x4a6f80, { sides: 6 }); }
  // Rest deck with a slatted shade roof beside the walk.
  const [rx, rz] = REST, R = [[rx - 5, rz - 3.2], [rx + 5, rz - 3.2], [rx + 5, rz + 3.2], [rx - 5, rz + 3.2]];
  { const c = mid[jr], t = [mid[jr + 1][0] - mid[jr - 1][0], mid[jr + 1][1] - mid[jr - 1][1]], l = hypot(...t), dir = [t[0] / l, t[1] / l], out = [dir[1], -dir[0]];
    const g = (u, w) => [c[0] + dir[0] * u + out[0] * w, c[1] + dir[1] * u + out[1] * w], ring = [g(-5, 1.45), g(5, 1.45), g(5, 7.2), g(-5, 7.2)];
    prism(b, ring, TOP - .4, TOP - .01, WOOD2, { top: WOOD }); for (let k = 1; k < 10; k++) { const [e, f] = [g(-5, 1.45 + k * .575), g(5, 1.45 + k * .575)]; ribbon(d, [[e[0], TOP, e[1]], [f[0], TOP, f[1]]], .035, 0x6f5a45, { across: [out[0], 0, out[1]] }); }
    for (const [e, f] of [[ring[1], ring[2]], [ring[2], ring[3]], [ring[3], ring[0]]]) for (const [y, h] of [[1.12, .12], [.72, .07], [.35, .07]]) ribbon(b, [[e[0], TOP + y, e[1]], [f[0], TOP + y, f[1]]], h, WOOD);
    for (const u of [-4.9, -1.6, 1.6, 4.9]) for (const w of [2.2, 7.1]) { const p = g(u, w); tube(b, [[p[0], -3, p[1]], [p[0], TOP + 2.95, p[1]]], .1, POST, { sides: 5 }); }
    for (const w of [2.2, 7.1]) { const [e, f] = [g(-5.6, w), g(5.6, w)]; tube(b, [[e[0], TOP + 2.95, e[1]], [f[0], TOP + 2.95, f[1]]], .12, WOOD2, { sides: 4 }); }
    for (let k = 0; k <= 20; k++) { const [e, f] = [g(-5.4 + k * .54, 1.5), g(-5.4 + k * .54, 7.8)], y = TOP + 3.14; ribbon(b, [[e[0], y, e[1]], [f[0], y, f[1]]], .2, WOOD); if (k % 2) b.pushQuad(0, [e[0] - .06, y + .1, e[1]], [e[0] + .06, y + .1, e[1]], [f[0] + .06, y + .1, f[1]], [f[0] - .06, y + .1, f[1]], 0xb39877, [0, 1, 0]); }
    for (const u of [-3.2, 0, 3.2]) { prism(b, [g(u - 1.2, 5.6), g(u + 1.2, 5.6), g(u + 1.2, 6.1), g(u - 1.2, 6.1)], TOP + .4, TOP + .52, WOOD, { bottom: POST }); for (const s of [-.9, .9]) { const p = g(u + s, 5.85); tube(b, [[p[0], TOP, p[1]], [p[0], TOP + .4, p[1]]], .09, 0x8c9092, { sides: 4 }); } }
    prism(b, [g(-.4, 6.95), g(.4, 6.95), g(.4, 7), g(-.4, 7)], TOP + 2.7, TOP + 2.78, 0xf0dfb8, { bucket: GLOW }); }
  // Map boards at both ends.
  for (const [i, s] of [[2, 1], [M - 3, -1]]) { const p = mid[i], x = p[0], z = p[1] + s * 2.4; for (const k of [-.8, .8]) tube(b, [[x + k, -2, z], [x + k, 2.6, z]], .06, POST, { sides: 4 }); prism(b, [[x - .85, z - .04], [x + .85, z - .04], [x + .85, z + .04], [x - .85, z + .04]], 1.3, 2.45, 0x4f7a6c); prism(b, [[x - .72, z - .06], [x + .72, z - .06], [x + .72, z + .06], [x - .72, z + .06]], 1.42, 2.33, 0xd3d0c4); }

  // Reeds: fans of blades with buff plumes, thick on the land side, thinner towards the sand.
  const clear = (x, z) => near([x, z], 1) < 2.5 || hypot(x - LOOK[0], z - LOOK[1]) < 8 || (Math.abs(x - mid[jr][0]) < 8 && z < mid[jr][1] + 2 && z > mid[jr][1] - 10) || (z > a0[1] && z < LOOK[1] && Math.abs(x - (a0[0] + v[0] * (z - a0[1]) / v[1])) < 2.6);
  const GREEN = [0xa3a56c, 0x969c62, 0xb0a876, 0xb8ab80], PLUME = [0xcbb796, 0xbda684, 0xd2c2a4];
  const clump = (k, x, z, h) => {
    const n = 3 + (rand() * 2 | 0), hex = GREEN[rand() * 4 | 0];
    for (let i = 0; i < n; i++) { const a = rand() * 2 * PI, t = a + 1.4, r = .55 * rand(), px = x + cos(a) * r, pz = z + sin(a) * r, y = h * (.7 + rand() * .4), lx = cos(a) * .35 + .22, lz = sin(a) * .35 + .1;
      k.pushTri(0, [px - cos(t) * .24, -.6, pz - sin(t) * .24], [px + lx, y, pz + lz], [px + cos(t) * .24, -.6, pz + sin(t) * .24], hex);
      if (i < 2) { const e = [px + lx * .8, y * .9, pz + lz * .8], c = PLUME[rand() * 3 | 0]; k.pushTri(0, [e[0] - .035, e[1], e[2]], [e[0] + .16, e[1] + .52, e[2] + .06], [e[0] + .1, e[1] + .08, e[2] + .08], c); } }
  };
  // Dense stands with gaps between them, as reeds grow.
  let done = 0; for (let g = 0; g < 400 && done < 640; g++) {
    const p = at(.02 + .96 * rand()), side = rand() < .7 ? -1 : 1, x0 = p[0], z0 = p[1] + side * (4.5 + rand() * (side < 0 ? 9 : 4)), r = 2.2 + rand() * 2.6, tall = 1.5 + rand() * .7;
    for (let k = 0; k < 24; k++) { const a = rand() * 2 * PI, q = Math.sqrt(rand()), x = x0 + cos(a) * r * 1.5 * q, z = z0 + sin(a) * r * q; if (clear(x, z)) continue; clump(done % 11 < 4 ? b : d, x, z, tall * (1.1 - .35 * q)); done++; }
  }
  return { L, coll: [], line: mid.filter((_, i) => i % 12 === 0).map(p => p.map(q => +q.toFixed(1))), look: LOOK };
}
