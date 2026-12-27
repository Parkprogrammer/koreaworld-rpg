import { nextRun } from './service.js';

// Index boardings, not every departure. Repeated stops have separate entries.
export function prepare(directory, tables) {
  const n = directory.stops.length;
  const paths = Array.from({ length: n }, () => []);
  for (const [a, b, meters] of directory.walks) {
    if (!paths[a] || !paths[b] || !Number.isInteger(meters) || meters < 0 || meters > 750) throw Error('Bad interchange');
    paths[a].push([b, meters]);
    paths[b].push([a, meters]);
  }
  const offset = new Uint32Array(n + 1);
  const rows = tables.flat();
  for (const row of rows) {
    for (let i = 0; i + 3 < row.calls.length; i += 3) offset[row.base + row.calls[i] + 1]++;
  }
  for (let i = 1; i <= n; i++) offset[i] += offset[i - 1];
  const cursor = offset.slice(), entries = new Uint32Array(offset[n] * 2);
  rows.forEach((row, r) => {
    for (let i = 0; i + 3 < row.calls.length; i += 3) {
      const j = cursor[row.base + row.calls[i]]++ * 2;
      entries[j] = r;
      entries[j + 1] = i;
    }
  });
  return { n, paths, offset, entries, rows, rail: directory.modes[1].base };
}

function unpack(at) {
  const arrive = at.time, legs = [];
  let walking = 0;
  while (at.parent) {
    legs.push(at.leg);
    walking += at.leg.meters || 0;
    at = at.parent;
  }
  legs.reverse();
  return { arrive, depart: legs[0].depart, walking, transfers: legs.filter(x => x.mode !== 'walk').length - 1, legs };
}

// One round per vehicle. Allow eight minutes plus walking for changes.
export function search(graph, { from, to, weekday, minute, mode = 'any', transfers = 2, maxWalk = 750 }) {
  const { n, offset, entries, paths, rows, rail } = graph;
  for (const [value, max] of [[from, n - 1], [to, n - 1], [weekday, 6], [minute, 1439], [transfers, 3], [maxWalk, 750]]) {
    if (!Number.isInteger(value) || value < 0 || value > max) throw RangeError('Invalid journey');
  }
  if (!['any', 'rail', 'coach'].includes(mode)) throw RangeError('Invalid mode');
  if (from === to) return [];
  const limit = minute + 1440;
  const best = new Float64Array(n).fill(Infinity), results = [];
  // A stop reached on foot cannot dominate a vehicle arrival that permits a new walk.
  const board = best.slice();
  let front = new Map([[from, { id: from, time: minute }]]);
  board[from] = best[from] = minute;
  for (let round = 0; round <= transfers && front.size; round++) {
    const landed = new Map();
    for (const [id, at] of front) {
      const kind = id >= rail ? 'rail' : 'coach';
      if (mode !== 'any' && kind !== mode) continue;
      const ready = at.time + (round ? 8 : 0);
      if (ready >= best[to]) continue;
      for (let k = offset[id] * 2; k < offset[id + 1] * 2; k += 2) {
        const row = rows[entries[k]], j = entries[k + 1], { calls, base, flags } = row;
        const start = nextRun(row, weekday, ready - calls[j + 2], limit);
        const depart = start + calls[j + 2];
        if (depart >= best[to] || depart > limit) continue;
        for (let p = j + 3; p < calls.length; p += 3) {
          const dest = base + calls[p], time = start + calls[p + 1];
          if (time > limit || time >= best[to]) break;
          if (time >= best[dest]) continue;
          best[dest] = time;
          const leg = { mode: kind, line: row.line, from: id, to: dest, depart, arrive: time,
            estimated: !!(flags & 1), departureEstimated: !!(flags & 2) || (j > 0 && !!(flags & 1)),
            calls: (p - j) / 3 };
          landed.set(dest, { time, id: dest, parent: at, leg });
        }
      }
    }
    if (landed.has(to)) results.push(unpack(landed.get(to)));
    if (round === transfers) break;
    front = new Map();
    for (const [id, at] of landed) {
      if (at.time >= board[id]) continue;
      board[id] = at.time;
      front.set(id, at);
    }
    if (!maxWalk || mode !== 'any') continue;
    for (const [id, at] of landed) {
      if (at.time >= best[to]) continue;
      for (const [dest, meters] of paths[id]) {
        if (dest === to || meters > maxWalk) continue;
        const time = at.time + Math.max(1, Math.ceil(meters / 65));
        if (time >= board[dest]) continue;
        board[dest] = time;
        const leg = { mode: 'walk', from: id, to: dest, depart: at.time, arrive: time, meters, estimated: true };
        front.set(dest, { id: dest, time, parent: at, leg });
      }
    }
  }
  return results.reverse();
}
