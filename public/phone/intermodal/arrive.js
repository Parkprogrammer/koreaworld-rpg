import { previousRun } from './service.js';
import { prepare, ride, CHANGE, walkMinutes } from './route.js';

// A reverse label records the latest time we can board the next vehicle.
// Put each interchange walk immediately after alighting in the itinerary.
function journey(label) {
  const legs = [];
  let walking = 0, transfers = -1;
  for (let at = label; at.next; at = at.next) {
    if (at.leg) {
      legs.push(at.leg);
      transfers++;
    } else {
      const depart = legs.at(-1).arrive;
      walking += at.meters;
      legs.push({ mode: 'walk', from: at.id, to: at.next.id, meters: at.meters,
        depart, arrive: depart + walkMinutes(at.meters), estimated: true });
    }
  }
  return { depart: label.time, arrive: legs.at(-1).arrive, walking, transfers, legs };
}

export function arrivals(data, tables, query) {
  return latest(prepare(data, tables, true), query);
}

export function latest(graph, { from, to, weekday, minute, mode = 'any', transfers = 2, maxWalk = 750 }) {
  const { n, paths, offset, entries, rows, rail } = graph;
  for (const [v, max] of [[from, n - 1], [to, n - 1], [weekday, 6], [minute, 1439], [transfers, 3], [maxWalk, 750]]) {
    if (!Number.isInteger(v) || v < 0 || v > max) throw RangeError('Invalid journey');
  }
  if (!['coach', 'rail', 'any'].includes(mode)) throw RangeError('Invalid mode');
  if (from === to) return [];
  const floor = minute - 1440, results = [];
  // Separate labels prevent consecutive walks. Only a vehicle can begin
  // or end a journey, and only a vehicle can precede another walk.
  const best = new Float64Array(n).fill(-Infinity);
  best[to] = minute;
  const onward = best.slice();
  let front = new Map([[to, { id: to, time: minute }]]);
  for (let round = 0; round <= transfers && front.size; round++) {
    const rides = new Map();
    for (const [id, next] of front) {
      const kind = id >= rail ? 'rail' : 'coach';
      if (mode !== 'any' && mode !== kind) continue;
      const deadline = next.time - (round ? CHANGE : 0);
      if (deadline < floor || deadline <= best[from]) continue;
      for (let k = offset[id] * 2; k < offset[id + 1] * 2; k += 2) {
        const row = rows[entries[k]], j = entries[k + 1], { calls, base } = row;
        let i = j - 3;
        if (round === transfers) {
          while (i >= 0 && base + calls[i] !== from) i -= 3;
          if (i < 0) continue;
        }
        const start = previousRun(row, weekday, floor - calls[i + 2], deadline - calls[j + 1]);
        for (; i >= 0; i -= 3) {
          const time = start + calls[i + 2], origin = base + calls[i];
          if (time < floor || time <= best[from]) break;
          if (time <= best[origin]) continue;
          best[origin] = time;
          rides.set(origin, { id: origin, time, next, leg: ride(row, i, j, start, kind) });
        }
      }
    }
    if (rides.has(from)) results.push(journey(rides.get(from)));
    if (round === transfers) break;
    front = new Map();
    for (const [id, at] of rides) {
      if (at.time <= best[from]) continue;
      if (at.time > onward[id]) {
        onward[id] = at.time;
        front.set(id, at);
      }
      if (!maxWalk || mode !== 'any') continue;
      for (const [other, meters] of paths[id]) {
        if (other === from || meters > maxWalk) continue;
        const time = at.time - walkMinutes(meters);
        if (time <= onward[other]) continue;
        onward[other] = time;
        front.set(other, { id: other, time, meters, next: at });
      }
    }
  }
  return results.reverse();
}
