import { boardEntry, nextOrigin, serviceFor } from './planner-time.js';
import { createWalkIndex } from './planner-walk.js';

export const CHANGE_MINUTES = 2;
const validStop = (index, count) => Number.isInteger(index) && index >= 0 && index < count;
const validTime = minute => Number.isFinite(minute) && minute >= 0 && minute < 2880;

// Invert the ordered sequences once per active pack. Two flat integers per
// boarding occurrence keep loops and branches separate without per-edge
// objects. The last stop can accept passengers getting off but not boarding.
function buildIndex(count, routes) {
  const begin = new Uint32Array(count + 1);
  for (const { stops } of routes) {
    if (!Array.isArray(stops) || stops.length < 2) throw new RangeError('Invalid regional route');
    for (let j = 0; j < stops.length; j++) {
      if (!validStop(stops[j], count)) throw new RangeError('Missing regional platform');
      if (j + 1 < stops.length) begin[stops[j] + 1]++;
    }
  }
  for (let i = 1; i <= count; i++) begin[i] += begin[i - 1];
  const line = new Uint32Array(begin[count]);
  const position = new Uint32Array(begin[count]);
  const cursor = begin.slice();
  for (let r = 0; r < routes.length; r++) {
    const sequence = routes[r].stops;
    for (let j = 0; j + 1 < sequence.length; j++) {
      const slot = cursor[sequence[j]]++;
      line[slot] = r;
      position[slot] = j;
    }
  }
  return { begin, line, position };
}

function empty(status) {
  return { status, legs: [], arrive: null, estimated: false };
}

function itinerary(label) {
  if (!label) return empty('unreachable');
  if (!Number.isFinite(label.arrive)) return empty('ended');
  const legs = [];
  for (let p = label; p.leg; p = p.previous) legs.push(p.leg);
  legs.reverse();
  return { status: 'ok', legs, arrive: label.arrive, estimated: legs.some(leg => leg.estimated) };
}

// A missing label is unreachable. Infinity means the route exists but has
// no remaining service. Propagate that distinction through all rounds in the
// same scan so a disconnected platform never produces a false last-bus alert.
function improves(best, stop, time) {
  const old = best.get(stop);
  return !old || time < old.arrive;
}

function markRoutes(frontier, index) {
  const marked = new Map();
  const { begin, line, position } = index;
  for (const stop of frontier.keys()) {
    for (let k = begin[stop]; k < begin[stop + 1]; k++) {
      const r = line[k];
      if (position[k] < (marked.get(r) ?? Infinity)) marked.set(r, position[k]);
    }
  }
  return marked;
}

// Earliest arrival by number of rides. A route variant shares one offset
// vector across departures, so a later run cannot overtake an earlier one.
// Retain a single active run as we sweep each marked route in stop order.
function rideRound(pack, services, index, frontier, best, target, change) {
  const improved = new Map();
  for (const [route, first] of markRoutes(frontier, index)) {
    const sequence = pack.routes[route].stops;
    const service = services[route];
    const { elapsed } = service;
    let origin = Infinity, start = -1, previous;
    for (let end = first; end < sequence.length; end++) {
      const to = sequence[end];
      if (start >= 0) {
        const arrive = origin + elapsed[end];
        if (improves(best, to, arrive) && improves(best, target, arrive)) {
          const label = { arrive };
          if (Number.isFinite(arrive)) {
            label.previous = previous;
            label.leg = {
              type: 'bus', route, start, end, from: sequence[start], to,
              depart: origin + elapsed[start], arrive,
              estimated: (origin < 0 ? service.previousEstimated : service.estimated) || service.travelEstimated
            };
          }
          best.set(to, label);
          improved.set(to, label);
        }
      }
      const candidate = frontier.get(to);
      if (!candidate || end === sequence.length - 1) continue;
      const ready = candidate.arrive + change;
      if (start >= 0 && ready >= origin + elapsed[end]) continue;
      const run = nextOrigin(service, end, ready);
      if (start < 0 || run < origin) {
        origin = run;
        start = end;
        previous = candidate;
      }
    }
  }
  return improved;
}

// Walk at most once per interchange. Never chain proximity links across
// a district. The journey starts and finishes at the selected platforms.
function interchange(improved, best, target, walk, index) {
  const frontier = new Map();
  const deadline = best.get(target)?.arrive;
  const { begin } = index;
  for (const [from, label] of improved) {
    if (deadline != null && label.arrive + CHANGE_MINUTES >= deadline) continue;
    if (begin[from] !== begin[from + 1] && improves(frontier, from, label.arrive)) {
      frontier.set(from, label);
    }
    walk(from, (to, meters, minutes) => {
      if (begin[to] === begin[to + 1]) return;
      const arrive = label.arrive + minutes;
      if (!improves(best, to, arrive) || !improves(frontier, to, arrive)) return;
      frontier.set(to, {
        previous: label, arrive,
        leg: { type: 'walk', from, to, meters, depart: label.arrive, arrive, estimated: true }
      });
    });
  }
  return frontier;
}

export function createPlanner(pack) {
  const { stops, routes } = pack;
  const count = stops.length;
  const index = buildIndex(count, routes);
  const services = routes.map(route => serviceFor(route, stops));
  let walk;

  function board(stop, minute) {
    if (!validStop(stop, count) || !validTime(minute)) return [];
    const rows = [];
    for (let k = index.begin[stop]; k < index.begin[stop + 1]; k++) {
      const route = index.line[k];
      rows.push(boardEntry(route, index.position[k], services[route], Math.ceil(minute)));
    }
    return rows.sort((a, b) => (a.depart ?? Infinity) - (b.depart ?? Infinity)
      || Number(a.estimated) - Number(b.estimated) || a.route - b.route || a.index - b.index);
  }

  function plan(from, to, minute, { maxTransfers = 2 } = {}) {
    if (!validStop(from, count) || !validStop(to, count) || !validTime(minute) ||
        !Number.isInteger(maxTransfers) || maxTransfers < 0 || maxTransfers > 4) return empty('invalid');
    const seed = { arrive: Math.ceil(minute) };
    if (from === to) return itinerary(seed);
    const best = new Map([[from, seed]]);
    let frontier = new Map(best);
    for (let round = 0; frontier.size && round <= maxTransfers; round++) {
      const improved = rideRound(pack, services, index, frontier, best, to, round ? CHANGE_MINUTES : 0);
      if (round === maxTransfers || !improved.size) break;
      walk ??= createWalkIndex(stops);
      frontier = interchange(improved, best, to, walk, index);
    }
    return itinerary(best.get(to));
  }

  // Offsets are read-only by convention. Position, not stop ID, identifies a
  // visit to a platform that occurs more than once on a circular route.
  return { board, plan, offsets: route => services[route]?.elapsed };
}
