import { boundedDistance, MAX_PAGES } from './indexing.js';
import { read, loadNearbyIndex, loadPage, lookup } from './lookup.js';
import { toRow } from './place.js';

const walkingUrl = new URL('./walking-index.json', import.meta.url);

// A walking search has up to 39 boxes. Avoid truncation at 32 bits.
// Overrides either discard unreachable pages or replace an expensive
// intersection with one small page of points from its surroundings.
function walkingPages(boxes, overrides, pos, ids) {
  const keep = overrides[ids.join(',')] ?? ids;
  if (typeof keep === 'string') return [[pos.x, pos.z, pos.x, pos.z, keep]];
  if (!Array.isArray(keep) || keep.length > 2 || !keep.every(i => ids.includes(i))) {
    throw Error('Invalid walking page selection');
  }
  return keep.map(i => boxes[i]);
}

// An overlap can touch three village boxes while only two contain
// reachable points. The builder proves exclusions for the whole overlap.
function candidates(index, kind, pos, radius) {
  const entry = index.groups?.[kind];
  if (index.version !== 1 || index.radius !== radius || !Array.isArray(entry) ||
      !Object.hasOwn(index.sources ?? {}, kind)) throw Error('Unknown nearby catalog');
  const [boxes, overrides] = entry;
  if (!Array.isArray(boxes) || boxes.length > (radius === 1000 ? 48 : 12) || !overrides) throw Error('Invalid nearby boxes');
  const ids = radius === 1000 ? [] : null;
  let mask = 0;
  for (let i = 0; i < boxes.length; i++) {
    const box = boxes[i];
    if (!Array.isArray(box) || box.length !== 5 || !box.slice(0, 4).every(Number.isFinite) ||
        box[0] > box[2] || box[1] > box[3]) throw Error('Invalid nearby bounds');
    if (boundedDistance(box, pos, radius) > radius) continue;
    if (ids) ids.push(i);
    else mask |= 1 << i;
  }
  if (ids) return walkingPages(boxes, overrides, pos, ids);
  const keep = overrides[mask] ?? mask;
  if (!Number.isSafeInteger(keep) || keep < 0 || (keep & mask) !== keep) throw Error('Invalid service selection');
  const pages = boxes.filter((_, i) => keep & 1 << i);
  if (pages.length > MAX_PAGES) throw Error('Too many nearby pages');
  return pages;
}

// Keep only the compact page selector for the lifetime of this world.
// An interrupted first request cannot strand later lookups behind it.
const directories = new WeakMap(), walking = new WeakMap();

export async function nearbyPlaces(kind, pos, seoul, signal, assetUrl, manifest) {
  signal ??= new AbortController().signal;
  signal.throwIfAborted();
  const short = kind === 'park' || kind === 'restroom';
  const radius = short ? 1000 : 5000;
  const cache = short ? walking : directories;
  const directory = cache.get(manifest) ?? await (short ? read(walkingUrl, signal, 6144) : loadNearbyIndex(signal));
  signal.throwIfAborted();
  const pages = candidates(directory, kind, pos, radius);
  if (manifest && typeof manifest === 'object') cache.set(manifest, directory);
  if (!pages.length) return [];
  const index = { nearby: { [kind]: pages }, sources: directory.sources };
  // The requested directory and all decoded page bodies together fit in
  // 64 KiB, even if a host serves an outdated or malformed set of pages.
  const budget = { remaining: short ? 65536 - 6144 : 64000 };
  const result = await lookup(index, { kind, pos, signal, assetUrl, query: '' }, async hash => {
    const rows = await loadPage(hash, signal, assetUrl, undefined, undefined, budget);
    // Exclude city chunks before keeping the nearest fourteen. Match the
    // ordinary civic search on the non-Seoul side of a chunk boundary.
    return rows.filter(([, x, z]) => {
      const dx = x - pos.x, dz = z - pos.z;
      return dx * dx + dz * dz <= radius * radius && !seoul(x, z);
    });
  });
  return result.rows.map(row => toRow(row, index.sources));
}
