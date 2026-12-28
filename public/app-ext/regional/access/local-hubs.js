import { read } from '../lookup.js';
import { copyStop } from './plan.js';
import { findTransfer } from './local-transfer.js';

export const LIMIT = 32768, PAGES = 32;
// The world fits within 128 north-south cells. Hash the origin alone so
// any search, including one across operator boundaries, needs one page.
export function cell(x, z) {
  if (!Number.isFinite(x) || Math.abs(x) > 450000 || !Number.isFinite(z) || Math.abs(z) > 510000) {
    throw Error('Invalid bus search location');
  }
  return Math.floor(x / 8000) * 128 + Math.floor(z / 8000);
}
export const pageFor = id => (id % PAGES + PAGES) % PAGES;

export async function automatic(a, b, context) {
  const { signal, assetUrl } = context;
  signal.throwIfAborted();
  const start = copyStop(a), end = copyStop(b);
  const origin = cell(start[3], start[4]), target = cell(end[3], end[4]);
  const file = 'korea/bus-hubs/' + pageFor(origin) + '.json';
  const url = assetUrl ? assetUrl(file) : new URL('../../../' + file, import.meta.url);
  const page = await read(url, signal, LIMIT);
  signal.throwIfAborted();
  if (page.v !== 1 || !page.cells || typeof page.cells !== 'object' || Array.isArray(page.cells)) {
    throw Error('Invalid hub page');
  }
  const rows = page.cells[origin] ?? [];
  if (!Array.isArray(rows)) throw Error('Invalid hub list');
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 3 || !row.every(Number.isSafeInteger)) throw Error('Invalid hub');
    if (!row.includes(target, 2)) continue;
    const [x, z] = row;
    cell(x, z);
    const centre = ['환승 후보지', '', 'p', x, z];
    return findTransfer(start, centre, end, context);
  }
  return { pairs: [], partial: true };
}
