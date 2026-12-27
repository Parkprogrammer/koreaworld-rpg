import { metersBetween } from './planner-walk.js';

const DAY = 1440;

// Only routes without a timetable use these game estimates. Share the small
// departure arrays across variants. The first run follows the regional day
// fleet's 05:30 start. These are not observations of a particular operator.
function frequency(first, last, headway) {
  const times = [];
  for (let time = first; time <= last; time += headway) times.push(time);
  return Uint16Array.from(times);
}
const CITY = frequency(330, 1350, 15);
const BRANCH = frequency(360, 1320, 30);
const RURAL = frequency(360, 1200, 60);
function estimateService(kind) {
  if (kind === 'rural' || kind === '농어촌') return RURAL;
  if (kind === 'branch' || kind === 'village' || kind === '지선') return BRANCH;
  return CITY;
}

function validMinute(value) {
  return Number.isInteger(value) && value >= 0 && value < 2 * DAY;
}

function departures(route) {
  if (route.departures == null) return estimateService(route.kind);
  // Empty means the source explicitly has no runs for this service day.
  // A broken schedule must never turn into a frequent estimated route.
  if (!Array.isArray(route.departures) || !route.departures.every(validMinute)) {
    throw new RangeError('Invalid regional service departures');
  }
  return Uint16Array.from(new Set(route.departures)).sort();
}

function offsets(route, stops) {
  const { offsets: times, stops: sequence } = route;
  if (times != null) {
    if (!Array.isArray(times) || times.length !== sequence.length || times[0] !== 0 ||
        !times.every((t, i) => validMinute(t) && (!i || t >= times[i - 1]))) {
      throw new RangeError('Invalid regional stop offsets');
    }
    return Uint16Array.from(times);
  }
  // Estimate from consecutive stops at 24 km/h (32 outside towns), with a
  // short dwell time and a detour factor. Round cumulative travel time to
  // avoid charging a full minute of rounding at every stop.
  const speed = route.kind === 'rural' || route.kind === '농어촌' ? 32 : 24;
  const values = new Uint16Array(sequence.length);
  let elapsed = 0;
  for (let i = 1; i < sequence.length; i++) {
    const meters = metersBetween(stops[sequence[i - 1]], stops[sequence[i]]);
    elapsed += Math.max(1, 0.33 + meters * 1.2 * 0.06 / speed);
    if (!Number.isFinite(elapsed) || Math.ceil(elapsed) >= DAY) {
      throw new RangeError('Regional trip exceeds one day');
    }
    values[i] = Math.ceil(elapsed);
  }
  return values;
}

export function serviceFor(route, stops) {
  const times = departures(route);
  const elapsed = offsets(route, stops);
  const estimated = route.departures == null || route.departuresEstimated === true;
  const travelEstimated = route.offsets == null || route.offsetsEstimated === true;
  const previous = route.previousDepartures == null ? times : departures({ departures: route.previousDepartures });
  return { times, previous, elapsed, estimated, travelEstimated, previousEstimated: route.previousEstimated ?? estimated };
}

function firstAtLeast(times, value) {
  let lo = 0, hi = times.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (times[mid] < value) lo = mid + 1;
    else hi = mid;
  }
  return lo < times.length ? times[lo] : Infinity;
}

// Times stay on the query day's axis. For instance 24:15 is 1455. At
// 00:05 a run that started yesterday can still be caught downstream.
// Do not silently turn a missed last bus into a wait for tomorrow morning.
export function nextOrigin(service, index, ready) {
  const { times, elapsed, previous = times } = service;
  if (!Number.isFinite(ready)) return Infinity;
  const earliest = ready - elapsed[index];
  const today = firstAtLeast(times, earliest);
  if (!previous.length || earliest + DAY > previous[previous.length - 1]) return today;
  return Math.min(today, firstAtLeast(previous, earliest + DAY) - DAY);
}

export function boardEntry(route, index, service, minute) {
  const { times, elapsed, estimated, travelEstimated } = service;
  const origin = nextOrigin(service, index, minute);
  const ended = !Number.isFinite(origin);
  return {
    route, index, ended, travelEstimated,
    estimated: (origin < 0 ? service.previousEstimated : estimated) || (index > 0 && travelEstimated),
    depart: ended ? null : origin + elapsed[index],
    last: times.length ? times[times.length - 1] + elapsed[index]
      : !ended && service.previous?.length ? service.previous.at(-1) + elapsed[index] - DAY : null
  };
}
