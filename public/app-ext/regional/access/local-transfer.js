import { directory, findLocal } from './local-search.js';
import { read } from '../lookup.js';
import { collectTile } from './local-rides.js';
import { planTiles } from './local-cells.js';
import { copyStop, separation } from './plan.js';

async function twoLegs(a, b, c, context) {
  const { signal } = context;
  const grid = await read(directory, signal, 24576);
  signal.throwIfAborted();
  const first = planTiles(grid, a, b);
  const next = { ...planTiles(grid, b, c), routes: new Map() };
  // For common tiles keep only calls near the second leg. No decoded
  // tile survives its iteration and direct searches need no second map.
  first.consume = (region, key, tile) => {
    const i = next.files.findIndex(f => f.region === region && f.key === key);
    if (i < 0) return;
    collectTile(next.routes, region, tile, b, c, key);
    next.files.splice(i, 1);
  };
  const left = await findLocal(a, b, context, first);
  signal.throwIfAborted();
  if (!left.rides.length) return [left];
  return [left, await findLocal(b, c, context, next)];
}

const LIMIT = 12;
const walk = p => p.first.start + p.gap + p.second.end;
const estimates = p => Number(!!p.first.estimate) + Number(!!p.second.estimate);
const hops = p => p.first.hops + p.second.hops;
const compare = (p, q) => walk(p) - walk(q) || estimates(p) - estimates(q) || hops(p) - hops(q);

// Combining weekdays of two variants could suggest a Sunday ride at a
// stop only served on weekdays. Keep different operating days separate.
function sameChoice(p, q) {
  return p.first.no === q.first.no && p.second.no === q.second.no &&
    p.days.every((day, i) => day === q.days[i]);
}

// The middle pin scopes both searches. A traveller walks between the two
// stops, not via the pin. Common service days do not imply a timed connection.
export async function findTransfer(a, b, c, context) {
  context.signal.throwIfAborted();
  const start = copyStop(a), via = copyStop(b), end = copyStop(c);
  const direct = separation(start, end), pairs = [];
  const [left, right] = await twoLegs(start, via, end, context);
  context.signal.throwIfAborted();
  if (!left.rides.length) return { pairs, partial: left.partial };

  // findLocal caps each leg at twelve rides. Keep only the best twelve
  // combinations even when every pair of routes meets at the same stop.
  let partial = left.partial || right.partial;
  for (const first of left.rides) for (const second of right.rides) {
    if (first.no === second.no) continue;
    const gap = separation(first.to, second.from);
    if (gap > 200 || first.start + gap + second.end >= direct) continue;
    const days = first.counts.map((count, i) => count > 0 && second.counts[i] > 0);
    if (!days.some(Boolean)) continue;
    const pair = { first, second, gap, days };
    const index = pairs.findIndex(p => sameChoice(p, pair));
    if (index >= 0) {
      if (compare(pair, pairs[index]) >= 0) continue;
      pairs.splice(index, 1);
    }
    const at = pairs.findIndex(p => compare(pair, p) < 0);
    pairs.splice(at < 0 ? pairs.length : at, 0, pair);
    if (pairs.length > LIMIT) {
      pairs.pop();
      partial = true;
    }
  }
  return { pairs, partial };
}
