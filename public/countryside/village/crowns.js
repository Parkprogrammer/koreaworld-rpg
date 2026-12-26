// The crown of an old shade tree, put together from the trees of the game: several stems grown into one bole, each a drawn tree that leans outwards, as in
// oldTree() of public/nature/tree-details.js. They come from the tree pool of the streets, so leaves, seasons, wind and distance are those of every other tree
// and no draw call is added.
import { hash } from '../../nature/kit.js';

const { cos, sin, PI, max } = Math;
const TURN = PI * 2;

// kind: which tree of the pool. outer: stems round the middle one, lean: metres outwards for each metre of height, wide: width against a street tree
const HABIT = {
  zelkova: { kind: 'zelk', outer: 4, lean: .3, tall: .8, wide: 1.08 },
  hackberry: { kind: 'zelk', outer: 4, lean: .36, tall: .74, wide: 1.12 },
  ginkgo: { kind: 'gink', outer: 3, lean: .14, tall: .84, wide: 1 },
  pine: { kind: 'pine', outer: 0, lean: .16, tall: 1, wide: 1.25 },
};

/** A tree of height h, turned by `turn`, leaning towards the angle a: 16 numbers, column by column */
function leaning(x, y, z, h, wide, turn, a, lean) {
  const c = cos(turn) * h * wide;
  const s = sin(turn) * h * wide;
  return [c, 0, -s, 0, cos(a) * lean * h, h, sin(a) * lean * h, 0, s, 0, c, 0, x, y, z, 1];
}

/** { kind, mats, sphere } for streamer.addTrees. h, r: height of the tree and radius of its bole */
export function crownOf(species, x, y, z, h, r, seed) {
  const f = HABIT[species];
  const mats = leaning(x, y, z, h, f.wide, hash(seed, 1, 90) * TURN, hash(seed, 2, 90) * TURN, f.outer ? .04 : f.lean);
  for (let i = 0; i < f.outer; i++) {
    const a = (i + .35 * hash(seed, i, 91)) / f.outer * TURN + seed;
    const tall = h * f.tall * (.9 + .16 * hash(seed, i, 92));
    mats.push(...leaning(x + cos(a) * r * .45, y, z + sin(a) * r * .45, tall, f.wide * .92, hash(seed, i, 93) * TURN, a, f.lean * (.85 + .3 * hash(seed, i, 94))));
  }
  return { kind: f.kind, mats: new Float32Array(mats), sphere: [x, y + h / 2, z, max(h * .5, h * f.lean) + h * .45] };
}
