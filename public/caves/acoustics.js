// Estimated acoustics for the geometry in trail.js and water.js. No recordings.
// The listener faces away from the camera. A stream follows +u (trail left).
import { sideOf } from './lamps.js';
import { partAt, rockAt } from './rock.js';
import { railed } from './trail.js';
import { fallsOf } from './water.js';

const { abs, min, max, cos, sin, hypot } = Math;

export function waterSources(R) {
  return fallsOf(R).map(f => {
    const u = sideOf(f) * max(1.8, min(R.w(f.at) / 2 - .5, 6));
    const [x, z] = R.side(f.at, u);
    return { at: f.at, x, z, height: min(f.h, R.h(f.at) - .5) };
  });
}

// Use trail distance for attenuation: two passages may share a wall.
export function waterAt(R, falls, s, yaw, out) {
  const kind = partAt(R, s).k;
  let level = kind === 'river' ? .075 : kind === 'lake' ? .019 : 0;
  let cutoff = kind === 'river' ? 1450 : 520;
  let pan = kind === 'river' ? .62 * cos(R.yaw(s) - yaw) : 0;
  let strongest = 0;
  for (const f of falls) {
    const d = abs(s - f.at);
    if (d >= 70) continue;
    const power = min(.29, .11 + f.height * .014) * (1 - d / 70) / (1 + (d / 35) ** 2);
    if (power <= strongest) continue;
    const dx = f.x - R.x(s), dz = f.z - R.z(s);
    const side = (dx * cos(yaw) - dz * sin(yaw)) / max(1, hypot(dx, dz));
    const mix = power / (power + level);
    pan = (kind === 'river' ? .62 * cos(R.yaw(s) - yaw) : 0) * (1 - mix) + .8 * side * mix;
    cutoff = (kind === 'river' ? 1450 : 520) * (1 - mix) + (3500 - d * 37) * mix;
    strongest = power;
  }
  out.level = max(level, strongest);
  out.cutoff = cutoff;
  out.pan = pan;
  return out;
}

export function footing(R, s) {
  const p = R.P[Math.floor(s)];
  for (const f of R.flights[p]) if (s >= f.s - .01 && s < f.s + f.len - .01) return 'stair';
  return railed(R, s) ? 'deck' : 'gravel';
}

// Round trip to the nearest wall and roof. Quantise to three short impulse
// responses so walking into a wider hall does not bend a playing sound.
export function chamber(R, s) {
  const span = min(R.w(s), R.h(s) * 2);
  return span < 4 ? 0 : span < 10 ? 1 : 2;
}

export function dripInterval(R, s, random) {
  const rock = rockAt(R, s);
  const dryness = rock === 'mine' ? 3 : rock === 'lava' ? 2 : 1;
  return (.7 + random * 2.4) * dryness;
}
