import { WALK } from './local-cells.js';
import { separation } from './plan.js';

const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
const safe = s => typeof s === 'string' && s.trim() && s.length <= 100 && !/[<>\p{Cc}\p{Cf}]/u.test(s);
const compare = (a, b) => a.access - b.access || a.hops - b.hops || a.estimate - b.estimate;

function runs(day) {
  if (!day) return 0;
  if (!Array.isArray(day) || day.length < 3 || day.length > 1440) throw Error('Invalid daily runs');
  if (day.length === 3 && integer(day[2], 3000)) return day[2];
  return day.filter(minute => integer(minute, 2879)).length;
}

// The route tile's first and last times refer to a terminus. They cannot
// be used as arrival predictions at these intermediate stops.
function service(row) {
  const [, no, , , , turn, estimate, wd, sat, sun] = row;
  if (!safe(no) || !integer(turn, 1000) || !integer(estimate, 7)) throw Error('Invalid route');
  return { no, turn, estimate, counts: [runs(wd), runs(sat || wd), runs(sun || sat || wd)], calls: [] };
}

// A transfer tile often serves both legs. Round and validate each stop
// once, sharing the pin but keeping distances in the leg's own frame.
function nearby(row, a, b, c, left, right, i) {
  if (!Array.isArray(row) || row.length !== 5 || !Number.isSafeInteger(row[0]) ||
      !Number.isSafeInteger(row[1]) || Math.abs(row[0]) > 4500000 || Math.abs(row[1]) > 5100000) {
    throw Error('Invalid bus coordinates');
  }
  const x = Math.round(row[0] / 10), z = Math.round(row[1] / 10);
  // Reject distant stops before computing the exact walking distances.
  const ax = x - a[3], az = z - a[4], bx = x - b[3], bz = z - b[4];
  const cx = c ? x - c[3] : 0, cz = c ? z - c[4] : 0;
  if ((Math.abs(ax) > WALK || Math.abs(az) > WALK) &&
      (Math.abs(bx) > WALK || Math.abs(bz) > WALK) &&
      (!c || Math.abs(cx) > WALK || Math.abs(cz) > WALK)) return;
  const start = Math.hypot(ax, az), end = Math.hypot(bx, bz);
  const finish = c ? Math.hypot(cx, cz) : Infinity;
  if (Math.min(start, end, finish) > WALK || !safe(row[4])) return;
  const stop = [row[4], '버스 정류장, 추정 위치', 'p', x, z];
  if (Math.min(start, end) <= WALK) left[i] = { stop, start, end };
  if (right && Math.min(end, finish) <= WALK) right[i] = { stop, start: end, end: finish };
}

function getService(routes, region, row) {
  const key = region + '/' + row[0];
  let route = routes.get(key);
  if (!route) routes.set(key, route = service(row));
  if (route.no !== row[1] || route.turn !== row[5] || route.estimate !== row[6]) throw Error('Mixed tiles');
  return route;
}

// Match by region and internal route ID. Several towns can share a route
// number. Retain no references to decoded tile arrays.
export function collectTile(routes, region, tile, a, b, next) {
  if (!Array.isArray(tile.s) || tile.s.length > 1500 ||
      !Array.isArray(tile.r) || tile.r.length > 640) throw Error('Invalid bus tile');
  const left = new Array(tile.s.length), right = next && new Array(tile.s.length);
  for (let i = 0; i < tile.s.length; i++) nearby(tile.s[i], a, b, next?.end, left, right, i);
  let remaining = 10000;
  for (const row of tile.r) {
    if (!Array.isArray(row) || row.length !== 11 || !safe(row[0]) || !Array.isArray(row[10])) {
      throw Error('Invalid route record');
    }
    let route, onward;
    for (const part of row[10]) {
      if (!Array.isArray(part) || part.length < 3 || !integer(part[0], 1000) ||
          part[0] + part.length - 2 > 1000 || (remaining -= part.length - 2) < 0) throw Error('Invalid bus part');
      for (let j = 2; j < part.length; j++) {
        const index = part[j];
        if (!integer(index, tile.s.length - 1)) throw Error('Unknown stop');
        const position = part[0] + j - 2;
        if (left[index]) {
          route ??= getService(routes, region, row);
          route.calls.push({ index: position, point: left[index] });
        }
        if (right && right[index]) {
          onward ??= getService(next.routes, region, row);
          onward.calls.push({ index: position, point: right[index] });
        }
      }
    }
  }
}

// Within a single direction the best origin seen so far suffices. Reset
// before boarding at the turn, but allow alighting there from either end.
export function bestRides(routes, a, b) {
  const direct = separation(a, b), result = [];
  for (const { no, turn, estimate, counts, calls } of routes.values()) {
    if (calls.length < 2 || !counts.some(Boolean)) continue;
    calls.sort((x, y) => x.index - y.index);
    let first, best, last = -1;
    for (const { index, point } of calls) {
      if (last === index) throw Error('Duplicate route position');
      last = index;
      if (first && first.index < turn && index > turn) first = undefined;
      if (first && point.end <= WALK) {
        const access = first.point.start + point.end;
        if (access < direct) {
          const candidate = { no, estimate, counts, access, hops: index - first.index,
            from: first.point.stop, to: point.stop, start: first.point.start, end: point.end };
          if (!best || compare(candidate, best) < 0) best = candidate;
        }
      }
      if (index === turn) first = undefined;
      if (point.start <= WALK && (!first || point.start <= first.point.start)) first = { index, point };
    }
    if (best) result.push(best);
  }
  result.sort(compare);
  return result;
}
