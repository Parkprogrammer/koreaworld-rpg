// The halls of Garak Market (가락시장) as they stand: arched sheds open at both ends, the big produce hall with its open dock and auction floor,
//   and Garak Mall with a ground floor to walk into. Drawn in the chunk worker into the walls of the tile, in place of the closed boxes the map
//   gives, so it costs no draw of its own and is there from afar. Plan and sources: garak-plan.js. Stairs, posts and goods: public/markets/garak.js.
import { toLocal, toWorld, yard, ROWS, BAYS, HALL, STORES, COLUMNS, MALL, SHOPS, U } from './garak-plan.js';
const { sin, cos, PI, abs, hypot, min, max } = Math, TILES = new Set(['23,15', '23,16', '24,15', '24,16']);
const lin = h => [16, 8, 0].map(b => { const v = (h >> b & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const ROOF = [0x39464a, 0x3e4d4c, 0x35474f, 0x455052].map(lin), IN = lin(0xcdd4ce), TRIM = lin(0x8fb39a), WHITE = lin(0xe4e6e2), RIB = lin(0x3d4649), POST = lin(0xc9cdca), STEEL = lin(0x9aa3a2), GREEN = lin(0x4f8f6d), LEAN = lin(0x5c9a80);
const FASCIA = [0x9aa53c, 0x8a9a38, 0x4fa88f, 0x3f9a86, 0xa6ab45].map(lin), SOFFIT = lin(0x4d5350), DECK = lin(0x8b8e8a), WALL = lin(0x8e938b), DOOR = lin(0x4f6a60), CURTAIN = lin(0x2c7a5f), DARK = lin(0x2d3638), UNIT = lin(0xd9dbd6), YELLOW = lin(0xe0b12a), BASE = lin(0x9a9c97), CLAD = [lin(0x868e93), lin(0x798287)], PINK = lin(0xc7668a), GLASS = lin(0x33474f), GRASS = lin(0x5f7446);
const PAINT = 5000;   // the wall shader leaves this one as plain paint, without windows, stains or bricks (as aewoljeong.js)
const inner = b => { let s = 0, t = 0; const P = b.pts, n = P.length / 2; for (let i = 0; i < n; i++) { const [a, c] = toLocal(P[2 * i], P[2 * i + 1]); s += a / n; t += c / n; } return [s, t]; };
const tileOf = (s, t) => toWorld(s, t).map(v => Math.floor(v / 500)).join(',');
const onSite = (s, t) => s > -230 && s < 300 && t > -212 && t < 276;

let fresh = '', bare = '';   // the tile whose sheds are still to be drawn: all of its bays go in with the first shed of the map
/** before the tile is built: the shop rows are one storey high, not the two or three the map guesses */
export function lowerShops(ch) {
  const key = ch.tx + ',' + ch.tz; if (!TILES.has(key)) return; fresh = bare = key;
  for (const b of ch.buildings) { const [s, t] = inner(b); if (s > -228 && s < 218 && t > SHOPS.t0 && t < SHOPS.t1 && b.h > SHOPS.h) b.h = SHOPS.h; }
}

/** draws the hall that stands for building b; true: the box of the map is left out */
export function garakHall(key, b, B, coll) {
  if (!TILES.has(key)) return false; const [s, t] = inner(b); if (!onSite(s, t)) return false;
  const near = !!coll, K = pen(B, near);
  if (bare === key) { bare = ''; for (const m of SHOPS.mid) if (tileOf((m[0] + m[1]) / 2, (m[2] + m[3]) / 2) === key) middle(K, m, near); }
  if (t > 112 && t < 122 && s < 217) return true;                           // the lean-to roofs in front of row C: drawn with the row
  const row = ROWS.find(r => t > r.t0 && t < r.t1);
  if (row && s < 224) { if (fresh === key) { fresh = ''; for (const q of BAYS) if (tileOf((q.s0 + q.s1) / 2, (q.row.t0 + q.row.t1) / 2) === key) shed(K, q, near, coll); } return true; }
  if (abs(t) < 20 && abs(s) < 20) { hall(K, near, coll); return true; }
  if (s > 240 && t > 60 && t < 190 && b.pts.length > 30) { mall(K, near, coll); return true; }
  return false;
}

// ---- quads in local metres
function pen(B, near) {
  const v = (s, y, t, a, c, d, col) => { const [x, z] = toWorld(s, t); return B.v(x, y, z, a * U[0] - d * U[1], c, a * U[1] + d * U[0], col, PAINT); };
  /** four corners [s, y, t] counter-clockwise seen from the normal n, or either way round: the order is put right */
  const face = (P, n, col, c2 = col) => { const [a, b, c] = P, e = b.map((q, i) => q - a[i]), f = c.map((q, i) => q - a[i]), g = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], ok = g[0] * n[0] + g[1] * n[1] + g[2] * n[2] > 0, Q = ok ? P : [...P].reverse();
    const I = Q.map((p, i) => v(...p, ...n, (ok ? i : 3 - i) < 2 ? col : c2)); B.q(...I); };
  const box = (s0, s1, y0, y1, t0, t1, col, { top = true, low = true, c2 = null } = {}) => {
    face([[s0, y0, t1], [s1, y0, t1], [s1, y1, t1], [s0, y1, t1]], [0, 0, 1], col); face([[s0, y0, t0], [s1, y0, t0], [s1, y1, t0], [s0, y1, t0]], [0, 0, -1], col);
    face([[s0, y0, t0], [s0, y0, t1], [s0, y1, t1], [s0, y1, t0]], [-1, 0, 0], col); face([[s1, y0, t0], [s1, y0, t1], [s1, y1, t1], [s1, y1, t0]], [1, 0, 0], col);
    if (top) face([[s0, y1, t0], [s1, y1, t0], [s1, y1, t1], [s0, y1, t1]], [0, 1, 0], c2 || col); if (low) face([[s0, y0, t0], [s1, y0, t0], [s1, y0, t1], [s0, y0, t1]], [0, -1, 0], c2 || col);
  };
  return { v, face, box, near };
}

// what the road view of June 2026 shows: an ivory rim under a mint edge, dark ribbed sheets in the arch, sea green canvas under it, heavy green
//   curtains tied back to the posts, closed ribbed walls at the ends of a run, and hardly any light inside
const RIM = lin(0xd6d2c2), MINT = lin(0x79ab93), RIBS = [0x22332f, 0x34504a, 0x293f3a, 0x1f2e2b].map(lin), CANVAS = [0x2c8c79, 0x349683, 0x277f6f, 0x3f9c8a].map(lin), CLOTH = [0x1f7358, 0x1b6650, 0x2a7f66].map(lin), INSIDE = lin(0x5d6862), BEAM = lin(0x4a5450), POSTS = lin(0x858c86), SIDE = [0x2f6a5d, 0x27584d, 0x387869].map(lin);
const tone = (c, k) => c.map(v => min(1, v * k)), chance = (a, b) => { const v = sin(a * 91.7 + b * 47.3) * 9631.7; return v - Math.floor(v); };
/** how the front of a bay stands: open right up to the arch, canvas under the arch, or one half drawn shut. side 0 north, 1 south */
export const frontOf = (b, side) => { const v = chance(b.i + (b.row.id === 'A' ? 0 : b.row.id === 'B' ? 40 : 90), side + 1); return v < .3 ? 'high' : v < .78 ? 'canvas' : 'half'; };

function shed(K, bay, near, coll) {
  const { row, s0, s1, i, first, last } = bay, y = yard((s0 + s1) / 2), { t0, t1, eave, crown } = row, N = near ? 9 : 5, w = s1 - s0, rise = crown - eave, R = (w * w / 4 + rise * rise) / (2 * rise), A = Math.asin(w / 2 / R), m = (s0 + s1) / 2, cy = y + crown - R, over = 1.1, a0 = t0 - over, a1 = t1 + over, C = ROOF[(i * 7 + (row.id === 'C' ? i >> 2 : 0)) % 4], thick = .34;
  const at = (k, r) => { const a = -A + 2 * A * k / N; return [m + sin(a) * r, cy + cos(a) * r, sin(a), cos(a)]; }, under = s => cy + Math.sqrt(max(0, (R - thick) ** 2 - (s - m) ** 2)), lo = y + eave - .5;
  for (let k = 0; k < N; k++) {
    const p = at(k, R), q = at(k + 1, R), nx = (p[2] + q[2]) / 2, ny = (p[3] + q[3]) / 2, l = hypot(nx, ny), rib = near && k % 2 ? tone(C, .88) : C;
    K.face([[p[0], p[1], a0], [q[0], q[1], a0], [q[0], q[1], a1], [p[0], p[1], a1]], [nx / l, ny / l, 0], rib);
    const e = at(k, R - thick), f = at(k + 1, R - thick), e2 = at(k, R - .09), f2 = at(k + 1, R - .09);
    K.face([[e[0], e[1], a0], [f[0], f[1], a0], [f[0], f[1], a1], [e[0], e[1], a1]], [-nx / l, -ny / l, 0], tone(INSIDE, near ? .8 + chance(k, i) * .3 : 1));
    for (const [z, n] of [[a0, -1], [a1, 1]]) { K.face([[e[0], e[1], z], [f[0], f[1], z], [f2[0], f2[1], z], [e2[0], e2[1], z]], [0, 0, n], tone(RIM, near ? .86 + chance(k, i + n) * .2 : 1)); K.face([[e2[0], e2[1], z], [f2[0], f2[1], z], [q[0], q[1], z], [p[0], p[1], z]], [0, 0, n], MINT); }
  }
  // the sheets in the arch, each rib its own strip, and the canvas or the curtains under them
  for (const [side, z, n] of [[0, t0, -1], [1, t1, 1]]) {
    const kind = frontOf(bay, side), ribs = near ? 9 : 5, z1 = z + n * .05;
    for (let k = 0; k < ribs; k++) { const a = s0 + w * k / ribs, b = s0 + w * (k + 1) / ribs, c = RIBS[near ? (k % 2) + (chance(i, k) < .2 ? 2 : 0) : 0]; for (const h of near ? [1, -1] : [1]) K.face([[a, lo, z], [b, lo, z], [b, max(lo, under(b)), z], [a, max(lo, under(a)), z]], [0, 0, n * h], h > 0 ? c : tone(c, .7)); }
    if (kind !== 'high') {                                                 // canvas on a frame, faded and stained in patches
      const y1 = lo + .55, y0 = y + 3.55, P = near ? 2 : 1; for (let k = 0; k < P; k++) { const a = s0 + .16 + (w - .32) * k / P, b = s0 + .16 + (w - .32) * (k + 1) / P, c = tone(CANVAS[Math.floor(chance(i * 3 + k, side) * 4)], .82 + chance(k, i) * .3);
        K.face([[a, y0, z1], [b, y0, z1], [b, y1, z1], [a, y1, z1]], [0, 0, n], tone(c, .84), c); if (!near) continue;
        K.face([[a, y0, z1 - n * .02], [b, y0, z1 - n * .02], [b, y1, z1 - n * .02], [a, y1, z1 - n * .02]], [0, 0, -n], tone(c, .5)); if (k) K.box(a - .035, a + .035, y0, y1, z1 - .04, z1 + .04, POSTS, { top: false, low: false }); }
      K.box(s0, s1, y0 - .1, y0, z1 - .05, z1 + .05, BEAM);
    }
    if (!near) continue;
    // curtains: deep folds, one shade in the hollow and one on the ridge, a darker wet hem
    const top = y + (kind === 'high' ? eave - .5 : 3.5), folds = (a, b) => { const c = CLOTH[(i + side) % 3], F = 1, q = z1 + n * .16, g = k => q + n * (k % 2 ? .1 : -.06) * (.7 + .6 * chance(k, i)); for (let k = 0; k < F; k++) { const x0 = a + (b - a) * k / F, x1 = a + (b - a) * (k + 1) / F, d = (g(k + 1) - g(k)) * n, l = hypot(x1 - x0, d), sh = k % 2 ? .72 : 1.12;
      for (const h of [1, -1]) K.face([[x0, y + .06, g(k)], [x1, y + .06, g(k + 1)], [x1, top, q + (g(k + 1) - q) * .5], [x0, top, q + (g(k) - q) * .5]], [-d / l * h * (x1 > x0 ? 1 : -1), 0, n * (x1 - x0) / l * h], tone(c, sh * .72 * (h > 0 ? 1 : .55)), tone(c, sh * (h > 0 ? 1 : .55))); } };
    const south = row.id === 'C' && side === 1, wide = south ? 1.5 : .9 + chance(i, side + 9) * .7; folds(s0 + .18, s0 + .18 + (kind === 'half' ? w * .36 : wide)); folds(s1 - .18 - wide, s1 - .18);
    if (kind === 'half') clear(coll, s0, s0 + .18 + w * .36, z - .12, z + .3, y + 3.5);
  }
  for (const z of [t0, t1]) K.box(s0, s1, lo - .3, lo, z - .12, z + .12, BEAM);
  K.box(s0 - .16, s0 + .16, y + eave - .4, y + eave + .16, a0, a1, RIM); if (last) K.box(s1 - .16, s1 + .16, y + eave - .4, y + eave + .16, a0, a1, RIM);   // gutter between two arches
  const D = t1 - t0, n = Math.round(D / 10); for (let j = 0; j <= n; j++) { const t = t0 + .25 + (D - .5) * j / n; for (const s of last ? [s0, s1] : [s0]) { K.box(s - .15, s + .15, y - .3, y + eave - .3, t - .15, t + .15, POSTS, { top: false, low: false }); if (near && (j === 0 || j === n)) { K.box(s - .19, s + .19, y, y + .95, t - .19, t + .19, lin(0x8d8f86), { low: false }); } }
    if (near && j && j < n) { K.box(s0, s1, y + eave - .2, y + eave - .08, t - .05, t + .05, BEAM); } }
  // the closed walls at both ends of a run
  for (const [on, s, d] of [[first, s0, -1], [last, s1, 1]]) if (on) { const P = near ? 6 : 1; for (let k = 0; k < P; k++) { const a = t0 + D * k / P, b = t0 + D * (k + 1) / P, c = tone(SIDE[near ? (k % 2 ? 1 : 0) + (chance(k >> 2, i) < .3 ? 1 : 0) : 0], near ? .85 + chance(k >> 1, i + 3) * .35 : 1), x = s + d * .17; K.face([[x, y - .2, a], [x, y - .2, b], [x, y + eave - .3, b], [x, y + eave - .3, a]], [d, 0, 0], tone(c, .7), c); K.face([[s + d * .15, y - .2, a], [s + d * .15, y - .2, b], [s + d * .15, y + eave - .3, b], [s + d * .15, y + eave - .3, a]], [-d, 0, 0], tone(c, .45)); }
    if (near) K.box(s + d * .17 - .05, s + d * .17 + .05, y + 2.2, y + 2.32, t0, t1, BEAM); clear(coll, s - .2, s + .2, t0, t1, y + eave); }
  // lean-to roofs of row C: canvas on pipes, sagging between them, in front of the stands in the south and towards the hall in the north
  if (row.id === 'C') for (const [z, n, on, tint] of [[t0, -1, i % 5 !== 3, 1], [t1, 1, true, 0]]) if (on) { const h0 = y + 3.55, h1 = y + 2.85, z1 = z + n * 4.4, a = s0 + .3, b = s1 - .3, P = near ? 2 : 1, c0 = CANVAS[(i + tint) % 4]; for (let k = 0; k < P; k++) { const x0 = a + (b - a) * k / P, x1 = a + (b - a) * (k + 1) / P, c = tone(c0, .78 + chance(k, i + tint * 9) * .36), sag = near ? .12 : 0, zm = (z + z1) / 2, hm = (h0 + h1) / 2 - sag;
      for (const [p, q, hp, hq, e] of near ? [[z, zm, h0, hm, 1.05], [zm, z1, hm, h1, .92]] : [[z, z1, h0, h1, 1]]) { K.face([[x0, hp, p], [x1, hp, p], [x1, hq, q], [x0, hq, q]], [0, .98, .19 * n], tone(c, e)); K.face([[x0, hp - .03, p], [x1, hp - .03, p], [x1, hq - .03, q], [x0, hq - .03, q]], [0, -.98, -.19 * n], tone(c, .95)); }
      if (near) K.face([[x0, h1 - .1 - .22 * chance(k + 3, i), z1], [x1, h1 - .1 - .22 * chance(k + 4, i), z1], [x1, h1, z1], [x0, h1, z1]], [0, 0, n], tone(c, .8)); if (near) K.face([[x0, h1 - .12, z1 - n * .01], [x1, h1 - .12, z1 - n * .01], [x1, h1, z1 - n * .01], [x0, h1, z1 - n * .01]], [0, 0, -n], tone(c, .5)); }
    K.box(a, b, h1 - .07, h1, z1 - .03, z1 + .03, POSTS); for (const s of [a + .1, b - .1]) K.box(s - .03, s + .03, y - .3, h1 - .05, z1 - .1, z1 - .04, POSTS, { top: false, low: false }); }
}

const clear = (coll, s0, s1, t0, t1, top) => { if (!coll) return; const P = [[s0, t0], [s1, t0], [s1, t1], [s0, t1]].flatMap(p => toWorld(...p)), X = P.filter((_, i) => !(i & 1)), Z = P.filter((_, i) => i & 1); coll.push({ pts: new Float32Array(P), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top, fittedRoof: true }); };

function hall(K, near, coll) {
  const { s0, s1, t0, t1, soffit, top, bay, dock, floor: f } = HALL, y0 = yard(s0), H = 18.8, so = H + soffit, hi = H + top;
  K.face([[s0, hi - .7, t0], [s1, hi - .7, t0], [s1, hi - .7, t1], [s0, hi - .7, t1]], [0, 1, 0], DECK);
  const cut = [[s0, f.s0, t0, t1], [f.s1, s1, t0, t1], [f.s0, f.s1, t0, f.t0], [f.s0, f.s1, f.t1, t1]];          // the ceiling, higher over the auction floor
  for (const [a, b, c, d] of cut) K.face([[a, so, c], [b, so, c], [b, so, d], [a, so, d]], [0, -1, 0], SOFFIT);
  const up = hi - .9; K.face([[f.s0, up, f.t0], [f.s1, up, f.t0], [f.s1, up, f.t1], [f.s0, up, f.t1]], [0, -1, 0], SOFFIT);
  for (const [a, b, c, d, n] of [[f.s0, f.s1, f.t0, f.t0, [0, 0, 1]], [f.s0, f.s1, f.t1, f.t1, [0, 0, -1]], [f.s0, f.s0, f.t0, f.t1, [1, 0, 0]], [f.s1, f.s1, f.t0, f.t1, [-1, 0, 0]]]) K.face([[a, so, c], [b, so, d], [b, up, d], [a, up, c]], n, WALL);
  // coloured panels of the fascia with vegetable shapes painted on them (simple leaves and rounds, not the real drawings)
  const panel = (a, b, side, i) => { const c = FASCIA[(i * 3 + (i >> 2)) % 5], P = (q, h, o = 0) => side === 0 ? [q, h, t0 - o] : side === 1 ? [q, h, t1 + o] : side === 2 ? [s0 - o, h, q] : [s1 + o, h, q], n = [[0, 0, -1], [0, 0, 1], [-1, 0, 0], [1, 0, 0]][side];
    K.face([P(a, so), P(b, so), P(b, hi), P(a, hi)], n, c); K.face([P(a, hi - .02, .06), P(b, hi - .02, .06), P(b, hi + .16, .06), P(a, hi + .16, .06)], n, WHITE);
    if (!near) return; K.face([P(a, so, .05), P(b, so, .05), P(b, so + .22, .05), P(a, so + .22, .05)], n, WHITE);
    const m = (a + b) / 2 + ((i * 37) % 10 - 5) * .3, h = (so + hi) / 2 + .1, lt = c.map(v => min(1, v * 1.7 + .05)), k = i % 3, L = 7;
    if (k < 2) for (let j = 0; j < 3; j++) { const a0 = -.75 + j * .75, w = k ? .34 : .5, l = 1.05; K.face([P(m + sin(a0) * .05, h - .85, .03), P(m + sin(a0) * l * .5 + cos(a0) * w, h - .85 + cos(a0) * l * .9, .03), P(m + sin(a0) * l * 1.3, h - .85 + cos(a0) * l * 1.6, .03), P(m + sin(a0) * l * .5 - cos(a0) * w, h - .85 + cos(a0) * l * .9, .03)], n, lt); }
    else for (let j = 0; j < L; j += 2) { const r = .8, A = j / L * 2 * PI, D = (j + 1) / L * 2 * PI, E = (j + 2) / L * 2 * PI; K.face([P(m, h, .03), P(m + r * sin(A), h - r * cos(A), .03), P(m + r * sin(D), h - r * cos(D), .03), P(m + r * sin(min(E, 2 * PI)), h - r * cos(min(E, 2 * PI)), .03)], n, lt); } };
  const NS = 70, EW = 32; for (let i = 0; i < NS; i++) for (const d of [0, 1]) panel(s0 + (s1 - s0) * i / NS, s0 + (s1 - s0) * (i + 1) / NS, d, i + d * 13);
  for (let i = 0; i < EW; i++) for (const d of [2, 3]) panel(t0 + (t1 - t0) * i / EW, t0 + (t1 - t0) * (i + 1) / EW, d, i + d * 7);
  // rows of white air conditioners and long roof lights
  for (let r = 0; r < 7; r++) { const t = -78 + r * 26; for (let i = 0; i < 17; i++) { const s = -205 + i * 25; if ((i * 5 + r * 3) % 7) K.box(s, s + (near ? 15 : 17), hi - .7, hi + .75, t - 1.5, t + 1.5, UNIT, { low: false }); } }
  for (const [s, t, , side] of COLUMNS) { const y = yard(s), w = .34, inHall = s > f.s0 && s < f.s1 && t > f.t0 && t < f.t1; K.box(s - w, s + w, y - .3, inHall ? up : so, t - w, t + w, POST, { top: false, low: false }); if (near) K.box(s - w - .03, s + w + .03, y, y + 1.1, t - w - .03, t + w + .03, YELLOW, { low: false }); if (inHall) clear(coll, s - w, s + w, t - w, t + w, up); }
  // the stores between the docks: walls with doors, a green curtain or a shutter for each
  for (const [a, b, c, d] of STORES) {
    clear(coll, a, b, c, d, so); const lo = H - .8;
    for (const [side, n] of [[0, [0, 0, -1]], [1, [0, 0, 1]], [2, [-1, 0, 0]], [3, [1, 0, 0]]]) { const [p, q] = side < 2 ? [a, b] : [c, d], at = (k, h, o) => side === 0 ? [k, h, c - o] : side === 1 ? [k, h, d + o] : side === 2 ? [a - o, h, k] : [b + o, h, k]; K.face([at(p, lo, 0), at(q, lo, 0), at(q, so, 0), at(p, so, 0)], n, WALL);
      if (!near) continue; const m = max(1, Math.round((q - p) / 6.2)), W = (q - p) / m; for (let i = 0; i < m; i++) { const g = p + W * i, y = yard(side < 2 ? g : side === 2 ? a : b), col = [CURTAIN, DOOR, DARK, CURTAIN, WALL.map(v => v * .8)][(i * 3 + side * 2 + STORES.length) % 5]; K.face([at(g + .7, y, .04), at(g + W - .7, y, .04), at(g + W - .7, y + 3.4, .04), at(g + .7, y + 3.4, .04)], n, col.map(v => v * .85), col); K.face([at(g + .5, y + 3.4, .06), at(g + W - .5, y + 3.4, .06), at(g + W - .5, y + 3.75, .06), at(g + .5, y + 3.75, .06)], n, [WHITE, GREEN, WHITE][i % 3]); } }
  }
}

function mall(K, near, coll) {
  const { pts, s0, s1, t0, t1, ceil, top, doors } = MALL, y = yard(s1), Y = y + ceil, hi = y + top, n = pts.length;
  const wall = (a, b, y0, y1, col, o = 0, c2) => { const e = [b[0] - a[0], b[1] - a[1]], l = hypot(...e), nx = e[1] / l, nt = -e[0] / l; K.face([[a[0] + nx * o, y0, a[1] + nt * o], [b[0] + nx * o, y0, b[1] + nt * o], [b[0] + nx * o, y1, b[1] + nt * o], [a[0] + nx * o, y1, a[1] + nt * o]], [nx, 0, nt], col, c2); };
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]), m = near ? max(1, Math.round(l / 1.6)) : 1, west = i === n - 1;
    const P = k => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    for (let k = 0; k < m; k++) wall(P(k / m), P((k + 1) / m), Y, hi, CLAD[k & 1]);
    wall(a, b, Y - .1, Y + .5, PINK, .07); if (west) K.face([[s0 - 1, Y - .1, t0], [s0 + .1, Y - .1, t0], [s0 + .1, Y - .1, t1], [s0 - 1, Y - .1, t1]], [0, -1, 0], WHITE); wall(a, b, hi - .1, hi + .35, WHITE, .07);
    if (!west) wall(a, b, y - 1.2, Y, GLASS); else for (const [p, q] of [[23, t0], [t1, 207.6]]) wall([s0 + (p - 200) * .001, q], [s0 + (p - 200) * .001, p], y - 1.2, Y, GLASS);
    const c = max(1, Math.round(l / 7)); for (let k = 0; k < c; k++) { const [s, t] = P(k / c), e = 1; if (west && t > t0 - 1 && t < t1 + 1) continue; K.box(s - .3, s + .3, y - .5, Y, t - .3, t + .3, WHITE, { top: false, low: false }); }
  }
  // roof: strips between the outline's two sides
  const cutAt = t => { const S = []; for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; if ((a[1] > t) !== (b[1] > t)) S.push(a[0] + (b[0] - a[0]) * (t - a[1]) / (b[1] - a[1])); } return [min(...S), max(...S)]; };
  const T = [23.05, 26, 60, 95, 114, 125, 141, 157, 166, 173, 185, 195, 207.5, 208, 224, 237, 251.1]; for (let i = 0; i + 1 < T.length; i++) { const a = cutAt(T[i] + .01), b = cutAt(T[i + 1] - .01), P = (q, y1) => [[a[0], y1, T[i]], [a[0] + (a[1] - a[0]) * q, y1, T[i]], [b[0] + (b[1] - b[0]) * q, y1, T[i + 1]], [b[0], y1, T[i + 1]]]; K.face(P(1, hi), [0, 1, 0], T[i] > 170 || T[i] < 30 ? GRASS : DECK); }
  for (const [s, t, a, b, h, c] of [[238, 62, 10, 34, 2.2, UNIT], [238, 106, 10, 26, 2.2, UNIT], [251, 40, 9, 8, 3, WHITE], [259, 78, 8, 8, 3.2, WHITE], [256, 134, 9, 7, 3, WHITE], [252, 150, 16, 5, 2.6, WHITE], [270, 190, 9, 9, 3, WHITE]]) K.box(s, s + a, hi, hi + h, t, t + b, c, { low: false });
  // the ground floor hall: ceiling, walls all round, and solid stores north and south of it
  K.face([[s0, Y, t0], [s1, Y, t0], [s1, Y, t1], [s0, Y, t1]], [0, -1, 0], WHITE);
  const TILE = lin(0xd8d6cc); K.face([[s0, y - 1, t0], [s1, y - 1, t0], [s1, Y, t0], [s0, Y, t0]], [0, 0, 1], TILE); K.face([[s0, y - 1, t1], [s1, y - 1, t1], [s1, Y, t1], [s0, Y, t1]], [0, 0, -1], TILE); K.face([[s1, y - 1, t0], [s1, y - 1, t1], [s1, Y, t1], [s1, Y, t0]], [-1, 0, 0], TILE);
  // the west front: glass between three wide doors
  let z = t0; for (const [a, b] of [...doors, [t1, t1]]) { for (const d of [-1, 1]) K.face([[s0 + d * .06, y - .6, z], [s0 + d * .06, y - .6, a], [s0 + d * .06, Y, a], [s0 + d * .06, Y, z]], [d, 0, 0], GLASS); clear(coll, s0 - .15, s0 + .15, z, a, hi); if (b > a) for (const d of [-1, 1]) K.face([[s0 + d * .1, Y - 1.1, a], [s0 + d * .1, Y - 1.1, b], [s0 + d * .1, Y, b], [s0 + d * .1, Y, a]], [d, 0, 0], PINK); for (const p of [a, b]) K.box(s0 - .9, s0 + .2, y - .3, Y, p - .15, p + .15, WHITE, { top: false, low: false }); z = b; }
  if (coll) { const solid = (P, top) => { const W = P.flatMap(p => toWorld(...p)), X = W.filter((_, i) => !(i & 1)), Z = W.filter((_, i) => i & 1); coll.push({ pts: new Float32Array(W), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top, fittedRoof: true }); };
    const e0 = cutAt(t0)[1], e1 = cutAt(t1)[1]; solid([[230.1, 23], [270.8, 22.9], [273.4, 26], [e0, t0], [s0 - .6, t0]], hi); solid([[s1, t0], [e0, t0], [285.3, 95.6], [286.6, 114.5], [283.8, 125.4], [e1, t1], [s1, t1]], hi); solid([[s0 - .4, t1], [e1, t1], ...pts.slice(6)], hi); }
}

function middle(K, [s0, s1, t0, t1], near) {
  const y = yard((s0 + s1) / 2), m = (t0 + t1) / 2, C = lin(0x8e9496), lo = y + 4.9, hi = y + 6.1, a = t0 - .5, b = t1 + .5;
  for (const [z, n] of [[a, -1], [b, 1]]) { const l = hypot(hi - lo, m - z), ny = abs(m - z) / l, nt = n * (hi - lo) / l; K.face([[s0, lo, z], [s1, lo, z], [s1, hi, m], [s0, hi, m]], [0, ny, nt], C); K.face([[s0, lo - .1, z], [s1, lo - .1, z], [s1, hi - .1, m], [s0, hi - .1, m]], [0, -ny, -nt], IN); K.box(s0, s1, lo - .3, lo + .05, z - .06, z + .06, WHITE);
    if (near) for (let s = s0 + 5; s < s1 - 6; s += 9) { const p = z + (m - z) * .35, q = z + (m - z) * .8, h = k => lo + (hi - lo) * k + .04; K.face([[s, h(.35), p], [s + 2.6, h(.35), p], [s + 2.6, h(.8), q], [s, h(.8), q]], [0, ny, nt], WHITE); } }
  if (near) for (let s = s0 + .4, k = Math.max(1, Math.round((s1 - s0 - .8) / 9)), i = 0; i <= k; i++) for (const t of [t0 + 1.2, t1 - 1.2]) { const p = s + (s1 - s0 - .8) * i / k; K.box(p - .12, p + .12, y - .3, lo, t - .12, t + .12, POST, { top: false, low: false }); }
  for (const s of [s0, s1]) for (const n of [-1, 1]) K.face([[s, lo, a], [s, lo, b], [s, hi, m], [s, hi, m]], [n, 0, 0], C);
}
