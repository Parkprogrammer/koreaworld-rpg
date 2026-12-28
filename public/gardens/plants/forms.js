// The plants of the beds, one function for each form of species.js. S: the far sculpt, N: the one for close by, both in the frame of the bed; look: bloom.js.
// ESTIMATED: every shape. Leaves are rough round bodies, coloured by the share of flowers that are open; petals, twigs and blades are only drawn close by.
import { hash, mix, tint } from '../../nature/kit.js';

const { cos, max, min, PI, sin } = Math;
const TURN = PI * 2;
const BARK = [.42, .35, .28];
const TWIG = [.4, .31, .24];
const FRESH = [.52, .62, .24];
const DEAD = [.5, .42, .28];
const STRAW = [.72, .61, .37];
export const SOIL = [.33, .26, .19];

/** Colour of the leaves now */
function leafOf(plant, look) {
  if (look.leaf === 'new') return mix(plant.leaf, FRESH, .55);
  if (look.leaf === 'turned') return plant.turn || DEAD;
  return plant.leaf;
}
const petal = (plant, seed) => plant.tint[Math.floor(hash(seed, 3, 61) * plant.tint.length)];

/** Flat blossoms or fruit on a round body, facing outwards */
function dots(N, x, y, z, rx, ry, n, size, colour, seed) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed;
    const up = .25 + .65 * hash(seed, i, 62);
    const out = Math.sqrt(1 - up * up);
    const [nx, nz] = [sin(a), cos(a)];
    const [px, py, pz] = [x + nx * out * rx, y + up * ry, z + nz * out * rx];
    const [sx, sz] = [nz * size, -nx * size];
    const lift = [-nx * up * size, out * size, -nz * up * size];
    const corner = (e, f) => [px + e * sx + f * lift[0], py + f * lift[1], pz + e * sz + f * lift[2]];
    N.quad(corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1), tint(colour, .9 + .2 * hash(seed, i, 63)));
  }
}

/** Bare stems from one foot, spreading */
function stems(S, x, y, z, high, wide, n, colour, seed, thick = .02) {
  for (let i = 0; i < n; i++) {
    const a = i / n * TURN + seed;
    const r = wide * (.5 + .5 * hash(seed, i, 64));
    S.bar([x + sin(a) * wide * .12, y - .1, z + cos(a) * wide * .12], [x + sin(a) * r, y + high * (.8 + .2 * hash(seed, i, 65)), z + cos(a) * r], thick, thick * .4, 3, colour);
  }
}

export function shrub(S, N, x, y, z, plant, look, seed) {
  const high = plant.high * (.85 + .3 * hash(seed, 1, 60));
  const wide = high * .62;
  const flower = plant.tint.length ? petal(plant, seed) : null;
  const naked = look.leaf === 'bare';
  if (naked && !(look.open && plant.early)) return void stems(S, x, y, z, high, wide, 6, TWIG, seed);
  const leaf = naked ? mix(TWIG, flower, .3 + .2 * look.open) : leafOf(plant, look);
  const body = look.open ? mix(leaf, flower, (naked ? .16 : .06) * look.open) : leaf;
  S.rock(x, y, z, wide, high * .62, wide, body, { seed, rough: .28, sunk: .28, sides: 6, rows: 2, smooth: true });
  if (look.open) dots(N, x, y + high * .3, z, wide * .92, high * .62, 4 + look.open * 4, .038 + .02 * plant.high, flower, seed);
  if (look.fruit) dots(N, x, y + high * .3, z, wide * .92, high * .6, 7, .035, plant.fruit[0], seed);
}

export function tree(S, N, x, y, z, plant, look, seed, { wrap = false } = {}) {
  const high = plant.high * (.86 + .28 * hash(seed, 1, 60));
  const fork = high * .32;
  const r = .022 * high + .02;
  S.bar([x, y - .3, z], [x, y + fork, z], r * 1.25, r, 5, BARK);
  if (wrap) S.bar([x, y + fork * .55, z], [x, y + fork * .55 + .42, z], r * 1.9, r * 1.8, 6, STRAW, 1);
  const flower = plant.tint.length ? petal(plant, seed) : null;
  const naked = look.leaf === 'bare';
  const crowns = [[0, .68, .3], [.17, .55, .22], [-.15, .58, .23]];
  const turn = hash(seed, 2, 60) * TURN;
  for (const [i, [off, up, size]] of crowns.entries()) {
    const [px, pz] = [x + cos(turn) * off * high, z + sin(turn) * off * high];
    const top = y + up * high;
    S.bar([x, y + fork * .96, z], [px, top, pz], r * .8, r * .3, 3, BARK);
    if (naked && !look.open) {
      stems(S, px, top - high * .08, pz, high * .28, high * .16, 5, TWIG, seed + i, .012 + .003 * high);
    } else {
      const leaf = naked ? mix(BARK, flower, .45 + .16 * look.open) : leafOf(plant, look);
      const body = look.open && !naked ? mix(leaf, flower, (plant.ever ? .03 : .08) * look.open) : leaf;
      S.rock(px, top, pz, size * high * .86, size * high * .72, size * high * .86, tint(body, .94 + .12 * hash(seed, i, 66)), { seed: seed + i, rough: .3, sunk: .5, sides: 6, rows: 2, smooth: true });
    }
    if (look.open) dots(N, px, top - high * .04, pz, size * high * .84, size * high * .72, 3 + look.open * 3, .08, flower, seed + i);
    if (look.fruit) dots(N, px, top - high * .04, pz, size * high * .84, size * high * .7, 7, .06, plant.fruit[0], seed + i);
  }
}

/** Upright thing of two crossed blades */
function blades(S, x, y, z, high, wide, turn, foot, top) {
  for (const a of [turn, turn + PI / 2]) {
    const [u, v] = [cos(a) * wide, sin(a) * wide];
    S.tri([x - u, y, z - v], [x + u, y, z + v], [x + u * .2, y + high, z + v * .2], foot).tri([x + u, y, z + v], [x - u, y, z - v], [x + u * .2, y + high, z + v * .2], top);
  }
}

/** One clump of a perennial. In winter the stalks are cut back to the ground, and what flowers from a bulb leaves nothing */
export function herb(S, N, x, y, z, plant, look, seed) {
  if (look.leaf === 'bare') {
    if (!plant.stiff) blades(N, x, y - .02, z, .09, .05, seed, DEAD, tint(DEAD, .8));
    return;
  }
  const high = plant.high * (look.leaf === 'new' ? .5 : .88 + .24 * hash(seed, 1, 60));
  const leaf = leafOf(plant, look);
  const wide = plant.stiff ? .15 : .17 + plant.high * .24;
  S.mark(0, 0, high * 1.3);
  N.mark(0, 0, high * 1.3);
  if (plant.stiff) blades(S, x, y, z, high * .85, wide, seed, leaf, tint(leaf, .85));
  else S.rock(x, y, z, wide, high * .5, wide, look.open ? mix(leaf, petal(plant, seed), .08 * look.open) : leaf, { seed, rough: .35, sunk: .1, sides: 5, rows: 1, smooth: true });
  if (look.open) {
    const F = plant.stiff ? S : N; // a tulip is mostly flower, the others show theirs as a tint from afar
    const flower = petal(plant, seed);
    const size = .05 + .035 * look.open;
    const head = y + high;
    // a bud seen from far is one small pyramid on two sides
    for (const e of plant.stiff ? [0] : [-1, 1]) {
      const [px, pz] = [x + e * wide * .5, z + e * wide * .35];
      F.quad([px - size, head, pz], [px, head - size * .5, pz + size], [px + size, head, pz], [px, head + size * .9, pz], flower);
      F.quad([px + size, head, pz], [px, head - size * .5, pz - size], [px - size, head, pz], [px, head + size * .9, pz], tint(flower, .88));
    }
  }
  S.mark();
  N.mark();
}

export function grass(S, N, x, y, z, plant, look, seed) {
  const dry = look.leaf === 'bare';
  if (dry && !look.open) return void blades(S, x, y - .02, z, .12, .12, seed, DEAD, DEAD);
  const colour = dry ? STRAW : leafOf(plant, look);
  S.mark(0, 0, plant.high * 1.2);
  for (let i = 0; i < 2; i++) blades(S, x + .16 * sin(i * 2.1 + seed), y, z + .16 * cos(i * 2.1 + seed), plant.high * (.75 + .25 * hash(seed, i, 67)), .14, seed + i, colour, tint(colour, .84));
  if (look.open) blades(S, x, y + plant.high * .7, z, plant.high * .45, .09, seed, plant.tint[0], tint(plant.tint[0], .9));
  S.mark();
}

export function culm(S, x, y, z, plant, seed) {
  const high = plant.high * (.75 + .35 * hash(seed, 1, 60));
  const lean = [(hash(seed, 4, 60) - .5) * .9, (hash(seed, 5, 60) - .5) * .9];
  S.bar([x, y - .2, z], [x + lean[0], y + high, z + lean[1]], .045, .015, 3, mix([.36, .47, .2], [.56, .55, .26], hash(seed, 6, 60)));
  S.mark(0, 0, high * 1.4);
  for (let i = 0; i < 3; i++) {
    const t = .52 + .18 * i;
    blades(S, x + lean[0] * t, y + high * t - .3, z + lean[1] * t, high * .2, .55 - .07 * i, seed + i * 1.3, tint(plant.leaf, .82 + .1 * i), tint(plant.leaf, .74 + .1 * i));
  }
  S.mark();
}

/** Clipped yew or box: a cone, a ball or a stack of discs */
export function clipped(S, x, y, z, plant, seed) {
  const high = plant.high;
  const shape = seed % 3;
  if (shape === 0) S.bar([x, y - .05, z], [x, y + high, z], high * .34, .03, 8, plant.leaf);
  else if (shape === 1) S.rock(x, y + high * .3, z, high * .42, high * .42, high * .42, plant.leaf, { seed, rough: .04, sunk: .3, sides: 8, rows: 3, smooth: true });
  else for (let i = 0; i < 3; i++) S.bar([x, y + i * high * .33, z], [x, y + (i + .72) * high * .33, z], high * (.32 - .08 * i), high * (.26 - .08 * i), 8, tint(plant.leaf, 1 + .06 * i), 1);
}

/** Pots of the same small thing: a cactus ball with its ribs, or columns with arms */
export function cactus(S, N, x, y, z, plant, seed) {
  if (plant.high < 1) {
    const r = plant.high * (.5 + .3 * hash(seed, 1, 60));
    S.rock(x, y, z, r, r, r, plant.leaf, { seed, rough: .06, sunk: .2, sides: 8, rows: 3, smooth: true });
    dots(N, x, y + r * .5, z, r * 1.01, r * .9, 12, .03, plant.tint[0], seed);
    return;
  }
  const high = plant.high * (.7 + .4 * hash(seed, 1, 60));
  S.bar([x, y - .05, z], [x, y + high, z], .13, .1, 6, plant.leaf, 1);
  const a = hash(seed, 2, 60) * TURN;
  const [u, v] = [cos(a) * .34, sin(a) * .34];
  S.bar([x, y + high * .4, z], [x + u, y + high * .5, z + v], .07, .07, 5, plant.leaf).bar([x + u, y + high * .48, z + v], [x + u, y + high * .82, z + v], .07, .06, 5, plant.leaf, 1);
}

export function palm(S, x, y, z, plant, seed) {
  const high = plant.high * (.75 + .25 * hash(seed, 1, 60));
  S.bar([x, y - .05, z], [x, y + high * .7, z], .1, .07, 5, mix(BARK, plant.leaf, .25));
  const [cy, long] = [y + high * .7, min(1.5, high * .42)];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TURN + seed;
    const [u, v] = [sin(a), cos(a)];
    const [p, q] = [[x + u * long * .55, cy + long * .42, z + v * long * .55], [x + u * long, cy - long * .05, z + v * long]];
    const w = .16;
    const side = [v * w, 0, -u * w];
    const add = (c, k) => c.map((n, j) => n + side[j] * k);
    const colour = tint(plant.leaf, .85 + .25 * hash(seed, i, 68));
    S.tri([x, cy, z], add(p, -1), add(p, 1), colour).tri(add(p, 1), add(p, -1), q, colour).tri(add(p, 1), [x, cy, z], add(p, -1), tint(colour, .8)).tri(q, add(p, -1), add(p, 1), tint(colour, .8));
  }
}

/** Straw heaped over a pruned rose */
export const mound = (S, x, y, z, r) => S.bar([x, y - .03, z], [x, y + max(.25, r), z], r, .05, 7, STRAW);
