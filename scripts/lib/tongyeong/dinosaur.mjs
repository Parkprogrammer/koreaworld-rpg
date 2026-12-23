// Goseong Dinosaur Museum: a white ribbed vault on the hill crest, open to the south west with a low metal prow on a round court,
// and the 24 m mosaic Brachiosaurus tower beside the path to the north east.
// Plan, vault, ribs, prow, court, red pergola and the place of the tower from an aerial view (viewed only). Three storeys, 24 m tower of
// steel truss and mosaic tile: https://encykorea.aks.ac.kr/Article/E0069246 . Heights of the vault, glazing, doors and colours are estimated.
import { createLeveled, addBox, addStrut, tube, lathe, walls, mulberry32, placedL, lamp, lampPost, GLASS, GLOW } from '../r7-a0/kit.mjs';

const TAU = Math.PI * 2, U = [-.524, .852], V = [.852, .524], END = [13, -29], LEN = 48.7;
export const TOWER = { x: 77, z: -108, y: -.4 };

const MOSAIC = [0xc98a3c, 0xd3a552, 0xb9693a, 0x6f9a5c, 0x4f8a80, 0xd6c79a, 0x9c5a44, 0x86a86a];
/** Lofted animal body in flat mosaic patches. rings = [[x, y, z, ry, rz]] along the spine. */
function loft(b, spine, sides, rng, pick) {
  const n = spine.length, ring = spine.map((p, i) => { const q = spine[Math.max(0, i - 1)], r = spine[Math.min(n - 1, i + 1)], t = [r[0] - q[0], r[1] - q[1]], l = Math.hypot(...t), up = [-t[1] / l, t[0] / l]; // the spine stays in the x, y plane
    return Array.from({ length: sides }, (_, k) => { const a = k / sides * TAU, u = Math.cos(a) * p[3], w = Math.sin(a) * p[4]; return [p[0] + up[0] * u, p[1] + up[1] * u, p[2] + w]; }); });
  for (let i = 0; i + 1 < n; i++) for (let k = 0; k < sides; k++) { const m = (k + 1) % sides; b.pushQuad(0, ring[i][k], ring[i][m], ring[i + 1][m], ring[i + 1][k], pick(i / n, k, rng)); }
  for (const [e, f] of [[0, 1], [n - 1, 0]]) for (let k = 1; k + 1 < sides; k++) b.pushTri(0, ring[e][0], ring[e][f ? k + 1 : k], ring[e][f ? k : k + 1], pick(e / n, k, rng));
}
function brachiosaurus(L) { // faces +x, ground at 0, head top at 24
  const { b, d } = L, rng = mulberry32(44);
  const pick = (t, k, r) => { const belly = k > 4 && k < 9, v = r(); return belly ? (v < .7 ? 0xd6c79a : 0xc9b27c) : v < .42 ? MOSAIC[0] : v < .6 ? MOSAIC[1] : v < .74 ? MOSAIC[2] : v < .86 ? MOSAIC[3] : v < .94 ? MOSAIC[4] : MOSAIC[6]; };
  const key = [[-12.6, 2.2, .12, .12], [-10.5, 2.7, .3, .3], [-8.4, 3.7, .6, .6], [-6.4, 5.1, 1.15, 1.1], [-4.6, 6.2, 1.85, 1.7], [-2.4, 7, 2.35, 2.2], [0, 7.7, 2.5, 2.35], [2.2, 8.7, 2.25, 2.1], [3.8, 10.2, 1.7, 1.55], [4.9, 12.2, 1.25, 1.15], [5.6, 14.4, 1.0, .92], [6.0, 16.6, .84, .78], [6.35, 18.8, .74, .68], [6.75, 20.8, .66, .62], [7.3, 22.2, .66, .62]];
  const spine = []; for (let i = 0; i + 1 < key.length; i++) for (let k = 0; k < 3; k++) { const t = k / 3, p = key[Math.max(0, i - 1)], q = key[i], r = key[i + 1], w = key[Math.min(key.length - 1, i + 2)], c = j => .5 * (2 * q[j] + (r[j] - p[j]) * t + (2 * p[j] - 5 * q[j] + 4 * r[j] - w[j]) * t * t + (3 * q[j] - p[j] - 3 * r[j] + w[j]) * t ** 3); spine.push([c(0), c(1), 0, c(2), c(3)]); }
  spine.push([...key.at(-1).slice(0, 2), 0, .66, .62]); loft(b, spine, 12, rng, pick);
  loft(b, [[6.7, 22.5, 0, .5, .4], [7.2, 22.75, 0, .86, .72], [7.9, 22.95, 0, .95, .78], [8.6, 22.8, 0, .72, .68], [9.3, 22.5, 0, .5, .6], [9.9, 22.3, 0, .4, .5], [10.2, 22.2, 0, .2, .3]], 10, rng, pick); // head
  addBox(b, 7.5, 8.4, 23.6, 24, -.22, .22, 0xb9693a); // nose crest
  for (const s of [1, -1]) { tube(d, [[8.05, 23.2, s * .74], [8.05, 23.2, s * .84]], .14, 0x26292a, { sides: 7 }); addBox(d, 8.8, 10.15, 22.3, 22.35, s * .5 - .02, s * .5 + .03, 0x6b3b30); addBox(d, 9.75, 9.9, 22.55, 22.65, s * .28 - .05, s * .28 + .05, 0x3a2b28); }
  const leg = (x, z, top, r, bend) => { const n = 8, side = 9, pt = t => [x + bend * Math.sin(t * Math.PI) * .5, top * (1 - t), z * (1 + .12 * t)], rr = t => r * (1.25 - .55 * Math.min(1, t * 1.6) + (t > .88 ? .25 : 0));
    for (let i = 0; i < n; i++) for (let k = 0; k < side; k++) { const q = (t, a) => { const p = pt(t); return [p[0] + Math.cos(a) * rr(t), p[1], p[2] + Math.sin(a) * rr(t)]; }, a = k / side * TAU, c = (k + 1) / side * TAU; b.pushQuad(0, q((i + 1) / n, a), q(i / n, a), q(i / n, c), q((i + 1) / n, c), pick(0, 0, rng)); }
    for (let k = -1; k <= 1; k++) addBox(d, x + r * .95, x + r * 1.25, 0, .28, z * 1.12 + k * r * .5 - .14, z * 1.12 + k * r * .5 + .14, 0xd6c79a); };
  leg(3.2, 1.75, 8.6, .82, .7); leg(2.7, -1.75, 8.6, .82, -.5); leg(-3.6, 1.7, 6.6, .86, -.7); leg(-4.1, -1.7, 6.6, .86, .5);
  // Steel truss that carries the body, seen between the legs.
  const st = 0x8b9499, T = [[-.9, -.9], [.9, -.9], [.9, .9], [-.9, .9]];
  for (const [x, z] of T) addStrut(b, [x - .6, -.5, z], [x - .6, 6, z], .13, st);
  for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) { const [x, z] = T[k], [u, w] = T[(k + 1) % 4], y = i * 1.8 + .3; addStrut(i % 2 ? d : b, [x - .6, y, z], [u - .6, y + 1.8, w], .07, st); addStrut(d, [x - .6, y + 1.8, z], [u - .6, y + 1.8, w], .07, st); }
}

const curve = t => s => { let i = 0; while (i < t.length - 2 && s > t[i + 1][0]) i++; const [a, u] = t[i], [c, v] = t[i + 1], k = Math.min(1, Math.max(0, (s - a) / (c - a))), g = k * k * (3 - 2 * k) * .35 + k * .65; return u + (v - u) * g; };
const HALF = curve([[0, 5.2], [.05, 7.6], [.15, 10], [.32, 12.6], [.6, 14.9], [.85, 15.6], [1.05, 15.6]]), RISE = curve([[0, 7], [.05, 9.4], [.15, 12.4], [.32, 15.6], [.6, 18.8], [.85, 20.4], [1.05, 20.8]]), LOW = -4.5;
/** Point of the vault: v along (0 north east, 1 at the open end), a = 0..PI from the south east foot over the top, o outward. */
const shell = (v, a, o = 0) => { const w = HALF(v) + o, h = RISE(v) - LOW + o, c = Math.cos(a), s = Math.sin(a), x = Math.sign(c) * Math.abs(c) ** .82 * w, y = LOW + s ** .74 * h, t = v * LEN; return [END[0] + U[0] * t + V[0] * x, y, END[1] + U[1] * t + V[1] * x]; };
export const outline = () => { const S = [0, .05, .15, .32, .6, .85, 1.02], r = v => [shell(v, 0), shell(v, Math.PI)].map(p => [+p[0].toFixed(2), +p[2].toFixed(2)]), q = S.map(r); return [...q.map(p => p[0]), ...q.reverse().map(p => p[1])]; };

export function dinosaurMuseum() {
  const R = createLeveled({ seed: 6, emissive: [1, .84, .56] }), { b, d } = R, WHITE = 0xd6d7d4, SEAM = 0xaab0b1, RIB = 0x5a6266, STEEL = 0xc3c8c9, PANE = 0x40606b;
  const NV = 16, NA = 20, vAt = i => [0, .02, .05, .1, .15, .22, .3, .38, .46, .54, .62, .7, .78, .86, .93, 1, 1.05][i], aAt = k => Math.PI * k / NA;
  const nrm = (v, a) => { const e = .01, p = shell(v, a), q = shell(Math.min(1.05, v + e), a), r = shell(v, Math.min(Math.PI, a + e)), m = shell(v, Math.max(0, a - e)), A = q.map((x, i) => x - p[i]), B = r.map((x, i) => x - m[i]), n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]], l = Math.hypot(...n) || 1, o = [p[0] - END[0] - U[0] * v * LEN, p[1] - 3, p[2] - END[1] - U[1] * v * LEN], s = Math.sign(n[0] * o[0] + n[1] * o[1] + n[2] * o[2]) || 1; return n.map(x => x / l * s); };
  // White metal skin with fine seams, a plain lining at the open end.
  { const pos = [], nor = [], col = [], idx = [], c = [.66, .67, .65]; for (let i = 0; i <= NV; i++) for (let k = 0; k <= NA; k++) { pos.push(shell(vAt(i), aAt(k))); nor.push(nrm(Math.max(.004, vAt(i)), Math.min(Math.PI - .02, Math.max(.02, aAt(k))))); col.push(c); if (i < NV && k < NA) { const m = i * (NA + 1) + k; idx.push(m, m + 1, m + NA + 2, m, m + NA + 2, m + NA + 1); } } b.pushIndexedMesh(0, pos, nor, col, idx); }
  for (let k = 2; k <= NA - 2; k++) tube(d, Array.from({ length: 9 }, (_, i) => shell(.03 + i * .125, aAt(k), .03)), .035, SEAM, { sides: 3 }); for (let i = 3; i < 14; i++) tube(d, Array.from({ length: 11 }, (_, k) => shell(vAt(i), Math.PI * (.04 + .092 * k), .03)), .04, SEAM, { sides: 3 });
  // Dark ribs that stand out near the open end, and the deep lip.
  const hoop = (v0, v1, o, hex, m = 18) => { for (let k = 0; k < m; k++) { const a = Math.PI * k / m, c = Math.PI * (k + 1) / m, n = nrm(v0, (a + c) / 2); b.pushQuad(0, shell(v0, a, o), shell(v1, a, o), shell(v1, c, o), shell(v0, c, o), hex, n); for (const [v, s] of [[v0, -1], [v1, 1]]) b.pushQuad(0, shell(v, a, -.02), shell(v, a, o), shell(v, c, o), shell(v, c, -.02), hex, [U[0] * s, 0, U[1] * s]); } };
  hoop(.7, .717, .4, RIB); hoop(.86, .877, .4, RIB); hoop(1.03, 1.055, .25, STEEL);
  for (let k = 0; k < 18; k++) { const a = Math.PI * k / 18, c = Math.PI * (k + 1) / 18; b.pushQuad(0, shell(1.055, a, -1), shell(1.055, a, .25), shell(1.055, c, .25), shell(1.055, c, -1), STEEL, [U[0], 0, U[1]]); b.pushQuad(0, shell(.93, a, -1), shell(1.055, a, -1), shell(1.055, c, -1), shell(.93, c, -1), 0xb9b6ac, nrm(.95, (a + c) / 2).map(x => -x)); }
  // Portholes along both sides, frames up close.
  for (const s of [0, 1]) for (let k = 0; k < 12; k++) { const v = .16 + k * .056 + (k > 8 ? .02 : 0), a = s ? Math.PI - .3 : .3, q = [[v - .011, -.028], [v + .011, -.028], [v + .011, .028], [v - .011, .028]], lit = k % 5 === 2; if (Math.abs(v - .708) < .025) continue; b.pushQuad(lit ? GLOW : GLASS, ...q.map(([x, y]) => shell(x, a + y, .06)), lit ? 0xf0dcb0 : 0x33474f, nrm(v, a)); q.forEach((p, i) => { const r = q[(i + 1) % 4]; addStrut(d, shell(p[0], a + p[1], .08), shell(r[0], a + r[1], .08), .07, RIB); }); }
  // North east end: glazed gable with doors under a small canopy.
  const gable = (v, o, hex, lit, cols, rows, dir) => { const f = a => shell(v, a, o), C = f(0), D = f(Math.PI), n = [U[0] * dir, 0, U[1] * dir], M = 16; for (let k = 0; k < M; k++) { const a = Math.PI * k / M / 1, c = Math.PI * (k + 1) / M, p = f(a), q = f(c); b.pushQuad(GLASS, [p[0], LOW, p[2]], p, q, [q[0], LOW, q[2]], hex, n); }
    const W = HALF(v) + o; for (let k = 1; k < cols; k++) { const x = -W + 2 * W * k / cols, t = Math.abs(x / W) ** (1 / .82), top = LOW + (RISE(v) - LOW + o) * Math.sqrt(1 - t * t) ** .74, P = [END[0] + U[0] * v * LEN + V[0] * x + n[0] * .06, END[1] + U[1] * v * LEN + V[1] * x + n[2] * .06]; tube(k % 2 ? d : b, [[P[0], 0, P[1]], [P[0], top, P[1]]], k % 2 ? .06 : .12, STEEL, { sides: 4 }); }
    for (let r = 1; r < rows; r++) { const y = 1 + r * 3.7, k = ((y - LOW) / (RISE(v) - LOW + o)) ** (1 / .74); if (k >= .98) break; const x = Math.sqrt(1 - k * k) ** .82 * W, g = s => [END[0] + U[0] * v * LEN + V[0] * x * s + n[0] * .08, y, END[1] + U[1] * v * LEN + V[1] * x * s + n[2] * .08]; addStrut(b, g(-1), g(1), .16, STEEL); } };
  gable(0, 0, PANE, 0, 6, 3, -1); gable(.93, -1, 0x35505a, 0, 12, 6, 1);
  const N = placedL(R, { x: END[0], z: END[1], y: -1, ry: Math.atan2(-U[0], -U[1]) });
  addBox(N.b, -4.4, 4.4, 3.2, 3.5, 0, 3.6, 0x5f8a6c, 0, { bottom: true }); for (const x of [-4, 4]) addBox(N.b, x - .12, x + .12, -2, 3.2, 3.2, 3.44, STEEL); addBox(N.b, -4.8, 4.8, -3, .06, 0, 4.2, 0xb4ae9f); addBox(N.b, -2.4, 2.4, .1, 2.7, .02, .14, 0xe6d2a6, GLOW); for (const x of [-2.4, -1.2, 0, 1.2, 2.4]) addBox(N.d, x - .05, x + .05, .06, 2.75, .1, .22, STEEL); addBox(N.b, -2.6, 2.6, 2.7, 2.9, .02, .3, STEEL); lamp(N, 0, 3.1, 2, 1.2, .08, .3);
  // Prow: low faceted entrance hall in grey metal, glass sides.
  const y0 = .75, prow = [[-24.2, 10.5], [-21, 29], [-9.4, 27.6], [-.5, 20.2]], hi = [12.2, 6.2, 6.8, 12.6]; walls(prow, (e, i) => { if (i === 3) return; const j = (i + 1) % 4; b.pushQuad(0, e.p(0, -2, 0), e.p(0, y0 + .5, 0), e.p(e.len, y0 + .5, 0), e.p(e.len, -2, 0), 0x8f8a80); b.pushQuad(GLASS, e.p(0, y0 + .5, 0), e.p(0, hi[i] - 1.1, 0), e.p(e.len, hi[j] - 1.1, 0), e.p(e.len, y0 + .5, 0), PANE); b.pushQuad(0, e.p(0, hi[i] - 1.1, .12), e.p(0, hi[i], .12), e.p(e.len, hi[j], .12), e.p(e.len, hi[j] - 1.1, .12), 0xa9b0b2);
    const n = Math.round(e.len / 1.8); for (let k = 0; k <= n; k++) { const t = k / n, s = Math.min(e.len - .06, Math.max(.06, e.len * t)), h = hi[i] + (hi[j] - hi[i]) * t - 1.1; e.bar(k % 2 ? d : b, s - .06, s + .06, y0 + .5, h, 0, .12, STEEL); } e.bar(b, 0, e.len, y0 + 3.1, y0 + 3.35, 0, .1, STEEL); if (i === 1) { e.quad(b, 3.2, 8.2, y0, y0 + 2.9, .1, 0xe6d2a6, GLOW); for (const s of [3.2, 4.45, 5.7, 6.95, 8.2]) e.bar(d, s - .05, s + .05, y0, y0 + 2.9, .1, .2, STEEL); e.bar(b, 2.2, 9.2, y0 + 3.1, y0 + 3.5, 0, 2.6, 0xa9b0b2); } });
  { const P = prow.map(([x, z], i) => [x, hi[i], z]), c = [-15, 12, 19]; for (let i = 0; i < 4; i++) { const p = P[i], q = P[(i + 1) % 4]; b.pushTri(0, p, q, c, [0x8d979b, 0x99a3a6, 0x848e93, 0x848e93][i], [0, 1, 0]); addStrut(d, [p[0], p[1] + .05, p[2]], [c[0], c[1] + .05, c[2]], .08, 0x6f797d); } }
  // Round court with a low curved wall.
  const C = [-19, 21], K = (a, r, y) => [C[0] + Math.cos(a) * r, y, C[1] + Math.sin(a) * r]; lathe(b, ...C, [[16.4, -3], [16.4, y0], [0, y0]], 0xaea99d, { sides: 36 }); for (const r of [12.5, 14.6]) lathe(d, ...C, [[r + .07, y0 + .012], [r, y0 + .012]], 0x8d877b, { sides: 36 });
  for (let k = 0; k < 20; k++) { const a = 1.75 + k * .125, c = a + .125, w = 0xa8745c; b.pushQuad(0, K(a, 16.4, -3), K(c, 16.4, -3), K(c, 16.4, y0 + .95), K(a, 16.4, y0 + .95), w, [Math.cos(a), 0, Math.sin(a)]); b.pushQuad(0, K(a, 16, y0), K(c, 16, y0), K(c, 16, y0 + .95), K(a, 16, y0 + .95), w, [-Math.cos(a), 0, -Math.sin(a)]); b.pushQuad(0, K(a, 16, y0 + .95), K(c, 16, y0 + .95), K(c, 16.4, y0 + .95), K(a, 16.4, y0 + .95), 0xc3b8a6, [0, 1, 0]); }
  // Red brick terrace with a timber pergola on the south.
  const G = placedL(R, { x: -2.5, z: 34, y: -.4, ry: .1 }); addBox(G.b, -7.6, 7.6, -5, .05, -9, 9, 0xa56a55); for (let k = 1; k < 9; k++) addBox(G.d, -7.6, 7.6, .05, .06, -9 + k * 2 - .04, -9 + k * 2 + .04, 0x8b5644); for (let i = 0; i < 4; i++) { const x = -6.6 + i * 4.4; for (let k = 0; k < 4; k++) addBox(G.b, x - .14, x + .14, 0, 3, -8 + k * 5.33 - .14, -8 + k * 5.33 + .14, 0x9c5a45); addBox(G.b, x - .1, x + .1, 3, 3.26, -9, 9, 0xa8624b, 0, { bottom: true }); } for (let k = 0; k < 13; k++) addBox(G.b, -7.6, 7.6, 3.26, 3.44, -8.8 + k * 1.46 - .06, -8.8 + k * 1.46 + .06, 0xb06a52, 0, { bottom: true });
  for (const [x, z] of [[-4.4, -4], [0, 1.4], [4.4, 5]]) { addBox(G.b, x - .9, x + .9, .4, .48, z - .25, z + .25, 0x9a7555, 0, { bottom: true }); for (const o of [-.7, .7]) addBox(G.d, x + o - .06, x + o + .06, 0, .4, z - .2, z + .2, STEEL); }
  for (const p of [[-34, 26], [-24, 36.5], [22, -36]]) lampPost(R, p[0], p[1], 4.2, p[1] < 0 ? -1.4 : y0);
  // Tower on a stepped star shaped base.
  const T = placedL(R, { x: TOWER.x, y: TOWER.y, z: TOWER.z, ry: 2.2 }); lathe(b, TOWER.x, TOWER.z, [[10.6, TOWER.y - 7], [10.6, TOWER.y], [9, TOWER.y]], 0x8d8796, { sides: 9, hard: true }); lathe(b, TOWER.x, TOWER.z, [[9, TOWER.y], [9, TOWER.y + .45], [0, TOWER.y + .5]], 0xb7b0a1, { sides: 9, hard: true });
  brachiosaurus(placedL(T, { y: .5 }));
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + .3, x = TOWER.x + Math.cos(a) * 7.4, z = TOWER.z + Math.sin(a) * 7.4; addBox(b, x - .22, x + .22, TOWER.y + .5, TOWER.y + .72, z - .22, z + .22, 0xffe6b8, GLOW); }
  return R;
}
