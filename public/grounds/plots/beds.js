// A patch of an allotment (주말농장, 텃밭): beds of 1.1 m beside each other with a furrow between, each with its own crop of the season.
// Allotments of this kind are let in lots of some 10 square metres (RDA 1254 tells of one of 10 m2), a few beds each.
// ESTIMATED: height and width of the beds, stakes and strings, how many plants are drawn; which bed has which crop is drawn by lot.
import { hash, tint } from '../../nature/kit.js';
import { ridge } from '../../countryside/field/parts.js';
import { latitude } from '../../countryside/field/calendar.js';
import { sheet } from '../../countryside/hill/frame.js';
import { rectangle, spacing } from '../drape.js';
import { PITCH } from './format.js';
import { bedOn, programmeOf } from './programmes.js';
import { plantsOf, stakes } from './plants.js';

const FILM = [.17, .17, .18];
const FLEECE = [.84, .85, .82];
const FOOT = .55;  // metres, half the width of a bed at its foot
const TOP = .4;
export const BED = .2;
const PARTS = 3;   // of a bed at most, along its length
const NEAR = 860;  // triangles for all plants of a patch

/** Leaves of a row as one body: rows of points across the bed, low at both ends */
function body(S, nodes, v, half, high, colour, seed) {
  const more = nodes.flatMap((n, i) => (i ? [{ t: (nodes[i - 1].t + n.t) / 2, y: (nodes[i - 1].y + n.y) / 2 }, n] : [n]));
  const last = more.length - 1;
  sheet(S, more.map(({ t, y }, i) => {
    const h = high * (i && i < last ? .85 + .25 * hash(seed, i, 41) : .35);
    return [[-half, 0], [-half * .62, h], [half * .62, h * (.88 + .2 * hash(seed, i, 42))], [half, 0]].map(([w, up]) => [t, y + BED + up, v + w]);
  }), (i, j) => tint(colour, (j === 1 ? 1.06 : .88) * (.95 + .1 * hash(seed, i, 43))));
}

/** Fleece over hoops */
function tunnel(S, nodes, v) {
  const arch = [[-.42, 0], [-.3, .33], [0, .45], [.3, .33], [.42, 0]];
  sheet(S, nodes.map(({ t, y }) => arch.map(([w, up]) => [t, y + BED + up, v + w])), (i, j) => tint(FLEECE, j % 3 ? 1 : .93));
  for (const [n, way] of [[nodes[0], -1], [nodes.at(-1), 1]]) {
    const P = arch.map(([w, up]) => [n.t, n.y + BED + up, v + w]);
    for (let i = 1; i + 1 < P.length; i++) S.tri(P[0], ...(way < 0 ? [P[i], P[i + 1]] : [P[i + 1], P[i]]), tint(FLEECE, .9));
  }
}

export function* beds(site, f, env, { far, near }) {
  const lat = latitude(site.z);
  const { long, rows, wide, seed } = site;
  const step = Math.max(spacing(f.ground, { long, wide }), long / PARTS + .01);
  const parts = Math.max(1, Math.ceil(long / step));
  const half = long / 2 - .1;
  const all = Array.from({ length: rows }, (_, j) => bedOn(programmeOf(hash(seed, j, 31)), lat, hash(seed, j, 32), env.day));
  rectangle(far, f, { long, wide }, tint(all[0].soil, .92), Math.max(step, 2.4));
  yield;
  for (const [j, bed] of all.entries()) {
    const v = (j - (rows - 1) / 2) * PITCH.beds;
    const nodes = Array.from({ length: parts + 1 }, (_, i) => {
      const t = (i / parts * 2 - 1) * half;
      return { t, y: f.ground(t, v) };
    });
    const filmed = hash(seed, j, 33) < bed.film;
    f.zero(far).mark(1);
    ridge(far, nodes, v, FOOT, TOP, BED, filmed ? FILM : tint(bed.soil, 1.04 + .08 * hash(seed, j, 34)));
    far.mark();
    yield;
    if (!bed.crop) continue;
    if (bed.tunnel) {
      tunnel(far, nodes, v);
      continue;
    }
    if (bed.cover > .3 && bed.height > .12) body(far, nodes, v, .2 + .32 * bed.cover, bed.height * .86, bed.colour, seed + j);
    const at = u => {
      const k = Math.max(0, Math.min(parts - 1, Math.floor((u / half + 1) / 2 * parts)));
      const [a, b] = [nodes[k], nodes[k + 1]];
      return a.y + (b.y - a.y) * (u - a.t) / (b.t - a.t) + BED;
    };
    f.zero(near);
    const used = stakes(near, bed, half, v, at);
    plantsOf(near, bed, { half, v, at, seed: seed + j, day: env.day, most: NEAR / rows - used });
    yield;
  }
}
