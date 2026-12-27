import { MAX_ROWS, PAGE_BYTES } from '../../public/app-ext/regional/indexing.js';

// A cut through a common prefix adds another page to that search.
// Weight an exact homonym like a full 100-character label.
function penalty(a, b) {
  if (a === b) return 100;
  let shared = 0;
  while (a[shared] === b[shared]) shared++;
  return shared;
}

// For each end position prefer the fewest pages, then the lowest total
// prefix penalty. Both limits move forward. A later cut with equal or
// lower cost dominates an earlier one for every remaining end position.
export function nameCuts(pairs) {
  const n = pairs.length;
  const parent = new Uint32Array(n + 1);
  const queue = [{ at: 0, pages: 0, loss: 0, bytes: 0 }];
  let head = 0, bytes = 0;
  for (let end = 1; end <= n; end++) {
    bytes += Buffer.byteLength(JSON.stringify(pairs[end - 1].row)) + 1;
    while (head < queue.length && (end - queue[head].at > MAX_ROWS ||
      bytes - queue[head].bytes + 2 > PAGE_BYTES)) head++;
    const best = queue[head];
    if (!best) throw Error('Oversize name');
    parent[end] = best.at;
    if (end === n) break;
    const pages = best.pages + 1;
    const loss = best.loss + penalty(pairs[end - 1].key, pairs[end].key);
    while (queue.length > head) {
      const last = queue.at(-1);
      if (last.pages < pages || (last.pages === pages && last.loss < loss)) break;
      queue.pop();
    }
    queue.push({ at: end, pages, loss, bytes });
  }
  const cuts = [];
  for (let end = n; end; end = parent[end]) cuts.push(end);
  return cuts.reverse();
}
