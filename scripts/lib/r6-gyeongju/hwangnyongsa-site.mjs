// Hwangnyongsa site: base of the nine-storey wooden pagoda and of the main golden hall behind it.
// Published: pagoda 7 by 7 bays, eight stones a side about 1 m across with a covered core stone in the
// middle, golden hall 9 by 4 bays with the pedestals of three great images, hall north of the pagoda
// (encykorea.aks.ac.kr E0065126, E0065131). Pagoda side 22.2 m from published surveys.
// Place, spacing of the two bases (49 m), terrace sizes, the pairs of front stairs and the narrow outer
// ring of stones at the hall were checked against an aerial view (view only).
// Estimated: terrace heights, single stones, paths, boards, lamps.
import { createLeveled, addBox, ribbon, mulberry32, GLOW } from '../leveled-kit.mjs';
import { tone } from './hanok.mjs';
import { TURF, stone } from './parts.mjs';

const G = [0xa8a193, 0x9b9485, 0xb2ab9d, 0x918a7c, 0xa39b8a];
// low = ground at the corners NW, NE, SE, SW; the terrain falls to the east under the hall.
export const T = { pagoda: { x: 0, z: 0, X: 14.1, Z: 13.6, y: 1.9, low: [1.5, -.8, -.3, 0] }, hall: { x: .95, z: -46.9, X: 26.6, Z: 13.9, y: 3.3, low: [2.9, -2, -3.1, 2.7] } };

/** Turf terrace: grass top, a row of face stones, earth slope outside. */
function terrace({ b, d }, { x: ox, z, X, Z, y, low }, r) {
  const n = 6, m = Math.round(n * Z / X) || 1; // top in patches of slightly different turf
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = (u, v) => [ox - X + 2 * X * u / n, y, z - Z + 2 * Z * v / m]; b.pushQuad(0, p(i, j), p(i, j + 1), p(i + 1, j + 1), p(i + 1, j), tone((i + j) % 2 ? TURF : 0x918d61, .95 + r() * .1), [0, 1, 0]); }
  const c = [[-X, -Z], [X, -Z], [X, Z], [-X, Z]];
  c.forEach(([x, w], i) => { const [u, v] = c[(i + 1) % 4], out = (p, q, g) => { const o = .5 + (y - g) * .85; return [ox + p + Math.sign(p) * o, g - .5, z + q + Math.sign(q) * o]; };
    b.pushQuad(0, [ox + x, y - .5, z + w], [ox + u, y - .5, z + v], out(u, v, low[(i + 1) % 4]), out(x, w, low[i]), tone(TURF, .88), [(x + u) ? Math.sign(x + u) : 0, 1.2, (w + v) ? Math.sign(w + v) : 0]);
    b.pushQuad(0, [ox + x, y - .55, z + w], [ox + u, y - .55, z + v], [ox + u, y, z + v], [ox + x, y, z + w], 0x77754e, [Math.sign(Math.round(x + u)), 0, Math.sign(Math.round(w + v))]);
    const L = Math.hypot(u - x, v - w), k = Math.round(L / 1.9), dx = (u - x) / L, dz = (v - w) / L, nx = dz, nz = -dx;
    for (let s = 0; s < k; s++) { if (r() < .07) continue; const a = L * (s + .04 + r() * .05) / k, q = L * (s + .97 - r() * .05) / k, g = y - .04 + r() * .1, f = .12 + r() * .16, hex = G[Math.floor(r() * 5)], P = (t, h, f2) => [ox + x + dx * t + nx * f2, h, z + w + dz * t + nz * f2];
      b.pushQuad(0, P(a, y - .72, f + .05), P(q, y - .72, f + .05), P(q, g, f), P(a, g, f), hex, [nx, 0, nz]); b.pushQuad(0, P(a, g, f), P(q, g, f), P(q, g, -.42), P(a, g, -.42), tone(hex, 1.08), [0, 1, 0]);
      d.pushQuad(0, P(a, y - .72, f), P(a, g, f), P(a, g, -.42), P(a, y - .72, -.42), tone(hex, .8)); d.pushQuad(0, P(q, y - .72, f), P(q, g, f), P(q, g, -.42), P(q, y - .72, -.42), tone(hex, .8)); }
  });
}
/** Steps left in the middle of a side; dir +1 south, -1 north. */
function steps(b, { z, Z, y }, x, w, dir, r, lo) { const n = Math.ceil((y - lo - .6) / .22); for (let i = 0; i < n; i++) { const q = z + dir * (Z + .2 + i * .42), h = y - .16 - i * .22; addBox(b, x - w, x + w, h - .5, h, Math.min(q, q + dir * .44), Math.max(q, q + dir * .44), tone(G[i % 5], .96 + r() * .08)); } }

export function build() {
  const L = createLeveled({ flat: true, emissive: [1, .82, .56], matte: { rough: .95, metal: 0 } }), { b, d } = L, r = mulberry32(645), pick = () => G[Math.floor(r() * 5)];
  const pg = T.pagoda, gh = T.hall;
  terrace(L, pg, r); terrace(L, gh, r);
  for (const x of [-6.1, 6.1]) { steps(b, pg, x, 1, 1, r, -.5); steps(b, pg, x, 1, -1, r, x < 0 ? .7 : -.6); steps(b, gh, x - .8, 1.1, 1, r, x < 0 ? 1.9 : .3); }
  // 64 pagoda stones on a 3.17 m grid, large flat-topped boulders of uneven shape.
  let k = 0;
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { k++; if (k === 12 || k === 50) continue; const x = (i - 3.5) * 3.17 + (r() - .5) * .16, z = (j - 3.5) * 3.17 + (r() - .5) * .16; if (Math.abs(x) < 2 && Math.abs(z) < 2) { stone(b, x, z, pg.y - .2, pg.y + .16, .55, .5, pick(), { sides: 6, seed: k }); continue; } const R = .62 + r() * .26; stone(b, x, z, pg.y - .25, pg.y + .2 + r() * .16, R, R * (.8 + r() * .3), pick(), { sides: 6, seed: k, turn: r() * 3 }); }
  // Core stone and the big stone laid over it.
  stone(b, 0, 0, pg.y - .1, pg.y + .62, 2.25, 1.65, 0x9c9586, { sides: 9, seed: 91, jit: .12, taper: .93 }); stone(b, .1, -.05, pg.y + .6, pg.y + 1.5, 1.5, 1.2, 0xada595, { sides: 8, seed: 92, jit: .2, taper: .74 });
  for (const [x, z] of [[-1.6, .3], [1.65, -.35]]) d.pushQuad(0, [x - .16, pg.y + .68, z - .12], [x - .16, pg.y + .68, z + .12], [x + .16, pg.y + .68, z + .12], [x + .16, pg.y + .68, z - .12], 0x5e584e, [0, 1, 0]);
  // Golden hall: 10 by 5 column stones and the pedestal row behind the middle.
  for (let i = 0; i < 10; i++) for (let j = 0; j < 5; j++) { k++; const x = (i - 4.5) * 5.03 - .8, z = -49.3 + (j - 2) * 4.95; if (j === 2 && i > 1 && i < 8 || r() < .05) continue; const R = .68 + r() * .24; stone(b, x + (r() - .5) * .2, z + (r() - .5) * .2, gh.y - .25, gh.y + .18 + r() * .16, R, R * (.82 + r() * .3), pick(), { sides: 6, seed: k, turn: r() * 3 }); }
  // Narrow outer ring, mostly half sunk.
  for (const [n, f] of [[11, i => [(i - 5) * 4.95 - .4, -35.4]], [6, i => [-25.2, -59 + i * 4.8]], [6, i => [24.4, -59 + i * 4.8]]]) for (let i = 0; i < n; i++) { k++; if (r() < .12) continue; const [x, z] = f(i); stone(b, x, z, gh.y - .2, gh.y + .1 + r() * .1, .5, .44, pick(), { sides: 5, seed: k, turn: r() * 3 }); }
  const HX = -.8, HZ = -51.4;
  const sock = (x, z, w, l, y) => { d.pushQuad(0, [x - w, y, z - l], [x - w, y, z + l], [x + w, y, z + l], [x + w, y, z - l], 0x4f4a41, [0, 1, 0]); };
  for (const [x, rx, rz, h, s] of [[0, 2.15, 1.75, 1.15, 201], [-6, 1.8, 1.45, .95, 202], [6, 1.85, 1.5, 1, 203]]) { stone(b, HX + x, HZ - .6, gh.y - .3, gh.y + h, rx, rz, 0xa69e8e, { sides: 9, seed: s, jit: .13, taper: .86 }); for (const q of [-.42, .42]) sock(HX + x + q * rx, HZ - .4, .2, .34, gh.y + h * 1.075); sock(HX + x, HZ - .4 - rz * .5, .28, .16, gh.y + h * 1.07); }
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { k++; stone(b, HX + s * (9.4 + i * 1.75), HZ - 1.3 + (i % 2) * 1.5, gh.y - .2, gh.y + .42 + r() * .2, .72, .6, pick(), { sides: 6, seed: k }); sock(HX + s * (9.4 + i * 1.75), HZ - 1.3 + (i % 2) * 1.5, .11, .11, gh.y + .66); }
  // Low kerb lines that lead from both stairs to the south, as laid on the site.
  for (const x of [-6.1, 6.1]) for (let i = 0; i < 6; i++) addBox(b, x - .14, x + .14, -.6, .1 - i * .01, 16.6 + i * 1.1, 17.62 + i * 1.1, tone(G[i % 5], .95));
  addBox(b, -10.4, 6.4, -.6, .08, 17.0, 17.2, G[1]);
  // Site board at the south, small board at the hall, low lamps.
  const board = (x, z, y, w) => { for (const s of [-1, 1]) addBox(b, x + s * w - .06, x + s * w + .06, y - 1.2, y + 1.5, z - .06, z + .06, 0x5b4c3c); addBox(b, x - w, x + w, y + .7, y + 1.45, z - .07, z + .07, 0x6d5c4a); b.pushQuad(0, [x - w + .1, y + .77, z + .08], [x + w - .1, y + .77, z + .08], [x + w - .1, y + 1.38, z + .08], [x - w + .1, y + 1.38, z + .08], 0xd3cdbe, [0, 0, 1]);
    for (let i = 0; i < 4; i++) d.pushQuad(0, [x + .1, y + 1.26 - i * .12, z + .09], [x + w - .25 - (i % 2) * .2, y + 1.26 - i * .12, z + .09], [x + w - .25 - (i % 2) * .2, y + 1.3 - i * .12, z + .09], [x + .1, y + 1.3 - i * .12, z + .09], 0x6b655b, [0, 0, 1]); d.pushQuad(0, [x - w + .2, y + .85, z + .09], [x - .1, y + .85, z + .09], [x - .1, y + 1.3, z + .09], [x - w + .2, y + 1.3, z + .09], 0x9aa08a, [0, 0, 1]); };
  board(10.4, 20.4, .1, 1.3);
  for (const [x, z] of [[-8, 20], [8, 20], [-18, 17.2], [17.6, 17.2], [17.8, 2]]) { const y = 0; addBox(b, x - .1, x + .1, y - .7, y + .55, z - .1, z + .1, 0x4e4f4b); addBox(b, x - .08, x + .08, y + .55, y + .68, z - .08, z + .08, 0xe9d7ae, GLOW); }
  // Rope line along the south side of the pagoda base.
  for (const s of [-1, 1]) { for (let i = 0; i < 5; i++) { const x = s * (8 + i * 1.6); addBox(b, x - .05, x + .05, -.8, .6, 18.1, 18.2, 0x6b5a46); } ribbon(b, Array.from({ length: 9 }, (_, i) => [s * (8 + i * .8), i % 2 ? .46 : .53, 18.15]), .045, 0x8f7f64); }
  return L;
}
const boxP = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], A = T.pagoda, B = T.hall;
const box = (t, e = 0) => boxP(t.x - t.X, t.x + t.X, t.z - t.Z, t.z + t.Z + e), run = (x, w, z0, z1) => boxP(x - w, x + w, Math.min(z0, z1), Math.max(z0, z1));
export const plat = [
  { pts: box(A), h: A.y }, { pts: box(B), h: B.y },
  ...[-6.1, 6.1].flatMap(x => [
    { pts: run(x, 1, A.Z, A.Z + 4), slope: [A.y, -.5, -A.Z, 0, 0] }, { pts: run(x, 1, -A.Z - 4, -A.Z), slope: [A.y, .5, A.Z, 0, 0] },
    { pts: run(x - .8, 1.1, B.z + B.Z, B.z + B.Z + 5), slope: [B.y, -.5, -(B.z + B.Z), 0, 0] }]),
];
export const coll = [
  { pts: boxP(-2.1, 2.1, -1.5, 1.5), h: A.y + .65 }, { pts: boxP(-1.2, 1.3, -1, 1), h: A.y + 1.5 },
  ...[[0, 2, 1.15], [-6, 1.6, .95], [6, 1.7, 1]].map(([x, w, h]) => ({ pts: boxP(x - .8 - w, x - .8 + w, -53.4, -50.7), h: B.y + h })),
  { pts: boxP(9, 11.8, 20.3, 20.5), h: 1.5 },
];
