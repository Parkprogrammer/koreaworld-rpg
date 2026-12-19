// Hold a clear line from the player to the walking camera. No scene
// traversal, no changes to the player's heading, pitch or requested zoom.
const { abs, min, max, sin, cos, sqrt } = Math;

function shelterLimit(p, dx, dy, dz, d, stops) {
  let limit = 1;
  if (!stops?.length) return limit;
  // The instanced roof in src/props/bus-stops.js is 7.9 x 1.95 m,
  // centred at local (0, 2.67, -.1) and pitched -.05 radians.
  for (let i = 0; i < stops.length; i++) {
    const s = stops[i], x = p.x - s.x, z = p.z - s.z;
    if (abs(x) > 6.1 + abs(dx) || abs(z) > 6.1 + abs(dz)) continue;
    const u = sin(s.yaw), v = cos(s.yaw);
    const a = x * v - z * u, b = x * u + z * v + .1;
    const da = dx * v - dz * u, db = dx * u + dz * v;
    // Back glass, end glass, advertising panel and arrival display
    // from traffic-meta.json. b includes the roof's .1 m offset.
    const y = p.y - s.y;
    // Sample only the part of the boom close to this shelter. Padding
    // exceeds half a step even at a grazing angle. Looking parallel
    // to the glass must not cause a sudden zoom at an edge.
    const centre = -(a * da + b * db + (y - 1.35) * dy) / d;
    for (let r = max(.4, centre - 5.5); r < min(limit*d + .18, centre + 5.5); r += .2) {
      const t = r / d, u = a + da * t, v = b + db * t, w = y + dy * t;
      if (w > 3.3 || w < -.7) continue;
      const gap = min(
        max(abs(v - .78) - .02, abs(u) - 3.55, .22 - w, w - 2.33),
        max(abs(u - 3.55) - .02, abs(v - .22) - .52, .24 - w, w - 2.32),
        max(abs(u + 3.68) - .11, abs(v - .16) - .66, .16 - w, w - 2.24),
        max(abs(v + .32) - .08, abs(u - .6) - .92, 1.9 - w, w - 2.42));
      const safe = (r - .18) / d;
      if (gap < .81) limit = min(limit, safe + (1 - safe) * max(0, gap - .11) / .7);
    }
    const h = 2.67 - y + .05 * b, rise = dy - .05 * db;
    if (h <= .1 || rise * limit < h - .28 || rise <= 0) continue;
    // Intersect the tilted plane, then ease in over its edges before
    // the centre ray actually clips the metal sheet.
    const t = min(1, h / rise);
    const margin = max(abs(a + da * t) - 4.1, abs(b + db * t) - 1.13);
    const safe = max(0, (h - .28) / rise);
    limit = min(limit, safe + (1 - safe) * max(0, margin) / 1.4);
  }
  return limit;
}

// The 500 m footprint lists are replaced as chunks stream. Cache only
// buildings within the boom's reach, including across tile boundaries.
// No per-frame scene raycast and no references after a list is evicted.
function nearbyWalls(coll) {
  const walls = [], keys = [], lists = [];
  let x = Infinity, z = Infinity, radius = 0, sites;
  return (p, d) => {
    let refresh = abs(p.x - x) > 4 || abs(p.z - z) > 4 || d > radius;
    if (refresh) {
      x = p.x; z = p.z; radius = max(8, Math.ceil(d));
      const i = Math.floor(x / 500), j = Math.floor(z / 500);
      for (let k = 0; k < 9; k++) keys[k] = (i + k % 3 - 1) + ',' + (j + Math.floor(k / 3) - 1);
    }
    for (let k = 0; k <= 9; k++) {
      const next = k === 9 ? coll.viewWalls : coll.byChunk.get(keys[k]);
      if (lists[k] !== next) { lists[k] = next; refresh = true; }
    }
    if (sites !== coll.siteWalls) { sites = coll.siteWalls; refresh = true; }
    if (refresh) {
      walls.length = 0;
      const r = radius + 5;
      for (const list of lists) if (list) for (const b of list) {
        if (!b.ledge && b.x0 < x+r && b.x1 > x-r && b.z0 < z+r && b.z1 > z-r) walls.push(b);
      }
      if (sites) {
        // A courtyard or bridge can touch several cells. Include it
        // once, even if the player stands exactly on the boundary.
        const seen = new Set();
        for (let i = Math.floor((x-r)/64); i <= Math.floor((x+r)/64); i++)
          for (let j = Math.floor((z-r)/64); j <= Math.floor((z+r)/64); j++)
            for (const cells of sites) {
              const list = cells.get(i*65536+j);
              if (list) for (const b of list)
                if (b.x0 < x+r && b.x1 > x-r && b.z0 < z+r && b.z1 > z-r && !seen.has(b)) {
                  walls.push(b);
                  seen.add(b);
                }
            }
      }
    }
    return walls;
  };
}

// A deep awning can cover both ends of the boom. Test the horizontal
// face where the boom actually crosses it, including a vertical view.
function faceContains(f, off, step, x, z) {
  let inside = false, a = f[off+step-2], b = f[off+step-1];
  for (let i = off; i < off+step; i += 2) {
    const u = f[i], v = f[i+1];
    if ((b > z) !== (v > z) && x < a + (u-a)*(z-b)/(v-b)) inside = !inside;
    a = u;
    b = v;
  }
  return inside;
}

// Intersect horizontal edges exactly so even a narrow corner is visible
// to the camera. Test the height at the crossing, not at the far eye.
// A hollow building stores independent quads around its open courtyard.
function wallLimit(p, dx, dy, dz, d, walls, reach) {
  const flat = dx*dx + dz*dz, length = sqrt(flat);
  const low = p.y + min(0,dy) - .1, high = p.y + max(0,dy) + .1;
  for (const b of walls) {
    if (b.top < low || b.low > high) continue;
    const base = (b.low ?? -Infinity) - .1, top = b.top + .1;
    const f = b.pts, step = b.in ? 8 : f.length;
    const cap = b.low != null && dy !== 0 ? ((dy > 0 ? b.low : b.top) - p.y) / dy : 0;
    for (let off = 0; off < f.length; off += step) {
      if (cap > 0 && cap <= 1 && cap*d < reach + .18 &&
          faceContains(f, off, step, p.x + dx*cap, p.z + dz*cap))
        reach = min(reach, cap*d - .18);
      if (flat < .001) continue;
      let x = f[off+step-2] - p.x, z = f[off+step-1] - p.z;
      for (let i = off; i < off+step; i += 2) {
        const nx = f[i] - p.x, nz = f[i+1] - p.z;
        const ex = nx - x, ez = nz - z, det = dx*ez - dz*ex;
        if (abs(det) > 1e-8) {
          const t = (x*ez - z*ex) / det, u = (x*dz - z*dx) / det;
          if (u >= 0 && u <= 1 && t > 0 && t <= 1 && p.y + dy*t < top && p.y + dy*t > base)
            reach = min(reach, t*d - .18);
        }
        // Start moving in as a corner approaches the sightline.
        const a = (dx*x + dz*z) / flat;
        if (a > 0 && a < 1 && p.y + dy*a < top && p.y + dy*a > base) {
          const gap = abs(dx*z - dz*x) / length;
          const blend = max(gap / 1.35, 1 - a * length / .45);
          if (blend < 1) reach = min(reach, a*d - .18 + (d - a*d + .18)*blend);
        }
        x = nx; z = nz;
      }
    }
  }
  return max(.4, reach);
}

export function createWalkCamera(coll) {
  const nearby = nearbyWalls(coll);
  let last = Infinity, x = NaN, y, z;
  return function fit(eye, p, dt, stops) {
    const dx = eye.x - p.x, dy = eye.y - p.y, dz = eye.z - p.z;
    const d = sqrt(dx * dx + dy * dy + dz * dz);
    if (!(d > .4)) return;
    let reach = d * shelterLimit(p, dx, dy, dz, d, stops);
    reach = wallLimit(p, dx, dy, dz, d, nearby(p, d), reach);
    // Clear obstacles immediately. Let the boom extend gently on the
    // way out. Discard spring history on teleport.
    if ((p.x-x)**2 + (p.y-y)**2 + (p.z-z)**2 < 16 && reach > last)
      reach = min(reach, last + (reach - last + .05) * (1 - Math.exp(-7 * dt)));
    x = p.x; y = p.y; z = p.z; last = reach < d ? reach : Infinity;
    if (reach < d) eye.lerp(p, 1 - reach / d);
  };
}
