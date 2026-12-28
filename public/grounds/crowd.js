// The people in the stands: a sample of the seats that the model really has, in blocks that fill one after another and jump up together.
import { spectator } from './figures.js';

export const BLOCKS = 10;
const { atan2, ceil, max, sin } = Math;

/** Adds the spectators to the shapes, one bone for each block. seats: [[x, y, z], ...] in the frame of the mesh, look: what they watch. They fill by lot, not row by row. from: number of the first */
export function addCrowd(T, first, seats, look, cold, from = 0) {
  seats.forEach((p, k) => spectator(T, first + (from + k) % BLOCKS, p, atan2(look[0] - p[0], look[1] - p[2]), from + k, cold));
}

/** share: part of the seats that are taken; joy: 1 when all jump, 0 at rest */
export function moveCrowd(rig, first, share, joy, t) {
  const taken = ceil(max(0, share) * BLOCKS - .01);
  for (let i = 0; i < BLOCKS; i++) {
    if (i >= taken) rig.hide(first + i);
    else rig.put(first + i, 0, joy * .34 * Math.abs(sin(t * 6.4 + i * 1.9)), 0);
  }
  return taken;
}
