import { read } from '../lookup.js';
import { planTiles } from './local-cells.js';
import { bestRides, collectTile } from './local-rides.js';
import { copyStop } from './plan.js';

const directory = new URL('../bus-cells.json', import.meta.url);
export const loadCells = signal => read(directory, signal, 24576);

export async function findLocal(start, end, { assetUrl, signal }) {
  signal.throwIfAborted();
  const a = copyStop(start), b = copyStop(end);
  const grid = await loadCells(signal);
  signal.throwIfAborted();
  return search(a, b, planTiles(grid, a, b), { assetUrl, signal });
}

export async function search(a, b, { files, partial, routes = new Map() }, { assetUrl, signal }, next) {
  // A dense city tile may contain thousands of calls. Consume one file
  // before downloading the next, keeping only stops within reach.
  for (const { region, key } of files) {
    const path = 'bus/' + region + '/t_' + key + '.json';
    const url = assetUrl ? assetUrl(path) : new URL('../../../' + path, import.meta.url);
    const tile = await read(url, signal, 163840);
    signal.throwIfAborted();
    collectTile(routes, region, tile, a, b);
    // The two legs often overlap near the interchange. Extract just the
    // second leg's calls now so the decoded tile can be released.
    if (next) {
      const i = next.files.findIndex(f => f.region === region && f.key === key);
      if (i < 0) continue;
      collectTile(next.routes, region, tile, b, next.end);
      next.files.splice(i, 1);
    }
  }
  const choices = bestRides(routes, a, b);
  return { rides: choices.slice(0, 12), partial: partial || choices.length > 12 };
}
