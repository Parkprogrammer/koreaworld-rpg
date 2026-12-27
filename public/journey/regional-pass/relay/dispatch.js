import { distanceKm, routeKm, validPosition } from './dispatch/distance.js';
import { rankId, shortlist } from './dispatch/selection.js';
export { tripStats } from './dispatch/distance.js';

// The caller supplies a Korean calendar date. No local clock, location
// request, storage read or network request is needed to open the board.
export function recommend(routes, { done, limit = 6, origin, mode = 'near', day } = {}) {
  if (!Array.isArray(routes) || !Number.isFinite(limit)) return [];
  const count = Math.min(routes.length, Math.floor(limit));
  if (count < 1) return [];
  const near = mode === 'near' && validPosition(origin?.[0], origin?.[1]);
  const daily = mode === 'daily' || (mode === 'near' && !near && !!day);
  const seed = daily ? rankId(day || '') : 0;
  const fresh = shortlist(count, daily), replay = shortlist(count, daily);
  for (const route of routes) {
    if (typeof route?.id !== 'string' || !route.id) continue;
    const km = routeKm(route);
    if (!Number.isFinite(km)) continue;
    const first = route.stops[0];
    const rank = near ? distanceKm(origin[0], origin[1], first[2], first[3])
      : daily ? rankId(route.id, seed) : km;
    (done?.has(route.id) ? replay : fresh).add(route, rank);
  }
  const result = [];
  fresh.appendTo(result);
  replay.appendTo(result);
  return result;
}

// Replays use the same stamp. Obsolete saves are harmless and a repeated
// route in an overlapping district catalogue counts only once.
export function serviceRecord(routes, done) {
  const ids = new Set(), served = new Set();
  let completed = 0, km = 0;
  for (const route of routes || []) {
    if (typeof route?.id !== 'string' || !route.id || ids.has(route.id)) continue;
    const length = routeKm(route);
    if (!Number.isFinite(length)) continue;
    ids.add(route.id);
    if (!done?.has(route.id)) continue;
    completed++;
    km += length;
    if (route.district) served.add(route.district);
  }
  return { completed, total: ids.size, km, districts: served.size };
}
