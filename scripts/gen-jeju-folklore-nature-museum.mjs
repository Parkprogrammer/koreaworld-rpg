// Jeju Folklore and Natural History Museum, Ildo-dong. The Encyclopedia of
// Korean Culture describes a building of 5,629 square metres laid out as a
// closed square round a court, walls of porous basalt and roofs that take the
// slope of Jeju thatch and the soft ridge of Hallasan, with coast rock, lava
// bombs and mill stones shown outside. The plan follows the outline in
// public/korea/m_-3_28.bin at 33.5065 N, 126.5316 E. Wing heights, roof
// covering, bays and the porch are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addTri, bar, finishModel, handrail, jitter, panel, paving, shade, startModel, steps, stoneBase, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';
import { addBlob } from './lib/heritage-park-kit.mjs';

const b = startModel(1984, [.62, .47, .27]), id = 'jeju-folklore-nature-museum', G = 4;
const rock = 0x5c5956, rockD = 0x464546, rockL = 0x74706b, conc = 0xa39d91, thatch = 0x6b645a, rib = 0x544e47, glass = 0x45565c, frame = 0x4b4640, wood = 0x6b5038;
const mix = (a, c, t) => a + (c - a) * t;

// Thatch-like roof: round-shouldered hip, steep at the eaves and nearly flat at the crown.
function roof(x0, x1, z0, z1, eave, rise, { over = 1.7, seam = 6.9 } = {}) {
  const X = (x1 - x0) / 2 + over, Z = (z1 - z0) / 2 + over, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, m = Math.min(X, Z), K = 4, cr = 2.6;
  const nx = Math.max(3, Math.round(2 * X / seam)), nz = Math.max(3, Math.round(2 * Z / seam));
  // rounded outline, walked corner to corner; each point slides to the ridge line
  const line = []; for (const [u, v, n, dx, dz] of [[-1, 1, nx, 1, 0], [1, 1, nz, 0, -1], [1, -1, nx, -1, 0], [-1, -1, nz, 0, 1]]) for (let i = 0; i < n; i++) {
    const t = i / n, px = u * X + dx * t * 2 * X, pz = v * Z + dz * t * 2 * Z, ax = X - Math.abs(px), az = Z - Math.abs(pz), k = Math.max(0, cr - Math.max(ax, az)) * .3; line.push([px - Math.sign(px) * k * (ax < az ? 1 : .6), pz - Math.sign(pz) * k * (az <= ax ? 1 : .6)]);
  }
  const at = ([px, pz], t, up = 0) => { const s = 1 - t, kx = X > Z ? Math.sign(px) * Math.max(0, Math.min(Math.abs(px), X - m)) : 0, kz = Z > X ? Math.sign(pz) * Math.max(0, Math.min(Math.abs(pz), Z - m)) : 0; return [cx + mix(kx, px, s), eave + rise * Math.sin(t * Math.PI / 2) ** .92 + up, cz + mix(kz, pz, s)]; };
  const n = line.length;
  for (let i = 0; i < n; i++) {
    const p = line[i], q = line[(i + 1) % n], tone = .95 + b.rng() * .1;
    for (let k = 0; k < K; k++) { const t0 = (k / K) ** 1.15, t1 = ((k + 1) / K) ** 1.15; addQuad(b, at(p, t0), at(q, t0), at(q, t1), at(p, t1), shade(thatch, tone + k * .015)); if (k < 3) { const w = .06, d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d), o = (t, s, y) => { const v = at(p, t, y); return [v[0] + d[0] / l * s, v[1], v[2] + d[1] / l * s]; }; addQuad(b, o(t0, -w, .1), o(t0, w, .1), o(t1, w, .1), o(t1, -w, .1), rib); } }
    const lo = v => [v[0], v[1] - .62, v[2]], P = at(p, 0), Q = at(q, 0);
    addQuad(b, lo(P), lo(Q), Q, P, shade(rib, 1.12)); const I = at(p, .3), J = at(q, .3), s = v => [v[0], eave - .62, v[2]];
    addQuad(b, s(I), s(J), lo(Q), lo(P), shade(wood, .9));
  }
  // capping along the ridge
  const L = X > Z ? [[cx - X + m, cz], [cx + X - m, cz]] : [[cx, cz - Z + m], [cx, cz + Z - m]], y = eave + rise;
  addBox(b, L[0][0] - .5, L[1][0] + .5, y - .25, y + .2, L[0][1] - .5, L[1][1] + .5, rib);
}
// Uneven basalt masonry between concrete posts, with a clerestory under the eave.
function wall(f, u0, u1, top, { bay = 6.8, y0 = 0, windows = true, fine = true, stone = true } = {}) {
  const n = Math.max(1, Math.round((u1 - u0) / bay)), w = (u1 - u0) / n, sill = top - 1.55;
  panel(b, f, u0, u1, y0, top, 0, stone ? 0x4d4b4a : rock);
  for (let i = 0; i < n; i++) {
    const a = u0 + i * w + .24, c = u0 + (i + 1) * w - .24, rows = Math.max(3, Math.round((sill - G + .6) / (fine ? .68 : 1))), h = (sill - G + .6) / rows;
    if (stone) for (let j = 0; j < rows; j++) for (let u = a; u < c - .1;) { let e = u + (fine ? 1.5 : 6) * (.6 + b.rng() * .8); if (c - e < .55) e = c; panel(b, f, u + .02, e - .02, G - .6 + j * h + .02, G - .6 + (j + 1) * h - .02, .03, jitter(b, b.rng() < .22 ? rockL : rock, .17)); u = e; }
    if (windows) { panel(b, f, a, c, sill, top - .2, .02, frame); for (let k = 0; k < 3; k++) panel(b, f, a + k * (c - a) / 3 + .05, a + (k + 1) * (c - a) / 3 - .05, sill + .1, top - .28, .04, jitter(b, glass, .15), b.rng() < .4 ? GLOW : 0); bar(b, f, a, c, sill - .16, sill, .02, .2, conc); }
    bar(b, f, u0 + i * w - .24, u0 + i * w + .24, y0, top, 0, .26, conc);
  }
  bar(b, f, u1 - .24, u1 + .02, y0, top, 0, .26, conc);
}
const side = (x0, x1, z0, z1, top, opt = {}) => {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, X = (x1 - x0) / 2, Z = (z1 - z0) / 2;
  for (const [k, d, l] of [['front', Z, X], ['back', Z, X], ['left', X, Z], ['right', X, Z]]) if (opt[k] !== false) wall(wallFrame(k, d, cx, cz), -l, l, top, { fine: k === 'front', ...opt[k] });
};
// Four wings round the court, and the long exhibition hall behind.
side(-38, 35, 25, 40, G + 5.6, { front: false, back: { stone: false } });
side(-38, -16, -15, 25, G + 7.2, { front: false, right: { stone: false } }); side(13, 35, -15, 25, G + 7.2, { front: false, back: false, left: { stone: false } });
side(-16, 13, -15, -2, G + 5.8, { left: false, right: false, front: { stone: false } }); side(6, 40, -53, -15, G + 7, { front: false });
side(-47, -38, 4, 20, G + 4.2, { right: false, front: { fine: false } });
const ff = wallFrame('front', 40);
wall(ff, -38, -10, G + 5.6); wall(ff, 12, 35, G + 5.6);
roof(-38, 35, 25, 40, G + 5.9, 3.4); roof(-38, -16, -15, 25, G + 7.5, 4.6); roof(13, 35, -15, 25, G + 7.5, 4.6);
roof(-16, 13, -15, -2, G + 6.1, 2.9); roof(6, 40, -53, -16, G + 7.3, 4.7); roof(-47, -38, 4, 20, G + 4.5, 2.1, { over: 1.1 });
// Court with raked grit and lava stones.
addQuad(b, [-16, G + .05, 25], [13, G + .05, 25], [13, G + .05, -2], [-16, G + .05, -2], 0x7d786c);
for (const [x, z, r] of [[-7, 9, 1.5], [-5, 12, .9], [4, 15, 1.2], [6, 7, 1.7]]) addBlob(b, { x, y: G + .1, z, rx: r, ry: r * .9, rz: r * .8, sub: 0, jit: .3, hex: rock, shadeHex: rockD, sunHex: rockL, seed: Math.round(r * 90) });

// Porch: a wide roof of its own on battered basalt piers, glass set back behind.
const r = wallFrame('front', 39.2, 1), pz = wallFrame('front', 47, 1);
panel(b, r, -11, 11, G - .4, G + 5.6, 0, 0x34332f);
for (let i = 0; i < 10; i++) { const a = -10.8 + i * 2.16; for (const [y, h] of [[.08, 2.7], [2.85, 1.5]]) panel(b, r, a + .06, a + 2.1, G + y, G + y + h, .04, jitter(b, i % 3 ? glass : 0x82887e, .1), (i + (y > 1 ? 1 : 0)) % 2 ? GLOW : 0); bar(b, r, a - .05, a + .05, G, G + 4.4, .04, .16, frame); }
bar(b, r, -10.8, 10.8, G + 2.74, G + 2.88, .04, .2, frame); bar(b, r, -11, 11, G + 4.4, G + 5.6, 0, .3, conc);
for (const u of [-2.16, 0, 2.16]) for (const k of BOTH) bar(b, r, u + k * .12 - .025, u + k * .12 + .025, G + .8, G + 1.7, .1, .17, 0xa8a294);
for (const u of [-10, -4.9, 4.9, 10]) {
  addPolyFrustum(b, { cx: 1 + u, cz: 46.2, y0: G - .4, y1: G + 4.5, r0: .98, r1: .68, sides: 4, angleOff: Math.PI / 4, hex: rock, capTop: false });
  for (const k of ['front', 'left', 'right']) for (let j = 0; j < 6; j++) { const y = G + .02 + j * .74, q = t => mix(.98, .68, (y + t - G + .4) / 4.9) * .7071, f = wallFrame(k, 0, 1 + u, 46.2), cut = (j % 2 ? .3 : -.3) * q(0); for (const [a, c] of [[-1, cut / q(0)], [cut / q(0), 1]]) addQuad(b, f(a * q(0) + .02, y + .02, q(0) + .015), f(c * q(0) - .02, y + .02, q(0) + .015), f(c * q(.7) - .02, y + .71, q(.7) + .015), f(a * q(.7) + .02, y + .71, q(.7) + .015), jitter(b, b.rng() < .3 ? rockL : rock, .15)); }
}
addBox(b, -11, 13, G + 4.45, G + 5.5, 45.5, 47, conc); addBox(b, -11, -9.6, G + 4.45, G + 5.5, 40, 45.5, conc); addBox(b, 11.6, 13, G + 4.45, G + 5.5, 40, 45.5, conc);
addQuad(b, [-9.6, G + 5.2, 40], [11.6, G + 5.2, 40], [11.6, G + 5.2, 45.5], [-9.6, G + 5.2, 45.5], wood); for (let i = 1; i < 9; i++) addBox(b, -9.6 + i * 2.36 - .09, -9.6 + i * 2.36 + .09, G + 4.95, G + 5.2, 40, 45.3, shade(wood, .8));
roof(-10, 12, 37, 46, G + 6.1, 3.6, { over: 1.9 });
signText(b, pz, '제주민속자연사박물관', 0, G + 4.6, .78, { d: .03, hex: 0x2e2b28, w: .13 });

// Terrace over the falling street side, steps, and stones on show.
stoneBase(b, -36, 33, .3, G, 40, 50.6, { course: .62, block: 2.6, hex: rock, cap: .2, lip: .08 });
paving(b, -12, 14, 40.4, 50.5, G + .03, { size: 2.9, hex: 0x86817a, joint: .02 }); addQuad(b, [-36, G + .02, 50.5], [-12, G + .02, 50.5], [-12, G + .02, 40], [-36, G + .02, 40], 0x716a58); addQuad(b, [14, G + .02, 50.5], [33, G + .02, 50.5], [33, G + .02, 40], [14, G + .02, 40], 0x716a58);
steps(b, { u: 1, w: 16, edge: 50.66, y0: G - 2.5, y1: G, n: 13, tread: .36, hex: 0x86817a, base: .3 });
handrail(b, [[9.4, G, 50.3], [32.8, G, 50.3]], { step: 2.9, hex: frame, rails: 2 }); handrail(b, [[-35.8, G, 50.3], [-7.4, G, 50.3]], { step: 2.9, hex: frame, rails: 2 });
for (let i = 0; i < 9; i++) { const x = [-32, -27, -21.5, -16, 17, 22, 26.5, 30, -29][i], w = .6 + b.rng() * .75; addPolyFrustum(b, { cx: x, cz: 46, y0: G, y1: G + .3, r0: w + .35, r1: w + .28, sides: 8, hex: conc }); addBlob(b, { x, y: G + .3 + w * .55, z: 46, rx: w * .8, ry: w * (i % 2 ? 1.5 : .75), rz: w * .7, sub: 1, jit: .28, hex: i % 3 ? rock : 0x6d5348, shadeHex: rockD, sunHex: rockL, seed: 11 + i }); }
// ox-driven mill: a standing roller on its round bed
addPolyFrustum(b, { cx: -24, cz: 43.4, y0: G, y1: G + .55, r0: 1.9, r1: 1.8, sides: 16, hex: rockL });
for (let e = 0; e < 10; e++) { const p = (x, a, q) => [x, G + 1.25 + Math.sin(a) * q, 43.4 + Math.cos(a) * q], a = e / 10 * 6.2832, c = (e + 1) / 10 * 6.2832; addQuad(b, p(-23.9, a, .7), p(-23.2, a, .62), p(-23.2, c, .62), p(-23.9, c, .7), e % 2 ? rock : rockL); addTri(b, p(-23.9, a, .7), p(-23.9, c, .7), p(-23.9, 0, 0), rock); addTri(b, p(-23.2, a, .62), p(-23.2, c, .62), p(-23.2, 0, 0), rock); }
addPolyFrustum(b, { cx: -24, cz: 43.4, y0: G, y1: G + 1.9, r0: .12, r1: .1, sides: 6, hex: wood }); addBox(b, -24.1, -21.4, G + 1.2, G + 1.34, 43.32, 43.48, wood);
// a pair of stone grandfathers beside the steps
for (const k of BOTH) {
  const x = 1 + k * 8.3, z = 49.6, s = 1.15, y = G, c = { cx: x, cz: z, sides: 8, hex: 0x5f5c59, capTop: false }, sc = (y0, y1, r0, r1, m = {}) => addPolyFrustum(b, { ...c, y0: y + y0 * s, y1: y + y1 * s, r0: r0 * s, r1: r1 * s, ...m });
  addBox(b, x - .55, x + .55, y, y + .25, z - .55, z + .55, rockD);
  sc(.2, .9, .36, .39); sc(.9, 1.22, .39, .3); sc(1.22, 1.72, .31, .32); sc(1.7, 1.8, .37, .37, { capBot: true }); sc(1.8, 2.02, .35, .3); sc(2.02, 2.12, .3, .15, { capTop: true });
  const at = (u, h, d) => [x + u * s, y + h * s, z + d * s];
  for (const e of BOTH) { addPolyFrustum(b, { cx: x + e * .13 * s, cz: z + .25 * s, y0: y + 1.5 * s, y1: y + 1.65 * s, r0: .11, r1: .08, sides: 6, hex: rockL }); const a = e > 0 ? 1.12 : .86, q = [at(e * .42, a - .02, .08), at(e * .02, a - .1, .46), at(e * .02, a + .06, .44), at(e * .41, a + .16, .1)]; addQuad(b, ...(e > 0 ? q.reverse() : q), rockL); }
  addTri(b, at(-.08, 1.4, .33), at(.08, 1.4, .33), at(0, 1.66, .36), rockL); addQuad(b, at(-.12, 1.31, .325), at(.12, 1.31, .325), at(.12, 1.34, .325), at(-.12, 1.34, .325), rockD);
}
await finishModel(b, id, { quantum: .002, fine: 1 });
