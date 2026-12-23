// Raised pavilions of three by two bays: Geoyeonjeong, Nongwoljeong (Hamyang) and Hambyeongnu (Hapcheon).
// Local frame: x along the front, z toward the front (the river side), y up.
import { addBox, addPolyFrustum, addStrut, ribbon, tube, mulberry32, GLOW } from '../leveled-kit.mjs';
import { C, place, giwaRoof, strip, outEdges, masonry, tone, bay } from './timber.mjs';

const OCHRE = 0xb4834b, BLUE = 0x50687f, CREAM = 0xcfc4a9, GREEN = 0x4f7466, RED = 0x7a4436;

/** Weathered granite block with flat facets. `flat` is the share of the top that is level. */
export function rock(b, x, z, y, rx, rz, h, seed, { hex = 0xa7a196, flat = .5, n = 10, ry = 0 } = {}) {
  const rng = mulberry32(seed), c = Math.cos(ry), s = Math.sin(ry);
  const prof = [[1, 0], [1.02, .45], [.9, .82], [flat, 1]], j = Array.from({ length: n }, () => .74 + rng() * .46);
  const pt = (i, k) => { const q = i % n, a = q / n * Math.PI * 2 + (j[(q + 3) % n] - 1) * .5, m = prof[k][0] * j[q] * (k === 1 ? .96 + j[(q + 5) % n] * .06 : 1), u = Math.cos(a) * rx * m, w = Math.sin(a) * rz * m;
    return [x + u * c + w * s, y + h * prof[k][1] * (k === 3 ? 1 : .9 + j[(q + 2) % n] * .08), z - u * s + w * c]; };
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) { const [p, q, r, s] = [pt(i, k), pt(i, k + 1), pt(i + 1, k + 1), pt(i + 1, k)], m = tone(hex, .62 + j[(i * 3 + k) % n] * .26 + k * .05); b.pushTri(0, p, q, r, m); b.pushTri(0, p, r, s, tone(m, .94)); }
    b.pushTri(0, [x, y + h * 1.01, z], pt(i + 1, 3), pt(i, 3), tone(hex, .98 + j[i] * .1));
  }
}

/** Craggy cliff strip facing +z from x0 to x1: faceted front, ragged top, plain back. */
function cliff(b, x0, x1, z, y0, tops, depth, seed, hex) {
  const rng = mulberry32(seed), n = tops.length - 1, m = 5, g = [];
  for (let i = 0; i <= n; i++) { const e = Math.min(i, n - i) ? 1 : .1; g.push(Array.from({ length: m + 1 }, (_, k) => [x0 + (x1 - x0) * i / n + (rng() - .5) * .5, y0 + (tops[i] - y0) * (k / m + (k && k < m ? (rng() - .5) * .1 : 0)), z - (k / m) ** 1.7 * depth * .6 * e - rng() * .75])); }
  const back = i => [x0 + (x1 - x0) * i / n, y0, z - depth];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < m; k++) { const [p, q, r, s] = [g[i][k], g[i + 1][k], g[i + 1][k + 1], g[i][k + 1]], c = tone(hex, .8 + rng() * .26); if (rng() < .5) { b.pushTri(0, p, q, r, c); b.pushTri(0, p, r, s, tone(c, .92)); } else { b.pushTri(0, p, q, s, c); b.pushTri(0, q, r, s, tone(c, 1.06)); } }
    const t = [g[i][m], g[i + 1][m]], u = t.map((p, k) => [p[0], p[1] - .5, z - depth]), v = [back(i), back(i + 1)];
    b.pushQuad(0, t[0], t[1], u[1], u[0], tone(0x7f7d62, .9 + rng() * .2)); b.pushQuad(0, u[0], u[1], v[1], v[0], tone(hex, .75));
  }
  for (const i of [0, n]) for (let k = 0; k < m; k++) b.pushQuad(0, g[i][k], g[i][k + 1], [g[i][k + 1][0], g[i][k + 1][1] - .3, z - depth], [g[i][k][0], g[i][k][1] - (k ? .3 : 0), z - depth], tone(hex, .8));
}

/** Pine with a bent red trunk and flat crowns, common on these river rocks. */
export function pine(L, x, z, y, h, seed) {
  const rng = mulberry32(seed), lean = (rng() - .5) * 1.8, k = (rng() - .5) * 1.8;
  const at = t => [x + lean * t * t, y + h * t, z + k * Math.sin(t * 2.4)];
  tube(L.b, [0, .35, .7, .96].map(at), t => .2 * (1 - t * .7), 0x7a5540, { sides: 6 });
  for (let i = 0; i < 6; i++) {
    const t = .52 + i * .092, p = at(Math.min(1, t)), a = seed + i * 2.3, r = (1.05 - t) * h * .33 + .55, o = i === 5 ? 0 : r * .75, c = [p[0] + Math.cos(a) * o, p[1] + .1, p[2] + Math.sin(a) * o];
    addStrut(L.d, at(t - .05), c, .05, 0x6d4d3a);
    addPolyFrustum(L.b, { cx: c[0], cz: c[2], y0: c[1] - .2, y1: c[1] + .28, r0: r * .75, r1: r, sides: 7, hex: 0x3f5340, capTop: false, capBot: true });
    addPolyFrustum(L.b, { cx: c[0], cz: c[2], y0: c[1] + .28, y1: c[1] + .85, r0: r, r1: r * .3, sides: 7, hex: 0x4b6148 });
  }
}

/** Curved bracket balustrade: sill, pierced panels, leaning brackets and a round handrail outside them. */
function railing(L, p, q, y, out, wood, paint) {
  const { b, d } = L, len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / .72));
  const at = (t, h, o = 0) => [p[0] + (q[0] - p[0]) * t + out[0] * o, y + h, p[1] + (q[1] - p[1]) * t + out[1] * o];
  strip(b, [at(0, .02), at(1, .02)], .08, .13, tone(wood, .86));
  ribbon(b, [at(0, .3), at(1, .3)], .3, paint ? GREEN : tone(wood, .93));
  strip(d, [at(0, .43), at(1, .43)], .09, .07, wood);
  tube(b, [at(0, .8, .13), at(1, .8, .13)], .05, paint ? RED : wood, { sides: 5 });
  for (let k = 0; k <= n; k++) {
    const t = k / n, m = [at(t, 0, -.02), at(t, .3, .1), at(t, .55, .03), at(t, .76, .13)];
    if (k % 2) for (let i = 0; i < 3; i++) addStrut(d, m[i], m[i + 1], .045, paint ? GREEN : tone(wood, .82));
    else for (let i = 0; i < 3; i += 1) addStrut(b, m[i], m[i + 1], .045, paint ? GREEN : tone(wood, .82));
    if (k < n) { const c = at((k + .5) / n, .3); addBox(d, c[0] - (out[1] ? .13 : .02), c[0] + (out[1] ? .13 : .02), y + .25, y + .35, c[2] - (out[1] ? .02 : .13), c[2] + (out[1] ? .02 : .13), 0x3b2f27, 0, { bottom: true }); }
  }
}

/**
 * The timber body and roof. xs, zs: column lines. F floor, T beam height.
 * foot(x, z) is the ground or rock under a post. room: [i, j] bay with walls.
 */
export function pavilion(L, { xs, zs, F, T, foot, wood = 0x7d6a56, floor = 0x93806a, paint = false, room = null, over = .75, gate = [-.7, .7], eave = 1.55, rise = 2.5, stoneTo = null, roof = {} }) {
  const { b, d } = L, X = xs.at(-1), Z = zs.at(-1), post = paint ? RED : wood, beam = paint ? GREEN : tone(wood, .95), dark = tone(wood, .72);
  for (const x of xs) for (const z of zs) {
    const g = foot(x, z), k = stoneTo ?? g + .22;
    addPolyFrustum(b, { cx: x, cz: z, y0: g - .5, y1: k, r0: stoneTo ? .27 : .36, r1: stoneTo ? .23 : .28, sides: 7, hex: C.granite });
    addPolyFrustum(b, { cx: x, cz: z, y0: k, y1: F - .2, r0: .2, r1: .19, sides: 8, hex: post, capTop: false });
    if (z !== 0 || Math.abs(x) === X || room) addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: T + .3, r0: .175, r1: .16, sides: 8, hex: post, capTop: false });
  }
  // Floor frame and boards.
  const x1 = X + over, z1 = Z + over;
  for (const z of zs) addBox(b, -x1 + .05, x1 - .05, F - .48, F - .16, z - .12, z + .12, dark, 0, { bottom: true });
  for (const x of xs) addBox(b, x - .11, x + .11, F - .42, F - .16, -z1 + .05, z1 - .05, dark, 0, { bottom: true });
  addBox(b, -x1, x1, F - .16, F, -z1, z1, floor, 0, { bottom: true });
  for (let i = 1, n = Math.round(2 * x1 / .42); i < n; i++) { const x = -x1 + 2 * x1 * i / n; d.pushQuad(0, [x - .012, F + .004, -z1], [x - .012, F + .004, z1], [x + .012, F + .004, z1], [x + .012, F + .004, -z1], tone(floor, .62)); }
  // Balustrade on the outer line, open at the rear steps.
  const rx = x1 - .1, rz = z1 - .1;
  railing(L, [-rx, rz], [rx, rz], F, [0, 1], wood, paint); railing(L, [rx, rz], [rx, -rz], F, [1, 0], wood, paint); railing(L, [-rx, -rz], [-rx, rz], F, [-1, 0], wood, paint);
  railing(L, [-rx, -rz], [gate[0], -rz], F, [0, -1], wood, paint); railing(L, [gate[1], -rz], [rx, -rz], F, [0, -1], wood, paint);
  // Beams, brackets and flower blocks.
  outEdges(-X, X, -Z, Z).forEach((e, i) => {
    const cut = (i % 2 ? zs.map(z => z + Z) : xs.map(x => x + X)), fill = paint ? CREAM : tone(wood, 1.12);
    e.bar(b, -.3, e.len + .3, T - .08, T + .28, -.11, .11, beam); e.quad(b, 0, e.len, T - .08, T + .28, -.11, beam);
    e.quad(b, 0, e.len, T + .28, T + .66, 0, fill); e.quad(b, 0, e.len, T + .28, T + .66, -.02, fill);
    e.bar(b, -.4, e.len + .4, T + .66, T + .86, -.12, .12, paint ? RED : wood);
    for (let k = 0; k + 1 < cut.length; k++) for (const t of [1 / 3, 2 / 3]) { const m = cut[k] + (cut[k + 1] - cut[k]) * t; e.bar(b, m - .14, m + .14, T + .28, T + .66, 0, .08, paint ? BLUE : tone(wood, .85)); if (paint) e.bar(d, m - .08, m + .08, T + .38, T + .56, .08, .11, OCHRE); }
    if (paint) for (let k = 0; k + 1 < cut.length; k++) for (const [s, q] of [[cut[k] + .18, 1], [cut[k + 1] - .18, -1]]) for (const [o, w, hex] of [[0, .15, OCHRE], [.17, .09, BLUE], [.28, .06, CREAM]]) e.quad(d, Math.min(s + q * o, s + q * (o + w)), Math.max(s + q * o, s + q * (o + w)), T - .05, T + .25, .125, hex);
    cut.forEach(s => { e.bar(b, s - .08, s + .08, T, T + .3, .11, .62, beam); e.bar(b, s - .08, s + .08, T + .3, T + .66, 0, .46, paint ? BLUE : tone(wood, .85)); });
  });
  for (const x of xs.slice(1, -1)) addBox(b, x - .14, x + .14, T + .28, T + .62, -Z, Z, beam, 0, { bottom: true });
  addBox(b, -X, X, T + .28, T + .56, -.12, .12, beam, 0, { bottom: true });
  b.pushQuad(0, [-X, T + .85, -Z], [X, T + .85, -Z], [X, T + .85, Z], [-X, T + .85, Z], paint ? 0x7b5844 : tone(wood, .8), [0, -1, 0]);
  if (room) {
    const [x0, x9, z0, z9] = room.box;
    const sides = room.sides;
    outEdges(x0, x9, z0, z9).forEach((e, k) => {
      const type = sides[k]; bay(L, e, .12, e.len - .12, F, T + .28, type, { wood, paper: 0xcabfa6, leaves: 2, bars: 6 });
      if (type !== 'open') e.quad(b, .12, e.len - .12, F, T + .28, -.09, tone(wood, .8));
    });
  }
  const r = giwaRoof(L, { X: X + eave, Z: Z + eave, y: T + .68, h: rise, g: .48, lift: .55, ridgeLift: .22, wx: X, wz: Z, nu: 8, gap: .46, ribW: .08, vo: .3, rafters: .4, rafterR: .06, ridgeH: .38, ridgeW: .28, ornament: .3, flat: true,
    soffit: paint ? 0x7f5342 : tone(wood, .8), rafter: paint ? 0x587c6c : tone(wood, .9), gable: paint ? 0x9c6f56 : tone(wood, 1.05), tile: 0x4d5155, ...roof });
  // Slender corner props under the hip rafters.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x = sx * (X + eave - .42), z = sz * (Z + eave - .42), g = foot(x, z); addPolyFrustum(b, { cx: x, cz: z, y0: g - .4, y1: g + .5, r0: .16, r1: .11, sides: 6, hex: C.granite }); addPolyFrustum(b, { cx: x, cz: z, y0: g + .5, y1: T + .72, r0: .075, r1: .07, sides: 6, hex: post, capTop: false }); }
  // Dark name board with a pale frame, no lettering.
  addBox(b, -.85, .85, T + .02, T + .6, Z + .62, Z + .68, paint ? 0xb9ad8d : 0x9b8a6e, 0, { bottom: true }); addBox(b, -.74, .74, T + .1, T + .52, Z + .67, Z + .7, 0x2f3134);
  return r;
}

/** Steep plank or stone steps at the rear gate, going down to y. */
export function rearSteps(L, x0, x1, z, F, y, hex, run = .3) {
  const n = Math.max(2, Math.round((F - y) / .24)), rng = mulberry32(3);
  for (let i = 0; i < n; i++) { const t = y + (F - y) * (i + 1) / (n + 1); addBox(L.b, x0 - rng() * .1, x1 + rng() * .1, y - .6, t, z - run * (n - i), z - run * (n - i - 1) + .02, tone(hex, .92 + rng() * .14)); }
}

// ---- Geoyeonjeong: on a boulder island in the Namgang, reached by an arched steel footbridge. ----
export const GEO = { x: 0, z: 0, ry: -2.223 };
export function geoyeonjeong(L) {
  const { b, d } = L;
  place(L, GEO, L => {
    const top = 1.5, dip = (x, z) => top - (z > 1 ? 1.15 : z > -.6 ? .5 : 0) - (x > 2 ? .35 : 0);
    // Island: overlapping boulders, the front lower than the back.
    const G = 0x9c978d;
    rock(b, .2, -3.1, -4.2, 6.2, 3.4, 5.7, 11, { hex: G, flat: .72, n: 13 }); rock(b, -.6, .2, -4.2, 5.6, 2.7, 5.2, 12, { hex: 0xa39e93, flat: .75, n: 12 });
    rock(b, .4, 3, -4.2, 6.1, 3, 4.55, 13, { hex: 0xaaa59a, flat: .72, n: 12 }); rock(b, 5.2, .2, -4.2, 2.8, 3.6, 4.75, 14, { hex: 0x97928a, flat: .6 });
    rock(b, -5.8, -2.4, -4.2, 3, 2.9, 5.5, 15, { hex: 0xa19c92, flat: .6 }); rock(b, -6.4, 2.6, -4.2, 2, 2.4, 3.8, 16, { hex: G, flat: .4 });
    for (const [x, z, a, c, h, s] of [[3.5, 6.3, 2.2, 1.5, 3.9, 21], [-2.2, 6.6, 2.6, 1.3, 3.6, 22], [7.9, 3.4, 1.8, 1.4, 3.5, 23], [8, -3, 1.6, 2, 3.8, 24], [-8.6, .4, 1.4, 1.8, 3.6, 25], [-10.2, 3.8, 1.5, 1, 3.1, 26], [10.6, .8, 1.3, 1, 3, 27], [3.5, -7, 1.9, 1.1, 3.8, 28], [-3.4, -7, 1.4, 1, 3.5, 29], [6.4, 8.6, 1.5, 1, 3, 30]]) rock(b, x, z, -4.2, a, c, h, s, { hex: tone(0xa49f94, .92 + s % 5 * .04), flat: .4, n: 8, ry: s });
    pavilion(L, { xs: [-3.4, -1.2, 1.2, 3.4], zs: [-2.2, 0, 2.2], F: 2.75, T: 4.95, foot: dip, wood: 0x776655, floor: 0x857562, over: .7, eave: 1.6, rise: 2.35,
      room: { box: [-1.2, 1.2, -2.2, 0], sides: ['open', 'plank', 'plank', 'plank'] }, gate: [-3, -1.75] });
    rearSteps(L, -2.9, -1.85, -2.9, 2.75, 1.3, 0xa9a59b, .3);
    // Hwarimgyo: arched steel footbridge to the road bank on the local -x side.
    const x0 = -6.6, x1 = -25.5, P = t => [x0 + (x1 - x0) * t, 1.35 + 2.1 * t + 1.25 * Math.sin(Math.PI * t), -3.1], S = 0x7e8a84, N = 9;
    const pts = Array.from({ length: N + 1 }, (_, i) => P(i / N)), sh = (p, z, y = 0) => [p[0], p[1] + y, p[2] + z];
    strip(b, pts.map(p => sh(p, 0, -.1)), 1.7, .1, 0xa8a294); for (let i = 0; i < N; i++) b.pushQuad(0, sh(pts[i], -.85, -.1), sh(pts[i + 1], -.85, -.1), sh(pts[i + 1], .85, -.1), sh(pts[i], .85, -.1), 0x6e716c, [0, -1, 0]);
    for (const s of [-1, 1]) {
      strip(b, pts.map(p => sh(p, s * .88, -.38)), .1, .36, S); tube(b, pts.map(p => sh(p, s * .88, 1.08)), .04, S, { sides: 5 });
      for (const h of [.35, .7]) ribbon(d, pts.map(p => sh(p, s * .88, h)), .04, S);
      for (let i = 0; i <= N; i++) addStrut(b, sh(pts[i], s * .88), sh(pts[i], s * .88, 1.08), .035, S);
    }
    for (let i = 1; i < 32; i++) { const p = P(i / 32); d.pushQuad(0, [p[0] - .015, p[1] + .012, p[2] - .84], [p[0] - .015, p[1] + .012, p[2] + .84], [p[0] + .015, p[1] + .012, p[2] + .84], [p[0] + .015, p[1] + .012, p[2] - .84], 0x7d786c); }
    addBox(b, -26.4, -24.9, -3, 3.4, -4.3, -1.9, 0x99958b); rock(b, -6.6, -3.2, -3.5, 1.4, 1.5, 4.7, 41, { hex: G, flat: .7, n: 8 });
    pine(L, 5.6, -3.4, .8, 8.2, 5); pine(L, -7.2, 1.6, -.6, 9, 8); pine(L, -5.2, -5.2, .6, 7.2, 13);
  });
}

// ---- Nongwoljeong: rebuilt 2015 on the bedrock at the foot of the hill, wide pale rock floor in front. ----
export const NONG = { x: 0, z: 0, ry: .5 };
export function nongwoljeong(L) {
  const { b } = L;
  place(L, NONG, L => {
    const W = 0xa9a69e, foot = (x, z) => z > 1 ? .15 : z > -1 ? .45 : .85;
    rock(b, 0, -3.3, -5, 7, 3.4, 5.9, 51, { hex: 0xa7a298, flat: .78, n: 13 }); rock(b, .3, .1, -5, 6.8, 2.9, 5.5, 52, { hex: W, flat: .78, n: 13 }); rock(b, -.2, 3.2, -5, 7.4, 3, 5.2, 53, { hex: 0xaba8a0, flat: .8, n: 13 });
    // The moon rock: broad worn slabs stepping down to the stream.
    for (const [x, z, a, c, h, s] of [[-5, 8.4, 7, 3.6, 4.4, 61], [6.5, 8.2, 6.4, 3.4, 4.2, 62], [0, 13, 8.4, 3.7, 3.55, 63], [-11, 13.6, 4.8, 3.6, 3.3, 64], [11.6, 13.4, 4.6, 3.4, 3.2, 65], [4, 18, 6.6, 2.8, 2.7, 66], [-7, 18.4, 5.4, 2.6, 2.6, 67]]) rock(b, x, z, -5, a, c, h, s, { hex: tone(W, .97 + s % 4 * .025), flat: .86, n: 11 });
    // Water-worn grooves and scattered boulders.
    for (const [x, z, a, c, h, s] of [[9.4, 3.4, 1.5, 1.1, 1.5, 71], [-9.3, 2.2, 1.7, 1.3, 2, 72], [-8.6, -4.6, 1.6, 1.8, 2.6, 73], [8.8, -3.8, 1.8, 1.4, 2.3, 74], [12.6, 8, .9, .8, 1.2, 75], [-13, 8.6, 1.2, .9, 1.4, 76]]) rock(b, x, z, -1, a, c, h, s, { hex: 0xa19c91, flat: .55, n: 9, ry: s });
    pavilion(L, { xs: [-4, -1.4, 1.4, 4], zs: [-2.6, 0, 2.6], F: 2.55, T: 5, foot, wood: 0x8f7558, floor: 0xa08a6c, over: .8, eave: 1.75, rise: 2.65,
      room: { box: [-1.4, 1.4, -2.6, 0], sides: ['door', 'door', 'plank', 'door'] }, gate: [-3.5, -2] });
    rearSteps(L, -3.4, -2.1, -3.4, 2.55, .85, 0xaaa59b, .32);
    // Ondol flue under the room, plastered stone.
    addBox(b, -1.15, 1.15, .3, 2.1, -2.4, -.2, 0x9d9484);
    pine(L, 8.4, -6, .4, 9.5, 5); pine(L, -8, -6.6, .4, 10.5, 9); pine(L, -10.6, -2, -.4, 8, 14); pine(L, 11, -2.5, -.4, 8.4, 17);
  });
}

// ---- Hambyeongnu: painted pavilion on a riverside wall under the cliff; rain from the eaves falls in the Hwanggang. ----
export const HAM = { x: 0, z: 0, ry: -.2 };
export function hambyeongnu(L) {
  const { b, d } = L;
  place(L, HAM, L => {
    const g = 0, F = 1.75;
    // River wall of coursed stone, terrace behind it.
    outEdges(-7.4, 7.4, -5.2, 3.6).forEach((e, i) => { if (i === 2) return; masonry(b, e, { y0: -4.2, y1: g - .02, course: .7, len: 1.4, hex: 0x9a958a, seed: 7 + i }); e.quad(b, 0, e.len, -9, -4.2, 0, 0x857f75); e.bar(b, -.05, e.len + .05, g - .02, g + .16, -.45, .08, 0xaca79c); });
    addBox(b, -7.3, 7.3, -1, g + .04, -5.2, 3.3, 0xa39b88);
    pavilion(L, { xs: [-3.9, -1.35, 1.35, 3.9], zs: [-2.2, 0, 2.2], F, T: 4.15, foot: () => g + .04, stoneTo: g + .75, paint: true, floor: 0x93775a, over: .7, eave: 1.7, rise: 2.5, gate: [-.7, .7] });
    rearSteps(L, -.65, .65, -2.9, F, g, 0xa8a398, .26);
    // Low steel rail on the river edge, set outside the eaves posts.
    for (const s of [-1, 1]) { const y = g + .16; for (const h of [.5, 1]) ribbon(b, [[s * 7.1, y + h, 3.4], [s * 7.1, y + h, -4.4]], .05, 0x7c7f7c); for (let i = 0; i < 5; i++) addBox(b, s * 7.1 - .03, s * 7.1 + .03, y, y + 1.02, -4.4 + i * 1.95 - .03, -4.4 + i * 1.95 + .03, 0x7c7f7c); }
    for (const h of [.5, 1]) ribbon(b, [[-7.1, g + .16 + h, 3.4], [7.1, g + .16 + h, 3.4]], .05, 0x7c7f7c); for (let i = 1; i < 8; i++) { const x = -7.1 + i * 1.775; addBox(b, x - .03, x + .03, g + .16, g + 1.18, 3.37, 3.43, 0x7c7f7c); }
    // Foot of the cliff right behind the terrace.
    cliff(b, -4.4, 11.8, -5.2, -3, [1.2, 2.8, 3.6, 4.6, 5.3, 4.9, 5.4, 4.2, 3.4, 1.6], 2.9, 82, 0x8f887c);
    // Low lamps in the terrace that wash the timber at night.
    for (const x of [-5.6, 5.6]) for (const z of [-2.9, 2.5]) { addBox(b, x - .12, x + .12, g + .04, g + .18, z - .12, z + .12, 0x4d4f4e); addBox(b, x - .09, x + .09, g + .18, g + .22, z - .09, z + .09, 0xffe0a8, GLOW); }
    for (const x of [-2.6, 0, 2.6]) { addBox(b, x - .11, x + .11, 3.75, 4.02, -.11, .11, 0xffe0a8, GLOW, { bottom: true }); addBox(d, x - .012, x + .012, 4.02, 4.43, -.012, .012, 0x4b3b2e); }
  });
}
