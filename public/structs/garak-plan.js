// Plan of Garak Market (가락시장), shared by the halls (garak-halls.js, chunk worker), the yard (scripts/level-garak.mjs) and the life in it
//   (public/markets/garak.js). Local metres: s runs east along the halls, t south across them, from the middle of the big produce hall.
// Outlines: the map (OSM and Overture, ODbL) and an aerial picture. Heights, posts and the plan of the auction floor are estimates (추정)
//   read off road view of June 2026.
export const O = [11903.4, 8065], U = [.92932, -.36928];
export const toLocal = (x, z) => { const a = x - O[0], b = z - O[1]; return [a * U[0] + b * U[1], b * U[0] - a * U[1]]; };
export const toWorld = (s, t) => [O[0] + s * U[0] - t * U[1], O[1] + s * U[1] + t * U[0]];
/** turn of a thing whose front (+z) looks south (+t); north: + PI */
export const SOUTH = Math.atan2(-U[1], U[0]), EAST = SOUTH + Math.PI / 2;
export const SITE = { s0: -228, s1: 302, t0: -218, t1: 276 };
/** height of the asphalt */
export const yard = s => Math.round((19.1 - .6 * Math.min(1, Math.max(0, (s + 217) / 434))) * 10) / 10;

const run = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => Math.round((a + (b - a) * i / n) * 10) / 10);
/** rows of arched sheds: edges of the bays of every run. eave, crown: metres over the yard */
export const ROWS = [
  { id: 'A', t0: -209, t1: -178, eave: 5.2, crown: 7.5, runs: [run(-217.5, -150.9, 6), run(-134.6, -90.4, 4), run(-76.5, -3.8, 6), run(7.6, 106.7, 9), run(115.4, 148.6, 3), run(157.3, 221.8, 6)] },
  { id: 'B', t0: -166, t1: -135, eave: 5.2, crown: 7.5, runs: [run(-217.5, -134.4, 7), run(-134.4, -90.3, 4), run(-68.7, -32.5, 4), run(-23.1, -4.3, 2), run(7.5, 103.9, 9), run(114.2, 221.5, 10)] },
  { id: 'C', t0: 121.5, t1: 172, eave: 5.4, crown: 7.8, runs: [run(-215.7, -71.9, 12), run(-57, -7.7, 4), run(9.3, 57.5, 4), run(69, 216.3, 12)] },
];
export const rowOf = t => ROWS.find(r => t > r.t0 - 3 && t < r.t1 + 3);
/** { row, i: number painted on the gable, s0, s1, first, last } for every bay */
export const BAYS = ROWS.flatMap(row => { let i = 0; return row.runs.flatMap(e => e.slice(1).map((s1, k) => ({ row, i: ++i, s0: e[k], s1, first: !k, last: k === e.length - 2 }))); });

/** the big produce hall: an open dock all round, rows of stores inside, the auction floor behind the south dock */
export const HALL = { s0: -217, s1: 217, t0: -98, t1: 98, soffit: 5.6, top: 8.2, dock: 13, bay: 12.4, floor: { s0: -31, s1: 43.4, t0: 30, t1: 85 } };
/** stores: solid blocks between the docks, [s0, s1, t0, t1]. Two lanes run through from north to south. */
export const STORES = (() => { const { s0, s1, t0, t1, dock, floor: f } = HALL, a = t0 + dock, b = t1 - dock, W = s0 + dock, E = s1 - dock;
  return [[W, -118, a, b], [-110, f.s0, a, b], [f.s0, f.s1, a, f.t0], [f.s1, 122, a, b], [130, E, a, b]]; })();
export const COLUMNS = (() => { const out = [], { s0, s1, t0, t1, bay, dock } = HALL; for (let i = 0; i <= 35; i++) { const s = s0 + .7 + i * (s1 - s0 - 1.4) / 35; for (const [t, n] of [[t0 + .7, 1], [t1 - .7, 2]]) out.push([s, t, i + 1, n]); }
  for (let i = 1; i <= 15; i++) { const t = t0 + .7 + i * (t1 - t0 - 1.4) / 16; out.push([s0 + .7, t, i, 0], [s1 - .7, t, i, 0]); }
  const f = HALL.floor; for (let i = 1; i < 6; i++) for (const t of [f.t0 + 18, f.t0 + 37]) out.push([f.s0 + i * (f.s1 - f.s0) / 6, t, 0, 0]); return out; })();

/** Garak Mall (가락몰), its sales building: the ground floor hall that is open to walk in, and the floors over it */
export const MALL = { pts: [[230.1, 23], [270.8, 22.9], [273.4, 26], [285.3, 95.6], [286.6, 114.5], [283.8, 125.4], [277.9, 140.7], [278.1, 147], [278.3, 157.5], [280.9, 166.3], [285.3, 173.5], [293, 185.3], [295.2, 195.3], [292.5, 209.5], [283.5, 224.1], [274.4, 236.9], [269.9, 251.2], [251.7, 251.3], [252.8, 207.9], [231.4, 207.6]],
  s0: 231, s1: 275, t0: 58, t1: 132, ceil: 4.3, top: 9.5, doors: [[70, 78], [91, 99], [112, 120]] };
/** low shop rows south of the halls: roofs in the middle of them that the map lacks, [s0, s1, t0, t1] */
export const SHOPS = { h: 4.3, t0: 185, t1: 276, mid: [[-204.7, -150, 195.4, 226], [-143.4, -65.9, 195.6, 229], [-59.7, -14.2, 195.8, 229.2], [5.4, 60, 195.9, 229.6], [66.9, 144.6, 196.3, 229.8], [149.8, 207, 210.4, 215.4]] };
