// The body of a rockfill dam: a crest, a downstream slope that runs out where it meets the valley, and an upstream slope down into the water.
//   ecrd: earth core rockfill, both faces of rock. cfrd: concrete faced rockfill, a slab with joints on the side of the water.
//   Slopes of 1 : 1.8 and 1 : 2.2 with a crest 10 m wide are those of the Juam dam (kncold.or.kr, dam_of_kor_09). ESTIMATED: the same for the other dams with a
//   core, 1 : 1.4 on both sides of a dam with a slab, and the service path that crosses the slope every 22 m of height.
import { tint } from '../nature/kit.js';
import { DARK, GRASS, WET, face, pour, stone } from './palette.js';

const { max, min, ceil } = Math;
export const HALF = 5; // half the width of the crest
const SLOPES = { ecrd: [1.8, 2.2], cfrd: [1.4, 1.4], composite: [1.8, 2.2] };
const OVER = .5; // metres the face keeps above the ground of the map

/** Metres from the axis where a slope that starts at the crest meets the ground, or the given level if that comes first */
export function toe(fit, s, side, slope, stop) {
  const far = (fit.crest - stop) * slope + HALF;
  for (let d = HALF; d < far; d += 4) {
    if (fit.ground(s, side * d) > fit.crest - (d - HALF) / slope) return d;
  }
  return max(HALF, far);
}

function downstream(col, row, y, drop, seed) {
  if (drop > 12 && drop % 22 < 2.6) return tint(DARK, 1.12);
  return y < 6 && row > 1 ? tint(GRASS, .9 + .2 * ((col * 7 + row) % 3) / 2) : stone(seed, col, row);
}
function upstream(type, col, row, above, seed) {
  if (type !== 'cfrd') return above < 1.5 ? tint(stone(seed, col, row), .72) : tint(stone(seed, col, row), 1.12);
  return tint(above < 0 ? WET : pour(col, 3), col % 2 ? 1 : .955); // slabs 15 m wide, poured one by one
}

/** from, to: stretch of the crest that is an embankment. Yields after every strip */
export function* embankment(S, { fit, axis, work, seed, low, from = 0, to = axis.L }) {
  const [mDown, mUp] = SLOPES[work.type] || SLOPES.ecrd;
  const cell = work.type === 'cfrd' ? 15 : low ? 20 : 12;
  const cols = ceil((to - from) / cell);
  for (const side of [1, -1]) {
    const slope = side > 0 ? mDown : mUp;
    const stop = side > 0 ? fit.down - 1 : fit.up - 3;
    const ends = [];
    for (let i = 0; i <= cols; i++) ends.push(toe(fit, from + (to - from) * i / cols, side, slope, stop));
    const rows = max(2, ceil(max(...ends) / (low ? 20 : 11)));
    let last = null;
    for (let i = 0; i <= cols; i++) {
      const s = from + (to - from) * i / cols;
      const line = [];
      for (let j = 0; j <= rows; j++) {
        const d = HALF + (ends[i] - HALF) * j / rows;
        const soil = fit.ground(s, side * d);
        const design = fit.crest - (d - HALF) / slope;
        const [x, z] = axis.local(s, side * d);
        line.push([x, j === rows ? min(design, soil) - 1.2 : j ? max(design, soil + OVER) : fit.crest, z]);
      }
      if (last) for (let j = 0; j < rows; j++) {
        const y = line[j][1];
        const c = side > 0 ? k => downstream(i * 2 + k, j, y - fit.down, fit.crest - y, seed) : k => upstream(work.type, work.type === 'cfrd' ? i : i * 2 + k, j, y - fit.up, seed);
        face(S, [last[j], line[j], line[j + 1], last[j + 1]], [0, 1, 0], c(0), c(1));
      }
      last = line;
      if (i % 4 === 3) yield;
    }
  }
}

/** Footprints of the slopes: nobody walks into the rock. Strips of the downstream half with their height */
export function slopeBlocks(fit, axis, work, from = 0, to = axis.L) {
  const slope = (SLOPES[work.type] || SLOPES.ecrd)[0];
  const out = [];
  const n = ceil((to - from) / 40);
  for (let i = 0; i < n; i++) {
    const [a, b] = [from + (to - from) * i / n, from + (to - from) * (i + 1) / n];
    const end = min(toe(fit, a, 1, slope, fit.down), toe(fit, b, 1, slope, fit.down)) - 3;
    for (let d = HALF; d + 10 < end; d += 14) {
      const e = min(end, d + 14);
      out.push({ pts: [axis.world(a, d), axis.world(b, d), axis.world(b, e), axis.world(a, e)], top: fit.crest - (d - HALF) / slope });
    }
  }
  return out;
}
