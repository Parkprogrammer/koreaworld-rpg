// Build search hints, never routes. A hint merely selects the neighbourhood
// in which the ordinary two-leg search checks stops, directions and days.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { joinTiles } from '../../public/traffic-ext/bus-net.js';
import { REGIONS } from '../../public/app-ext/regional/access/local-cells.js';
import { cell, pageFor, PAGES, LIMIT } from '../../public/app-ext/regional/access/local-hubs.js';

const root = new URL('../../public/', import.meta.url);
const hubs = new Map();

function hub(stop) {
  const x = Math.round(stop.x), z = Math.round(stop.z);
  const id = x + '_' + z;
  if (!hubs.has(id)) hubs.set(id, { x, z, incoming: new Map(), outgoing: new Map() });
  return hubs.get(id);
}

// Each stop can connect only to cells on the appropriate side of that
// call. Count line numbers once, even if there are many short variants.
function visit(sequence, field, no) {
  const seen = new Set();
  for (const point of sequence) {
    const calls = point[field];
    for (const tile of seen) {
      if (!calls.has(tile)) calls.set(tile, new Set());
      calls.get(tile).add(no);
    }
    seen.add(cell(point.x, point.z));
  }
}

for (const region of REGIONS) {
  const read = key => JSON.parse(readFileSync(new URL('bus/' + region + '/' + key + '.json', root)));
  const routes = joinTiles(read('index').map(key => read('t_' + key)));
  for (const { stops, turn, no } of routes.values()) {
    const parts = turn > 0 ? [stops.slice(0, turn + 1), stops.slice(turn)] : [stops];
    for (const part of parts) {
      const path = part.map(hub);
      visit(path, 'incoming', no);
      visit(path.reverse(), 'outgoing', no);
    }
  }
}

const hints = new Map();
for (const point of hubs.values()) {
  for (const [start, incoming] of point.incoming) {
    for (const [end, outgoing] of point.outgoing) {
      const score = incoming.size * outgoing.size;
      if (score === 1 && incoming.has(outgoing.values().next().value)) continue;
      if (!hints.has(start)) hints.set(start, new Map());
      const choices = hints.get(start);
      if (!choices.has(end) || choices.get(end).score < score) choices.set(end, { score, point });
    }
  }
}

// Share coordinates among all destinations with the same best centre.
const pages = Array.from({ length: PAGES }, () => ({ v: 1, cells: {} }));
let count = 0, bytes = 0;
for (const [start, choices] of hints) {
  const groups = new Map();
  for (const [end, { point }] of choices) {
    if (!groups.has(point)) groups.set(point, [point.x, point.z]);
    groups.get(point).push(end);
    count++;
  }
  pages[pageFor(start)].cells[start] = [...groups.values()];
}

const dir = new URL('korea/bus-hubs/', root);
const check = process.argv.includes('--check');
if (!check) mkdirSync(dir, { recursive: true });
for (const [id, page] of pages.entries()) {
  const file = new URL(id + '.json', dir);
  const text = JSON.stringify(page) + '\n';
  if (Buffer.byteLength(text) > LIMIT) throw Error('Oversize hub page ' + id);
  if (check) {
    if (readFileSync(file, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale hub page ' + id);
  } else writeFileSync(file, text);
  bytes += Buffer.byteLength(text);
}
console.log('Regional bus hub hints', hints.size, 'origins', count, 'pairs', bytes, 'bytes');
