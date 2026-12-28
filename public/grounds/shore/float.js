// Pontoons on their guide piles, the gangways down to them and the boats beside them. The water of the game keeps its height (public/nature/tidal-flats.js bares the flats
// but does not lower the sea), so nothing has to rise and fall. MEASURED: outline or line of a pontoon. ESTIMATED: everything else; its deck lies half a metre over the water.
import { hash, tint } from '../../nature/kit.js';
import { boat as hull } from '../../nature/marina-boats.js';
import { handrail } from '../masts/round.js';
import { CONCRETE, DARK, STEEL, WHITE, pick } from '../standing/colours.js';
import { NOTE } from './format.js';
import { UP, crownOf, facing } from './body.js';

const PLANK = [[.52, .46, .39], [.6, .59, .56], [.47, .42, .36]];
const HULL = [.27, .29, .31];
const PILE = { every: 11, radius: .16, over: 2.4, out: .24 };
const SKIN = .16;       // metres of the deck over the floats
const DRAUGHT = .35;

const mix = (p, q, t) => p.map((v, i) => v + (q[i] - v) * t);
const lower = (p, y) => [p[0], y, p[2]];

export function* pontoon(site, out) {
  const [far, near] = [out.far.at(site.x, 0, site.z), out.near.at(site.x, 0, site.z)];
  const crown = crownOf(site);
  const deck = pick(PLANK, site.look);
  const low = site.water - DRAUGHT;
  const wall = (a, b, o) => {
    facing(far, [a, b, lower(b, b[1] - SKIN), lower(a, a[1] - SKIN)], o, tint(deck, .75));
    facing(far, [lower(a, a[1] - SKIN), lower(b, b[1] - SKIN), lower(b, low), lower(a, low)], o, HULL);
  };
  for (let i = 1; i < crown.length; i++) {
    const [a, b] = [crown[i - 1], crown[i]];
    facing(far, [a.left, b.left, b.right, a.right], UP, deck);
    wall(a.left, b.left, b.n);
    wall(a.right, b.right, b.n.map(v => -v));
    const long = Math.hypot(b.left[0] - a.left[0], b.left[2] - a.left[2]) || .1;
    const n = Math.max(1, Math.round(long / PILE.every));
    for (let k = 0; k < n; k++) {
      const [side, e] = (k + i) & 1 ? ['left', 1] : ['right', -1];
      const p = mix(a[side], b[side], (k + .3) / n);
      const [x, z] = [p[0] + b.n[0] * PILE.out * e, p[2] + b.n[2] * PILE.out * e];
      far.bar([x, low - .6, z], [x, p[1] + PILE.over, z], PILE.radius, PILE.radius, 6, tint(STEEL, .6));
      far.bar([x, p[1] + PILE.over, z], [x, p[1] + PILE.over + .3, z], PILE.radius * 1.1, .02, 6, WHITE);
    }
    // seams of the deck, and cleats
    const m = Math.min(60, Math.round(long / .5));
    const raise = p => [p[0], p[1] + .005, p[2]];
    for (let k = 1; k < m; k++) facing(near, [mix(a.left, b.left, k / m), mix(a.right, b.right, k / m), mix(a.right, b.right, k / m + .015 / long), mix(a.left, b.left, k / m + .015 / long)].map(raise), UP, tint(deck, .5));
    for (let k = 0; k < Math.floor(long / 4); k++) {
      for (const [side, e] of [['left', -1], ['right', 1]]) {
        const p = mix(a[side], b[side], (k + .5) * 4 / long);
        near.box(p[0] + b.n[0] * .16 * e, p[1], p[2] + b.n[2] * .16 * e, .26, .1, .07, DARK, { yaw: Math.atan2(b.n[0], b.n[2]) });
      }
    }
    yield;
  }
  for (const [s, o, bit] of [[crown[0], crown[1], NOTE.tail], [crown.at(-1), crown.at(-2), NOTE.head]]) if (site.notes & bit) wall(s.left, s.right, [s.left[0] - o.left[0], 0, s.left[2] - o.left[2]]);
}

export const ABOVE = .55; // metres of a pontoon over the water, as in the bake

/** From the pontoon (at -x of its middle) up to the land */
export function* gangway(site, out) {
  const [far, near] = [out.far.at(site.x, 0, site.z, site.yaw), out.near.at(site.x, 0, site.z, site.yaw)];
  const [half, w] = [site.long / 2, site.wide / 2];
  const [y0, y1] = [site.water + ABOVE + .05, site.top + .03];
  const y = x => y0 + (y1 - y0) * (x + half) / site.long;
  const P = (x, z, h = 0) => [x, y(x) + h, z];
  facing(far, [P(-half, -w), P(half, -w), P(half, w), P(-half, w)], UP, tint(CONCRETE, .8));
  facing(far, [P(-half, -w, -.1), P(half, -w, -.1), P(half, w, -.1), P(-half, w, -.1)], [0, -1, 0], tint(STEEL, .5));
  const n = Math.max(2, Math.round(site.long / 1.6));
  for (const e of [-1, 1]) {
    facing(far, [P(-half, e * w, .05), P(half, e * w, .05), P(half, e * w, -.22), P(-half, e * w, -.22)], [0, 0, e], tint(STEEL, .8));
    handrail(far, Array.from({ length: n + 1 }, (_, i) => P(-half + site.long * i / n, e * w)), STEEL, { high: 1 });
  }
  yield;
  for (let x = -half + .4; x < half; x += .4) facing(near, [P(x, -w, .006), P(x + .04, -w, .006), P(x + .04, w, .006), P(x, w, .006)], UP, tint(STEEL, .5));
  out.path(site.x - Math.cos(site.yaw) * half, site.z + Math.sin(site.yaw) * half, y0, site.yaw, [[0, 0], [site.long, y1 - y0]], w - .04, 1);
}

const TYPE = ['o', 'm', 's']; // open boat, motor boat, yacht

/** A boat with its bow along +x, moored for good: nobody boards it */
export function* boat(site, out) {
  const at = [site.x - Math.cos(site.yaw) * site.long / 2, site.water, site.z + Math.sin(site.yaw) * site.long / 2, site.yaw];
  hull(out.far.at(...at), out.near.at(...at), site.long, site.wide, TYPE[site.look % 3], q => hash(site.look, q, 17));
  for (let t = site.wide / 2; t < site.long; t += site.wide * .8) {
    const d = Math.min(t, site.long - site.wide * .3);
    out.solid(at[0] + Math.cos(site.yaw) * d, at[2] - Math.sin(site.yaw) * d, site.wide * .36, site.water + 2.4);
  }
  yield;
}
