// Offline only. Count distinct directed platform pairs once, regardless of
// how many routes share each platform or how often a loop revisits it.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createWalkIndex, platformX, platformZ } from '../../public/app-ext/regional-transit/planner-walk.js';

const BOARD = 1, EXIT = 2;

function calls(pack) {
  const flags = new Uint8Array(pack.stops.length);
  for (const route of pack.routes) {
    if (route.departures?.length === 0) continue;
    const sequence = route.stops;
    for (let i = 0; i < sequence.length; i++) {
      const stop = sequence[i];
      if (!Number.isInteger(stop) || !pack.stops[stop]) throw Error('Unknown platform in ' + pack.id);
      if (i > 0) flags[stop] |= EXIT;
      if (i + 1 < sequence.length) flags[stop] |= BOARD;
    }
  }
  return flags;
}

function platforms(packs) {
  const osm = new Map();
  const flat = [];
  for (const pack of packs) {
    const flags = calls(pack);
    const ids = new Set();
    for (const [i, stop] of pack.stops.entries()) {
      const { id, name, lat, lon } = stop;
      if (id == null || ids.has(id) || !Number.isFinite(lat) || !Number.isFinite(lon)) {
        throw Error('Invalid or duplicate platform in ' + pack.id);
      }
      ids.add(id);
      // Only OSM node IDs from this extract have global scope. Local feed
      // codes can coincide even at two different bays of one station.
      const node = pack.id.startsWith('osm-') && /^n\d+$/.test(id) ? id : null;
      if (node) {
        const prev = osm.get(node);
        if (prev && (prev.name !== name || prev.lat !== lat || prev.lon !== lon)) {
          throw Error('Conflicting OSM node ' + node);
        }
        osm.set(node, stop);
      }
      if (flags[i]) flat.push({ area: pack.id, x: platformX(stop), z: platformZ(stop), node, flags: flags[i] });
    }
  }
  return flat;
}

// A -> B requires alighting from a service in A and a later call after
// boarding in B. This is a spatial candidate, not a timetable guarantee.
export function findLinks(packs) {
  const outbound = new Map(packs.map(p => [p.id, new Map()]));
  if (outbound.size !== packs.length) throw Error('Duplicate area');
  const dates = new Map(packs.map(p => [p.id, p.serviceDate]));
  const flat = platforms(packs);
  const walk = createWalkIndex(flat);
  for (const [index, from] of flat.entries()) {
    if (!(from.flags & EXIT)) continue;
    const destinations = outbound.get(from.area);
    walk(index, j => {
      const to = flat[j];
      if (to.area === from.area || !(to.flags & BOARD)) return;
      const a = dates.get(from.area), b = dates.get(to.area);
      if (a && b && a !== b) return;
      let link = destinations.get(to.area);
      if (!link) {
        link = { id: to.area, same: 0, walk: 0 };
        destinations.set(to.area, link);
      }
      if (from.node && from.node === to.node) link.same++;
      else link.walk++;
    });
  }
  const result = new Map();
  for (const [area, destinations] of outbound) {
    const links = [...destinations.values()];
    links.sort((a, b) => b.same - a.same || b.walk - a.walk || (a.id < b.id ? -1 : 1));
    result.set(area, links);
  }
  return result;
}

function main() {
  const base = new URL('../../public/data/regional-transit/', import.meta.url);
  const index = new URL('index.json', base);
  const input = readFileSync(index, 'utf8');
  const manifest = JSON.parse(input);
  const packs = manifest.regions.map(({ id }) => {
    if (!/^[a-zA-Z0-9_-]+$/.test(id)) throw Error('Invalid service area');
    const pack = JSON.parse(readFileSync(new URL(id + '.json', base), 'utf8'));
    if (pack.id !== id) throw Error('Service area mismatch for ' + id);
    return pack;
  });
  const links = findLinks(packs);
  for (const area of manifest.regions) area.links = links.get(area.id);
  const output = JSON.stringify(manifest) + '\n';
  if (input.replaceAll('\r\n', '\n') !== output) {
    if (process.argv.includes('--check')) throw Error('Stale regional links. Run node tools/regional-transit/links.mjs');
    writeFileSync(index, output);
  }
  const all = [...links.values()].flat();
  const sum = key => all.reduce((total, link) => total + link[key], 0);
  console.log({
    servedAreas: manifest.regions.filter(a => a.links.length).length,
    directedLinks: all.length, same: sum('same'), walk: sum('walk'),
    indexBytes: Buffer.byteLength(output)
  });
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
