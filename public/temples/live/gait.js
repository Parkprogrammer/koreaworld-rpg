// How a monk of the mesh stands, walks and works: turns of the few stiff parts of figures.js. No allocation: called for everybody in every frame.
import { ARM, HIP, LEG, REACH, SHOULDER, TOOL, size } from './figures.js';

const { abs, cos, exp, max, sin } = Math;
const SIDE = .17; // of the shoulders from the middle

function legs(rig, b, step, open = 0) {
  rig.limb(b + LEG, .075 + open, HIP, 0, -step);
  rig.limb(b + LEG + 1, -.075 - open, HIP, 0, step);
}
function arms(rig, b, left, right, inward, outward = inward) {
  rig.limb(b + ARM, SIDE, SHOULDER, 0, left, -inward);
  rig.limb(b + ARM + 1, -SIDE, SHOULDER, 0, right, outward);
}
const swing = w => (w.going ? sin(w.step * 5.2) * .34 : 0);
const bob = w => (w.going ? abs(cos(w.step * 5.2)) * .018 : 0);

/** Walks or stands with the hands folded before the belly, as in a temple */
export function calm(rig, b, i, w, y, bow = 0) {
  rig.body(b, w.x, y + bob(w), w.z, w.face, .03 + bow, 0, size(i));
  legs(rig, b, swing(w));
  arms(rig, b, -.62, -.62, .29);
  rig.hide(b + TOOL);
}

/** The round of the dawn. since: seconds since the last stroke */
export function knock(rig, b, i, w, y, since) {
  rig.body(b, w.x, y + bob(w), w.z, w.face, .05, 0, size(i));
  legs(rig, b, swing(w));
  const lift = since < .12 ? 0 : .3 * (1 - exp(-(since - .12) * 6));
  arms(rig, b, -1.02, -1.2 - lift, .26, .36);
  rig.limb(b + TOOL, .05, 1.08, .5, .2, 0, 0);
}

/** Somebody who sweeps or pushes snow. t: seconds */
export function sweep(rig, b, i, w, y, t, snow) {
  if (w.going) {
    // on the way to the place the broom is carried upright
    rig.body(b, w.x, y + bob(w), w.z, w.face, .03, 0, size(i));
    legs(rig, b, swing(w));
    arms(rig, b, swing(w) * .8, -.75, 0, .05);
    rig.limb(b + TOOL, -SIDE - .02, SHOULDER - REACH * cos(.75), REACH * sin(.75), .06);
    return;
  }
  const beat = t * (snow ? 1.5 : 2.3) + i * 2;
  const go = sin(beat);
  const x = w.x + sin(w.face) * (snow ? .35 * go : 0);
  const z = w.z + cos(w.face) * (snow ? .35 * go : 0);
  const turn = snow ? 0 : go * .32;
  rig.body(b, x, y - .03, z, w.face + turn, snow ? .34 : .24, 0, size(i));
  legs(rig, b, .2, .03);
  arms(rig, b, -1.05, -.72, .34, .1);
  // the shaft leans ahead from the lower hand
  rig.limb(b + TOOL, -.02, SHOULDER - .4, .38, snow ? -.72 : -.5, turn * .8);
}

/** Bent over tubs or cabbages, both hands busy */
export function handwork(rig, b, i, w, y, t) {
  const beat = t * 2.1 + i * 1.7;
  rig.body(b, w.x, y - .04, w.z, w.face, .5 + .06 * sin(beat * .5), 0, size(i));
  legs(rig, b, .12, .05);
  arms(rig, b, -.95 + .2 * sin(beat), -.95 - .2 * sin(beat), .1 + .1 * max(0, sin(beat)));
  rig.hide(b + TOOL);
}
