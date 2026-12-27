// The spillway of a rockfill dam: water must never run over the rock, so it goes round the end of the crest. A sill with gates (or an open sill) on the abutment,
//   and an open concrete chute that follows the hillside down to the river.
//   Banks are documented where the data says left or right. ESTIMATED: which bank otherwise (the one where the hill needs the least digging), its exact place, the
//   walls 5 m high, five bays of 9 m where no gates are published. The ground of the game cannot be dug, so the floor lies on it wherever the hill is higher.
import { tint } from '../nature/kit.js';
import { DARK, PALE, face, pour } from './palette.js';
import { gateRow } from './gravity.js';

const { max, min, ceil } = Math;
const STEP = 14;
const WALL = 5;

/** Floor of the chute, lowest at the river, never climbing: [[d, y], ...]; dig: metres that would have to be dug in the worst place */
export function chuteFloor(fit, s, half, sill) {
  const long = min(420, max(60, (sill - fit.down) * 2.6));
  const n = ceil(long / STEP);
  const y = [];
  for (let i = 0; i <= n; i++) {
    const d = 8 + long * i / n;
    y.push([d, max(...[-half, 0, half].map(o => fit.ground(s + o, d))) + .6]);
  }
  let dig = 0;
  let floor = -Infinity;
  for (let i = n; i >= 0; i--) { // from the river upwards
    floor = max(floor, y[i][1]);
    dig = max(dig, floor - (sill - 1));
    y[i][1] = min(floor, sill - 1 - i * .25);
  }
  return { path: y, dig };
}

function choose(work, fit, axis, half, sill) {
  const L = axis.L;
  const banks = { left: [L], right: [0], side: [0, L], free: [0, L] }[work.spill];
  let best = null;
  for (const end of banks) for (let k = 0; k < 5; k++) {
    const s = end + (end ? 1 : -1) * (half + 4) + (end ? -1 : 1) * k * half * .5;
    const { path, dig } = chuteFloor(fit, s, half, sill);
    if (!best || dig < best.dig - 1) best = { s, path, dig, end };
  }
  return best;
}

/** Builds the chute. Returns the outlets, all with the path of the water */
export function* chute(S, { fit, axis, work }) {
  const open = !work.gates;
  const bays = work.gates || [{ n: work.spill === 'free' ? 1 : 5, w: work.spill === 'free' ? 45 : 9, h: 3, kind: null }];
  const row = gateRow(work.weirWidth ? [{ n: 5, w: work.weirWidth / 5 - 2, h: 6, kind: null }] : bays, 1e4);
  const half = (row.to - row.from) / 2;
  const water = fit.level(work.full ?? work.limit ?? (work.flood ?? 0) - 2);
  const high = min(row.list[0].h, (fit.crest - fit.down) * .5);
  const sill = min(open ? water : water - high + .5, fit.crest - 2.5);
  const { s, path } = choose(work, fit, axis, half, sill);
  const shift = s - (row.from + row.to) / 2;
  const foot = half * .8; // it narrows a little on the way down
  const width = i => half + (foot - half) * min(1, i / path.length * 2);
  const at = (o, d, y) => { const [x, z] = axis.local(s + o, d); return [x, y, z]; };
  const down = (() => { const [x0, z0] = axis.local(s); const [x1, z1] = axis.local(s, 1); return [x1 - x0, 1, z1 - z0]; })();
  for (let i = 0; i + 1 < path.length; i++) {
    const [[d0, y0], [d1, y1]] = [path[i], path[i + 1]];
    const [w0, w1] = [width(i), width(i + 1)];
    for (let k = -2; k < 2; k++) {
      face(S, [at(k * w0 / 2, d0, y0), at((k + 1) * w0 / 2, d0, y0), at((k + 1) * w1 / 2, d1, y1), at(k * w1 / 2, d1, y1)], down, tint(DARK, 1.05 + .1 * ((i + k + 2) % 2)));
    }
    for (const e of [-1, 1]) {
      const [a, b] = [at(e * w0, d0, 0), at(e * w1, d1, 0)];
      const [p, q] = [at(e * (w0 + 1), d0, 0), at(e * (w1 + 1), d1, 0)];
      const n = [p[0] - a[0], 0, p[2] - a[2]];
      const up = (v, y) => [v[0], y, v[2]];
      face(S, [up(a, y0), up(b, y1), up(b, y1 + WALL), up(a, y0 + WALL)], [-n[0], 0, -n[2]], pour(i, 6));
      face(S, [up(p, y0 - 5), up(q, y1 - 5), up(q, y1 + WALL), up(p, y0 + WALL)], n, pour(i, 7));
      face(S, [up(a, y0 + WALL), up(b, y1 + WALL), up(q, y1 + WALL), up(p, y0 + WALL)], [0, 1, 0], PALE);
    }
    if (i % 6 === 5) yield;
  }
  yield;
  const outlets = row.list.map(g => ({ ...g, full: g.h, s: g.s + shift, h: high, sill, d: 0, path: [[-3, sill - 1.2], [0, sill], [4, sill - .4], ...path] }));
  for (const { s: a, w } of outlets) {
    const wide = w / 2 + row.pier / 2;
    const line = [[-5, sill - 2.5], [-1, sill], [2, sill - .1], [8, path[0][1]]];
    for (let j = 0; j + 1 < line.length; j++) {
      const p = (o, [d, y]) => { const [x, z] = axis.local(a + o, d); return [x, y, z]; };
      face(S, [p(-wide, line[j]), p(wide, line[j]), p(wide, line[j + 1]), p(-wide, line[j + 1])], [0, 1, 0], tint(DARK, 1.2));
    }
  }
  for (let i = 0; i <= outlets.length; i++) {
    const g = outlets[min(i, outlets.length - 1)];
    const p = g.s + (i < outlets.length ? -1 : 1) * (g.w / 2 + row.pier / 2);
    const [x, z] = axis.local(p);
    S.at(x, 0, z, axis.yaw(p));
    S.box(0, sill - 8, 0, row.pier, fit.crest - .6 - sill + 8, 14, pour(i, 8), { top: PALE });
    if (!open) S.box(0, fit.crest, 2.4, row.pier * .8, 3, 3.2, PALE);
  }
  const [x, z] = axis.local(s);
  S.at(x, 0, z, axis.yaw(s)).box(0, fit.crest - .8, 0, half * 2, .8, 7, pour(1, 8), { bottom: true });
  return outlets;
}
