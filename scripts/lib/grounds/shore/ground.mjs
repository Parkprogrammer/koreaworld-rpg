// What lies under and beside a run of the map in the game: water, land that is wider than the mapped edge (its grid has 10 m), roads and buildings on it.
import { STEP, headings, middleOf, widthOf } from './axis.mjs';

const BESIDE = 14;  // metres from the edge of the map in which there has to be water for a side to be a shore
const LOOK = 2;
const RIVER = .4;   // metres over the sea from which water is fresh
const FLARE = .5;   // metres the edge may go out for each metre along the run
const ACROSS = [.05, .3, .5, .7, .95];

const across = ([a, b, c, d], t) => [a + (c - a) * t, b + (d - b) * t];

/** One for each station: { mid, wet (its middle lies in water), sides: metres from each edge to the water or Infinity, high: highest ground under it, water: height of the water } */
export function survey(run, terrain) {
  return run.map(s => {
    const w = widthOf(s) || 1;
    const n = [(s[0] - s[2]) / w, (s[1] - s[3]) / w];
    const mid = middleOf(s);
    let water = Infinity;
    const wet = (x, z) => {
      if (!terrain.wet(x, z)) return false;
      water = Math.min(water, terrain.height(x, z));
      return true;
    };
    const sides = [[s[0], s[1], 1], [s[2], s[3], -1]].map(([x, z, e]) => {
      for (let d = 0; d <= BESIDE; d += LOOK) if (wet(x + n[0] * d * e, z + n[1] * d * e)) return d;
      return Infinity;
    });
    const under = ACROSS.map(t => terrain.height(...across(s, t))).filter(Number.isFinite);
    return { mid, n, wide: w, wet: wet(...mid), sides, high: under.length ? Math.max(...under) : 0, water };
  });
}

/** Height of the fresh water round a run, or 0 at the sea */
export function waterOf(facts) {
  const all = facts.map(f => f.water).filter(Number.isFinite).sort((a, b) => a - b);
  const middle = all[all.length >> 1] ?? 0;
  return middle > RIVER ? all[Math.floor(all.length * .1)] : 0;
}

/** The run with its edges moved out to where the land of the game ends, softly along it */
export function widened(run, facts) {
  const out = [0, 1].map(k => facts.map(f => (f.sides[k] < Infinity && f.sides[k] > 0 ? f.sides[k] + .5 : 0)));
  for (const list of out) {
    for (let i = 1; i < list.length; i++) list[i] = Math.max(list[i], list[i - 1] - STEP * FLARE);
    for (let i = list.length - 2; i >= 0; i--) list[i] = Math.max(list[i], list[i + 1] - STEP * FLARE);
  }
  return run.map(([a, b, c, d], i) => {
    const [n, l, r] = [facts[i].n, out[0][i], out[1][i]];
    return [a + n[0] * l, b + n[1] * l, c - n[0] * r, d - n[1] * r];
  });
}

/** Whether something of the game stands or runs on a station */
export function burdened(s, fact, busy) {
  if (fact.wet && fact.high < fact.water + .3) return false; // the game makes land under roads and buildings
  return ACROSS.some(t => busy(...across(s, t), .4));
}

export const free = (terrain, run, end) => {
  const D = headings(run, 2);
  const [i, e] = end ? [run.length - 1, 1] : [0, -1];
  const [x, z] = middleOf(run[i]);
  return [2, 5, 8].every(d => terrain.wet(x + D[i][0] * d * e, z + D[i][1] * d * e));
};
