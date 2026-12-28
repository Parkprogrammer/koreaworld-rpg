// Derive terminal directions from the same playable boarding kerbs as
// coach-hubs.mjs. See LICENSE-DATA.md and the credited coach feed there.
// No service times or estimates are promoted to scheduled departures.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { coachPoints } from './coach-hubs.mjs';

const load = key => JSON.parse(readFileSync(new URL('../../public/korea/coach-links/' + key + '.json', import.meta.url)));
const moduleURL = new URL('../../public/phone/transit/connections.js', import.meta.url);

export function directions(points, places, boards) {
  const kerbs = new Map();
  for (const [id, rows] of boards.entries()) {
    for (const [type, , x, z, calls, estimated] of rows) {
      if (estimated !== 0 || (type !== 8 && type !== 9) || !calls.length) continue;
      const key = x + ',' + z;
      if (!kerbs.has(key)) kerbs.set(key, { id, ends: new Map() });
      const bay = kerbs.get(key);
      if (bay.id !== id) bay.ambiguous = true;
      const [end] = calls.at(-1);
      const [name, , , , side] = places[end];
      if (end === id || side != null || !name || /휴게소/.test(name)) continue;
      bay.ends.set(name, (bay.ends.get(name) || 0) + 1);
    }
  }
  const result = [];
  for (const [name, group] of Map.groupBy(points, p => p.name)) {
    if (group.length !== 1) continue;
    const [{ x, z }] = group;
    const bay = kerbs.get(x + ',' + z);
    if (!bay || bay.ambiguous || !bay.ends.size) continue;
    // Repeated variants are evidence of a common destination, not frequency.
    const ends = [...bay.ends].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([label]) => label);
    result.push([name, [x, z, '→ ' + ends.join(' · ')]]);
  }
  return Object.fromEntries(result);
}

export function checkDirections(write = false) {
  const { places, pages } = load('index');
  const all = directions(coachPoints(), places, pages.flatMap(([, page]) => load(page)));
  // Ship only the kerbs referenced by current municipal packs. Keep the
  // duplicate-name check above independent of which packs are installed.
  const pack = id => JSON.parse(readFileSync(new URL('../../public/data/regional-transit/' + id + '.json', import.meta.url)));
  const names = new Set();
  for (const { id } of pack('index').regions) {
    for (const [kind, name] of pack(id).hubs || []) if (kind === 'coach') names.add(name);
  }
  const data = Object.fromEntries(Object.entries(all).filter(([name]) => names.has(name)));
  const before = readFileSync(moduleURL, 'utf8');
  const line = 'const coachEnds = ' + JSON.stringify(data) + ';';
  if (!/^const coachEnds = .*;$/m.test(before)) throw Error('Missing coach directions');
  const after = before.replace(/^const coachEnds = .*;$/m, () => line);
  if (after === before) return;
  if (!write) throw Error('Run node tools/regional-transit/coach-directions.mjs --write');
  writeFileSync(moduleURL, after);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  checkDirections(process.argv.includes('--write'));
}
