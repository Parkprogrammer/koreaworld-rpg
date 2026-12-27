import { search } from './route.js';

const radius = 5000;
const budget = 8;

function candidates(directory, graph, query, origin) {
  const id = origin ? query.from : query.to;
  const opposite = origin ? query.to : query.from;
  const [, x, z] = directory.stops[id];
  const stops = [];
  // A platform can have service in just one direction. Count arrivals
  // independently of the boarding index, including final calls.
  const incoming = origin ? null : new Uint8Array(graph.n);
  if (incoming) {
    for (const { calls, base } of graph.rows) {
      for (let i = 3; i < calls.length; i += 3) incoming[base + calls[i]] = 1;
    }
  }
  for (let i = 0; i < graph.n; i++) {
    if (i === opposite) continue;
    if (origin ? graph.offset[i] === graph.offset[i + 1] : !incoming[i]) continue;
    const mode = i >= graph.rail ? 'rail' : 'coach';
    if (query.mode && query.mode !== 'any' && query.mode !== mode) continue;
    const [, sx, sz] = directory.stops[i];
    const distance = Math.hypot(sx - x, sz - z);
    if (distance <= radius) stops.push({ id: i, distance });
  }
  return stops.sort((a, b) => a.distance - b.distance ||
    Number(b.id === id) - Number(a.id === id) || a.id - b.id).slice(0, budget + 1);
}

function directCall({ offset, entries, rows }, from, to) {
  for (let i = 2 * offset[from]; i < 2 * offset[from + 1]; i += 2) {
    const { base, calls } = rows[entries[i]];
    for (let j = entries[i + 1] + 3; j < calls.length; j += 3) {
      if (base + calls[j] === to) return true;
    }
  }
  return false;
}

const displacement = pair => pair.fromMeters + pair.toMeters;

// Only called after an empty search. These are alternate endpoints, never
// implicit walks. The requested time applies at the alternate origin.
export function alternatives(directory, graph, query) {
  if (query.from === query.to) return [];
  const origins = candidates(directory, graph, query, true);
  const destinations = candidates(directory, graph, query, false);
  const pairs = [];
  for (const a of origins) {
    for (const b of destinations) {
      const from = a.id, to = b.id;
      if (from === to || (from === query.from && to === query.to)) continue;
      if ((query.transfers === 0 || query.maxWalk === 0) &&
          (from >= graph.rail) !== (to >= graph.rail)) continue;
      if (query.transfers === 0 && !directCall(graph, from, to)) continue;
      pairs.push({ from, to, fromMeters: Math.round(a.distance), toMeters: Math.round(b.distance) });
    }
  }
  pairs.sort((a, b) => displacement(a) - displacement(b));
  const found = [];
  for (const pair of pairs.slice(0, budget)) {
    const [journey] = search(graph, { ...query, from: pair.from, to: pair.to });
    if (journey) found.push({ ...pair, journey });
  }
  return found.sort((a, b) => a.journey.arrive - b.journey.arrive ||
    displacement(a) - displacement(b) ||
    a.journey.transfers - b.journey.transfers ||
    a.journey.walking - b.journey.walking).slice(0, 3);
}
