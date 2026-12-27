// Run after shelter matching, then verify the checked-in lookup with --check.
// Input tiles and stops come from OSM contributors via Overture and Geofabrik.
// This derived index is distributed under ODbL 1.0 like the source packs.
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FORMAT, HEADER, STRIDE, lookupKey, signIdentity } from '../../public/phone/transit/nearby.js';

const root = new URL('../../public/', import.meta.url);
const output = new URL('phone/transit/nearby.bin', root);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));

export function* signs() {
  const { k } = json('data/korea-bus-stops.json');
  for (let i = 0; i < k.length; i += 2) {
    const tile = json('korea/bs_' + k[i] + '_' + k[i + 1] + '.json');
    for (const [a, b, , , name] of tile) yield { x: a / 10, z: b / 10, name };
  }
}

function departures(pack) {
  const calls = new Uint32Array(pack.stops.length);
  for (const route of pack.routes) {
    if (route.departures?.length === 0) continue;
    // A loop may call at a platform twice. It is still one route variant.
    for (const i of new Set(route.stops.slice(0, -1))) calls[i]++;
  }
  return calls;
}

export function compile(packs, tiles) {
  const areas = packs.map(p => p.id).sort();
  if (areas.length > 256 || new Set(areas).size !== areas.length) throw Error('Invalid area table');

  // Reject duplicate sign records and key collisions across *all* physical
  // platforms, including signs which have no routes in this data release.
  const identity = new Map();
  for (const stop of tiles) {
    const value = signIdentity(stop);
    if (!value) continue;
    const key = lookupKey(value);
    identity.set(key, identity.has(key) ? null : value);
  }

  const best = new Map();
  for (const pack of packs) {
    const calls = departures(pack);
    const area = areas.indexOf(pack.id);
    for (const [i, stop] of pack.stops.entries()) {
      if (!stop.shelter || !calls[i]) continue;
      const [x, z] = stop.shelter;
      const value = signIdentity({ x, z, name: stop.name });
      if (!value) continue;
      const key = lookupKey(value);
      if (identity.get(key) !== value) continue;
      const prev = best.get(key);
      // Only a verified global OSM node can share a physical shelter across areas.
      const id = pack.id.startsWith('osm-') && /^n\d+$/.test(stop.id) ? stop.id : null;
      if (prev === null) continue;
      if (prev && (!id || prev.id !== id || prev.area === area)) {
        best.set(key, null);
      } else if (!prev || calls[i] > prev.calls || (calls[i] === prev.calls && area < prev.area)) {
        best.set(key, { id, area, calls: calls[i] });
      }
    }
  }

  const rows = [...best].filter(([, v]) => v).sort(([a], [b]) => a - b);
  const data = Buffer.alloc(HEADER + STRIDE * rows.length);
  data.writeUInt32LE(FORMAT);
  data.writeUInt32LE(rows.length, 4);
  data.writeUInt32LE(lookupKey(areas.join(',')), 8);
  for (const [i, [key, entry]] of rows.entries()) {
    data.writeUInt32LE(key, HEADER + STRIDE * i);
    data.writeUInt8(entry.area, HEADER + STRIDE * i + 4);
  }
  return data;
}

export function build() {
  const { regions } = json('data/regional-transit/index.json');
  const packs = regions.map(r => json('data/regional-transit/' + r.id + '.json'));
  return compile(packs, signs());
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const bytes = build();
  if (!bytes.readUInt32LE(4)) throw Error('No usable bus shelters');
  if (process.argv.includes('--check')) {
    if (!bytes.equals(readFileSync(output))) throw Error('Stale shelter lookup. Run node tools/regional-transit/nearby.mjs');
  } else {
    writeFileSync(output, bytes);
  }
  console.log({ platforms: bytes.readUInt32LE(4), bytes: bytes.length, gzip: gzipSync(bytes).length });
}
