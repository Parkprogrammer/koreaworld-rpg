// Rides for everybody near the ground: carousel, tea cups, bumper cars under a roof, the little train. Everything is still.
//   ESTIMATED: sizes, colours. The carousel has a wooden deck, two rows of plain horses in the usual colours and no figure of any real one.
import { tint } from '../../../nature/kit.js';
import { strip } from '../../barriers/lay.js';
import { lathe } from '../../masts/round.js';
import { blockRect, blockRound, level } from '../../stand.js';
import { sheet } from '../../../countryside/hill/frame.js';
import { CONCRETE, DARK, GLASS, LAMP, PAINT, STEEL, WHITE, WOOD, YELLOW, pick } from '../paint.js';
import { bulbs, deck, fence, flat, slab, tent } from './round.js';

const COATS = [[.78, .74, .66], [.45, .32, .23], [.62, .6, .57], [.33, .27, .24]];

/** A plain horse on its pole, facing along the ring. (x, z) its place, y the height of its back */
function horse(far, near, x, y, z, coat, saddle, top) {
  const yaw = -Math.atan2(z, x);
  const c = Math.cos(yaw);
  const s = Math.sin(yaw);
  const put = (u, v) => [x + c * u + s * v, z - s * u + c * v]; // v: ahead
  far.box(x, y - .42, z, .34, .42, 1, coat, { yaw, bottom: true });
  const [hx, hz] = put(0, .62);
  near.box(hx, y - .15, hz, .22, .66, .34, coat, { yaw, taper: .8 });
  for (const v of [.42, -.42]) { // legs, stretched ahead and back
    const [a, b] = put(0, v);
    const [d, e] = put(0, v * 1.5);
    strip(near, [a, y - .36, b], [d, y - .98, e], .13, [c, 0, -s], tint(coat, .9));
  }
  strip(near, put(0, -.1).flatMap((q, k) => (k ? [y + .03, q] : [q])), put(0, .2).flatMap((q, k) => (k ? [y + .03, q] : [q])), .2, [c, 0, -s], saddle);
  strip(near, [x, .3, z], [x, top, z], .02, [c, 0, -s], YELLOW);
}

export function* carousel(site, f, out) {
  const { size, look, state } = site;
  const colours = pick(PAINT, look);
  const r = size / 2 - .8;
  const { far, near, drop, high } = level(f, out, size / 2 * .8);
  deck(far, r, drop, .38, WOOD);
  const roof = 3.9;
  lathe(far, [[r * .32, .38], [r * .32, roof]], 8, (_, j) => (j % 2 ? colours[0] : colours[1]));
  tent(far, r + .2, roof, roof + 1.7, colours, 16);
  yield;
  far.mark(0, state === 'lit' ? .8 : 0);
  lathe(far, [[r + .24, roof - .5], [r + .24, roof - .34]], 16, LAMP);
  far.mark();
  for (const [ring, n] of [[.82, 11], [.56, 6]]) {
    for (const [i, [x, , z]] of flat(r * ring, 0, n, ring).entries()) {
      horse(far, near, x, 1.42 + .16 * Math.sin(i * 2.1), z, pick(COATS, look + i), colours[i % 2], roof - .1);
      if (i % 4 === 3) yield;
    }
  }
  bulbs(near, flat(r + .28, roof - .02, 10), .13, look, state);
  fence(near, size / 2 - .15, 0);
  blockRound(f, out, 0, 0, r, high + 1.2);
}

export function* cups(site, f, out) {
  const { size, look, state } = site;
  const colours = pick(PAINT, look);
  const r = size / 2 - .8;
  const { far, near, drop, high } = level(f, out, size / 2 * .8);
  deck(far, r, drop, .3, tint(colours[1], .8));
  lathe(far, [[.7, .3], [.45, 1.6], [.75, 2.1], [.3, 2.7], [0, 2.8]], 8, i => colours[i % 2]);
  yield;
  const n = Math.max(6, Math.round(r * 1.2));
  for (const [i, [x, , z]] of flat(r * .66, 0, n, .3).entries()) {
    const c = pick(PAINT, look + i)[0];
    lathe(far, [[.72, .45], [1.02, 1.2]], 8, c, { x, z });
    lathe(far, [[1.02, 1.2], [.95, 1.2], [.68, .5], [0, .5]], 8, tint(c, .75), { x, z });
    lathe(near, [[1.25, .34], [1.25, .4], [.6, .44]], 10, WHITE, { x, z });
    lathe(near, [[.3, 1.02], [.3, 1.08], [0, 1.08]], 6, STEEL, { x, z });
    if (i % 3 === 2) yield;
  }
  bulbs(near, flat(r + .02, .22, 14), .12, look, state);
  fence(near, size / 2 - .15, 0);
  blockRound(f, out, 0, 0, r, high + .9);
}

/** A hall without walls: floor of steel plate between bumpers, cars, a net of current under the roof */
export function* bumper(site, f, out) {
  const { long, wide, look, state, seed } = site;
  const [body, trim] = pick(PAINT, look);
  const { far, near, drop, high } = level(f, out, long / 2, wide / 2);
  slab(far, long, wide, drop, .3);
  far.box(0, .3, 0, long - 2, .04, wide - 2, tint(DARK, 1.5));
  for (const e of [-1, 1]) {
    far.box(0, .3, e * (wide / 2 - .9), long - 1.6, .35, .2, trim);
    far.box(e * (long / 2 - .9), .3, 0, .2, .35, wide - 1.8, trim);
    for (const s of [-1, 0, 1]) far.box(s * (long / 2 - .3), .3, e * (wide / 2 - .3), .25, 3.7, .25, STEEL);
  }
  far.box(0, 4, 0, long + .8, .7, wide + .8, body, { bottom: true, top: tint(STEEL, .8) });
  yield;
  far.mark(0, state === 'lit' ? .8 : 0);
  for (const e of [-1, 0, 1]) far.box(0, 3.93, e * wide * .3, long * .85, .05, .18, LAMP, { bottom: true });
  far.mark();
  far.box(0, 4.15, wide / 2 + .43, long * .5, .42, .06, trim);
  const n = Math.floor(long * wide / 22);
  for (let i = 0; i < n; i++) {
    // parked in a row along the side when nobody drives, scattered while the park is open
    const [u, v, yaw] = state === 'lit' ? [((i % 4 + .5) / 4 - .5) * (long - 4), ((Math.floor(i / 4) + .5) / Math.ceil(n / 4) - .5) * (wide - 4), (seed % 7 + i * 2.4)] : [((i + .5) / n - .5) * (long - 3), -wide / 2 + 2, 0];
    const c = pick(PAINT, look + i)[0];
    far.box(u, .36, v, 1.15, .5, 1.75, c, { yaw, taper: .82 });
    near.box(u, .36, v, 1.35, .22, 1.95, DARK, { yaw });
    const [a, b] = [u - .55 * Math.sin(yaw), v - .55 * Math.cos(yaw)];
    near.box(a, .8, b, .75, .45, .2, tint(c, .7), { yaw });
    strip(near, [a, .8, b], [a, 3.9, b], .015, [1, 0, 0], STEEL);
    if (i % 4 === 3) yield;
  }
  bulbs(near, [-1, 1].flatMap(e => Array.from({ length: 9 }, (_, i) => [((i + .5) / 9 - .5) * long, 4.1, e * (wide / 2 + .46)])), .14, look, state);
  near.box(long / 2 - 1.4, .3, wide / 2 - .55, 1.3, 2.1, .8, WHITE);
  near.box(long / 2 - 1.4, 1.2, wide / 2 - .12, 1, .8, .04, GLASS);
  blockRect(f, out, 0, 0, long - 1, wide - 1, high + .7);
}

/** An oval of narrow rails on the ground with a small engine and open coaches in its station */
export function* train(site, f, out) {
  const { long, wide, look } = site;
  const [body, trim] = pick(PAINT, look);
  const { far, near } = out;
  const r = wide / 2 - 1;
  const straight = long / 2 - 1 - r;
  const at = t => { // along the oval, 0 to 1
    const [arc, all] = [Math.PI * r, 4 * straight + 2 * Math.PI * r];
    let s = (t % 1) * all;
    if (s < 2 * straight) return { u: -straight + s, v: r, a: 0 };
    s -= 2 * straight;
    if (s < arc) return { u: straight + r * Math.sin(s / r), v: r * Math.cos(s / r), a: s / r };
    s -= arc;
    if (s < 2 * straight) return { u: straight - s, v: -r, a: Math.PI };
    s -= 2 * straight;
    return { u: -straight - r * Math.sin(s / r), v: -r * Math.cos(s / r), a: Math.PI + s / r };
  };
  const n = 36;
  const P = Array.from({ length: n + 1 }, (_, i) => at(i / n));
  const across = (p, d) => [p.u + d * Math.sin(p.a), p.v + d * Math.cos(p.a)];
  const lay = (S, a, b, up, colour) => sheet(S, P.map(p => [across(p, a), across(p, b)].map(([u, v]) => [u, f.ground(u, v) + up, v])), colour);
  f.zero(far).mark(1);
  lay(far, -.6, .6, .06, tint(CONCRETE, .85));
  f.zero(near).mark();
  far.mark();
  yield;
  for (const e of [-.25, .25]) lay(near, e - .03, e + .03, .13, STEEL);
  for (let i = 0; i < 60; i++) {
    const p = at(i / 60);
    const [u, v] = [p.u, p.v];
    near.box(u, f.ground(u, v) + .05, v, .14, .06, .8, WOOD, { yaw: -p.a });
  }
  yield;
  const all = 4 * straight + 2 * Math.PI * r;
  for (let i = 0; i < 4; i++) {
    const p = at((straight + 3.4 - i * 2.2) / all);
    const y = f.ground(p.u, p.v) + .15;
    const c = i ? pick(PAINT, look + i)[0] : body;
    far.box(p.u, y + .1, p.v, 1.9, .5, .9, c, { yaw: -p.a, bottom: true });
    if (i) for (const s of [-.45, .45]) near.box(p.u + s * Math.cos(p.a), y + .6, p.v - s * Math.sin(p.a), .1, .4, .85, tint(c, .7), { yaw: -p.a });
    else {
      far.bar([p.u, y + .85, p.v], [p.u + .95, y + .85, p.v], .3, .3, 8, trim, 1);
      far.box(p.u - .55, y + .6, p.v, .7, .9, .85, trim);
      near.bar([p.u + .7, y + 1.1, p.v], [p.u + .7, y + 1.55, p.v], .07, .1, 6, DARK, 1);
    }
  }
  // its little station on the straight in front, and a lawn with a low fence within
  const g = f.ground(0, r + .95);
  far.box(0, g - .3, r - 1.5, 6, .55, 1.5, CONCRETE);
  for (const u of [-2.6, 2.6]) far.box(u, g + .2, r - 1.9, .14, 2.3, .14, WHITE);
  far.box(0, g + 2.5, r - 1.6, 6.4, .14, 2, body, { bottom: true });
  yield;
  for (const p of [0, 1, 2, 3].map(k => at(k / 4 + .1))) f.solid(out, p.u, p.v, .5, .4);
}
