// Samgwangsa temple on Baegyangsan: the main hall on its terrace and the stone pagoda before it.
// Published: octagonal pagoda of nine storeys, 1997, base 14.55 m wide, 30 m high, with 53 Buddhas. Hall outline
// and angle from the OSM footprint (ODbL); the pagoda stands on the 14 by 16 m outline north-east of the hall.
// Estimated: the hall's bays, heights, colours, terrace and stairs, and which outline is the pagoda's.
import { createLeveled, addBox, addPolyFrustum, lathe, ribbon, slab, surface } from '../leveled-kit.mjs';
import { faces, fin, rect, turn, tone, GLOW } from './kit.mjs';

export const RY = 1.778, PAG = [33.2, 30.3], FLOOR = 3, PG = -4.6;
const GR = 0xb9b5aa, GR2 = 0xa7a398, RED = 0x7c4334, GRN = 0x4f7268, TILE = 0x41474e, WOOD = 0x6b4a38, PL = 0xd0c8b4;

/** Curved hip-and-gable roof. ex, ez = half size at the eaves, gx = gable plane, y = eave, rise to the ridge. */
function giwa({ b, d }, { ex, ez, gx, y, rise, lift = 1.1 }) {
  const vg = .46, Y = (v, k) => y + rise * (.62 * v + .38 * v * v) + lift * k ** 3 * (1 - v) ** 2;
  const half = v => v < vg ? ex + (gx - ex) * v / vg : gx;
  for (const s of [-1, 1]) {
    surface(b, (u, v) => { const t = u * 2 - 1; return [t * half(v), Y(v, Math.abs(t)), s * ez * (1 - v)]; }, 6, 4, TILE);
    // Side slope up to the foot of the gable.
    surface(b, (u, v) => { const t = u * 2 - 1, w = v * vg; return [s * half(w), Y(w, Math.abs(t)), t * ez * (1 - w)]; }, 6, 2, tone(TILE, 1.04));
    const zg = ez * (1 - vg), a = Y(vg, 1), top = Y(1, 0);
    b.pushTri(0, [s * (gx - .7), a, -zg], [s * (gx - .7), a, zg], [s * (gx - .7), top, 0], 0x9b5a45, [s, 0, 0]);
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const v = vg + (1 - vg) * i / 4, w = vg + (1 - vg) * (i + 1) / 4, p = [s * (gx + .04), Y(v, 1), k * ez * (1 - v)], q = [s * (gx + .04), Y(w, 1), k * ez * (1 - w)]; b.pushQuad(0, p, q, [q[0], q[1] - .55, q[2]], [p[0], p[1] - .55, p[2]], WOOD, [s, 0, 0]); ribbon(b, [[p[0] - s * .3, p[1] + .18, p[2]], [q[0] - s * .3, q[1] + .18, q[2]]], .42, tone(TILE, .8)); b.pushQuad(0, [p[0], p[1] + .38, p[2]], [q[0], q[1] + .38, q[2]], [q[0] - s * .6, q[1] + .38, q[2]], [p[0] - s * .6, p[1] + .38, p[2]], tone(TILE, 1.15), [0, 1, 0]); }
    for (const r of [.55]) for (let i = 0; i < 10; i++) { const [m, n] = [i, i + 1].map(j => j / 10 * Math.PI * 2); d.pushTri(0, [s * (gx - .66), a + rise * .2, 0], [s * (gx - .66), a + rise * .2 + Math.sin(m) * r, Math.cos(m) * r], [s * (gx - .66), a + rise * .2 + Math.sin(n) * r, Math.cos(n) * r], 0xc9b98a, [s, 0, 0]); }
    // Hip ridges down to the corners.
    for (const k of [-1, 1]) for (let i = 0; i < 4; i++) { const f = v => [s * half(v), Y(v, 1) + .3, k * ez * (1 - v)], p = f(vg * i / 4), q = f(vg * (i + 1) / 4); for (const o of [-.17, .17]) b.pushQuad(0, [p[0], p[1] - .32, p[2] + o * k], [q[0], q[1] - .32, q[2] + o * k], [q[0], q[1] + .1, q[2] + o * k], [p[0], p[1] + .1, p[2] + o * k], tone(TILE, .82), [0, 0, o]); b.pushQuad(0, [p[0], p[1] + .1, p[2] - .17], [q[0], q[1] + .1, q[2] - .17], [q[0], q[1] + .1, q[2] + .17], [p[0], p[1] + .1, p[2] + .17], tone(TILE, 1.2), [0, 1, 0]); }
    // Rolls of convex tiles, close version.
    for (let i = -Math.floor(ex / .8); i <= ex / .8; i++) { const x = i * .8, vm = Math.abs(x) <= gx ? 1 : (ex - Math.abs(x)) / (ex - gx) * vg; if (vm < .05) continue; const n = vm > .5 ? 2 : 1, P = v => [x, Y(v, Math.abs(x) / half(v)) + .1, s * ez * (1 - v)]; for (let j = 0; j < n; j++) { const p = P(vm * j / n), q = P(vm * (j + 1) / n); d.pushQuad(0, [x - .1, p[1], p[2]], [x + .1, p[1], p[2]], [x + .1, q[1], q[2]], [x - .1, q[1], q[2]], tone(TILE, 1.28), [0, 1, s * .7]); } }
    for (let i = -Math.floor(ez / .8); i <= ez / .8; i++) { const z = i * .8, vm = Math.min(vg, 1 - Math.abs(z) / ez); if (vm < .05) continue; const P = v => [s * half(v), Y(v, Math.abs(z) / (ez * (1 - v))) + .1, z], p = P(0), q = P(vm); d.pushQuad(0, [p[0], p[1], z - .1], [p[0], p[1], z + .1], [q[0], q[1], z + .1], [q[0], q[1], z - .1], tone(TILE, 1.28), [s * .7, 1, 0]); }
  }
  // Main ridge with raised ends.
  const RH = t => Y(1, 0) + .55 * Math.abs(t) ** 3; for (let i = 0; i < 4; i++) { const [m, n] = [i, i + 1].map(j => j / 2 - 1), x0 = m * gx, x1 = n * gx; for (const z of [-.24, .24]) { b.pushQuad(0, [x0, RH(m) - .25, z], [x1, RH(n) - .25, z], [x1, RH(n) + .75, z], [x0, RH(m) + .75, z], tone(TILE, .85), [0, 0, z]); b.pushQuad(0, [x0, RH(m) + .5, z * 1.08], [x1, RH(n) + .5, z * 1.08], [x1, RH(n) + .6, z * 1.08], [x0, RH(m) + .6, z * 1.08], 0xb9b6ab, [0, 0, z]); } b.pushQuad(0, [x0, RH(m) + .75, -.24], [x1, RH(n) + .75, -.24], [x1, RH(n) + .75, .24], [x0, RH(m) + .75, .24], tone(TILE, 1.2), [0, 1, 0]); }
  for (const s of [-1, 1]) { addBox(b, s * gx - .3, s * gx + .3, Y(1, 0), Y(1, 0) + 1.75, -.3, .3, tone(TILE, .9)); addBox(b, s * (gx - .5) - .3, s * (gx - .5) + .3, Y(1, 0) + .8, Y(1, 0) + 1.95, -.2, .2, tone(TILE, .9)); }
  // Eaves: tile edge, painted rafters and a dark soffit rising to the wall.
  const E = (t, w) => w ? [ex * t, Y(0, Math.abs(t)), ez] : [ex, Y(0, Math.abs(t)), ez * t];
  for (const w of [1, 0]) for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const [p, q] = [i, i + 1].map(j => E(j / 4 - 1, w)); const S = ([x, yy, z], o, dy) => w ? [x * (1 - o / ex), yy + dy, s * (z - o)] : [s * (x - o), yy + dy, z * (1 - o / ez)], n = w ? [0, 0, s] : [s, 0, 0];
    b.pushQuad(0, S(p, 0, -.2), S(q, 0, -.2), S(q, 0, .02), S(p, 0, .02), 0x59606a, n); b.pushQuad(0, S(p, .16, -.42), S(q, .16, -.42), S(q, .16, -.2), S(p, .16, -.2), 0x8a5a45, n); b.pushQuad(0, S(p, .16, -.42), S(q, .16, -.42), S(q, 3, -.05 + (y - q[1])), S(p, 3, -.05 + (y - p[1])), 0x5d6f63, [0, -1, 0]);
    for (let j = 0; j < 3; j++) { const r = E((i + (j + .5) / 3) / 4 - 1, w), a = S(r, .2, -.45), c = S(r, 2.6, -.12 + (y - r[1])), v = w ? [.09, 0, 0] : [0, 0, .09]; d.pushQuad(0, a.map((g, k) => g - v[k]), a.map((g, k) => g + v[k]), c.map((g, k) => g + v[k]), c.map((g, k) => g - v[k]), 0x4d8370, [0, -1, 0]); } }
}

function pagoda({ b, d }, [cx, cz], g) {
  const A = i => Math.PI / 8 + i * Math.PI / 4, P = (r, i, y) => [cx + Math.cos(A(i)) * r, y, cz + Math.sin(A(i)) * r], K = 1 / Math.cos(Math.PI / 8);
  const drum = (r0, r1, y0, y1, hex) => addPolyFrustum(b, { cx, cz, y0, y1, r0: r0 * K, r1: r1 * K, sides: 8, hex, phase: Math.PI / 8, rot: Math.PI / 8 });
  const ring8 = (r0, y0, r1, y1, hex, to = b) => { for (let i = 0; i < 8; i++) to.pushQuad(0, P(r0 * K, i, y0), P(r0 * K, i + 1, y0), P(r1 * K, i + 1, y1), P(r1 * K, i, y1), hex); };
  const flat = (r0, r1, y, hex) => ring8(r0, y, r1, y + .001, hex);
  // Two broad steps, the lower one 14.55 m across, with a stone rail; relief panels on the upper drum.
  ring8(7.27, g - 5, 7.27, g + 1.1, GR2); flat(7.27, 4.9, g + 1.1, GR); ring8(5.4, g + 1.1, 5.4, g + 1.45, GR2); flat(5.4, 4.7, g + 1.45, GR); ring8(4.75, g + 1.45, 4.75, g + 3.5, GR); ring8(4.75, g + 3.5, 5.3, g + 3.75, GR2); ring8(5.3, g + 3.75, 5.3, g + 4.05, GR); flat(5.3, 3.2, g + 4.05, GR);
  for (let i = 0; i < 8; i++) {
    const p = P(7.05 * K, i, 0), q = P(7.05 * K, i + 1, 0), at = t => [p[0] + (q[0] - p[0]) * t, 0, p[2] + (q[2] - p[2]) * t], gap = i % 2 === 0;
    addBox(b, p[0] - .17, p[0] + .17, g + 1.1, g + 2.35, p[2] - .17, p[2] + .17, GR); for (const [s, e] of gap ? [[0, .3], [.7, 1]] : [[0, 1]]) { ribbon(b, [[...at(s)], [...at(e)]].map(v => [v[0], g + 2.02, v[2]]), .2, GR2); ribbon(b, [[...at(s)], [...at(e)]].map(v => [v[0], g + 1.5, v[2]]), .12, GR2); for (let t = s + .1; t < e; t += .25) { const v = at(t); addPolyFrustum(d, { cx: v[0], cz: v[2], y0: g + 1.1, y1: g + 1.95, r0: .1, r1: .1, sides: 4, hex: GR2 }); } }
  }
  const face = (i, r) => { const a = P(r * K, i, 0), c = P(r * K, i + 1, 0), l = Math.hypot(c[0] - a[0], c[2] - a[2]), u = [(c[0] - a[0]) / l, (c[2] - a[2]) / l], n = [Math.cos(A(i) + Math.PI / 8), Math.sin(A(i) + Math.PI / 8)], m = [(a[0] + c[0]) / 2, (a[2] + c[2]) / 2]; return { l, n, q: (to, s0, s1, y0, y1, o, hex) => { const f = (s, y) => [m[0] + u[0] * s + n[0] * o, y, m[1] + u[1] * s + n[1] * o]; to.pushQuad(0, f(s0, y0), f(s1, y0), f(s1, y1), f(s0, y1), hex, [n[0], 0, n[1]]); }, t: (to, pts, o, hex) => { const f = ([s, y]) => [m[0] + u[0] * s + n[0] * o, y, m[1] + u[1] * s + n[1] * o]; for (let k = 1; k + 1 < pts.length; k++) to.pushTri(0, f(pts[0]), f(pts[k]), f(pts[k + 1]), hex, [n[0], 0, n[1]]); } }; };
  // Seated figure in relief: halo, seat, body, head.
  const buddha = (f, y, h, o, far) => { const w = h * .36, arch = [[-w, y], [w, y], [w, y + h * .62], [0, y + h], [-w, y + h * .62]]; f.t(b, arch, o, 0x8b877c); f.t(far ? d : b, [[-w * .8, y + h * .06], [w * .8, y + h * .06], [w * .72, y + h * .24], [w * .36, y + h * .58], [-w * .36, y + h * .58], [-w * .72, y + h * .24]], o + .05, 0xcac6ba); f.t(d, [[-w * .24, y + h * .6], [w * .24, y + h * .6], [w * .2, y + h * .8], [0, y + h * .88], [-w * .2, y + h * .8]], o + .07, 0xd0ccc0); f.q(d, -w * .3, w * .3, y + h * .3, y + h * .36, o + .07, 0xaaa69b); };
  for (let i = 0; i < 8; i++) { const f = face(i, 4.75); for (const s of [-1, 0, 1]) f.q(b, s * 1.28 - .56, s * 1.28 + .56, g + 1.75, g + 3.2, .02, 0x9b978c); for (const s of [-1, 0, 1]) buddha({ t: (to, pts, o, h) => f.t(to, pts.map(([x, y]) => [x + s * 1.28, y]), o, h), q: (to, a, c, ...r) => f.q(d, a + s * 1.28, c + s * 1.28, ...r) }, g + 1.8, 1.32, .04); }
  let y = g + 4.05, r = 3.35; const H = [3.3, 2.45, 2.25, 2.1, 1.95, 1.8, 1.65, 1.5, 1.4];
  for (let k = 0; k < 9; k++) {
    const h = H[k], body = h * .62, e = r + 1.08 - k * .035, t = y + body, up = .34 - k * .015;
    ring8(r, y, r, t, GR); ring8(r + .16, y, r + .16, y + .16, GR2, d); ring8(r + .16, y + .16, r, y + .161, GR, d);
    for (let i = 0; i < 8; i++) { const f = face(i, r); if (k < 4) for (const s of [-1, 1]) f.q(d, s * f.l / 2 - s * .3, s * f.l / 2, y + .16, t, .03, 0xc4c0b5); if (k < 6) buddha(f, y + .24, body - .4, .025, k > 2); else f.q(b, -f.l * .22, f.l * .22, y + .34, t - .2, .02, 0x96928a); }
    // Bracket steps under the eave, then the roof stone with lifted corners.
    ring8(r + .02, t, r + .5, t + .2, GR2);
    for (let i = 0; i < 8; i++) { const c0 = P(e * K, i, t + .2 + up), c1 = P(e * K, i + 1, t + .2 + up), m = [(c0[0] + c1[0]) / 2, t + .2, (c0[2] + c1[2]) / 2], a0 = P((r + .5) * K, i, t + .2), a1 = P((r + .5) * K, i + 1, t + .2), nx = k < 8 ? r - .22 : .8, z0 = P(nx * K, i, y + h), z1 = P(nx * K, i + 1, y + h), q = .24, hi = p => [p[0], p[1] + q, p[2]], zm = [(z0[0] + z1[0]) / 2, y + h, (z0[2] + z1[2]) / 2];
      b.pushQuad(0, a0, [(a0[0] + a1[0]) / 2, t + .2, (a0[2] + a1[2]) / 2], m, c0, GR2, [0, -1, 0]); b.pushQuad(0, [(a0[0] + a1[0]) / 2, t + .2, (a0[2] + a1[2]) / 2], a1, c1, m, GR2, [0, -1, 0]);
      const n = [m[0] - cx, 0, m[2] - cz]; b.pushQuad(0, c0, m, hi(m), hi(c0), 0xc4c0b5, n); b.pushQuad(0, m, c1, hi(c1), hi(m), 0xc4c0b5, n); b.pushQuad(0, hi(c0), hi(m), zm, z0, GR2); b.pushQuad(0, hi(m), hi(c1), z1, zm, GR2);
      const lp = hi(c0), li = z0; if (k < 6) ribbon(d, [[lp[0], lp[1] + .06, lp[2]], [li[0], li[1] + .06, li[2]]], .16, GR); if (k < 6) addPolyFrustum(d, { cx: c0[0] + (cx - c0[0]) * .03, cz: c0[2] + (cz - c0[2]) * .03, y0: c0[1] - .42, y1: c0[1] - .1, r0: .1, r1: .05, sides: 3, hex: 0x8a7b52, capTop: false }); }
    y += h; r -= .27;
  }
  // Finial: bowl, nine rings, canopy and jewel.
  const T = g + 30; lathe(b, cx, cz, [[.95, y - .02], [1.0, y + .35], [.6, y + .5], [.8, y + .8], [.5, y + 1.05], [.14, y + 1.1], [.12, T - .5], [.26, T - .32], [.2, T - .1], [0, T]], GR, { sides: 8 });
  for (let i = 0; i < 5; i++) { const q = y + 1.4 + i * .5; if (q < T - .6) lathe(b, cx, cz, [[.14, q - .06], [.46 - i * .04, q], [.14, q + .06]], 0xb5a878, { sides: 8 }); }
}

export function build() {
  const L = createLeveled({ flat: true, seed: 63, emissive: [1, .78, .46], matte: { rough: .82, metal: 0 } }), { b, d } = L, F = FLOOR;
  // Terrace of cut stone with a rail and a broad stair down the slope.
  const X = 15.9, Z = 10.7, Q = faces(-X, X, -Z, Z); slab(b, rect(-X, X, -Z, Z), F, 0xa9a599);
  for (const k in Q) { const e = Q[k]; e.quad(b, 0, e.len, -9.5, F - .3, 0, GR2); fin(b, e, 0, e.len, F - .3, F + .02, 0, .14, GR); if (k !== 'k') for (let y = -7.5, n = 0; y < F - .5; y += .9, n++) { e.quad(b, 0, e.len, y, y + .06, .012, 0x86827a); if (k === 'f') for (let s = n % 2 ? .4 : 1.1; s < e.len; s += 3.6) e.quad(d, s, s + .05, y, y + .9, .012, 0x86827a); } }
  const post = (x, z, y) => { addPolyFrustum(b, { cx: x, cz: z, y0: y - .3, y1: y + 1.05, r0: .2, r1: .2, sides: 4, hex: GR }); addPolyFrustum(d, { cx: x, cz: z, y0: y + 1.05, y1: y + 1.25, r0: .27, r1: .16, sides: 4, hex: GR }); };
  const run = (p, q, n) => { for (let i = 0; i <= n; i++) post(p[0] + (q[0] - p[0]) * i / n, p[2] + (q[2] - p[2]) * i / n, p[1] + (q[1] - p[1]) * i / n); for (const [h, w] of [[.82, .2], [.36, .14]]) ribbon(b, [[p[0], p[1] + h, p[2]], [q[0], q[1] + h, q[2]]], w, GR); };
  run([-X + .3, F, Z - .3], [-4.6, F, Z - .3], 3); run([4.6, F, Z - .3], [X - .3, F, Z - .3], 3); run([X - .3, F, Z - .3], [X - .3, F, -2], 3); run([-X + .3, F, Z - .3], [-X + .3, F, -2], 3);
  const N = 38, rise = .26, tread = .41; for (let i = 0; i < N; i++) { const y = F - i * rise, z = Z + i * tread; b.pushQuad(0, [-4.3, y - rise, z], [4.3, y - rise, z], [4.3, y, z], [-4.3, y, z], tone(GR2, .92), [0, 0, 1]); b.pushQuad(0, [-4.3, y - rise, z], [4.3, y - rise, z], [4.3, y - rise, z + tread], [-4.3, y - rise, z + tread], GR, [0, 1, 0]); }
  { const y1 = F - N * rise, z1 = Z + N * tread; for (const s of [-1, 1]) { for (const o of [4.3, 4.75]) b.pushQuad(0, [s * o, F + .05, Z], [s * o, y1 + .05, z1], [s * o, y1 - 2, z1], [s * o, -9.5, Z], GR2, [o > 4.5 ? s : -s, 0, 0]); b.pushQuad(0, [s * 4.3, F + .05, Z], [s * 4.75, F + .05, Z], [s * 4.75, y1 + .05, z1], [s * 4.3, y1 + .05, z1], GR, [0, 1, .6]); b.pushQuad(0, [s * 4.3, y1 - 2, z1], [s * 4.75, y1 - 2, z1], [s * 4.75, y1 + .05, z1], [s * 4.3, y1 + .05, z1], GR2, [0, 0, 1]); run([s * 4.52, F + .05, Z], [s * 4.52, y1 + .05, z1], 5); } }
  // Hall podium.
  const f0 = F + 1.15, hx = 11.7, hz = 6.9; addBox(b, -hx - 1.6, hx + 1.6, F - .2, f0, -hz - 1.5, hz + 1.5, GR); addBox(b, -hx - 1.7, hx + 1.7, f0 - .22, f0 + .001, -hz - 1.6, hz + 1.6, GR, 0, { bottom: true });
  for (const x of [-7.8, 0, 7.8]) for (let i = 0; i < 4; i++) addBox(x ? d : b, x - 1.6, x + 1.6, F - .1, F + .92 - i * .23, hz + 1.5, hz + 1.8 + i * .3, GR2);
  // Seven bays by four, round columns, lattice doors, painted beams.
  const bx = [-hx, -8.1, -4.9, -1.75, 1.75, 4.9, 8.1, hx], bz = [-hz, -3.4, 0, 3.4, hz], ct = f0 + 4.9;
  for (const [i, x] of bx.entries()) for (const [j, z] of bz.entries()) if (!i || i === 7 || !j || j === 4) { addPolyFrustum(b, { cx: x, cz: z, y0: f0, y1: ct + .6, r0: .29, r1: .25, sides: 6, hex: RED, capTop: false }); addPolyFrustum(d, { cx: x, cz: z, y0: f0 - .02, y1: f0 + .16, r0: .44, r1: .36, sides: 8, hex: GR }); }
  const W = faces(-hx, hx, -hz, hz), bay = (e, s0, s1, k) => {
    const front = k === 'f', w = s1 - s0 - .5, a = s0 + .25; e.quad(b, s0, s1, f0, f0 + .4, 0, front ? RED : 0xb0aa99); fin(b, e, s0, s1, ct, ct + .6, 0, .16, 0x4a7568); e.quad(b, s0, s1, ct + .6, ct + .85, .1, 0xa1543f); e.quad(b, s0, s1, ct - .12, ct, .03, RED);
    if (front || k === 'side') { const n = front ? (w > 3 ? 4 : 3) : 2; e.quad(b, s0, s1, f0 + .4, ct - .1, -.05, front ? 0xa89873 : PL); for (let i = 0; i < n; i++) { const p = a + (front ? 0 : w * .2) + (front ? w : w * .6) * i / n, q = a + (front ? 0 : w * .2) + (front ? w : w * .6) * (i + 1) / n; e.quad(b, p + .05, q - .05, f0 + .4, f0 + 1.3, .0, GRN); for (const [u0, u1, v0, v1] of [[p, p + .12, f0 + .4, ct - .12], [q - .12, q, f0 + .4, ct - .12]]) e.quad(b, u0, u1, v0, v1, .01, RED); e.quad(b, p + .14, q - .14, f0 + 1.42, ct - .9, -.02, (i + Math.round(s0)) % 3 ? 0xa89a78 : 0xb5a783, front && Math.floor(s0 / 3) % 3 !== 1 ? GLOW : 0);
        for (const [m, n2] of [[1, 3], [2, 3]]) e.quad(d, p + (q - p) * m / n2 - .03, p + (q - p) * m / n2 + .03, f0 + 1.42, ct - .9, .0, 0x5b7a5e); for (let y = f0 + 1.8; y < ct - .95; y += .7) e.quad(d, p + .14, q - .14, y - .03, y + .03, .0, 0x5b7a5e); e.quad(b, p + .1, q - .1, ct - .9, ct - .78, .01, RED); } }
    else { e.quad(b, s0, s1, f0 + .4, ct - .1, -.02, PL); fin(b, e, s0, s1, f0 + 2.2, f0 + 2.42, 0, .08, RED); }
    // Bracket clusters above the beam.
    const m = Math.round((s1 - s0) / 1.4); for (let i = 0; i < m; i++) { const c = s0 + (s1 - s0) * (i + .5) / m; for (const [y, o, h, x] of [[ct + .85, .45, .4, .36], [ct + 1.25, .95, .4, .52]]) { e.quad(b, c - h, c + h, y, y + .34, o, i % 2 ? 0x55897a : 0x8f4a3a); if (k !== 'k') e.quad(d, c - h, c + h, y + .3, y + .4, o + .01, 0xc9b173); if (k !== 'k') d.pushQuad(0, e.p(c - h, y, o), e.p(c + h, y, o), e.p(c + h * .5, y, 0), e.p(c - h * .5, y, 0), 0x45695f, [0, -1, 0]); } }
    e.quad(b, s0, s1, ct + .85, ct + 1.9, .02, 0xb9a37a);
  };
  for (let i = 0; i < 7; i++) { bay(W.f, bx[i] + hx, bx[i + 1] + hx, 'f'); bay(W.k, bx[i] + hx, bx[i + 1] + hx, 'k'); } for (let i = 0; i < 4; i++) for (const k of ['l', 'r']) bay(W[k], bz[i] + hz, bz[i + 1] + hz, 'side');
  // Name board without lettering.
  { const e = W.f, y = ct + .7; b.pushQuad(0, e.p(hx - 1.5, y, 1.15), e.p(hx + 1.5, y, 1.15), e.p(hx + 1.5, y + 1.15, 1.55), e.p(hx - 1.5, y + 1.15, 1.55), 0xb08d4a, [0, -.3, 1]); b.pushQuad(0, e.p(hx - 1.3, y + .14, 1.22), e.p(hx + 1.3, y + .14, 1.22), e.p(hx + 1.3, y + 1.01, 1.53), e.p(hx - 1.3, y + 1.01, 1.53), 0x24272a, [0, -.3, 1]); }
  giwa(L, { ex: hx + 3, ez: hz + 3, gx: hx - .9, y: ct + 2.05, rise: 6 });
  // Stone lanterns at the stair head, then the pagoda.
  for (const s of [-1, 1]) { const x = s * 6.6, z = Z - 1.6; lathe(b, x, z, [[.55, F], [.5, F + .3], [.18, F + .4], [.18, F + 1.5], [.5, F + 1.7], [.32, F + 1.72], [.32, F + 2.3], [.75, F + 2.35], [.12, F + 2.8], [0, F + 3]], GR, { sides: 5 }); }
  pagoda(L, PAG, PG);
  return turn(L, RY);
}
