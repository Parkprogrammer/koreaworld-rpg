import { DataTexture, LinearFilter, RedFormat, RepeatWrapping } from 'three';

// How far each spot of ground is from the nearest building wall, for the shade and dirt along the foot of walls.
// One texel is 2 m of ground and the texture repeats every 2 km: each of its 16 squares holds the chunk that loaded last.
// A texel holds the signed distance (d + 2) / 8 with d in metres, -2 inside a building to 6 on open ground.
// Distances blend straight between texels, so a wall is found to a few centimetres although it crosses them at any angle.
const N = 1000, STEP = 2, OWN = 250, REACH = 6;
export const wallMap = new DataTexture(new Uint8Array(N * N).fill(255), N, N, RedFormat);
wallMap.magFilter = wallMap.minFilter = LinearFilter;
wallMap.wrapS = wallMap.wrapT = RepeatWrapping;
wallMap.needsUpdate = true;
const data = wallMap.image.data, wrap = v => ((v % N) + N) % N, laid = new Map(), slot = (tx, tz) => (tz & 3) * 4 + (tx & 3);

function draw(P, i0, i1, j0, j1) {
  for (let j = j0; j <= j1; j++) for (let i = i0, z = (j + .5) * STEP, row = wrap(j) * N; i <= i1; i++) {
    const x = (i + .5) * STEP;
    let best = REACH * REACH, inside = false;
    for (let a = 0, b = P.length - 2; a < P.length; b = a, a += 2) {
      const ax = P[b], az = P[b + 1], dx = P[a] - ax, dz = P[a + 1] - az, l2 = dx * dx + dz * dz;
      if ((P[a + 1] > z) !== (az > z) && x < dx * (z - az) / dz + ax) inside = !inside;
      const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      best = Math.min(best, (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2);
    }
    const d = Math.sqrt(best), o = row + wrap(i), v = Math.round(Math.max(0, (inside ? -d : d) + 2) * 31.875);
    if (v < data[o]) data[o] = v;
  }
}

// Steps for src/frame-work.js. Without a list the tile has lost its near detail: it clears its square, unless another
// tile 2 km away has taken it over.
export function* layWalls(tx, tz, list) {
  const key = slot(tx, tz), mine = { tx, tz, list: list || [] }, was = laid.get(key);
  if (!list && (was?.tx !== tx || was.tz !== tz)) return;
  laid.set(key, mine);
  yield;
  if (laid.get(key) !== mine) return;
  const x0 = tx * OWN, z0 = tz * OWN;
  for (let j = 0; j < OWN; j++) { const o = wrap(z0 + j) * N + wrap(x0); data.fill(255, o, o + OWN); }
  let n = 0;
  // The neighbours' houses reach over the border. Theirs were wiped with the square, so they are drawn again here.
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const own = !a && !b, from = own ? mine : laid.get(slot(tx + a, tz + b));
    if (from?.tx !== tx + a || from.tz !== tz + b) continue;
    for (const { pts, x0: bx0, x1, z0: bz0, z1, in: inner } of from.list) {
      if (inner || !(pts?.length >= 6) || (x1 - bx0) * (z1 - bz0) < 12) continue;
      let i0 = Math.floor((bx0 - REACH) / STEP), i1 = Math.floor((x1 + REACH) / STEP), j0 = Math.floor((bz0 - REACH) / STEP), j1 = Math.floor((z1 + REACH) / STEP);
      if (!own) { i0 = Math.max(i0, x0); i1 = Math.min(i1, x0 + OWN - 1); j0 = Math.max(j0, z0); j1 = Math.min(j1, z0 + OWN - 1); }
      if (i0 > i1 || j0 > j1) continue;
      draw(pts, i0, i1, j0, j1);
      if ((n += (i1 - i0 + 1) * (j1 - j0 + 1) * pts.length) > 3e4) { n = 0; yield; }
    }
  }
  wallMap.needsUpdate = true;
}
