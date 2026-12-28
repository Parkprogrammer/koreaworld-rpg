import { WALK } from './local-cells.js';
import { separation } from './plan.js';

const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const safe = s => typeof s === 'string' && s.trim() && s.length <= 100 && !/[<>\p{Cc}\p{Cf}]/u.test(s);
const compare = (a, b) => a.access - b.access || a.hops - b.hops || a.estimate - b.estimate;

function runs(day) {
  if (!day) return 0;
  if (!Array.isArray(day) || day.length < 3 || day.length > 1440) throw Error('Invalid daily runs');
  if (day.length === 3 && integer(day[2], 3000)) return day[2];
  let count = 0;
  for (const minute of day) if (integer(minute, 2879)) count++;
  return count;
}

// One shared list of nearby stops per search. Four tiles of at most
// 1,500 stops fit in 13 bits. The higher bits are the route position,
// so numeric order still gives the call order across tile boundaries.
const SHIFT = 13, MASK = (1 << SHIFT) - 1;

// The route tile's first and last times refer to a terminus. They cannot
// be used as arrival predictions at these intermediate stops.
class Service {
  constructor(row, points) {
    const [, no, , , , turn, estimate, wd, sat, sun] = row;
    if (!safe(no) || !integer(turn, 1000) || !integer(estimate, 7)) throw Error('Invalid route');
    this.no = no;
    this.turn = turn;
    this.estimate = estimate;
    const weekday = runs(wd), saturday = sat ? runs(sat) : weekday;
    this.counts = [weekday, saturday, sun ? runs(sun) : saturday];
    this.points = points;
    this.positions = [];
  }

  // Keep individual calls inspectable without materialising them during a search.
  get calls() {
    return this.positions.map(n => ({ index: n >>> SHIFT, point: this.points[n & MASK] }));
  }
}

function nearby(row, a, b, source) {
  if (!Array.isArray(row) || row.length !== 5 || !Number.isSafeInteger(row[0]) ||
      !Number.isSafeInteger(row[1]) || Math.abs(row[0]) > 4500000 || Math.abs(row[1]) > 5100000) {
    throw Error('Invalid bus coordinates');
  }
  const x = Math.round(row[0] / 10), z = Math.round(row[1] / 10);
  // The tile covers 8 km. Most stops are outside both 1.2 km walks.
  // Test a square first and keep the exact distance at the boundary.
  const ax = x - a[3], az = z - a[4], bx = x - b[3], bz = z - b[4];
  if ((Math.abs(ax) > WALK || Math.abs(az) > WALK) &&
      (Math.abs(bx) > WALK || Math.abs(bz) > WALK)) return;
  const start = Math.hypot(ax, az), end = Math.hypot(bx, bz);
  if (Math.min(start, end) > WALK || !safe(row[4])) return;
  const label = '버스 정류장, 추정 위치';
  return { start, end, stop: source
    ? [row[4], label, 'p', x, z, '', source]
    : [row[4], label, 'p', x, z] };
}

// Match by region and internal route ID. Several towns can share a route
// number. Retain no references to decoded tile arrays.
export function collectTile(routes, region, tile, a, b, tileKey) {
  if (!Array.isArray(tile.s) || tile.s.length > 1500 ||
      !Array.isArray(tile.r) || tile.r.length > 640) throw Error('Invalid bus tile');
  // One short locator shared by the road pins. Never keep the tile itself.
  const source = tileKey && { bus: region + '/' + tileKey };
  // Every service in this search shares the same table. If no service
  // matched an earlier tile, none of its stop references are needed.
  const points = routes.values().next().value?.points ?? [];
  const hits = tile.s.map(s => {
    const point = nearby(s, a, b, source);
    if (!point) return -1;
    if (points.length > MASK) throw Error('Too many nearby stops');
    return points.push(point) - 1;
  });
  let remaining = 10000;
  for (const row of tile.r) {
    if (!Array.isArray(row) || row.length !== 11 || !safe(row[0]) || !Array.isArray(row[10])) {
      throw Error('Invalid route record');
    }
    let route;
    for (const part of row[10]) {
      if (!Array.isArray(part) || part.length < 3 || !integer(part[0], 1000) ||
          part[0] + part.length - 2 > 1000 || (remaining -= part.length - 2) < 0) throw Error('Invalid bus part');
      for (let j = 2; j < part.length; j++) {
        if (!integer(part[j], hits.length - 1)) throw Error('Unknown stop');
        const point = hits[part[j]];
        if (point === undefined || point < 0) continue;
        if (!route) {
          const key = region + '/' + row[0];
          route = routes.get(key);
          if (!route) routes.set(key, route = new Service(row, points));
          if (route.no !== row[1] || route.turn !== row[5] || route.estimate !== row[6]) throw Error('Mixed tiles');
        }
        route.positions.push(((part[0] + j - 2) << SHIFT) | point);
      }
    }
  }
}

// Different route IDs can produce the same option to the rider. Compare
// only tied scores (same walk, hops and estimate); retain distinct platforms
// and service counts. Summing frequencies could double-count departures.
const sameStop = (a, b) => a[3] === b[3] && a[4] === b[4] && a[0] === b[0];
function offer(result, ride) {
  // One extra distinct ride beyond the twelve displayed signals truncation.
  const limit = 13;
  if (result.length === limit && compare(ride, result[limit - 1]) >= 0) return;
  let i = result.length;
  while (i && compare(ride, result[i - 1]) < 0) i--;
  for (let j = i - 1; j >= 0 && !compare(ride, result[j]); j--) {
    const r = result[j];
    if (r.no === ride.no && sameStop(r.from, ride.from) && sameStop(r.to, ride.to) &&
        r.counts[0] === ride.counts[0] && r.counts[1] === ride.counts[1] &&
        r.counts[2] === ride.counts[2]) return;
  }
  for (let j = Math.min(result.length, limit - 1); j > i; j--) result[j] = result[j - 1];
  result[i] = ride;
  return i;
}

// Within a single direction the best origin seen so far suffices. Reset
// before boarding at the turn, but allow alighting there from either end.
export function bestRides(routes, a, b, changes) {
  const direct = separation(a, b), result = [];
  const retained = changes && [];
  for (const route of routes.values()) {
    const { no, turn, estimate, counts, points } = route;
    const calls = route.positions ?? route.calls;
    if (calls.length < 2 || !counts.some(Boolean)) continue;
    // A single tile often delivers every call in route order. Avoid sorting
    // those short runs while still joining out-of-order fragments.
    for (let i = 1; i < calls.length; i++) if (points
      ? calls[i] < calls[i - 1] : calls[i].index < calls[i - 1].index) {
      calls.sort(points ? (x, y) => x - y : (x, y) => x.index - y.index);
      break;
    }
    let first, boarding, best, startIndex, last = -1;
    for (const call of calls) {
      const index = points ? call >>> SHIFT : call.index;
      const point = points ? points[call & MASK] : call.point;
      if (last === index) throw Error('Duplicate route position');
      last = index;
      if (first && boarding < turn && index > turn) first = undefined;
      if (first && point.end <= WALK) {
        const access = first.start + point.end;
        if (access < direct) {
          const candidate = { no, estimate, counts, access, hops: index - boarding,
            from: first.stop, to: point.stop, start: first.start, end: point.end };
          if (!best || compare(candidate, best) < 0) {
            best = candidate;
            startIndex = boarding;
          }
        }
      }
      if (index === turn) first = undefined;
      if (point.start <= WALK && (!first || point.start <= first.start)) {
        first = point;
        boarding = index;
      }
    }
    if (!best) continue;
    const rank = offer(result, best);
    if (retained && rank < 12) {
      retained.splice(rank, 0, { route, startIndex });
      if (retained.length > 12) retained.pop();
    }
  }
  // Only transfer searches inspect additional stops on the shortlisted
  // services. Don't expose route tables or all nearby points to the guide.
  if (retained) for (let i = 0; i < retained.length; i++) {
    const { route, startIndex } = retained[i];
    const ride = result[i], endIndex = startIndex + ride.hops;
    for (const n of route.positions) {
      const index = n >>> SHIFT;
      const from = changes.incoming ? startIndex : index;
      const to = changes.incoming ? index : endIndex;
      if (from >= to || (from < route.turn && to > route.turn)) continue;
      const point = route.points[n & MASK];
      const distance = changes.incoming ? point.end : point.start;
      const access = distance + (changes.incoming ? ride.start : ride.end);
      if (distance <= WALK && access < direct) changes.add(ride, point.stop, distance, to - from);
    }
  }
  return result;
}
