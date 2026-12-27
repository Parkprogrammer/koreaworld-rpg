import { read } from '../lookup.js';
import { REGIONS } from './local-cells.js';

// A pin from a local ride can be on the road rather than at the shelter.
// Reopen only its originating route tile. No nearest-name substitution,
// guesses across tile seams or joining the ends of disconnected fragments.
function tilePath(anchor) {
  const source = anchor[6]?.bus;
  if (typeof source !== 'string' || source.length > 32) return;
  const parts = /^([a-z-]+)\/(-?\d{1,2})_(-?\d{1,2})$/.exec(source);
  if (!parts || !REGIONS.includes(parts[1])) return;
  const [, region, x, z] = parts;
  // Rounding the original decimetres can place a pin on the upper edge.
  const dx = anchor[3] - x * 8000, dz = anchor[4] - z * 8000;
  if (dx < 0 || dx > 8000 || dz < 0 || dz > 8000) return;
  return 'bus/' + region + '/t_' + x + '_' + z + '.json';
}

const valid = (n, limit) => Number.isSafeInteger(n) && n >= 0 && n < limit;

// Return the compact bus-links schema. The same decoder checks labels,
// line counts, coordinates and directions on both kinds of board.
export function roadCalls({ s, r }, [name, , , x, z]) {
  if (!Array.isArray(s) || s.length > 1500 || !Array.isArray(r) || r.length > 640) {
    throw Error('Invalid bus tile');
  }
  const hits = new Set();
  for (let i = 0; i < s.length; i++) {
    const point = s[i];
    if (!Array.isArray(point) || point.length !== 5 || !Number.isSafeInteger(point[0]) ||
        !Number.isSafeInteger(point[1])) throw Error('Invalid bus point');
    if (point[4] === name && Math.round(point[0] / 10) === x && Math.round(point[1] / 10) === z) hits.add(i);
  }
  if (!hits.size) return [];
  const exits = new Map();
  let remaining = 10000, count = 0;
  for (const row of r) {
    if (!Array.isArray(row) || row.length !== 11 || !valid(row[6], 8) || !Array.isArray(row[10])) {
      throw Error('Invalid bus service');
    }
    for (const part of row[10]) {
      if (!Array.isArray(part) || part.length < 3 || !valid(part[0], 1000) ||
          part[0] + part.length - 2 > 1000 || (remaining -= part.length - 2) < 0) throw Error('Invalid bus part');
      for (let i = 2; i < part.length; i++) {
        if (!valid(part[i], s.length)) throw Error('Unknown stop');
        if (i === 2 || !hits.has(part[i - 1])) continue;
        const [u, v, , , label] = s[part[i]];
        const dx = Math.round(u / 10) - x, dz = Math.round(v / 10) - z;
        if (!dx && !dz) continue;
        const key = JSON.stringify([label, dx, dz]);
        if (!exits.has(key)) exits.set(key, { label, dx, dz, lines: new Map() });
        const { lines } = exits.get(key);
        const no = row[1];
        if (!lines.has(no) && ++count > 512) throw Error('Too many route numbers');
        lines.set(no, Math.min(lines.get(no) ?? 1, row[6] & 1));
      }
    }
  }
  return Array.from(exits.values(), ({ label, dx, dz, lines }) => {
    const link = [label, dx, dz, [], []];
    for (const [no, estimated] of lines) link[3 + estimated].push(no);
    return link;
  });
}

export async function roadBoard(anchor, { signal, assetUrl }) {
  signal.throwIfAborted();
  const path = tilePath(anchor);
  if (!path) return [];
  const url = assetUrl ? assetUrl(path) : new URL('../../../' + path, import.meta.url);
  const tile = await read(url, signal, 163840);
  signal.throwIfAborted();
  return [[anchor[0], anchor[3], anchor[4], roadCalls(tile, anchor)]];
}
