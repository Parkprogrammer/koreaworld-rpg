// The geometric rule that gives a game road the posted limit of an OpenStreetMap way. Pure: no files.
//
// A point on a game road with direction (ux, uz), class c and width w takes the limit of the nearest OSM segment that
//   1. lies within reach(w) metres: 9 m, wider for wide roads (a divided carriageway sits up to half a width off the OSM line),
//      18 m at most (the rule scripts/build-speed-limits.mjs uses for Seoul),
//   2. runs the same way within PARALLEL (about 26 degrees), either direction: a crossing road or a ramp peeling off does not count,
//   3. is a road of a fitting kind: an expressway of the game (class 0) reads motorways and trunk roads only, other main roads
//      (1, 2) never a motorway, back streets (3, 4) neither motorway nor trunk road and no limit above BACK_MAX. This keeps a
//      street under a viaduct, or beside a bypass, from taking the fast road's number.
// No fitting segment: no posted limit there, and the game keeps its estimate by road class.
export const STEP = 50, REACH_MIN = 9, REACH_MAX = 18, PARALLEL = 0.9, BACK_MAX = 60, CELL = 30;
export const reach = w => Math.min(REACH_MAX, Math.max(REACH_MIN, w / 2 + 5));
// kind of an OSM way: 0 motorway, 1 trunk road, 2 any other driving road
export const kindOf = highway => /^motorway/.test(highway) ? 0 : /^trunk/.test(highway) ? 1 : 2;
export const fits = (c, kind, kmh) => c === 0 ? kind < 2 : c <= 2 ? kind > 0 : kind === 2 && kmh <= BACK_MAX;

const key = (i, j) => (i + 32768) * 65536 + j + 32768;

// ways: [{ kmh, kind, pts: [x, z, ...] }]. Segments shorter than half a metre carry no direction and are skipped.
export function segmentGrid(ways) {
  const grid = new Map(), segs = [];
  ways.forEach((way, wi) => {
    const P = way.pts;
    for (let i = 2; i + 1 < P.length; i += 2) {
      const ax = P[i - 2], az = P[i - 1], bx = P[i], bz = P[i + 1], l = Math.hypot(bx - ax, bz - az);
      if (l < .5) continue;
      const k = segs.push([ax, az, bx, bz, (bx - ax) / l, (bz - az) / l, way.kmh, way.kind, wi]) - 1;
      for (let gx = Math.floor((Math.min(ax, bx) - REACH_MAX) / CELL); gx <= Math.floor((Math.max(ax, bx) + REACH_MAX) / CELL); gx++)
        for (let gz = Math.floor((Math.min(az, bz) - REACH_MAX) / CELL); gz <= Math.floor((Math.max(az, bz) + REACH_MAX) / CELL); gz++) {
          const kk = key(gx, gz); let a = grid.get(kk); if (!a) grid.set(kk, a = []); a.push(k);
        }
    }
  });
  return { segs, at: (x, z) => grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) };
}

// The posted limit for a point of a game road, 0 when none fits. hit (optional) receives the matched way index.
export function postedAt(grid, x, z, ux, uz, c, w, hit) {
  const ids = grid.at(x, z);
  if (!ids) return 0;
  let best = 0, bd = reach(w) ** 2, way = -1;
  for (const k of ids) {
    const s = grid.segs[k];
    if (Math.abs(ux * s[4] + uz * s[5]) < PARALLEL || !fits(c, s[7], s[6])) continue;
    const dx = s[2] - s[0], dz = s[3] - s[1], t = Math.max(0, Math.min(1, ((x - s[0]) * dx + (z - s[1]) * dz) / (dx * dx + dz * dz)));
    const d = (s[0] + dx * t - x) ** 2 + (s[1] + dz * t - z) ** 2;
    if (d < bd) { bd = d; best = s[6]; way = s[8]; }
  }
  if (best && hit) hit(way);
  return best;
}

// Points along a polyline [x, z, ...], evenly spaced and no more than `step` apart, half a spacing in from both ends:
// [[x, z, ux, uz, metres the point stands for], ...]
export function waySamples(pts, step = STEP) {
  let L = 0; const cum = [0];
  for (let i = 2; i + 1 < pts.length; i += 2) cum.push(L += Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
  if (!(L > 0)) return [];
  const n = Math.ceil(L / step), out = [];
  for (let k = 0, j = 1; k < n; k++) {
    const s = (k + .5) * L / n;
    while (j < cum.length - 1 && cum[j] < s) j++;
    const l = cum[j] - cum[j - 1];
    if (!l) continue;
    const ax = pts[j * 2 - 2], az = pts[j * 2 - 1], ux = (pts[j * 2] - ax) / l, uz = (pts[j * 2 + 1] - az) / l;
    out.push([ax + ux * (s - cum[j - 1]), az + uz * (s - cum[j - 1]), ux, uz, L / n]);
  }
  return out;
}
