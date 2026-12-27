// Build an inbound station page with the same shape and limits as the
// outbound reader. Reversing time preserves monotonicity through midnight.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { makeLinks } from './bake-regional-links.mjs';

export function inbound(schedule, stations, pins) {
  const trains = schedule.trains.map(([type, no, mask, route, stops]) => {
    const reversed = stops.slice().reverse().map(([id, arr, dep]) => [id, 2879 - dep, 2879 - arr]);
    return [type, no, mask, route, reversed];
  });
  const pages = makeLinks({ stations: schedule.stations, trains }, stations, pins);
  const names = pins.map(row => row.slice(0, 3)).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0);
  const text = JSON.stringify(names) + '\n';
  if (Buffer.byteLength(text) > 12288) throw Error('Station directory exceeds 12 KiB');
  pages.set('stations.json', text);
  return pages;
}

function bake(check) {
  const root = fileURLToPath(new URL('../', import.meta.url));
  const read = path => JSON.parse(readFileSync(resolve(root, path)));
  const catalog = read('public/app-ext/regional-index.json');
  const pins = catalog.nearby.rail.flatMap(box => read('public/korea/regional-pages/' + box.at(-1) + '.json'));
  const files = inbound(read('data/transit/regional-trains.json'), read('public/data/regional-trains.json').stations, pins);
  const dir = resolve(root, 'public/korea/rail-inbound');
  if (!check) mkdirSync(dir, { recursive: true });
  for (const [file, text] of files) {
    const target = resolve(dir, file);
    if (!check) writeFileSync(target, text);
    else if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale ' + file);
  }
  for (const file of readdirSync(dir)) {
    if (file.endsWith('.json') && !files.has(file)) throw Error('Remove obsolete inbound page ' + file);
  }
  console.log('Inbound stations', pins.length, 'max bytes', Math.max(...Array.from(files.values(), s => Buffer.byteLength(s))));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) bake(process.argv.includes('--check'));
