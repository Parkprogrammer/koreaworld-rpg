// Outside of the large cruise ship (measures: ./cruise-plan.js, shape kit: ./boat-geometry.js). Returns kit arrays plus `glass` (positions of
// the see-through panes: balcony fronts, wind screens, pool roofs).
//   cruiseHull(0)  near: every balcony, window, lifeboat     cruiseHull(1)  far: the same outline, windows as bands
//   deckGear()     what stands on the open decks: loungers, rails, tables. Drawn only when you are close
// Windows are part of the wall grid, never laid on top of it, so a ship a kilometre away does not flicker.
import { kit, poly, grid, block, tube, lathe, plan, bollard, PAINT, DECK, STEEL, CABIN, LAMP } from './boat-geometry.js';
import { Y, STEP, CABINS, CORES, DOORS, HB, HL, WING, HOUSE, BLOCK, TOP, PITCH, OPEN, ARM, HUT, halfAt, railTop, houseAt, frontAt, curve, stem, stern } from './cruise-plan.js';
import { guard, solidBlock } from './boat-cabin.js';
const { min, max, abs, hypot, round, sin, cos, PI } = Math;

const W = [0.93, 0.94, 0.95], SOFT = [0.8, 0.83, 0.86], BLUE = [0.03, 0.1, 0.3], SKY = [0.16, 0.42, 0.66], RED = [0.3, 0.05, 0.045], GR = [0.45, 0.48, 0.5], K = [0.05, 0.055, 0.065], TEAK = [0.36, 0.235, 0.14], COURT = [0.12, 0.34, 0.42], ORANGE = [0.93, 0.33, 0.05], PANE = [0.05, 0.085, 0.12], AQUA = [0.05, 0.5, 0.62];
const GLOW = [0.12, 0.75], DIM = [0.12, 0.04];
export const both = f => { f(1); f(-1); };
// the same pick for the same window every time: about half of the cabins have their light on
const lit = (a, b) => (((a * 7919 + b * 104729) % 101) + 101) % 101 < 55;

/**
 * Upright wall along points P = [[x, z], ...], facing away from the ship's middle line (or `face` = [x, z]). rows from the bottom:
 * { h: height, col, m } plain, or { h, pitch, pier, col, m, pane, glow } windows of `pitch` metres with a pier between them.
 * skip(z, side) leaves a window out (open doors).
 */
export function wall(G, P, y0, rows, { col = W, face = null, skip = null, seed = 1 } = {}) {
  let y = y0;
  for (const [j, r] of rows.entries()) {
    const y1 = y + r.h; if (r.h < 1e-3) continue;
    for (let i = 0; i + 1 < P.length; i++) {
      const [x0, z0] = P[i], [x1, z1] = P[i + 1], L = hypot(x1 - x0, z1 - z0); if (L < 1e-3) continue;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2; let nx = z1 - z0, nz = -(x1 - x0);
      if (face ? nx * face[0] + nz * face[1] < 0 : nx * mx + nz * (mz - 40) * (abs(mx) < 1 ? 1 : 0) < 0) { nx = -nx; nz = -nz; }
      const quad = (a, b, c, m) => { if (b - a < 1e-3) return; const p = t => [x0 + (x1 - x0) * t / L, z0 + (z1 - z0) * t / L], [ax, az] = p(a), [bx, bz] = p(b); poly(G, [[ax, y, az], [bx, y, bz], [bx, y1, bz], [ax, y1, az]], c, m, [nx, 0, nz]); };
      if (!r.pitch || L < r.pitch * 0.6) { const w = !!r.pitch; quad(0, L, w && !r.pm ? r.pane || PANE : r.col || col, w && !r.pm ? DIM : r.m || PAINT); continue; }
      const n = max(1, round(L / r.pitch)), w = L / n, e = r.pier / 2;
      // the pier between two windows is one face
      quad(0, e, r.col || col, r.m || PAINT);
      for (let k = 0; k < n; k++) {
        const a = k * w, z = z0 + (z1 - z0) * (a + w / 2) / L, x = x0 + (x1 - x0) * (a + w / 2) / L;
        if (!skip?.(z, x, j)) quad(a + e, a + w - e, r.pane || PANE, r.pm || (r.glow === false || !lit(k + i * 31, seed + j) ? DIM : GLOW));
        quad(a + w - e, k + 1 < n ? a + w + e : L, r.col || col, r.m || PAINT);
      }
    }
    y = y1;
  }
  return y;
}
/** level sheet between two lines of points of equal count */
const strip = (G, A, B, y, col, m, up = 1) => { for (let i = 0; i + 1 < A.length; i++) { const q = [A[i], A[i + 1], B[i + 1], B[i]]; const P = q.filter((p, k) => !q.some((o, j) => j < k && hypot(o[0] - p[0], o[1] - p[1]) < 1e-3)); if (P.length > 2) poly(G, P.map(([x, z]) => [x, y, z]), col, m, [0, up, 0]); } };
const mirror = (P, s) => P.map(([x, z]) => [x * s, z]);
const flat = (G, x0, x1, z0, z1, y, col, m = DECK, up = 1) => poly(G, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], col, m, [0, up, 0]);
const pane = (T, a, b, y0, y1) => T.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y0, a[1], b[0], y1, b[1], a[0], y1, a[1]);

export function cruiseHull(level = 0) {
  const G = kit(level), lod = !!G.lod, glass = [], fore = lod ? 7 : 16, aft = lod ? 2 : 5;
  // ── hull: bow and stern as a smooth skin, the straight middle as flat walls with windows ──
  const rows = [[-8.8, RED], [-6.4, RED], [-3, RED], [0.35, BLUE], [2.2, W], [6.6, W], [9.8, W], [13, W]], cols = [];
  for (let i = 0; i <= aft; i++) cols.push([-1, i / aft]); for (let i = 0; i <= fore; i++) cols.push([1, 1 - (1 - i / fore) ** 1.6]);
  const zOf = ([k, t], y) => (k < 0 ? stern(y) + (-150 - stern(y)) * t : 60 + (stem(y) - 60) * t);
  both(s => {
    for (const k of [-1, 1]) {
      const C = cols.filter(c => c[0] === k), R = rows.map(([y]) => C.map(c => { const z = zOf(c, y); return [s * halfAt(y, z), y, z]; }));
      grid(G, R, j => [rows[j][1], PAINT], q => [0, q[1], min(q[2], 60)]);
      if (k > 0) { // bulwark round the bow, both faces
        const Z = C.map(c => zOf(c, 13)), a = Z.map(z => [s * halfAt(13, z), 13, z]), b = Z.map(z => [s * halfAt(13.6, z) * 1.004, railTop(z), z]);
        grid(G, [a, b], [W, PAINT], q => [0, q[1], min(q[2], 60)]); if (!lod) grid(G, [a, b].map(l => l.map(p => [p[0] - s * 0.14, p[1], p[2] - 0.1])), [SOFT, PAINT], q => [q[0] + s * 9, q[1], q[2] + 3]);
      }
    }
    const M = [[s * HB, -150], [s * HB, 60]]; for (const [a, b, c] of [[-8.8, -6.4, RED], [-6.4, -3, RED], [-3, 0.35, RED], [0.35, 2.2, BLUE]]) { const u = halfAt(a, 0), v = halfAt(b, 0); poly(G, [[s * u, a, -150], [s * u, a, 60], [s * v, b, 60], [s * v, b, -150]], c, PAINT, [s, -0.2, 0]); }
    if (lod) wall(G, M, 2.2, [{ h: 5.4 }, { h: 1.2, col: [0.5, 0.55, 0.6] }, { h: 1.9 }, { h: 1.4, col: [0.4, 0.46, 0.52] }, { h: 0.9 }]);
    else {
      // boarding doors: a real opening in decks 3's row, closed by doorPlugs() while nobody is near
      const D = DOORS.map(d => [d.z - d.w / 2, d.z + d.w / 2]), cut = [-150, ...D.flat().sort((a, b) => a - b), 60];
      wall(G, M, 2.2, [{ h: 1.6 }, { h: 0.7, pitch: 5.2, pier: 4.5 }, { h: 2.1 }]);
      for (let i = 0; i + 1 < cut.length; i++) { const P = [[s * HB, cut[i]], [s * HB, cut[i + 1]]]; if (i % 2) wall(G, P, 6.6 + 2.3, [{ h: 0.9 }]); else wall(G, P, 6.6, [{ h: 1.05 }, { h: 1.3, pitch: 3.5, pier: 1.7 }, { h: 0.85 }], { seed: 3 }); }
      wall(G, M, 9.8, [{ h: 0.8 }, { h: 1.7, pitch: 4.2, pier: 0.7 }, { h: 0.7 }], { seed: 4 });
    }
  });
  if (!lod) both(s => { for (const [y, h, z0, z1, d] of [[7.65, 1.3, 63, 100, 4.2], [10.6, 1.7, 63, 112, 4.2]]) for (let z = z0, k = 0; z < z1; z += d, k++) { const p = (Z, u) => [s * (halfAt(u, Z) + 0.08), u, Z]; poly(G, [p(z, y), p(z + d - 1.6, y), p(z + d - 1.6, y + h), p(z, y + h)], PANE, lit(k, y | 0) ? GLOW : DIM, [s, 0, 0.3]); } });
  // transom and keel plate
  for (let j = 0; j + 1 < rows.length; j++) { const [y0, c] = rows[j], y1 = rows[j + 1][0], a = halfAt(y0, stern(y0)), b = halfAt(y1, stern(y1)); poly(G, [[-a, y0, stern(y0)], [a, y0, stern(y0)], [b, y1, stern(y1)], [-b, y1, stern(y1)]], c, PAINT, [0, 0, -1]); }

  // ── decks 5 and 6: open promenade under the lifeboats, house set back behind it ──
  const n5 = lod ? 5 : 12, hs = curve(houseAt, 84, HOUSE.z1, n5);
  const H5 = [[HOUSE.hw, HOUSE.z0], [HOUSE.hw, 84], ...hs.slice(1)], Z5 = lod ? [-HL, -150, 60, 100, 130, 155, stem(13)] : [-HL, -160, -150, 60, 75, 90, 104, 116, 128, 140, 150, 160, 168, stem(13)];
  // deck 5 outside the house only: inside, the rooms bring their own floors
  { const cutZ = [...new Set([...Z5, HOUSE.z0, HOUSE.z1, ...(lod ? [] : [84, 96, 110, 118])])].sort((a, b) => a - b), Q = cutZ.map(z => [halfAt(13, z), z]);
    for (let i = 0; i + 1 < Q.length; i++) { const a = Q[i], b = Q[i + 1], m = (a[1] + b[1]) / 2; if (m < HOUSE.z0 || m > HOUSE.z1) strip(G, [a, b], mirror([a, b], -1), 13, TEAK, DECK); else both(s => strip(G, mirror([a, b], s), [a, b].map(([, z]) => [s * max(0, houseAt(z) - 0.02), z]), 13, TEAK, DECK)); } }
  const five = lod ? [{ h: 0.8 }, { h: 1.9, col: [0.3, 0.37, 0.44] }, { h: 1.2 }, { h: 1.3, col: [0.3, 0.37, 0.44] }, { h: 1 }] : [{ h: 0.6 }, { h: 2.0, pitch: 4, pier: 0.5 }, { h: 1.35 }, { h: 1.35, pitch: PITCH, pier: 1.5 }, { h: 0.9 }];
  both(s => {
    // lounge at the stern: glass over two decks. Doors to the promenade beside both lobbies
    const gaps = lod ? [] : CORES.map(z => [z + 3.6, z + 5.4]).sort((a, b) => a[0] - b[0]), zs = [-112, ...gaps.flat(), 84];
    wall(G, mirror([[HOUSE.hw, HOUSE.z0], [HOUSE.hw, -112]], s), 13, lod ? five : [{ h: 0.25 }, { h: 5, pitch: 2.9, pier: 0.16, col: GR }, { h: 0.95 }], { seed: 5 });
    for (let i = 0; i + 1 < zs.length; i++) { const P = mirror([[HOUSE.hw, zs[i]], [HOUSE.hw, zs[i + 1]]], s); if (i % 2) wall(G, P, 13 + 2.3, [{ h: 3.9 }]); else wall(G, P, 13, five, { seed: 6 }); }
    wall(G, mirror(hs, s), 13, five, { seed: 7 });
    if (!lod) { flat(G, min(s * HOUSE.hw, s * BLOCK.hw), max(s * HOUSE.hw, s * BLOCK.hw), BLOCK.z0, BLOCK.z1, 18.95, SOFT, PAINT, -1); }
  });
  wall(G, [[-HOUSE.hw, HOUSE.z0], [HOUSE.hw, HOUSE.z0]], 13, lod ? five : [{ h: 0.25 }, { h: 5, pitch: 2.7, pier: 0.16, col: GR }, { h: 0.95 }], { face: [0, -1], seed: 8 });
  flat(G, -HOUSE.hw, HOUSE.hw, HOUSE.z0, BLOCK.z0, 19.2, TEAK); // terrace over the lounge
  // underside of the front of the block over the promenade
  if (!lod) both(s => { const F = curve(z => frontAt(z, 0), BLOCK.z1, BLOCK.front, 8); strip(G, mirror(F, s), F.map(([, z]) => [s * max(0, houseAt(z) - 0.4), z]), 18.95, SOFT, PAINT, -1); });

  // ── decks 7 to 13: balcony cabins, rounded front, terraces aft ──
  const cab = (BLOCK.z1 - BLOCK.z0) / PITCH, edge = (k, n) => curve(z => frontAt(z, k), BLOCK.z1, BLOCK.front - BLOCK.rake * k, n);
  CABINS.forEach((d, k) => {
    const y = Y[d], E = edge(k, lod ? 4 : 9), up = k < 6 ? edge(k + 1, lod ? 4 : 9) : null, deck12 = d === 12;
    both(s => {
      const X = s * BLOCK.hw, I = s * BLOCK.wall, x0 = min(X, I), x1 = max(X, I);
      if (lod) wall(G, [[X, BLOCK.z0], [X, BLOCK.z1]], y - 0.25, [{ h: 1.25, col: [0.78, 0.82, 0.86] }, { h: 1.3, col: [0.33, 0.39, 0.45] }, { h: 0.25 }]);
      else {
        flat(G, x0, x1, BLOCK.z0, BLOCK.z1, y, TEAK); flat(G, x0, x1, BLOCK.z0, BLOCK.z1, y + STEP - 0.25, W, PAINT, -1);
        poly(G, [[X, y - 0.25, BLOCK.z0], [X, y - 0.25, BLOCK.z1], [X, y + 0.05, BLOCK.z1], [X, y + 0.05, BLOCK.z0]], W, PAINT, [s, 0, 0]);
        const open = z => OPEN.some(([t, c]) => t === s && abs(c - z) < 0.5);
        wall(G, [[I, BLOCK.z0], [I, BLOCK.z1]], y, [{ h: 2.12, pitch: PITCH, pier: 0.9 }, { h: 0.43 }], { skip: open, seed: d });
        for (let i = 0; i <= cab; i++) { const z = BLOCK.z0 + i * PITCH, P = [[I, y, z], [X - s * 0.1, y, z], [X - s * 0.1, y + 2.55, z], [I, y + 2.55, z]]; if (i) poly(G, P, SOFT, PAINT, [0, 0, -1]); if (i < cab) poly(G, P, SOFT, PAINT, [0, 0, 1]); }
        pane(glass, [X - s * 0.05, BLOCK.z0], [X - s * 0.05, BLOCK.z1], y + 0.08, y + 1.08); block(G, X - s * 0.05, y + 1.08, (BLOCK.z0 + BLOCK.z1) / 2, 0.09, 0.06, BLOCK.z1 - BLOCK.z0, GR, STEEL);
      }
      // front with wide windows; the bridge has its own band
      const F = mirror(E, s); if (!lod) for (const Q of deck12 ? [F.filter(p => p[1] < 105).concat([[s * frontAt(105.2, k), 105.2]]), [[s * frontAt(109.8, k), 109.8]].concat(F.filter(p => p[1] > 110))] : [F]) wall(G, Q, y - 0.25, deck12 ? [{ h: 1.15 }, { h: 1.55, pitch: 1.5, pier: 0.14, col: K }, { h: 0.1 }] : [{ h: 1.05 }, { h: 1.15, pitch: 2.6, pier: 1.1 }, { h: 0.6 }], { seed: 20 + d });
      else wall(G, F, y - 0.25, [{ h: 1.05 }, { h: 1.2, col: [0.3, 0.36, 0.42] }, { h: 0.55 }]);
      if (up) strip(G, F, mirror(up, s), y + STEP - 0.25, SOFT, PAINT); else { /* roof below */ }
    });
    // stern: balconies across, every second deck a little shorter
    wall(G, [[-BLOCK.hw, BLOCK.z0], [BLOCK.hw, BLOCK.z0]], y - 0.25, lod ? [{ h: 0.8 }, { h: 1.5, col: [0.33, 0.39, 0.45] }, { h: 0.5 }] : [{ h: 0.25 }, { h: 2.15, pitch: 3.4, pier: 0.8 }, { h: 0.4 }], { face: [0, -1], seed: 40 + d });
    if (!lod) { block(G, 0, y - 0.25, BLOCK.z0 - 0.9, 2 * BLOCK.hw, 0.28, 1.8, W); pane(glass, [-BLOCK.hw, BLOCK.z0 - 1.75], [BLOCK.hw, BLOCK.z0 - 1.75], y + 0.05, y + 1.05); for (let i = 1; i < 12; i++) block(G, -BLOCK.hw + i * 3.433, y, BLOCK.z0 - 0.9, 0.08, 2.5, 1.7, SOFT); }
  });
  // bridge: a gallery across the ship with wings beyond the sides
  { const y = Y[12], R = [{ h: 1.5, pitch: 1.5, pier: 0.14, col: K }], z0 = 105.2, z1 = 109.8;
    block(G, 0, y - 0.3, (z0 + z1) / 2, 2 * WING, 0.28, z1 - z0, W); block(G, 0, y + 2.5, (z0 + z1) / 2, 2 * WING + 0.3, 0.3, z1 - z0 + 0.4, W);
    both(s => { for (const [P, f] of [[[[s * WING, z0], [s * WING, z1]], [s, 0]], [[[s * 12, z1], [s * WING, z1]], [0, 1]], [[[s * 14, z0], [s * WING, z0]], [0, -1]]]) { wall(G, P, y - 0.02, [{ h: 1.02 }], { face: f }); wall(G, P, y + 1, R, { face: f }); } }); }

  // ── deck 14: pool deck, houses fore and aft, pools between them ──
  const E14 = edge(7, lod ? 4 : 10), y14 = Y[14], y15 = Y[15], P14 = [[BLOCK.hw, BLOCK.z0], [BLOCK.hw, BLOCK.z1], ...E14.slice(1)];
  strip(G, P14.slice(1), mirror(P14.slice(1), -1), y14, TEAK, DECK); flat(G, -BLOCK.hw, BLOCK.hw, TOP.aftCore[1], TOP.indoor[0], y14, TEAK); flat(G, -BLOCK.hw, BLOCK.hw, BLOCK.z0, TOP.buffet[0], y14, TEAK); flat(G, -17.6, 17.6, TOP.fore[1], BLOCK.z1, y14, TEAK);
  both(s => { for (const [a, b] of [[TOP.buffet[0], TOP.aftCore[1]], [TOP.indoor[0], BLOCK.z1]]) flat(G, min(s * 17.6, s * BLOCK.hw), max(s * 17.6, s * BLOCK.hw), a, b, y14, TEAK); });
  both(s => { const P = mirror(P14, s); wall(G, P, y14 - 0.25, [{ h: 0.45 }]); for (let i = 0; i + 1 < P.length; i++) pane(glass, P[i], P[i + 1], y14 + 0.2, y14 + 1.5); });
  wall(G, [[-BLOCK.hw, BLOCK.z0], [BLOCK.hw, BLOCK.z0]], y14 - 0.25, [{ h: 0.45 }], { face: [0, -1] }); pane(glass, [-BLOCK.hw, BLOCK.z0], [BLOCK.hw, BLOCK.z0], y14 + 0.2, y14 + 1.5);
  const big = lod ? [{ h: 0.5 }, { h: 2.3, col: [0.3, 0.38, 0.45] }, { h: 0.8 }] : [{ h: 0.45 }, { h: 2.45, pitch: 2.6, pier: 0.18 }, { h: 0.7 }];
  // side walls of the houses with a door at the lobbies; [z0, z1]
  const house = (z0, z1, hw, y, r, { ends = 3, gate = null } = {}) => {
    both(s => { const Z = gate ? [z0, gate - 0.95, gate + 0.95, z1] : [z0, z1]; for (let i = 0; i + 1 < Z.length; i++) wall(G, [[s * hw, Z[i]], [s * hw, Z[i + 1]]], y + (i % 2 ? 2.3 : 0), i % 2 ? [{ h: r.reduce((v, q) => v + q.h, 0) - 2.3 }] : r, { seed: 60 + z0 }); });
    for (const [b, z, f] of [[1, z0, -1], [2, z1, 1]]) if (ends & b) for (const [a, c] of [[-hw, -1.4], [1.4, hw]]) wall(G, [[a, z], [c, z]], y, r, { face: [0, f], seed: 61 + z1 });
    for (const [b, z, f] of [[1, z0, -1], [2, z1, 1]]) if (ends & b) wall(G, [[-1.4, z], [1.4, z]], y + 2.3, [{ h: r.reduce((v, q) => v + q.h, 0) - 2.3 }], { face: [0, f] });
  };
  house(TOP.indoor[0], TOP.fore[1], 17.6, y14, big, { ends: 1, gate: CORES[0] + 4.5 }); house(TOP.buffet[0], TOP.aftCore[1], 17.6, y14, big, { ends: 3, gate: CORES[1] + 4.5 });
  // glass garden over the front: ribs and panes, open to the sky at the ends of the ribs
  const [d0, d1, dw] = TOP.dome, ribs = lod ? 4 : 11, arch = z => { const f = z <= 84 ? 1 : max(0.35, 1 - ((z - 84) / 22) ** 2.4); return f; };
  { const S = [[1, 0], [1, 0.42], [0.86, 0.74], [0.55, 0.95], [0, 1]], pt = (z, i, s) => [s * dw * arch(z) * S[i][0], y14 + 5.6 * S[i][1], z];
    for (let r = 0; r <= ribs; r++) { const z = d0 + (d1 - d0) * r / ribs, P = []; for (let i = 0; i < 5; i++) P.push(pt(z, i, 1)); for (let i = 3; i >= 0; i--) P.push(pt(z, i, -1)); if (!lod) tube(G, P, 0.13, W, PAINT, 4);
      if (r < ribs) { const z1 = d0 + (d1 - d0) * (r + 1) / ribs; both(s => { for (let i = 0; i < 4; i++) { const q = [pt(z, i, s), pt(z1, i, s), pt(z1, i + 1, s), pt(z, i + 1, s)]; if (lod) poly(G, q, SKY.map(v => v * 0.8), CABIN, [q[0][0] + q[2][0], i > 1 ? 9 : 0.1, 0]); else for (const j of [0, 1, 2, 0, 2, 3]) glass.push(...q[j]); } }); } }
    if (lod) poly(G, [pt(d1, 0, 1), pt(d1, 1, 1), pt(d1, 2, 1), pt(d1, 3, 1), pt(d1, 4, 1), pt(d1, 3, -1), pt(d1, 2, -1), pt(d1, 1, -1), pt(d1, 0, -1)], SKY, CABIN, [0, 0, 1]); }
  // deck 15: a sun deck on the houses and a running track beside the pools, open in the middle
  const roof = (x0, x1, z0, z1, col = TEAK) => { flat(G, x0, x1, z0, z1, y15, col); flat(G, x0, x1, z0, z1, y15 - 0.4, SOFT, PAINT, -1); };
  { // the stair of each lobby comes up through the deck: leave its opening
    for (const [z0, z1, c] of [[TOP.fore[0], TOP.fore[1], CORES[0]], [TOP.aftCore[0], TOP.aftCore[1], CORES[1]]]) { const a = c - 2.5, b = c + 2.5; roof(-17.6, 17.6, z0, a); roof(-17.6, 17.6, b, z1); roof(-17.6, -1.1, a, b); roof(1.1, 17.6, a, b); }
    roof(-17.6, 17.6, TOP.buffet[0], TOP.buffet[1], COURT);
    both(s => { const a = s * TOP.ring, b = s * 20.6; roof(min(a, b), max(a, b), TOP.aftCore[1], TOP.indoor[0], [0.35, 0.42, 0.5]); roof(min(s * 17.6, b), max(s * 17.6, b), TOP.buffet[0], TOP.aftCore[1], [0.35, 0.42, 0.5]); roof(min(s * 14, b), max(s * 14, b), TOP.indoor[0], TOP.fore[0], [0.35, 0.42, 0.5]); roof(min(s * 17.6, b), max(s * 17.6, b), TOP.fore[0], TOP.fore[1], [0.35, 0.42, 0.5]);
      for (const x of [a, b]) { const e = x === a; wall(G, [[x, e ? TOP.aftCore[1] : TOP.buffet[0]], [x, e ? TOP.indoor[0] : TOP.fore[1]]], y15 - 0.4, [{ h: 0.5 }], { face: [e ? -s : s, 0] }); }
      pane(glass, [b, TOP.buffet[0]], [b, TOP.fore[1]], y15 + 0.1, y15 + 1.25);
      if (!lod) for (let z = TOP.buffet[0] + 6; z < TOP.fore[1]; z += 9) block(G, s * 20.2, y14, z, 0.35, 3.2, 0.35, W); });
    for (const [z, f] of [[TOP.buffet[0], -1], [TOP.fore[1], 1]]) { wall(G, [[-20.6, z], [20.6, z]], y15 - 0.4, [{ h: 0.5 }], { face: [0, f] }); pane(glass, [-20.6, z], [20.6, z], y15 + 0.1, y15 + 1.25); }
  }
  // ends of the deck over the open pools, and the sliding glass roof of the indoor pool
  for (const [z, f] of [[TOP.indoor[0], -1], [TOP.aftCore[1], 1]]) wall(G, [[-TOP.ring, z], [TOP.ring, z]], y15 - 0.4, [{ h: 0.5 }], { face: [0, f] });
  { const n = lod ? 2 : 6, [a, b] = TOP.indoor; for (let i = 0; i < n; i++) { const z0 = a + (b - a) * i / n, z1 = a + (b - a) * (i + 1) / n, h = y15 + 0.05; both(s => { const q = [[0, h + 2.6, z0], [0, h + 2.6, z1], [s * 14, h + 0.5, z1], [s * 14, h + 0.5, z0]]; if (lod) poly(G, q, SKY.map(v => v * 0.8), CABIN, [s * 0.2, 1, 0]); else { for (const j of [0, 1, 2, 0, 2, 3]) glass.push(...q[j]); tube(G, [[0, h + 2.6, z0], [s * 14, h + 0.5, z0]], 0.12, W, PAINT, 4); } }); }
    both(s => { wall(G, [[s * 14, a], [s * 14, b]], y15, [{ h: 0.55 }]); wall(G, [[s * 13.9, a], [s * 13.9, b]], y15 - 0.4, [{ h: 0.95 }], { face: [-s, 0] }); }); for (const [z, f] of [[a, -1], [b, 1]]) poly(G, [[-14, y15, z], [14, y15, z], [14, y15 + 0.55, z], [0, y15 + 2.65, z], [-14, y15 + 0.55, z]], W, PAINT, [0, 0, f]);
    if (!lod) tube(G, [[0, y15 + 2.7, a], [0, y15 + 2.7, b]], 0.16, W, PAINT, 4); }

  // ── sports hall, funnel, mast, arm ──
  const [c0, c1, cw] = TOP.court, hall = lod ? [{ h: 0.6 }, { h: 2.6, col: [0.3, 0.42, 0.52] }, { h: 1 }, { h: 2.6, col: SKY }, { h: 0.9 }] : [{ h: 0.5 }, { h: 2.6, pitch: 2.5, pier: 0.25 }, { h: 0.9 }, { h: 2.6, pitch: 5, pier: 0.6, pane: SKY, glow: false }, { h: 1.1 }];
  house(c0, c1, cw, y15, hall, { ends: 2 }); wall(G, [[-cw, c0], [cw, c0]], y15, hall, { face: [0, -1] });
  both(s => poly(G, [[s * cw, y15 + 7.7, c0], [s * cw, y15 + 7.7, c1], [0, y15 + 8.9, c1], [0, y15 + 8.9, c0]], W, PAINT, [s * 0.1, 1, 0])); for (const [z, f] of [[c0, -1], [c1, 1]]) poly(G, [[-cw, y15 + 7.7, z], [cw, y15 + 7.7, z], [0, y15 + 8.9, z]], W, PAINT, [0, 0, f]);
  { // funnel: raked casing in white and blue with an open crown and the uptakes
    const [f0, f1, fw] = TOP.funnel, R = (y, d, w) => plan({ lod: lod ? 1 : 0 }, w, f0 - d, f1 - d * 1.35, 1.6, 2.6).map(([x, z]) => [x, y, z]), S = [[y14, 0, fw], [y15 + 3, 0.6, fw], [y15 + 7, 1.6, fw * 0.96], [y15 + 12.5, 3.2, fw * 0.9], [y15 + 14.2, 3.9, fw * 0.86]], C = [W, W, BLUE, W];
    grid(G, S.map(q => R(...q)), j => [C[j], PAINT], q => [0, q[1], (f0 + f1) / 2 - 2], { loop: true }); poly(G, R(y15 + 13.4, 3.6, fw * 0.8), K, DECK, [0, 1, 0]);
    if (!lod) { for (const x of [-2, 0, 2]) for (const z of [-62, -58]) lathe(G, [x, y15 + 13.3, z], [[0.62, 0], [0.62, 3.1], [0.5, 3.1]], GR, STEEL, { n: 8 }); both(s => { for (let k = 0; k < 6; k++) block(G, s * (fw * 0.95), y15 + 3.6 + k * 0.5, -57.5, 0.16, 0.2, 9, GR); }); } else block(G, 0, y15 + 13.3, -60, 5, 2.8, 5, GR); }
  // mast with radars over the front of deck 15, satellite domes
  const mast = [[0, y15, 63], [0, y15 + 9, 61.5], [0, y15 + 14, 61]]; tube(G, mast, 0.5, W, PAINT, 8); block(G, 0, y15 + 7, 61.8, 7.5, 0.4, 1.6, W); block(G, 0, y15 + 10.5, 61.3, 5, 0.3, 1.2, W);
  if (!lod) { for (const [x, y, w] of [[-2.6, 7.4, 3.6], [2.6, 7.4, 2.6], [0, 14, 2]]) { lathe(G, [x, y15 + y, 62], [[0.2, 0], [0.14, 0.5]], W); block(G, x, y15 + y + 0.5, 62, w, 0.22, 0.2, W); } for (const x of [-2.2, 2.2]) tube(G, [[x, y15 + 10.8, 61.3], [x, y15 + 15.5, 61]], 0.05, W, STEEL, 3); }
  for (const [x, z, r] of [[-13, 60, 1.7], [13, 60, 1.7], [-9.5, -70, 1.5], [9.5, -70, 1.5]]) lathe(G, [x, y15, z], [[r * 0.5, 0], [r * 0.55, r * 0.5], [r, r * 0.9], [r, r * 1.6], [r * 0.72, r * 2.2], [0.001, r * 2.45]], W, PAINT, { sharp: false, n: 10 });
  // foot of the arm of the observation capsule: a tower between the pools (the arm itself moves: capsuleArm)
  block(G, ARM.x, y14, ARM.z - 1.6, 4.4, ARM.y - y14 - 0.8, 4, W); block(G, ARM.x, ARM.y - 0.8, ARM.z - 1.6, 5.2, 0.5, 4.8, BLUE);
  for (const c of CORES) { house(c - 3.6, c + HUT, 7.6, y15, [{ h: 0.4 }, { h: 2, pitch: 2.4, pier: 0.4 }, { h: 0.5 }], { ends: 2 }); wall(G, [[-7.6, c - 3.6], [7.6, c - 3.6]], y15, [{ h: 2.9 }], { face: [0, -1] }); flat(G, -7.9, 7.9, c - 3.9, c + HUT + 0.6, y15 + 3, SOFT, PAINT); flat(G, -7.9, 7.9, c - 3.9, c + HUT + 0.6, y15 + 2.85, W, PAINT, -1); both(s => poly(G, [[s * 7.9, y15 + 2.85, c - 3.9], [s * 7.9, y15 + 2.85, c + HUT + 0.6], [s * 7.9, y15 + 3, c + HUT + 0.6], [s * 7.9, y15 + 3, c - 3.9]], W, PAINT, [s, 0, 0])); }
  // aft end of deck 15: surf slope and the glass wind tunnel
  { const z0 = -155, z1 = -137.5, P = [[0, y15 + 0.5], [0.45, y15 + 0.6], [0.8, y15 + 1.7], [1, y15 + 3.6]].map(([t, y]) => [z0 + (z1 - z0) * t, y]); grid(G, P.map(([z, y]) => [[-14, y, z], [-4, y, z]]), [AQUA, [0.1, 0.12]], q => [q[0], q[1] - 5, q[2]]); for (const x of [-14.4, -3.6]) { const Q = [[x, y15, z0], ...P.map(([z, y]) => [x, y + 0.7, z]), [x, y15, z1]]; for (const f of [-1, 1]) poly(G, Q.map(p => [p[0] + f * 0.15, p[1], p[2]]), BLUE, PAINT, [f, 0, 0]); } poly(G, [[-14.4, y15, z1], [-3.6, y15, z1], [-3.6, y15 + 4.3, z1], [-14.4, y15 + 4.3, z1]], SOFT, PAINT, [0, 0, 1]);
    lathe(G, [9, y15, -147], [[3.6, 0], [3.6, 1.4], [2.3, 2.2], [2.3, 7.4], [3.8, 8.6], [3.8, 11.6], [2.6, 12.6]], W, PAINT, { n: 14 }); lathe(G, [9, y15 + 2.6, -147], [[2.36, 0], [2.36, 4.4]], SKY, CABIN, { n: 14, ends: false }); }

  // ── pools: rims, water, screen ──
  const pool = (x, z, w, l, y) => { const r = 0.5; for (const s of [-1, 1]) { block(G, x + s * (w / 2 + r / 2), y, z, r, 0.45, l + 2 * r, W); block(G, x, y, z + s * (l / 2 + r / 2), w, 0.45, r, W); } flat(G, x - w / 2, x + w / 2, z - l / 2, z + l / 2, y + 0.3, AQUA, [0.05, 0.35]); };
  pool(0, -22, 9, 15, y14); both(s => { lathe(G, [s * 8.2, y14, -36], [[2.2, 0], [2.2, 0.7], [1.75, 0.7], [1.75, 0.5]], W, PAINT, { n: 12, ends: false }); lathe(G, [s * 8.2, y14 + 0.3, -36], [[1.8, 0], [1.8, 0.2]], AQUA, [0.05, 0.4], { n: 12 }); });
  if (!lod) { pool(0, 24, 7, 13, y14); pool(0, 82, 8, 9, y14); }
  block(G, 0, y15 + 0.2, -45.6, 12.5, 7, 0.7, K); poly(G, [[-5.9, y15 + 0.5, -45.2], [5.9, y15 + 0.5, -45.2], [5.9, y15 + 6.9, -45.2], [-5.9, y15 + 6.9, -45.2]], [0.12, 0.3, 0.5], [0.2, 0.9], [0, 0, 1]); both(s => block(G, s * 5, y14, -45.6, 0.7, y15 + 0.2 - y14, 0.7, W));

  // ── lifeboats under the cabins, on their davits ──
  for (let i = 0; i < 9; i++) both(s => {
    const z = -128 + i * 26 + (i > 4 ? 4 : 0), x = s * 19.2, y = 15.65, l = 7;
    if (lod) { block(G, x, y, z, 4, 1.5, 13, W); block(G, x, y + 1.5, z, 3.4, 1.4, 11, ORANGE); return; }
    const F = [[-1, 0.12], [-0.86, 0.66], [-0.5, 0.95], [0, 1], [0.5, 0.95], [0.86, 0.6], [1, 0.08]], row = (w, h) => { const o = []; for (const [t, f] of F) o.push([x + w * f, y + h + 0.25 * t * t, z + t * l]); for (const [t, f] of [...F].reverse()) o.push([x - w * f, y + h + 0.25 * t * t, z + t * l]); return o; };
    grid(G, [row(0.7, 0), row(1.7, 0.45), row(2.05, 1.25), row(1.95, 1.4), row(1.6, 2.35), row(0.5, 2.8)], j => [j < 3 ? W : ORANGE, PAINT], [x, y + 1.3, z], { loop: true });
    wall(G, [[x + s * 1.93, z - 4], [x + s * 1.93, z + 4]], y + 1.5, [{ h: 0.45, pitch: 2, pier: 0.6, col: ORANGE, glow: false }]);
    for (const e of [-5, 5]) { block(G, s * 16.5, 13.0, z + e, 0.5, 5.9, 0.45, W); block(G, s * 18.6, 18.45, z + e, 4.2, 0.45, 0.45, W); }
  });

  // ── bow: helideck, winches, breakwater ──
  lathe(G, [0, 13, 143], [[9.4, 0], [9.4, 0.75]], [0.16, 0.36, 0.3], DECK, { n: lod ? 8 : 24 });
  if (!lod) {
    lathe(G, [0, 13.75, 143], [[7, 0], [7, 0.015], [6.5, 0.015]], W, DECK, { n: 24, ends: false }); grid(G, [[6.5, 0], [7, 0]].map(([r]) => Array.from({ length: 24 }, (_, i) => [r * cos(i / 12 * PI), 13.77, 143 + r * sin(i / 12 * PI)])), [W, DECK], q => [q[0], 0, q[2]], { loop: true });
    for (const [x, z, w, l] of [[-1.6, 143, 0.7, 4.4], [1.6, 143, 0.7, 4.4], [0, 143, 2.6, 0.7]]) flat(G, x - w / 2, x + w / 2, z - l / 2, z + l / 2, 13.78, W);
    both(s => { lathe(G, [s * 3.2, 13.8, 158], [[0.9, -1.1], [0.5, -0.9], [0.5, 0.9], [0.9, 1.1]], BLUE, STEEL, { axis: 'x' }); block(G, s * 3.2, 13, 158, 3, 0.5, 1.6, GR); bollard(G, s * 7.5, 13, 154, 2.4); bollard(G, s * 5, 13, 164, 2.4);
      // anchors in their recesses
      const p = halfAt(8, 152); block(G, s * (p + 0.1), 7, 152, 0.35, 1.8, 0.4, K); block(G, s * (p - 0.15), 6.7, 152, 0.4, 0.5, 2, K); });
    tube(G, [[0, 13, 168], [0, 20, 167.6]], 0.12, W, STEEL, 5);
    // door frames of the boarding gates: a lit surround
    for (const d of DOORS) both(s => { for (const e of [-1, 1]) block(G, s * (HB + 0.03), d.y, d.z + e * (d.w / 2 + 0.1), 0.1, 2.45, 0.2, SKY); block(G, s * (HB + 0.03), d.y + 2.3, d.z, 0.1, 0.18, d.w + 0.4, SKY, LAMP); });
  }
  return { G, glass };
}
/** what closes the openings of the near hull while the rooms behind them are not drawn. G.group = [first index, end, block of cruise-rooms.js or deck of cabins] */
export function doorPlugs() {
  const G = kit(0), X = (x, z0, z1, y, h, col, m = PAINT, s = Math.sign(x)) => poly(G, [[x, y, z0], [x, y, z1], [x, y + h, z1], [x, y + h, z0]], col, m, [s, 0, 0]);
  G.group = []; const as = (k, f) => { const a = G.i.length; f(); G.group.push([a, G.i.length, k]); };
  both(s => {
    as('d3', () => { for (const d of DOORS) X(s * (HB - 0.1), d.z - d.w / 2, d.z + d.w / 2, d.y, 2.3, SOFT); });
    as('d45', () => { for (const z of CORES) X(s * 16.15, z + 3.6, z + 5.4, 13, 2.3, SKY, DIM); }); as('top', () => { for (const z of CORES) X(s * 17.55, z + 3.55, z + 5.45, Y[14], 2.3, SKY, DIM); });
    for (const [t, z] of OPEN) if (t === s) CABINS.forEach(d => as(d, () => X(s * (BLOCK.wall - 0.05), z - PITCH / 2 + 0.45, z + PITCH / 2 - 0.45, Y[d], 2.12, PANE, d % 2 ? GLOW : DIM)));
  });
  const Z = (z, f, y) => poly(G, [[-1.4, y, z], [1.4, y, z], [1.4, y + 2.3, z], [-1.4, y + 2.3, z]], SKY, DIM, [0, 0, f]);
  as('top', () => { Z(TOP.indoor[0] + 0.05, -1, Y[14]); Z(TOP.buffet[0] + 0.05, -1, Y[14]); Z(TOP.aftCore[1] - 0.05, 1, Y[14]); Z(TOP.court[1] - 0.05, 1, Y[15]); for (const c of CORES) Z(c + HUT - 0.05, 1, Y[15]); });
  return G;
}
/** arm and capsule, drawn round the hinge: +z along the arm */
export function capsuleArm() {
  const A = kit(0), C = kit(0), glass = [];
  for (const x of [-0.9, 0.9]) tube(A, [[x, 0, -3], [x, 0, ARM.len]], 0.32, W, PAINT, 8);
  for (let k = 0; k < 14; k++) { const z = k * 3; tube(A, [[-0.9, 0, z], [0.9, 0, min(ARM.len, z + 3)]], 0.12, W, PAINT, 4); }
  block(A, 0, -0.9, -4.2, 3, 1.8, 2.6, BLUE); lathe(A, [0, 0, 0], [[0.9, -1.6], [0.9, 1.6]], GR, STEEL, { axis: 'x', n: 12 }); lathe(A, [0, 0, ARM.len], [[0.45, -1.3], [0.45, 1.3]], GR, STEEL, { axis: 'x', n: 10 });
  // capsule: 7 m long glass egg for 14 people; its floor is y 0
  const R = 2.35; lathe(C, [0, -0.35, 0], [[1.2, 0], [2.1, 0.12], [R, 0.35]], W, PAINT, { n: 20 }); lathe(C, [0, 0.0, 0], [[0.001, 0.012], [R - 0.08, 0.012]], [0.2, 0.24, 0.3], [0.8, -0.42], { n: 20, ends: false });
  poly(C, Array.from({ length: 20 }, (_, i) => [(R - 0.06) * cos(i / 10 * PI), 0.01, (R - 0.06) * sin(i / 10 * PI)]), [0.2, 0.24, 0.3], [0.8, -0.42], [0, 1, 0]);
  const prof = [[R, 0], [R + 0.18, 1], [R, 2], [1.5, 2.85], [0.5, 3.1]], n = 16, p = ([r, h], i) => [r * cos(i / n * 2 * PI), h, r * sin(i / n * 2 * PI)];
  for (let i = 0; i < n; i++) { for (let j = 0; j < 3; j++) { const q = [p(prof[j], i), p(prof[j], i + 1), p(prof[j + 1], i + 1), p(prof[j + 1], i)]; for (const k of [0, 1, 2, 0, 2, 3]) glass.push(...q[k]); } if (i % 2 === 0) tube(C, prof.map(q => p(q, i)), 0.045, W, PAINT, 4); }
  for (const h of [0.02, 2]) tube(C, Array.from({ length: n + 1 }, (_, i) => p([R, h], i)), 0.06, W, PAINT, 4); tube(C, Array.from({ length: n + 1 }, (_, i) => p([R - 0.1, 1.05], i)), 0.03, GR, STEEL, 4);
  lathe(C, [0, 2.85, 0], [[1.5, 0], [0.5, 0.35], [0.4, 0.9]], W, PAINT, { n: 14 });
  return { A, C, glass };
}
/** gear of the open decks with its solids: promenade rail, loungers, tables, whirlpools. S collects solid parts */
export function deckGear(S = []) {
  const G = kit(0), y14 = Y[14], y15 = Y[15];
  both(s => {
    const Z = [-173.35, -150, -100, -50, 0, 60, 75, 90, 104, 116]; guard(G, S, Z.map(z => [s * (halfAt(13, z) - 0.12), z]), 13, 1.1, { step: 2.4 });
    for (let z = -146; z < 96; z += 12) if (!CORES.some(c => abs(c + 4 - z) < 4)) { block(G, s * 16.6, 13.4, z, 0.5, 0.06, 1.7, TEAK, DECK); block(G, s * 16.42, 13.45, z, 0.07, 0.5, 1.7, TEAK, DECK); for (const e of [-0.7, 0.7]) block(G, s * 16.6, 13, z + e, 0.4, 0.4, 0.07, K); S.push({ low: 13, top: 13.95, pts: s > 0 ? [[16.3, z - 0.85], [16.9, z - 0.85], [16.9, z + 0.85], [16.3, z + 0.85]] : [[-16.9, z - 0.85], [-16.3, z - 0.85], [-16.3, z + 0.85], [-16.9, z + 0.85]], in: true, see: true }); }
  });
  guard(G, S, [[-19.6, -HL + 0.2], [19.6, -HL + 0.2]], 13, 1.1, { step: 2.4 });
  // lounger facing the pool: x, z, height, direction across the ship
  const bed = (x, z, y, d, c) => { block(G, x, y + 0.28, z, 1.25, 0.1, 0.62, c, DECK); poly(G, [[x - d * 0.6, y + 0.38, z - 0.31], [x - d * 0.6, y + 0.38, z + 0.31], [x - d * 1.05, y + 0.85, z + 0.31], [x - d * 1.05, y + 0.85, z - 0.31]], c, DECK, [d, 1, 0]); poly(G, [[x - d * 0.62, y + 0.34, z - 0.31], [x - d * 0.62, y + 0.34, z + 0.31], [x - d * 1.07, y + 0.83, z + 0.31], [x - d * 1.07, y + 0.83, z - 0.31]], c, DECK, [-d, -1, 0]); block(G, x, y, z, 1.1, 0.28, 0.08, GR); };
  const row = (x, z0, z1, y, d, c) => { for (let z = z0; z <= z1; z += 0.95) bed(x, z, y, d, c); const a = min(x + 0.62, x - d * 1.05), b = max(x + 0.62, x - d * 1.05, x - 0.62); S.push({ low: y, top: y + 0.8, pts: [[min(a, x - 0.62), z0 - 0.35], [b, z0 - 0.35], [b, z1 + 0.35], [min(a, x - 0.62), z1 + 0.35]], in: true, see: true }); };
  const NAVY = [0.1, 0.25, 0.5], SAND = [0.85, 0.8, 0.68];
  both(s => { row(s * 8.2, -29, -15.5, y14, -s, NAVY); row(s * 11.4, -29, -15.5, y14, -s, NAVY); row(s * 11.4, -10, 2, y14, -s, SAND); row(s * 18.2, -30, -18, y15, -s, SAND); row(s * 18.2, -12, 0, y15, -s, SAND); row(s * 15.2, -40, -30, y15, -s, NAVY); row(s * 8, 18, 30, y14, -s, SAND); row(s * 8, 76, 88, y14, -s, NAVY);
    guard(G, S, [[s * (TOP.ring + 0.08), TOP.aftCore[1]], [s * (TOP.ring + 0.08), TOP.indoor[0]]], y15, 1.1, { step: 2.4 }); });
  guard(G, S, [[-TOP.ring, TOP.indoor[0] + 0.1], [-2.7, TOP.indoor[0] + 0.1]], y15); guard(G, S, [[2.7, TOP.indoor[0] + 0.1], [TOP.ring, TOP.indoor[0] + 0.1]], y15); guard(G, S, [[-2.7, TOP.indoor[0] + 0.1], [2.7, TOP.indoor[0] + 0.1]], y15); guard(G, S, [[-TOP.ring, TOP.aftCore[1] - 0.1], [TOP.ring, TOP.aftCore[1] - 0.1]], y15);
  // pool bars, parasols, planters
  for (const [x, z] of [[-5, -8], [5, -8], [-5, -3], [5, -3]]) { lathe(G, [x, y14, z], [[0.35, 0], [0.05, 0.06], [0.05, 0.7], [0.55, 0.72], [0.55, 0.76]], W, PAINT, { n: 8 }); lathe(G, [x, y14 + 2.3, z], [[1.7, 0], [0.03, 0.55]], NAVY, DECK, { n: 8 }); tube(G, [[x, y14, z], [x, y14 + 2.9, z]], 0.035, W, STEEL, 4); S.push({ low: y14, top: y14 + 0.76, pts: [[x - 0.5, z - 0.5], [x + 0.5, z - 0.5], [x + 0.5, z + 0.5], [x - 0.5, z + 0.5]], in: true, see: true }); }
  both(s => { solidBlock(G, S, s * 9.5, y14, -52, 5, 1.1, 1, TEAK, PAINT); block(G, s * 9.5, y14 + 1.1, -52, 5.4, 0.06, 1.3, W); for (const e of [-2.6, 2.6]) block(G, s * 9.5 + e, y14, -52.4, 0.12, 3.1, 0.12, W); for (let k = 0; k < 5; k++) lathe(G, [s * 9.5 - 2 + k, y14, -51], [[0.2, 0], [0.05, 0.05], [0.05, 0.72], [0.2, 0.74], [0.2, 0.8]], K, STEEL, { n: 6 }); });
  return { G, parts: S };
}
