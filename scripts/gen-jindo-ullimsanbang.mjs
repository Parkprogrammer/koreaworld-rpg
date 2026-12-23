// Ullimsanbang, Jindo: the U-shaped tiled studio, the thatched house behind it
// and the five-sided pond with a round islet of 6 m and one crape myrtle. The
// three houses stand on mapped outlines (15.5 x 10, 15 x 6 and 6.4 x 11 m).
// Bays, joinery, heights and the pond outline (smaller than the real one, to
// fit the hollow of our terrain) are estimated. It is winter: the tree is bare.
import { signText } from './lib/hangul-mesh.mjs';
import { BOTH, HUE, addBox, addPolyFrustum, addQuad, addStrut, addTri, finishModel, jitter, shade, startModel, tiledRoof } from './lib/honam-kit.mjs';

const b = startModel(1857), id = 'jindo-ullimsanbang', G = 3;       // y of the ground at the studio
const wood = 0x6b4b36, dark = 0x3f2d22, plaster = 0xd3c9b3, clay = 0xab9474, paper = 0xd9cda9, stone = 0x958d80, moss = 0x7d7a66;
const mix = (a, c, t) => a + (c - a) * t;
// A turned plan: T(x, y, z) in the model, W(side, dist) a wall frame in the plan.
const plan = (cx, cz, a = 0) => { const c = Math.cos(a), s = Math.sin(a), T = (x, y, z) => [cx + x * c + z * s, y, cz - x * s + z * c]; return { T, W: (side, q) => ({ front: (u, y, d = 0) => T(u, y, q + d), back: (u, y, d = 0) => T(-u, y, -q - d), right: (u, y, d = 0) => T(q + d, y, -u), left: (u, y, d = 0) => T(-q - d, y, u) })[side] }; };
const pane = (f, u0, u1, y0, y1, d, hex) => addQuad(b, f(u0, y0, d), f(u1, y0, d), f(u1, y1, d), f(u0, y1, d), hex);
function beam(f, u0, u1, y0, y1, d, hex = wood) { pane(f, u0, u1, y0, y1, d, hex); addQuad(b, f(u0, y1, d), f(u1, y1, d), f(u1, y1, 0), f(u0, y1, 0), hex); addQuad(b, f(u0, y0, 0), f(u1, y0, 0), f(u1, y0, d), f(u0, y0, d), shade(hex, .75)); }
function post(f, u, y0, y1, d = .09, w = .1) { pane(f, u - w, u + w, y0, y1, d, wood); addQuad(b, f(u - w, y0, 0), f(u - w, y0, d), f(u - w, y1, d), f(u - w, y1, 0), dark); addQuad(b, f(u + w, y0, d), f(u + w, y0, 0), f(u + w, y1, 0), f(u + w, y1, d), dark); }
let fine = 1;                                                       // full lattice on the studio only
function doors(f, u0, u1, y0, y1, leaves, d = .02) {
  beam(f, u0 - .08, u1 + .08, y0 - .1, y0, .11); beam(f, u0 - .08, u1 + .08, y1, y1 + .09, .1);
  const w = (u1 - u0) / leaves; for (let i = 0; i < leaves; i++) { const a = u0 + i * w, c = a + w; pane(f, a, c, y0, y1, d, wood); pane(f, a + .06, c - .06, y0 + .08, y1 - .07, d + .015, paper);
    for (let k = 1; k < 3 + fine; k++) pane(f, a + w * k / (3 + fine) - .013, a + w * k / (3 + fine) + .013, y0 + .08, y1 - .07, d + .028, dark); for (const t of fine ? [.2, .5, .8] : [.33, .66]) { const y = mix(y0, y1, t); pane(f, a + .06, c - .06, y - .013, y + .013, d + .03, dark); } }
}
// spec: d paper doors, s small window, w plaster, k boarded kitchen, o open floor.
function wall(f, half, spec, F, H, deep = 0) {
  const n = spec.length, w = 2 * half / n;
  for (let i = 0; i < n; i++) {
    const u0 = -half + i * w, u1 = u0 + w, m = (u0 + u1) / 2, c = spec[i], fl = F + .42;
    if (c === 'o') { const q = (u, y, d) => f(u, y, d - deep); pane(q, u0, u1, F, H, 0, plaster); doors(q, m - w * .4, m + w * .4, fl + .06, H - .45, 4); addQuad(b, f(u0, fl, 0), f(u1, fl, 0), f(u1, fl, -deep), f(u0, fl, -deep), HUE.woodPale); addQuad(b, f(u0, H - .02, -deep), f(u1, H - .02, -deep), f(u1, H - .02, 0), f(u0, H - .02, 0), dark); beam(f, u0, u1, fl - .16, fl, .05); pane(f, u0, u1, F, fl - .16, -.1, dark); for (const [u, k] of [[u0, 1], [u1, -1]]) if (spec[i - k] !== 'o') { const v = [f(u, F, 0), f(u, F, -deep), f(u, H, -deep), f(u, H, 0)]; addQuad(b, ...(k > 0 ? v : v.reverse()), plaster); } }
    else {
      pane(f, u0, u1, F, H, 0, jitter(b, plaster, .03)); pane(f, u0, u1, F, F + .55, .015, clay); beam(f, u0, u1, F + .55, F + .66, .05);
      if (c === 'd') doors(f, m - .6, m + .6, F + .68, H - .45, 2); if (c === 's') doors(f, m - .36, m + .36, F + 1.1, H - .55, 1);
      if (c === 'w') { beam(f, u0, u1, F + 1.45, F + 1.54, .05); }
      if (c === 'k') { for (let k = 0; k < 6; k++) pane(f, m - .7 + k * .235, m - .7 + (k + 1) * .235 - .02, F + .08, H - .5, .06, jitter(b, 0x7a573c, .14)); for (const y of [F + .5, F + 1.5]) beam(f, m - .72, m + .72, y, y + .09, .09); }
    }
  }
  for (let i = 0; i <= n; i++) { post(f, -half + i * w, F, H); if (spec.includes('o')) { const p = f(-half + i * w, F, .05); addPolyFrustum(b, { cx: p[0], cz: p[2], y0: F - .02, y1: F + .16, r0: .26, r1: .2, sides: 6, hex: stone }); } }
  beam(f, -half, half, H - .28, H, .1);
}
// Terrace of uneven stones: base below the ground, a row of face stones, kerb.
function terrace(P, X, Z, y0, F, z0 = -Z) {
  const c = [P.T(-X, F, Z), P.T(X, F, Z), P.T(X, F, z0), P.T(-X, F, z0)]; addQuad(b, ...c, 0x9d9078);
  for (const [side, q, a, e] of [['front', Z, -X, X], ['back', -z0, -X, X], ['right', X, -Z, -z0], ['left', X, z0, Z]]) { const f = P.W(side, q); pane(f, a, e, y0, F, 0, shade(stone, .62));
    for (let r = 0, y = F; y > y0 + .5 && r < 3; r++, y -= .36) { const n = Math.round((e - a) / 1.15), w = (e - a) / n; for (let i = 0; i < n; i++) pane(f, a + i * w + .02, a + (i + 1) * w - .02, y - .34 + b.rng() * .04, y, .03 + b.rng() * .03, jitter(b, stone, .16)); } }
}
// Thatch: a rounded hip of straw with a braided ridge and straw ropes.
function thatch(P, X, Z, eave, rise) {
  const N = 36, M = 5, pt = (i, k) => { const a = i / N * Math.PI * 2, t = k / M, e = 2 / 5.5, cx = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e, cz = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** e, g = X - Z * .75; return P.T(mix(cx * X, cx * g * .98, t), eave + rise * (1 - (1 - t) ** 1.75) - .12 * (1 - t) ** 6, cz * Z * (1 - t)); };
  for (let k = 0; k < M; k++) for (let i = 0; i < N; i++) { const c = jitter(b, 0x8f7d5e, .1).map(v => v * (.84 + .05 * k)); addQuad(b, pt(i + 1, k), pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), c); }
  for (let i = 0; i < N; i++) { const p = pt(i, 0), q = pt(i + 1, 0), d = v => [v[0], v[1] - .3, v[2]], o = P.T(0, 0, 0), s = v => [mix(v[0], o[0], .13), v[1] - .2, mix(v[2], o[2], .28)]; addQuad(b, d(q), d(p), p, q, 0x6e5a3a); addQuad(b, s(q), s(p), d(p), d(q), 0x54432d); }
  for (let i = 0; i < 18; i++) { const u = mix(-X * .82, X * .82, i / 17), k = Math.abs(u) > X - Z * .75 ? 1 - (Math.abs(u) - X + Z * .75) / (Z * 1.6) : 1, y = t => eave + rise * (1 - (1 - t) ** 1.75) + .05; for (const s of BOTH) { let o = null; for (const t of [0, .3, .65, 1]) { const p = P.T(u, y(t) - (1 - k) * rise * t * .7, s * Z * (1 - t) * (t ? 1 : .99)); if (o && k === 1) { const w = .03, q = [[o[0] - w, o[1], o[2]], [o[0] + w, o[1], o[2]], [p[0] + w, p[1], p[2]], [p[0] - w, p[1], p[2]]]; addQuad(b, ...(s > 0 ? q : q.reverse()), 0x5f4e33); } o = p; } } }
  const g = X - Z * .75; for (let i = 0; i < 9; i++) { const a = P.T(mix(-g, g, i / 9), eave + rise, 0), c = P.T(mix(-g, g, (i + 1) / 9), eave + rise, 0); addStrut(b, a, c, .2, i % 2 ? 0x7f6a45 : 0x947c52); }
}

// ---- Studio: main range of five bays with an open floor, two wings behind.
{
  const F = G + .75, H = F + 2.55, P = plan(0, 0), U = 6.6, z1 = 3.5, z0 = -.3;
  terrace(P, 7.5, 4.9, G - 1, F, -5);
  const Q = plan(0, (z0 + z1) / 2), D = (z1 - z0) / 2;
  wall(Q.W('front', D), U, 'doods', F, H, 1.5); wall(Q.W('right', U), D, 'ws', F, H); wall(Q.W('left', U), D, 'sw', F, H); wall(Q.W('back', D), 2.7, 'dww', F, H);
  tiledRoof(b, { X: 7.75, Z: 3.05, cz: 1.6, eave: H - .02, ridge: H + 2.05, lift: .38, pitch: .74, seg: 2, thick: .12, ridgeH: .4, ridgeW: .3, ends: true, gable: 0x6b5138, rafters: { step: .95, r: .06, hex: wood, tip: 0xa98d6c, flying: false, inset: 1.1 } });
  for (const s of BOTH) { const w = plan(s * 4.95, -2.5); wall(w.W(s > 0 ? 'right' : 'left', 1.65), 2.2, 'dw', F, H - .15); wall(w.W(s > 0 ? 'left' : 'right', 1.65), 2.2, 'wd', F, H - .15); wall(w.W('back', 2.2), 1.65, 's', F, H - .15);
    tiledRoof(b, { X: 2.95, Z: 2.35, gx: 2.95, turn: true, cx: s * 4.95, cz: -2.15, eave: H - .15, ridge: H + 1.45, lift: .2, pitch: .9, seg: 2, thick: .12, ridgeH: .32, ridgeW: .26, ends: false });
    const f = w.W('back', 2.2); addTri(b, f(-1.65, H - .15), f(1.65, H - .15), f(0, H + 1.05), plaster); }
  // Name board over the open floor, stepping stones and stone stairs.
  const f = Q.W('front', D); beam(f, -1.15, 1.15, H - .82, H - .22, .2, 0x3a2c22); signText(b, f, '운림산방', 0, H - .72, .4, { d: .215, hex: 0xd9d2bd, gap: .22 });
  for (let i = 0; i < 3; i++) addBox(b, -1.2, 1.2, G - .6, F - .2 * (i + 1), 4.85 + i * .34, 4.85 + (i + 1) * .34, jitter(b, stone, .06));
  for (const u of [-4.4, 0, 4.4]) addBox(b, u - .8, u + .8, F, F + .24, 3.62, 4.1, jitter(b, stone, .08));
}
fine = 0;
// ---- Thatched living house, a little turned, and a small tiled annex.
{
  const P = plan(.7, -19, -.132), F = G + 1.55, H = F + 2.15, U = 6.3, D = 1.95;
  terrace(P, 7.0, 2.75, G - .3, F); wall(P.W('front', D), U, 'kdods', F, H, 1.3); wall(P.W('back', D), U, 'wsdwk', F, H); wall(P.W('right', U), D, 'ws', F, H); wall(P.W('left', U), D, 'ww', F, H); thatch(P, 7.55, 3.1, H + .12, 1.75);
  const A = plan(-8.4, -11.3, -.04), f0 = G + 1.25, h0 = f0 + 2.3; terrace(A, 2.75, 5, G - .3, f0); wall(A.W('right', 2), 4.1, 'wddk', f0, h0); wall(A.W('left', 2), 4.1, 'wsww', f0, h0); wall(A.W('front', 4.1), 2, 'w', f0, h0); wall(A.W('back', 4.1), 2, 'w', f0, h0);
  tiledRoof(b, { X: 5.3, Z: 3.0, turn: true, cx: -8.4, cz: -11.3, gx: 5.3, eave: h0 - .05, ridge: h0 + 1.75, lift: .25, pitch: 1, seg: 2, thick: .12, ridgeH: .34, ridgeW: .26, ends: false });
  for (const s of ['front', 'back']) { const f = A.W(s, 4.1); addTri(b, f(-2, h0), f(2, h0), f(0, h0 + 1.35), plaster); }
}
// ---- Pond: five sides of piled stones, still water, islet with a crape myrtle.
const pond = [[-12, 13.5], [-9, 36], [2.5, 40], [10.5, 33], [9.5, 12]], lvl = G + 1.0, edge = lvl + .32, IC = [-.8, 25.5];
{
  const C = [0, 26]; pond.forEach((p, i) => { const q = pond[(i + 1) % 5]; addTri(b, [C[0], lvl, C[1]], [p[0], lvl, p[1]], [q[0], lvl, q[1]], 0x39443c); });
  pond.forEach((p, i) => {
    const q = pond[(i + 1) % 5], l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [-t[1], t[0]], m = Math.round(l / 1.4), at = (u, y, d) => [p[0] + t[0] * u + n[0] * d, y, p[1] + t[1] * u + n[1] * d];   // n points out of the pond here
    addQuad(b, at(0, 0, .75), at(l, 0, .75), at(l, edge - .05, .75), at(0, edge - .05, .75), shade(stone, .55));
    for (let k = 0; k < m; k++) { const w = l / m, u = k * w, e = edge + (b.rng() - .5) * .14, c = jitter(b, k % 3 ? stone : moss, .14), a = .05 + b.rng() * .18, o = .7 + b.rng() * .25, g = .04; addQuad(b, at(u + g, e, o), at(u + w - g, e, o), at(u + w - g, e, a), at(u + g, e, a), c); addQuad(b, at(u + w - g, lvl - .1, a), at(u + g, lvl - .1, a), at(u + g, e, a), at(u + w - g, e, a), shade(c, .7)); addQuad(b, at(u + g, e - .5, o), at(u + w - g, e - .5, o), at(u + w - g, e, o), at(u + g, e, o), shade(c, .85)); if (i < 4) for (let r = 0; r < (i === 1 || i === 2 ? 3 : 1); r++) { const h = e - .52 - r * .48; addQuad(b, at(u + g + r % 2 * .2, h - .46, .78), at(u + w - g, h - .46, .78), at(u + w - g, h, .78), at(u + g + r % 2 * .2, h, .78), jitter(b, stone, .16)); } }
  });
  for (const [x, z] of pond) addPolyFrustum(b, { cx: x, cz: z, y0: 0, y1: edge + .1, r0: .95, r1: .85, sides: 7, hex: jitter(b, moss, .1) });
  // Islet: a ring of stones, earth, the tree and a few shrubs.
  const R = 3; for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2, c = (i + 1) / 18 * Math.PI * 2, h = lvl + .47, v = (g, r, y) => [IC[0] + Math.cos(g) * r, y, IC[1] + Math.sin(g) * r], x = jitter(b, stone, .16); addQuad(b, v(c, R, lvl - .2), v(a, R, lvl - .2), v(a, R - .1, h), v(c, R - .1, h), x); addQuad(b, v(c, R - .1, h), v(a, R - .1, h), v(a, R - .6, h + .02), v(c, R - .6, h + .02), shade(x, 1.1)); addTri(b, v(c, R - .55, h - .02), v(a, R - .55, h - .02), [IC[0], lvl + .95, IC[1]], jitter(b, 0x7f7450, .04)); }
  const bark = 0xb39a7c, limb = (p, d, len, r, lev) => { const q = p.map((v, m) => v + d[m] * len), n = 5; const u = Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0], s = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]], l = Math.hypot(...s), e1 = s.map(v => v / l), e2 = [e1[1] * d[2] - e1[2] * d[1], e1[2] * d[0] - e1[0] * d[2], e1[0] * d[1] - e1[1] * d[0]], N = lev > 2 ? 3 : n;
    const ring = (o, rr) => Array.from({ length: N }, (_, i) => { const a = -i / N * Math.PI * 2; return o.map((v, m) => v + (e1[m] * Math.cos(a) + e2[m] * Math.sin(a)) * rr); }), A = ring(p, r), B = ring(q, r * .68), c = jitter(b, bark, .16);
    for (let i = 0; i < N; i++) addQuad(b, A[i], A[(i + 1) % N], B[(i + 1) % N], B[i], c);
    if (lev < 4) for (let k = 0; k < (lev < 1 ? 4 : 2); k++) { const a = k / (lev < 1 ? 4 : 2) * Math.PI * 2 + b.rng() * 1.6, t = .5 + b.rng() * .28, w = d.map((v, m) => v * (1 - t * .45) + (e1[m] * Math.cos(a) + e2[m] * Math.sin(a)) * t); w[1] += .1; const z = Math.hypot(...w); limb(q, w.map(v => v / z), len * (.8 + b.rng() * .14), r * .66, lev + 1); } };
  limb([IC[0], lvl + .7, IC[1]], [.08, .995, .05], 1.25, .19, 0);
  for (let i = 0; i < 7; i++) { const a = i * .9, r = 1.5 + b.rng() * .8, x = IC[0] + Math.cos(a) * r, z = IC[1] + Math.sin(a) * r, s = .3 + b.rng() * .2; for (const [y0, y1, r0, r1] of [[0, .3, .85, 1], [.3, .62, 1, .78], [.62, .8, .78, .1]]) addPolyFrustum(b, { cx: x, cz: z, y0: lvl + .5 + y0 * s * 2, y1: lvl + .5 + y1 * s * 2, r0: s * r0 * 1.2, r1: s * r1 * 1.2, sides: 7, hex: 0x566040, capTop: false }); }
  // Withered lily pads.
  for (let i = 0; i < 26; i++) { const a = b.rng() * 6.28, r = 3.6 + b.rng() * 4.4, x = IC[0] + Math.cos(a) * r * .95, z = IC[1] + Math.sin(a) * r * 1.2, s = .16 + b.rng() * .16; if (x < 8.4 && x > -9.4 && z < 35) addPolyFrustum(b, { cx: x, cz: z, y0: lvl - .01, y1: lvl + .02, r0: s, r1: s, sides: 6, hex: jitter(b, 0x6a6340, .2) }); }
}
// Stepping stones from the pond to the studio, and the name stone by the path.
for (let i = 0; i < 6; i++) { const x = Math.sin(i * 1.7) * .35, z = 6.4 + i * .95; addPolyFrustum(b, { cx: x, cz: z, y0: G - .5, y1: G + .42 + i * .035, r0: .5, r1: .42, sides: 7, hex: jitter(b, stone, .1) }); }
addPolyFrustum(b, { cx: 13.4, cz: 11, y0: G - .4, y1: G + 3.0, r0: .7, r1: .5, sides: 7, hex: 0x8a8376 });
{ const f = (u, y, d) => [13.4 + u, y, 11.55 + d]; for (const [i, c] of [...'운림산방'].entries()) signText(b, f, c, 0, G + 2.35 - i * .42, .34, { d: .1 - i * -.02, hex: 0x37342f }); }
await finishModel(b, id, { quantum: .002, fine: 1, slack: .012 });
