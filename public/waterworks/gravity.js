// The body of a concrete gravity dam: upright towards the lake, 1 : 0.78 towards the valley, poured in blocks 15 m wide, and in its middle the overflow
//   section: an ogee sill between piers, gates over it, a bridge above, and a flip bucket at the foot that throws the water clear.
//   Heights, lengths and gates are documented. ESTIMATED: the slope (Daecheong dam: 1 : 0.75), piers 0.18 times as wide as a gate and at least 2 m, the upright
//   top, the ogee, gate sizes where none are published (9 m wide, 7 m high).
import { tint } from '../nature/kit.js';
import { DARK, PALE, WET, face, pour } from './palette.js';

const { max, min, ceil, round } = Math;
const SLOPE = .78;
const OVER = .45;
export const HALF = 4;
export const GUESS = { w: 9, h: 7 };
export const pierOf = w => max(2, w * .18);

/** Places of the gates along the crest: [{ s, w, h, kind }] and the stretch they take. at: share of the crest where their middle is */
export function gateRow(gates, L, at = .5, pier = pierOf) {
  const list = gates.flatMap(({ n, w = GUESS.w, h = GUESS.h, kind }) => Array.from({ length: n }, () => ({ w, h, kind })));
  const wide = pier(Math.max(...list.map(g => g.w)));
  const total = list.reduce((sum, g) => sum + g.w, 0) + (list.length + 1) * wide;
  const shrink = min(1, L * .96 / total); // the published sizes of a few old dams fill the whole crest
  const from = max(L * .02, min(L * .98 - total * shrink, L * at - total * shrink / 2));
  let s = from + wide * shrink;
  for (const g of list) {
    g.w *= shrink;
    g.s = s + g.w / 2;
    s += g.w + wide * shrink;
  }
  return { list, pier: wide * shrink, from, to: from + total * shrink };
}

/** Height of the downstream face d metres from the axis for a section that ends at top */
const slopeAt = (top, d, upright) => (d <= HALF ? top : min(top, top - upright + (HALF - d) / SLOPE + upright * .2));

/** One strip of the downstream face between two sections given as lists of [d, y] */
function strip(S, axis, a, b, A, B, colour) {
  for (let j = 0; j + 1 < A.length; j++) {
    const p = (s, [d, y]) => { const [x, z] = axis.local(s, d); return [x, y, z]; };
    const q = [p(a, A[j]), p(b, B[j]), p(b, B[j + 1]), p(a, A[j + 1])];
    const [x0, z0] = axis.local(a, 0);
    const [x1, z1] = axis.local(a, 1);
    face(S, q, [x1 - x0, .8, z1 - z0], colour(j));
  }
}
function section(fit, s, top, upright, rows, floor) {
  const out = [[HALF, top], [HALF + .2, top - upright]];
  const drop = max(1, top - upright - floor);
  for (let j = 1; j <= rows; j++) {
    const d = HALF + drop * SLOPE * j / rows;
    out.push([d, max(slopeAt(top, d, upright), fit.ground(s, d) + OVER)]);
  }
  out.at(-1)[1] = min(out.at(-1)[1], fit.ground(s, out.at(-1)[0]) - 1);
  return out;
}

function* blocks(S, { fit, axis, low }, from, to) {
  const n = max(1, round((to - from) / 15));
  const upright = min(7, max(2, (fit.crest - fit.down) * .1));
  const rows = max(3, ceil((fit.crest - fit.down) / (low ? 14 : 7)));
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + (to - from) * i / n, from + (to - from) * (i + 1) / n];
    const floor = s => max(fit.down - 2, min(fit.crest - upright - 1, fit.ground(s, 10) - 25));
    strip(S, axis, a, b, section(fit, a, fit.crest, upright, rows, floor(a)), section(fit, b, fit.crest, upright, rows, floor(b)), j => pour(i, j));
    wall(S, axis, fit, a, b, fit.crest, i);
    if (i % 4 === 3) yield;
  }
}
/** The upright face towards the lake: dark where the water often stands */
function wall(S, axis, fit, a, b, top, i) {
  const [p, q] = [axis.local(a, -HALF), axis.local(b, -HALF)];
  const n = axis.local(a, -HALF - 1).map((v, k) => v - p[k]);
  const mark = min(top - .5, fit.up + 1.2);
  for (const [y0, y1, col] of [[fit.up - 3, mark, tint(WET, .95 + .1 * (i % 2))], [mark, top, pour(i, 9)]]) {
    face(S, [[p[0], y0, p[1]], [q[0], y0, q[1]], [q[0], y1, q[1]], [p[0], y1, p[1]]], [n[0], 0, n[1]], col);
  }
}

/** Path of the water over a sill down to the bucket: [[d, y], ...] */
export function ogee(fit, s, sill, foot) {
  const P = [[-3.5, sill - 1.6], [-1, sill], [2.5, sill - .5], [6, sill - 2.6]];
  const end = 6 + max(2, sill - 2.6 - foot) * SLOPE;
  const N = 7;
  for (let i = 1; i <= N; i++) {
    const d = 6 + (end - 6) * i / N;
    P.push([d, max(sill - 2.6 - (d - 6) / SLOPE, fit.ground(s, d) + OVER)]);
  }
  P.push([end + 7, P.at(-1)[1] + 1.2]);
  return P;
}

/** Builds the dam from `from` to its far end. Returns the outlets: [{ s, w, h, full, kind, sill, d, path }], full: the published height of the gate */
export function* gravity(S, ctx) {
  const { fit, axis, work, from = 0 } = ctx;
  if (!work.gates && work.spill !== 'over') { yield* blocks(S, ctx, from, axis.L); return []; }
  const free = !work.gates; // no gates were found: an open overflow of five bays
  const row = gateRow(work.gates || [{ n: 5, w: 10, h: 2.5, kind: null }], axis.L, work.mid);
  const water = fit.level(work.full ?? work.limit ?? (work.flood ?? 0) - 2);
  yield* blocks(S, ctx, from, row.from);
  yield* blocks(S, ctx, row.to, axis.L);
  const foot = max(fit.down + .5, Math.min(...row.list.map(g => fit.ground(g.s, 40))) - 20);
  const outlets = [];
  for (const g of row.list) {
    const h = min(g.h, (fit.crest - fit.down) * .7);
    const sill = min(free ? water : water - h + .6, fit.crest - 3);
    const path = ogee(fit, g.s, sill, foot);
    const wide = g.w / 2 + row.pier / 2;
    strip(S, axis, g.s - wide, g.s + wide, path, path, j => tint(DARK, 1.18 - .03 * j));
    wall(S, axis, fit, g.s - wide, g.s + wide, sill - 1.6, 2);
    outlets.push({ ...g, full: g.h, h, sill, d: 0, path });
    yield;
  }
  yield* piers(S, ctx, row, outlets[0].sill, foot);
  return outlets;
}
function* piers(S, { fit, axis }, row, sill, foot) {
  for (let i = 0; i <= row.list.length; i++) {
    const g = row.list[min(i, row.list.length - 1)];
    const s = i < row.list.length ? g.s - g.w / 2 - row.pier / 2 : g.s + g.w / 2 + row.pier / 2;
    const end = i === 0 || i === row.list.length;
    const [x, z] = axis.local(s);
    const y0 = sill - 6;
    S.at(x, 0, z, axis.yaw(s));
    S.box(0, y0, 1, row.pier, fit.crest - 1 - y0, HALF * 2 + 7, pour(i, 4), { top: PALE });
    S.box(0, y0, -HALF - 3.4, row.pier * .5, fit.crest - 3 - y0, 2.4, pour(i, 5));
    S.box(0, fit.crest, HALF - 1.8, row.pier * .8, 3, 3.4, PALE); // hoist
    if (end) for (let d = 9; sill - (d - 6) / SLOPE > foot; d += 8) { // training wall beside the chute
      const y = max(sill - 2.6 - (d - 6) / SLOPE, fit.ground(s, d));
      S.box(0, y - 9, d, 1.4, 12.5, 8.2, pour(i, d));
    }
    if (i % 5 === 4) yield;
  }
}
