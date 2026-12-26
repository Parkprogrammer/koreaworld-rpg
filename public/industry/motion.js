// Where the moving part of a machine is after s seconds of work: [dx, dy, dz, turn, x, z of the turning point] in the machine's own axes.
//   The clock of a yard only runs while it works, so a crane that stops for the night stands where it stopped. Speeds are usual ones (ESTIMATED).
import { hash } from '../nature/kit.js';
const { floor, sin, max } = Math;
/** To and fro over -a..a at v m/s with a wait of w seconds at both ends */
export function shuttle(s, a, v, w) { const run = 2 * a / v, c = 2 * (run + w), t = ((s % c) + c) % c; return t < run ? -a + v * t : t < run + w ? a : t < 2 * run + w ? a - v * (t - run - w) : -a; }
const still = [0, 0, 0, 0, 0, 0];
export function moves(kind, a, seed, s) {
  const p = hash(seed, 17) * 900, t = s + p;
  switch (kind) {
    case 'goliath': return [[shuttle(t, a[0] * .28, .6, 70), 0, 0, 0, 0, 0], [shuttle(t * 1.1 + 200, a[0] * .22, .5, 90), 0, 0, 0, 0, 0]];
    case 'jib': return [[0, 0, 0, shuttle(t, 1.3, .035, 45) + hash(seed, 5) * 6.28, 0, 0]];
    case 'carrier': return [[0, 0, shuttle(t, a[3] / 2, 1.1, 120), 0, 0, 0]];
    case 'coke': return [[0, 0, floor(shuttle(t, a[0] * .4, .5, 60) / 2.6) * 2.6, 0, 0, 0]];
    case 'stacker': return [[0, 0, shuttle(t, a[1] / 2, .35, 150), sin(t * .012) * .22 + (hash(seed, 2) < .5 ? 0 : 3.1416), 0, 0]];
    case 'torpedo': return [[0, 0, shuttle(t, max(1, a[0] / 2), 2.8, 180) - 27, 0, 0, 0]];
    default: return [still];
  }
}
export const MOVERS = { goliath: 2, jib: 1, carrier: 1, coke: 1, stacker: 1, torpedo: 1 };
