// Weekday belongs to the first train's service day.
export const MIN_CHANGE = 10;
export const MAX_CHANGE = 120;
const DAY = 1440;
const coordinate = ([, x, z]) => x + '_' + z;

function prefer(c, old) {
  return !old || c.arrive < old.arrive ||
    (c.arrive === old.arrive && (c.leave > old.leave ||
      (c.leave === old.leave && c.wait < old.wait)));
}

// One earliest-arriving example per interchange.
export function connections(out, incoming, day) {
  if (!Number.isInteger(day) || day < 0 || day > 6 || coordinate(out.from) === coordinate(incoming.from)) {
    throw Error('Invalid transfer endpoints');
  }
  const ids = new Map(out.places.map((p, i) => [coordinate(p), i]));
  const shared = incoming.places.map(p => {
    const id = ids.get(coordinate(p));
    return id !== undefined && out.places[id][0] === p[0] ? id : -1;
  });
  const arrivals = new Array(out.places.length);
  for (const trip of out.trips) {
    if (!(trip[0] & (1 << day))) continue;
    for (let i = 4; i < trip.length; i += 2) {
      const id = trip[i];
      (arrivals[id] ??= []).push(trip, trip[i + 1]);
    }
  }
  const best = new Array(out.places.length);
  for (const next of incoming.trips) {
    const end = 2879 - next[3];
    for (let i = 4; i < next.length; i += 2) {
      const via = shared[next[i]], calls = arrivals[via];
      if (!calls) continue;
      const start = 2879 - next[i + 1];
      for (let j = 0; j < calls.length; j += 2) {
        const trip = calls[j], at = calls[j + 1];
        if (trip[1] === next[1] && trip[2] === next[2]) continue;
        // Align the connecting service with the first eligible departure.
        // A post-midnight call can originate on the preceding service day.
        const shift = Math.ceil((at + MIN_CHANGE - start) / DAY);
        const change = start + shift * DAY, wait = change - at;
        if (wait > MAX_CHANGE || !(next[0] & (1 << ((day + shift + 7) % 7)))) continue;
        const arrive = end + shift * DAY;
        if (arrive >= DAY * 2 || arrive <= trip[3]) continue;
        const option = {
          via, leave: trip[3], at, change, arrive, wait,
          firstType: trip[1], firstNo: trip[2], secondType: next[1], secondNo: next[2]
        };
        if (prefer(option, best[via])) best[via] = option;
      }
    }
  }
  return best.filter(Boolean).sort((a, b) => a.arrive - b.arrive || b.leave - a.leave || a.via - b.via);
}
