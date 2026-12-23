// Hamdeok beach, Jocheon-eup, Jeju: the arched footbridge off the basalt
// outcrop in the middle of the bay, over the shallow channel to the reef, with
// boardwalks at both ends. Model +X points out to sea (north), +Z to Seoubong
// (east). Span, rise, width, railings and the lookout are estimated.
import { BOTH, GLOW, addBox, addPolyFrustum, addQuad, addStrut, addTri, bar, finishModel, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const b = startModel(5250), id = 'beach-jeju-hamdeok';
const G = 1.5, L = 17, W = 1.45, E = G + 2.4, RISE = 2.3;       // channel bed, half span, half width, deck at the abutments, rise
const basalt = 0x4c4c4e, pale = 0x7a7976, plank = 0x877560, timber = 0x7d674f, white = 0xc3c4bf, steel = 0x8a9295, dark = 0x3c4347, sea = 0x3f7480;
const slab = (x0, x1, y0, y1, z0, z1, hex, k = 0) => addBox(b, x0, x1, y0, y1, z0, z1, hex, k, { bottom: true });
const deck = x => Math.abs(x) <= L ? E + RISE * (1 - (x / L) ** 2) : E, rib = x => G + .7 + (E + RISE - .55 - G - .7) * (1 - (x / L) ** 2);
// Rounded lava boulders: three uneven rings and a cap.
function rock(x, z, r, h, y = G - .5, hex = basalt) { const n = 7, a0 = b.rng() * 6, k = Array.from({ length: n }, () => .78 + b.rng() * .42), sx = (b.rng() - .5) * r * .3, sz = (b.rng() - .5) * r * .3;
  const P = (i, t) => { const a = a0 + i / n * 6.2832, q = r * k[i % n] * [1.12, .95, .55][t]; return [x + q * Math.cos(a) + sx * t, y + (h - y) * [0, .62 + .16 * Math.sin(i * 2 + x), .95][t], z + q * Math.sin(a) + sz * t]; };
  for (let t = 0; t < 2; t++) for (let i = 0; i < n; i++) addQuad(b, P(i + 1, t), P(i, t), P(i, t + 1), P(i + 1, t + 1), jitter(b, t ? hex : shadeHex, .2)); for (let i = 0; i < n; i++) addTri(b, P(i + 1, 2), P(i, 2), [x + sx * 2, h, z + sz * 2], jitter(b, 0x5c5b59, .14)); }
const shadeHex = 0x39393b;

// Deck boards across the bridge, side stringers and two white arch ribs.
const N = 70; for (let i = 0; i < N; i++) { const a = -L + i * 2 * L / N, e = a + 2 * L / N, y0 = deck(a), y1 = deck(e); addQuad(b, [a + .012, y0, W], [e - .012, y1, W], [e - .012, y1, -W], [a + .012, y0, -W], jitter(b, plank, .13)); }
const M = 20; for (let i = 0; i < M; i++) { const a = -L + i * 2 * L / M, e = a + 2 * L / M, A = deck(a), B = deck(e);
  addQuad(b, [a, A - .03, W], [a, A - .03, -W], [e, B - .03, -W], [e, B - .03, W], 0x3a342d); addQuad(b, [a, A - .24, -W], [e, B - .24, -W], [e, B - .24, W], [a, A - .24, W], 0x4e463c);
  for (const s of BOTH) { const z = s * (W + .04), q = [[a, A - .3, z], [e, B - .3, z], [e, B + .03, z], [a, A + .03, z]]; addQuad(b, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), white); const w = s * (W - .1), v = [[a, A - .3, w], [e, B - .3, w], [e, B, w], [a, A, w]]; addQuad(b, ...(s < 0 ? v : [v[1], v[0], v[3], v[2]]), shade(white, .7)); addQuad(b, [a, A - .3, Math.min(z, w)], [e, B - .3, Math.min(z, w)], [e, B - .3, Math.max(z, w)], [a, A - .3, Math.max(z, w)], shade(white, .6)); addQuad(b, [a, A + .03, Math.max(z, w)], [e, B + .03, Math.max(z, w)], [e, B + .03, Math.min(z, w)], [a, A + .03, Math.min(z, w)], white); }
  for (const s of BOTH) { const c = s * 1.12, h = .26, y0 = rib(a), y1 = rib(e); for (const [d, o] of [[.12, 1], [-.12, -1]]) { const q = [[a, y0 - h, c + d], [e, y1 - h, c + d], [e, y1 + h, c + d], [a, y0 + h, c + d]]; addQuad(b, ...(o > 0 ? q : [q[1], q[0], q[3], q[2]]), white); } addQuad(b, [a, y0 + h, c + .12], [e, y1 + h, c + .12], [e, y1 + h, c - .12], [a, y0 + h, c - .12], shade(white, 1.04)); addQuad(b, [a, y0 - h, c - .12], [e, y1 - h, c - .12], [e, y1 - h, c + .12], [a, y0 - h, c + .12], shade(white, .55));
    if (i && deck(a) - rib(a) > .75) slab(a - .06, a + .06, y0 + .2, A - .24, c - .07, c + .07, white); }
  if (i % 2) addStrut(b, [a, rib(a), -1.1], [a, rib(a), 1.1], .06, shade(white, .85)); }

// Railing: posts, slender balusters, wire and a timber hand rail. Deck height comes from y(t).
function railing(p, q, y, n, balusters = 0) { const at = (t, h) => { const x = p[0] + (q[0] - p[0]) * t, z = p[1] + (q[1] - p[1]) * t; return [x, y(x, z) + h, z]; };
  for (let i = 0; i <= n; i++) { const [x, h, z] = at(i / n, 0); addBox(b, x - .045, x + .045, h - .1, h + 1.12, z - .045, z + .045, white); if (i < n) { addStrut(b, at(i / n, 1.14), at((i + 1) / n, 1.14), .055, timber); addStrut(b, at(i / n, .2), at((i + 1) / n, .2), .022, white); addStrut(b, at(i / n, .96), at((i + 1) / n, .96), .022, white); for (let k = 1; k <= balusters; k++) { const t = (i + k / (balusters + 1)) / n, u = at(t, .2), v = at(t, .96); addBox(b, u[0] - .012, u[0] + .012, u[1], v[1], u[2] - .012, u[2] + .012, white); } } } }
for (const s of BOTH) railing([-L, s * (W - .02)], [L, s * (W - .02)], deck, 17, 3);

// Abutments of coursed basalt that stand in the rock.
for (const s of BOTH) { const x0 = Math.min(s * 16.6, s * 20), x1 = Math.max(s * 16.6, s * 20); slab(x0, x1, 0, E - .28, -2, 2, 0x343537); slab(x0 - .12, x1 + .12, E - .28, E - .03, -2.12, 2.12, pale);
  for (const [f, u] of [[wallFrame('front', 2), 1], [wallFrame('back', 2), -1]]) for (let j = 0; j < 8; j++) { const a = u > 0 ? x0 : -x1; for (let i = 0; i < 5; i++) { const w = 3.4 / 5; panel(b, f, a + i * w + .015, a + (i + 1) * w - .015, .1 + j * .44, .1 + j * .44 + .415, .03, jitter(b, 0x5a5a5b, .18)); } }
  const f = wallFrame(s > 0 ? 'left' : 'right', s > 0 ? -16.6 : -16.6); for (let j = 0; j < 8; j++) for (let i = 0; i < 6; i++) panel(b, f, -2 + i * .667 + .015, -2 + (i + 1) * .667 - .015, .1 + j * .44, .1 + j * .44 + .415, .03, jitter(b, 0x5a5a5b, .18)); }

// South boardwalk: down a gentle ramp on posts to the outcrop.
const south = x => x > -21 ? E : x < -36 ? G + 1.25 : E - (E - G - 1.25) * (-21 - x) / 15;
for (let i = 0; i < 50; i++) { const e = -L - i * .496, a = e - .496; addQuad(b, [a + .012, south(a), 1.7], [e - .012, south(e), 1.7], [e - .012, south(e), -1.7], [a + .012, south(a), -1.7], jitter(b, plank, .13)); }
for (const [a, e] of [[-21, -L], [-28.5, -21], [-36, -28.5], [-41.8, -36]]) for (const s of BOTH) { const z = s * 1.72, q = [[a, south(a) - .3, z], [e, south(e) - .3, z], [e, south(e) + .02, z], [a, south(a) + .02, z]]; addQuad(b, ...(s > 0 ? q : [q[1], q[0], q[3], q[2]]), timber); addQuad(b, [a, south(a) - .06, -1.7], [e, south(e) - .06, -1.7], [e, south(e) - .06, 1.7], [a, south(a) - .06, 1.7], 0x3d352b); }
for (let x = -23; x > -41; x -= 2.6) for (const s of BOTH) slab(x - .1, x + .1, 0, south(x) - .08, s * 1.45 - .1, s * 1.45 + .1, 0x5e5142);
slab(-41.8, -41.6, 0, south(-41), -1.72, 1.72, timber); slab(-43, -41.8, 0, G + 1.12, -1.9, 1.9, pale);
for (const s of BOTH) railing([-41.6, s * 1.62], [-20, s * 1.62], south, 11);

// North lookout: an eight-sided timber deck above the reef with a bench round it.
const O = [[17, -1.7], [20.2, -5.4], [25.4, -6.2], [30, -3.8], [31.6, 0], [30, 3.8], [25.4, 6.2], [20.2, 5.4], [17, 1.7]];
{ const zAt = x => { for (let i = 4; i < O.length - 1; i++) { const [p, q] = [O[i], O[i + 1]]; if (x <= p[0] && x >= q[0]) return p[1] + (q[1] - p[1]) * (p[0] - x) / (p[0] - q[0]); } return 0; };
  for (let i = 0; i < 32; i++) { const a = 17 + i * .45625, e = a + .45625; addQuad(b, [a + .012, E, zAt(a)], [e - .012, E, zAt(e)], [e - .012, E, -zAt(e)], [a + .012, E, -zAt(a)], jitter(b, plank, .13)); addQuad(b, [a, E - .06, zAt(a)], [e, E - .06, zAt(e)], [e, E - .06, -zAt(e)], [a, E - .06, -zAt(a)], 0x3d352b); }
  for (let i = 0; i < O.length - 1; i++) { const [p, q] = [O[i], O[i + 1]]; addQuad(b, [q[0], E - .34, q[1]], [p[0], E - .34, p[1]], [p[0], E + .02, p[1]], [q[0], E + .02, q[1]], timber); if (i !== 3) railing(p, q, () => E, 3); else railing([31, -1.4], q, () => E, 1); if (i) slab(p[0] * .96 + 25 * .04 - .13, p[0] * .96 + 25 * .04 + .13, 0, E - .06, p[1] * .92 - .13, p[1] * .92 + .13, 0x5e5142); }
  for (let i = 1; i < 7; i++) { if (i === 3 || i === 4) continue; const m = v => [25 + (v[0] - 25) * .8, v[1] * .8], p = m(O[i]), q = m(O[i + 1]), l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = [(25 - (p[0] + q[0]) / 2), -(p[1] + q[1]) / 2], d = Math.hypot(...n), k = [n[0] / d * .42, n[1] / d * .42]; if (l < 1) continue; const y = E + .45; addQuad(b, [p[0], y, p[1]], [p[0] + k[0], y, p[1] + k[1]], [q[0] + k[0], y, q[1] + k[1]], [q[0], y, q[1]], jitter(b, timber, .08)); addQuad(b, [q[0], y, q[1]], [q[0] + k[0], y, q[1] + k[1]], [p[0] + k[0], y, p[1] + k[1]], [p[0], y, p[1]], jitter(b, timber, .08)); addQuad(b, [q[0] + k[0], y - .12, q[1] + k[1]], [p[0] + k[0], y - .12, p[1] + k[1]], [p[0] + k[0], y, p[1] + k[1]], [q[0] + k[0], y, q[1] + k[1]], shade(timber, .8)); addQuad(b, [p[0] + k[0], y - .12, p[1] + k[1]], [q[0] + k[0], y - .12, q[1] + k[1]], [q[0] + k[0], y, q[1] + k[1]], [p[0] + k[0], y, p[1] + k[1]], shade(timber, .8)); for (const t of [.15, .85]) { const x = p[0] + (q[0] - p[0]) * t + k[0] / 2, z = p[1] + (q[1] - p[1]) * t + k[1] / 2; slab(x - .12, x + .12, E, y - .02, z - .12, z + .12, 0x626562); } }
  for (let i = 0; i < 6; i++) slab(31 + i * .32, 31.34 + i * .32, 0, E - .19 - i * .19, -3.4, -1.5, i % 2 ? pale : 0x6d6c69);   // steps to the reef
  // fixed viewer and a bearing table that names the hill to the east
  addPolyFrustum(b, { cx: 28.8, cz: 1.6, y0: E, y1: E + 1.15, r0: .13, r1: .08, sides: 8, hex: dark }); slab(28.68, 28.92, E + 1.12, E + 1.24, 1.44, 1.76, dark); slab(28.4, 29.2, E + 1.24, E + 1.46, 1.47, 1.73, 0x5d7682); for (const z of [1.53, 1.67]) { slab(29.2, 29.24, E + 1.29, E + 1.41, z - .05, z + .05, 0x2f3a40); slab(28.3, 28.4, E + 1.31, E + 1.39, z - .035, z + .035, dark); }
  slab(23.6, 25.6, E, E + .82, 2.9, 3.5, 0x5a5a5b); addQuad(b, [23.5, E + .82, 3.6], [25.7, E + .82, 3.6], [25.7, E + 1.12, 2.8], [23.5, E + 1.12, 2.8], 0xb6b4a9); addQuad(b, [25.7, E + .8, 2.79], [23.5, E + .8, 2.79], [23.5, E + 1.12, 2.79], [25.7, E + 1.12, 2.79], 0x77766f); for (const s of BOTH) { const x = 24.6 + s * 1.1, q = [[x, E + .82, 3.6], [x, E + .82, 2.8], [x, E + 1.12, 2.8]]; addTri(b, ...(s > 0 ? q : [q[1], q[0], q[2]]), 0x77766f); }
  signText(b, (u, y, d) => [24.6 + u, E + .85 + y * .3 + d, 3.52 - y * .72], '서우봉', 0, .28, .42, { d: .012, hex: sea }); }

// Lamps on the bridge ends and low lights along the deck edge.
for (const x of [-L - 1.4, L + 1.4]) for (const s of BOTH) { const z = s * 1.95; addPolyFrustum(b, { cx: x, cz: z, y0: E - .1, y1: E + 3.1, r0: .08, r1: .05, sides: 8, hex: dark }); addPolyFrustum(b, { cx: x, cz: z, y0: E + 3.1, y1: E + 3.42, r0: .11, r1: .15, sides: 8, hex: 0xe9dcb4, bucket: GLOW }); addPolyFrustum(b, { cx: x, cz: z, y0: E + 3.42, y1: E + 3.54, r0: .25, r1: .08, sides: 8, hex: dark }); }
for (let x = -14; x <= 14; x += 4) for (const s of BOTH) panel(b, wallFrame(s > 0 ? 'back' : 'front', -(W - .12)), s > 0 ? -x - .14 : x - .14, s > 0 ? -x + .14 : x + .14, deck(x) + .06, deck(x) + .14, .02, 0xe9dcb4, GLOW);

// Name stone at the landing, cut on both faces, and the winter notice.
{ const x = -40, z = 4.1, y = G + 1.15; slab(x - 2.9, x + 2.9, G - .4, y, z - .7, z + .7, 0x5b5b5c); slab(x - 3, x + 3, y, y + .1, z - .8, z + .8, pale);
  const top = u => y + 1.72 + .16 * Math.sin(u * 1.4 + 1) - .035 * u * u, n = 10, h = 2.7 * 2 / n; for (const [f, s] of [[wallFrame('front', z + .3), 1], [wallFrame('back', -z + .3), -1]]) { for (let i = 0; i < n; i++) { const a = -2.7 + i * h, e = a + h, c = s * x; addQuad(b, f(c + a, y + .1, 0), f(c + e, y + .1, 0), f(c + e, top(s * e), 0), f(c + a, top(s * a), 0), jitter(b, 0x57575a, .08)); if (s > 0) addQuad(b, f(c + a, top(a), 0), f(c + e, top(e), 0), f(c + e, top(e), -.6), f(c + a, top(a), -.6), jitter(b, 0x6b6a68, .1)); } signText(b, f, '함덕해수욕장', s * x, y + .55, .74, { d: .03, hex: 0xd9d4c4, gap: .16 }); }
  for (const s of BOTH) { const f = wallFrame(s > 0 ? 'right' : 'left', 2.7, x, z); panel(b, f, -.3, .3, y + .1, top(s * 2.7), 0, 0x4e4e51); } }
{ const x = -39.4, z = -2.6; for (const u of [-.7, .7]) slab(x + u - .04, x + u + .04, G, G + 3, z - .04, z + .04, steel); slab(x - .85, x + .85, G + 1.95, G + 3, z - .03, z + .03, 0xb7b6ac); for (const f of [wallFrame('front', z + .03), wallFrame('back', -z + .03)]) { const c = f(1, 0)[0] > 0 ? x : -x; panel(b, f, c - .82, c + .82, G + 2.62, G + 2.96, .012, 0x984436); signText(b, f, '너울 주의', c, G + 2.69, .2, { d: .025, hex: 0xe4e0d4 }); signText(b, f, '수영금지', c, G + 2.17, .28, { d: .025, hex: 0x31383c }); } }
{ const x = 19.2, z = -3.4; slab(x - .04, x + .04, E, E + 1.8, z - .04, z + .04, steel); slab(x - .4, x + .4, E + .85, E + 1.75, z + .04, z + .1, 0xa4513c); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, c = (i + 1) / 10 * 6.2832; addStrut(b, [x + .28 * Math.cos(a), E + 1.3 + .28 * Math.sin(a), z + .17], [x + .28 * Math.cos(c), E + 1.3 + .28 * Math.sin(c), z + .17], .055, i % 5 ? 0xb2553d : 0xcfccc2); } }

// Lava rock: shelves at both ends, boulders round the abutments, low reef in the channel.
for (const s of BOTH) { for (const [x, z, r, h] of [[18, 3.6, 2.6, 1.9], [18.4, -3.9, 2.4, 1.7], [15, 3.4, 1.7, 1], [15.2, -3.2, 1.9, 1.1], [21.5, 6.2, 2.5, 1.5], [21.8, -6.6, 2.7, 1.6], [13.2, .6, 1.5, .6], [12.6, 5.2, 1.4, .7], [12.4, -5.4, 1.6, .6]]) rock(s * (x + b.rng() * .6), z + (b.rng() - .5), r * (.9 + b.rng() * .25), G + h * (.85 + b.rng() * .3)); }
for (const [x, z, r, h] of [[27, 8.4, 3, 1.9], [32.6, 5.6, 3, 1.9], [35.4, 1.2, 3.2, 1.7], [34.8, -5.4, 2.8, 2], [27.6, -8.8, 3.1, 1.8], [25.6, 2.2, 3, 1.5], [26.4, -2.6, 3.2, 1.6], [38.6, 4.6, 2.2, 1.9], [39, -2.4, 2, 2]]) rock(x, z, r, G + h);
for (const [x, z, r, h] of [[-26, 4.2, 2, 1.7], [-29.6, -4, 2.2, 1.6], [-33.6, 4.6, 1.9, 1.7], [-36, -4.4, 1.7, 1.6], [-24.6, -4.6, 1.9, 1.5], [-31, 6.6, 1.6, 1.5]]) rock(x, z, r, G + h);
for (let i = 0; i < 16; i++) { const x = -9 + b.rng() * 18, z = -9 + b.rng() * 18, r = .5 + b.rng() * 1.1; if (Math.abs(z) < 1 && Math.abs(x) < 3) continue; rock(x, z, r, G + .1 + r * .42, G - .5, 0x434446); }

await finishModel(b, id, { quantum: .002, fine: .8 });
