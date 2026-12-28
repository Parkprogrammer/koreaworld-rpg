// Tower cranes. On estates mostly with a level jib under a peak and ties (T type), between houses a luffing jib that can be raised (L type).
// Heights follow the work: rules.js, craneHeight. Rule: cranes of 60 m and more carry red obstacle lights at night, at the top and at the end of the jib.
// ESTIMATED: the mast is 2 m square, the counter jib 14 m long; colours; which way the jib looks. Nothing turns: the shared mesh has no moving parts, and a crane that
// is not at work is left free to turn with the wind, so those of a site point about the same way.
import { hash, tint } from '../../nature/kit.js';
import { LIT, LUFFING } from './rules.js';
import { CONCRETE, DARK, RED, STEEL, WHITE, YELLOW, beam, blade, block, both, seat } from './parts.js';

const PAINTS = [YELLOW, YELLOW, [.76, .74, .68], [.68, .25, .17]];
const HALF = 1;       // metres from the middle of the mast to its corners
const PANELS = 11;    // of lattice on a mast, however high
const COUNTER = 14;
const RAISED = 1.05;  // radians from level: a luffing jib that is parked
const GLASS = [.2, .26, .3];

/** Four legs and a zigzag on each face, from y0 to y1 */
function* mast(S, y0, y1, col) {
  const at = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(p => p.map(v => v * HALF));
  for (const [x, z] of at) S.bar([x, y0, z], [x, y1, z], .13, .13, 3, col);
  const n = Math.max(4, Math.min(PANELS, Math.round((y1 - y0) / 3)));
  const step = (y1 - y0) / n;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < 4; i++) {
      const [a, b] = (i + j) % 2 ? [at[i], at[(i + 1) % 4]] : [at[(i + 1) % 4], at[i]];
      blade(S, [a[0], y0 + step * j, a[1]], [b[0], y0 + step * (j + 1), b[1]], [0, .38, 0], col);
    }
  }
  yield;
}

/** A boom of three chords along a line: at(t, across, up) gives its points, t in metres. high: its section at the foot, which narrows to the end */
function boom(S, at, long, high, bays, col) {
  const thin = t => high * (1 - .45 * t / long);
  for (const e of [-1, 1]) S.bar(at(0, .65 * e, 0), at(long, .5 * e, 0), .1, .08, 3, col);
  S.bar(at(0, 0, high), at(long, 0, thin(long)), .12, .09, 3, col);
  const step = long / bays;
  for (let i = 0; i < bays; i++) {
    const [t, u] = [i * step, (i + 1) * step];
    for (const e of [-1, 1]) {
      const [foot, tip] = (i % 2) ? [at(t, 0, thin(t)), at(u, .6 * e, 0)] : [at(t, .6 * e, 0), at(u, 0, thin(u))];
      const side = at(t + .42, i % 2 ? 0 : .6 * e, i % 2 ? thin(t) : 0).map((v, k) => v - foot[k]);
      blade(S, foot, tip, side, col);
    }
  }
}

const lamp = (S, p) => S.mark(0, 1).box(p[0], p[1], p[2], .36, .36, .36, [.85, .1, .07], { bottom: true }).mark();

function level({ far, near }, y, site, paint) {
  const { reach } = site;
  const peak = y + 7;
  boom(far, (t, a, up) => [a, y + 1.2 + up, 1 + t], reach - 1, 1.5, 9, paint);
  far.box(0, y + 1.1, -COUNTER / 2 - .5, 1.5, .3, COUNTER - 1, tint(paint, .9), { bottom: true });
  far.box(0, y - .6, -COUNTER + 1, 1.3, 2.7, 2.6, CONCRETE, { bottom: true });
  far.box(0, y + 1.4, -COUNTER + 4.4, 1.1, 1, 1.6, STEEL);
  for (const e of [-1, 1]) far.bar([e * .7, y + 1, -.7 * e], [0, peak, 0], .11, .09, 3, paint);
  for (const z of [reach * .38, reach * .74, -COUNTER + 1.6]) far.bar([0, peak, 0], [0, y + (z > 0 ? 2.4 : 1.4), z], .045, .045, 3, DARK);
  // the trolley and its hook, taken up as it is left at night
  const z = reach * (.3 + .4 * hash(site.look, Math.round(site.x), 87));
  const down = 4 + 3 * hash(site.look, Math.round(site.z), 88);
  far.box(0, y + .8, z, 1.3, .35, 1.4, DARK, { bottom: true });
  far.bar([0, y + .8, z], [0, y - down, z], .05, .05, 3, DARK);
  far.box(0, y - down - .9, z, .4, .9, .4, RED, { bottom: true });
  for (const e of [-1, 1]) near.bar([e * .72, y + 2.3, -1], [e * .72, y + 2.3, -COUNTER + 1], .03, .03, 3, YELLOW);
  return [[0, peak + .1, 0], [0, y + 1.9, reach - .4]];
}

function luffing({ far, near }, y, site, paint) {
  const [s, c] = [Math.sin(RAISED), Math.cos(RAISED)];
  const long = site.reach;
  const back = 6.5;
  const tip = [0, y + 1.6 + long * s, 1 + long * c];
  boom(far, (t, a, up) => [a, y + 1.6 + t * s + up * c, 1 + t * c - up * s], long, 1.5, 9, paint);
  far.box(0, y + .9, -back / 2, 2.2, .5, back, tint(paint, .9), { bottom: true });
  far.box(0, y - .4, -back + .6, 2, 2.6, 1.7, CONCRETE, { bottom: true });
  far.box(0, y + 1.4, -back + 2.7, 1.8, 1.3, 1.8, STEEL);
  const head = [0, y + 8.5, -3];
  for (const e of [-1, 1]) {
    far.bar([e * .8, y + 1.4, .4], head, .11, .09, 3, paint);
    far.bar([e * .8, y + 1.4, -back + 1], head, .09, .08, 3, paint);
  }
  far.bar(head, [0, y + 1.6 + long * .82 * s, 1 + long * .82 * c], .05, .05, 3, DARK);
  const hook = y + long * s * .45;
  far.bar(tip, [0, hook, tip[2]], .05, .05, 3, DARK);
  far.box(0, hook - .9, tip[2], .4, .9, .4, RED, { bottom: true });
  near.box(0, y + 1.4, -1.6, 1.4, .1, 2, YELLOW);
  return [[0, tip[1] + .2, tip[2]]];
}

/** Ladders, landings, the board with the name of the crane's owner left blank, and the fence round its foot */
function close(near, y, high, paint) {
  for (let i = 0; i < 6; i++) near.box(0, high * (i + 1) / 7, 0, 1.7, .06, 1.7, STEEL, { bottom: true });
  for (const e of [-.2, .2]) near.bar([e, .4, .7], [e, high, .7], .025, .025, 3, STEEL);
  for (let i = 0; i < 24; i++) near.box(0, 1 + i * .5, .7, .4, .04, .04, STEEL);
  near.box(0, 3.2, HALF + .1, 1.7, .9, .05, WHITE);
  for (const [a, b] of [[[-2.6, -2.6], [2.6, -2.6]], [[2.6, -2.6], [2.6, 2.6]], [[2.6, 2.6], [-2.6, 2.6]], [[-2.6, 2.6], [-2.6, -2.6]]]) {
    for (const h of [.5, 1.1, 1.75]) both(near, [a[0], h, a[1]], [b[0], h, b[1]], [b[0], h + .05, b[1]], [a[0], h + .05, a[1]], YELLOW);
    beam(near, [a[0], 0, a[1]], [a[0], 1.8, a[1]], .04, tint(paint, .9));
  }
}

export function* crane(site, f, env, out) {
  const at = seat(site, f, env, 5, 5, 2.5);
  if (!at) return;
  const { far, near } = out;
  const { high, type } = site;
  const paint = PAINTS[site.look % 4];
  // the mast stands with its site, only what is above it is turned: a square looks the same either way from afar
  for (const S of [far, near]) S.at(site.x, at.y, site.z, site.yaw);
  far.box(0, -at.drop, 0, 5, at.drop + .5, 5, CONCRETE);
  yield* mast(far, .5, high, paint);
  close(near, at.y, high, paint);
  yield;
  far.box(0, high, 0, 2.5, .9, 2.5, DARK, { bottom: true });
  far.box(1.7, high - .6, 1.2, 1.3, 2.1, 1.7, WHITE, { bottom: true });
  near.box(1.7, high + .3, 2.07, 1.1, 1, .04, GLASS);
  near.box(2.37, high + .3, 1.2, .04, 1, 1.4, GLASS);
  const tops = (type === LUFFING ? luffing : level)(out, high, site, paint);
  if (Math.max(...tops.map(p => p[1])) >= LIT) for (const p of tops) lamp(far, p);
  block(out, f, 0, 0, 5.2, 5.2, at.y + 2);
  block(out, f, 0, 0, 2.2, 2.2, at.y + high);
}
