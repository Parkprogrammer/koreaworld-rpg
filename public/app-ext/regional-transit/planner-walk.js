// Distances are short, within Korea. A local equirectangular projection avoids
// allocating point objects while estimating bus segments and walking times.
export function metersBetween(a, b) {
  const east = (a.lon - b.lon) * Math.cos((a.lat + b.lat) * Math.PI / 360);
  const north = a.lat - b.lat;
  return 111195 * Math.sqrt(east * east + north * north);
}

// Links are estimates of interchange proximity, not surveyed pedestrian paths.
// We never merge stops by name or location. In particular, boarding the other
// side of the road still costs time even if its published coordinates coincide.
const WALK_RADIUS = 180;
const WALK_METERS_PER_MIN = 70;
const row = stop => Math.floor(stop.lat * 500);
const column = stop => Math.floor(stop.lon * 400);
const key = (x, y) => y * 100000 + x;

const duration = meters => Math.max(1, Math.ceil(meters / WALK_METERS_PER_MIN));

export function walkBetween(a, b) {
  const meters = metersBetween(a, b);
  return meters <= WALK_RADIUS ? { meters: Math.ceil(meters), minutes: duration(meters) } : null;
}

export function createWalkIndex(stops) {
  // Keep one integer per platform plus a sparse map of occupied cells, built
  // only on the first transfer search. Each cell is wider than WALK_RADIUS at
  // Korean latitudes. The 3 by 3 window also catches pairs astride a boundary.
  const head = new Map();
  const next = new Int32Array(stops.length);
  for (let i = 0; i < stops.length; i++) {
    const cell = key(column(stops[i]), row(stops[i]));
    next[i] = head.get(cell) ?? -1;
    head.set(cell, i);
  }
  return function eachLink(from, visit) {
    const stop = stops[from], x = column(stop), y = row(stop);
    for (let j = y - 1; j <= y + 1; j++) {
      for (let i = x - 1; i <= x + 1; i++) {
        for (let to = head.get(key(i, j)) ?? -1; to !== -1; to = next[to]) {
          if (to === from) continue;
          const meters = metersBetween(stop, stops[to]);
          if (meters > WALK_RADIUS) continue;
          visit(to, Math.ceil(meters), duration(meters));
        }
      }
    }
  };
}
