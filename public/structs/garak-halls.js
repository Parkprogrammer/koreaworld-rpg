// The halls of Garak Market (가락시장) as they stand: arched sheds open at both ends, the big produce hall with its open dock and auction floor,
//   and Garak Mall with a ground floor to walk into. Drawn in the chunk worker into the walls of the tile, in place of the closed boxes the map
//   gives, so it costs no draw of its own and is there from afar. Plan and sources: garak-plan.js. Stairs, posts and goods: public/markets/garak.js.
import { toLocal, toWorld, yard, ROWS, BAYS, HALL, STORES, COLUMNS, MALL, SHOPS, U } from './garak-plan.js';
const { sin, cos, PI, abs, hypot, min, max } = Math, TILES = new Set(['23,15', '23,16', '24,15', '24,16']);
const lin = h => [16, 8, 0].map(b => { const v = (h >> b & 255) / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const ROOF = [0x39464a, 0x3e4d4c, 0x35474f, 0x455052].map(lin), IN = lin(0xcdd4ce), TRIM = lin(0x8fb39a), WHITE = lin(0xe4e6e2), RIB = lin(0x3d4649), POST = lin(0xc9cdca), STEEL = lin(0x9aa3a2), GREEN = lin(0x4f8f6d), LEAN = lin(0x5c9a80);
const FASCIA = [0x7d8a4e, 0x3f8b87, 0x5b9a63, 0x3d7f8f, 0x8c9a58].map(lin), SOFFIT = lin(0xdfe3de), DECK = lin(0x8b8e8a), WALL = lin(0xc6c9c2), DOOR = lin(0x6f8f86), CURTAIN = lin(0x6aa386), DARK = lin(0x2d3638), UNIT = lin(0xd9dbd6), YELLOW = lin(0xe0b12a), BASE = lin(0x9a9c97), CLAD = [lin(0x868e93), lin(0x798287)], PINK = lin(0xc7668a), GLASS = lin(0x33474f), GRASS = lin(0x5f7446);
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
  if (row && s < 224) { if (fresh === key) { fresh = ''; for (const q of BAYS) if (tileOf((q.s0 + q.s1) / 2, (q.row.t0 + q.row.t1) / 2) === key) shed(K, q, near); } return true; }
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

function shed(K, { row, s0, s1, i, first, last }, near) {
  const y = yard((s0 + s1) / 2), { t0, t1, eave, crown } = row, N = near ? 9 : 5, w = s1 - s0, rise = crown - eave, R = (w * w / 4 + rise * rise) / (2 * rise), A = Math.asin(w / 2 / R), m = (s0 + s1) / 2, cy = y + crown - R, over = 1.1, a0 = t0 - over, a1 = t1 + over, C = ROOF[(i * 7 + (row.id === 'C' ? i >> 2 : 0)) % 4], thick = .22;
  const at = (k, r) => { const a = -A + 2 * A * k / N; return [m + sin(a) * r, cy + cos(a) * r, sin(a), cos(a)]; };
  for (let k = 0; k < N; k++) {
    const p = at(k, R), q = at(k + 1, R), nx = (p[2] + q[2]) / 2, ny = (p[3] + q[3]) / 2, l = hypot(nx, ny), rib = near && k % 2 ? C.map(v => v * .9) : C;
    K.face([[p[0], p[1], a0], [q[0], q[1], a0], [q[0], q[1], a1], [p[0], p[1], a1]], [nx / l, ny / l, 0], rib);
    const e = at(k, R - thick), f = at(k + 1, R - thick);
    K.face([[e[0], e[1], a0], [f[0], f[1], a0], [f[0], f[1], a1], [e[0], e[1], a1]], [-nx / l, -ny / l, 0], IN);
    for (const [z, n] of [[a0, -1], [a1, 1]]) K.face([[e[0], e[1], z], [f[0], f[1], z], [q[0], q[1], z], [p[0], p[1], z]], [0, 0, n], TRIM);
    // the gable: dark ribs over a white beam
    for (const [z, n] of [[t0, -1], [t1, 1]]) for (const h of near ? [n, -n] : [n]) K.face([[e[0], y + eave - .55, z], [f[0], y + eave - .55, z], [f[0], max(f[1], y + eave - .5), z], [e[0], max(e[1], y + eave - .5), z]], [0, 0, h], k % 2 && near ? RIB.map(v => v * 1.25) : RIB);
  }
  for (const z of [t0, t1]) K.box(s0, s1, y + eave - .85, y + eave - .55, z - .12, z + .12, WHITE);
  K.box(s0 - .14, s0 + .14, y + eave - .35, y + eave + .12, a0, a1, WHITE); if (last) K.box(s1 - .14, s1 + .14, y + eave - .35, y + eave + .12, a0, a1, WHITE);   // gutter between two arches
  const D = t1 - t0, n = Math.round(D / 10); for (let j = 0; j <= n; j++) { const t = t0 + .25 + (D - .5) * j / n; for (const s of last ? [s0, s1] : [s0]) K.box(s - .15, s + .15, y - .3, y + eave - .3, t - .15, t + .15, POST, { top: false, low: false });
    if (near && j && j < n) { K.box(s0, s1, y + eave - .2, y + eave - .06, t - .05, t + .05, STEEL); for (const q of [.25, .5, .75]) { const x = s0 + w * q, h = cy + Math.sqrt(R * R - (x - m) ** 2) - thick; K.box(x - .03, x + .03, y + eave - .1, h, t - .03, t + .03, STEEL, { top: false, low: false }); } } }
  // lean-to roofs of row C: the north side towards the hall and the green ones over the vegetable stands in the south
  if (row.id === 'C') for (const [z, n, on, col] of [[t0, -1, i % 5 !== 3, LEAN], [t1, 1, i % 6 !== 2, GREEN]]) if (on) { const h0 = y + 3.7, h1 = y + 3.1, z1 = z + n * 4.6, a = s0 + .35, b = s1 - .35; K.face([[a, h0, z], [b, h0, z], [b, h1, z1], [a, h1, z1]], [0, .99, .13 * n], col); K.face([[a, h0 - .05, z], [b, h0 - .05, z], [b, h1 - .05, z1], [a, h1 - .05, z1]], [0, -.99, -.13 * n], col.map(v => min(1, v * 2.4))); K.box(a, b, h1 - .16, h1 + .02, z1 - .04, z1 + .04, WHITE); for (const s of [a + .1, (a + b) / 2, b - .1]) K.box(s - .04, s + .04, y - .3, h1 - .1, z1 - .12, z1 - .04, POST, { top: false, low: false }); }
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
