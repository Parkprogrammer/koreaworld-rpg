// Ground for beds and enclosures: the free ground of the retreats, and what OpenStreetMap knows beyond the road tiles of the game (data/gardens/osm.json):
// footpaths, water, car parks and the outlines of the zoos. And which ground bears the trees of the game.
import fs from 'node:fs';
import { toWorld } from '../../heritage-kr/ground.mjs';
import { inPoly, segD } from '../korea-cells.mjs';
import { lcAt } from '../korea-landcover.mjs';

const read = f => JSON.parse(fs.readFileSync(new URL('../../../' + f, import.meta.url), 'utf8'));
const OPEN = new Set([0, 2, 12]); // built-up ground, grass, bare soil
const FIELD = 11;
const LOT = 42; // metres round the mark of a car park; the tiles do not give its outline
const EDGE = 1; // metres between a bed and a path
const RIM = [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]];

const { places: MAPS } = read('data/gardens/osm.json');
export const CLEARINGS = 'public/data/landmark-tree-clear.json';
/** Notes of the clearings that scripts/bake-gardens.mjs keeps in CLEARINGS */
export const OURS = /^(?:주제원|방사장) /;
const others = read(CLEARINGS).circles.filter(c => !OURS.test(c[3])).map(([lat, lon, r]) => { const [x, z] = toWorld(lat, lon); return { x, z, r }; });

/** Whether no tree of the game stands within r metres of (x, z), without a clearing of ours */
export const treeless = (x, z, r) => others.some(g => Math.hypot(g.x - x, g.z - z) + r <= g.r + 1) || RIM.every(([u, v]) => OPEN.has(lcAt(x + u * r, z + v * r)));
export const field = (x, z) => lcAt(x, z) === FIELD;

const near = (P, x, z, from) => {
  let d = Infinity;
  for (let i = from; i + 3 < P.length; i += 2) d = Math.min(d, segD(x, z, P[i], P[i + 1], P[i + 2], P[i + 3]));
  return d;
};

/** The map round a place: named(name) -> [x, z], fits(x, z, r), inZoo(x, z, r) */
export function mapOf(name) {
  const { names, zoo, lots, ways, water } = MAPS[name];
  return {
    named(what) { const hit = names.find(([n]) => n === what); return hit && [hit[1], hit[2]]; },
    fits: (x, z, r) => ways.every(P => near(P, x, z, 1) > P[0] + r + EDGE) && water.every(P => !inPoly(x, z, P) && near(P, x, z, 0) > r) && lots.every(([a, b]) => Math.hypot(a - x, b - z) > LOT + r),
    hasZoo: zoo.length > 0,
    inZoo: (x, z, r) => zoo.some(P => inPoly(x, z, P) && near(P, x, z, 0) > r * .7),
  };
}
