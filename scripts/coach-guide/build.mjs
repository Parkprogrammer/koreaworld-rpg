// node scripts/coach-guide/build.mjs [--check]
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { orderedCalls, byOrigin } from './calls.mjs';

const root = new URL('../../public/', import.meta.url);
const input = key => JSON.parse(readFileSync(new URL('bus/coach/' + key + '.json', root)));
const folder = new URL('korea/coach-links/', root);
const check = process.argv.includes('--check');
if (!check) mkdirSync(folder, { recursive: true });
const old = new Set(readdirSync(folder).filter(name => name.endsWith('.json')));
const index = input('index');
const runs = orderedCalls(index, index.t.map(key => input('t_' + key)));
const boards = byOrigin(index, runs);
const encode = value => JSON.stringify(value) + '\n';
let largest = 0;

function save(key, text) {
  const path = new URL(key + '.json', folder);
  const size = Buffer.byteLength(text);
  if (size > 32768) throw Error('Coach page exceeds mobile limit ' + key);
  largest = Math.max(largest, size);
  if (check) {
    if (readFileSync(path, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale ' + key);
  } else writeFileSync(path, text);
  old.delete(key + '.json');
}

// Never split one boarding location. The directory stores each page's
// first station ID, so one selection needs exactly one additional read.
const pages = [];
let start = 0, size = 2;
function flush(end) {
  const text = encode(boards.slice(start, end));
  const hash = createHash('sha256').update(text).digest('hex').slice(0, 20);
  save(hash, text);
  pages.push([start, hash]);
  start = end;
  size = 2;
}
for (let id = 0; id < boards.length; id++) {
  const bytes = Buffer.byteLength(encode(boards[id]));
  if (size + bytes > 32768) flush(id);
  size += bytes;
}
flush(boards.length);
const places = index.s.map((row, id) => [...row, boards[id].length]);
// Disambiguate same-name pins once at build time. Positions describe
// sides of the map, independently of route direction or platform numbers.
for (const place of places) {
  const [label, x, z] = place;
  let nearest = Infinity, side;
  for (const [other, a, b] of places) {
    if (label !== other || (a === x && b === z)) continue;
    const d = Math.hypot(x - a, z - b);
    if (d >= nearest) continue;
    nearest = d;
    side = (Math.round(Math.atan2(x - a, b - z) * 4 / Math.PI) + 8) % 8;
  }
  if (side !== undefined) place.push(side);
}
save('index', encode({ v: 1, places, pages }));
if (old.size) throw Error('Obsolete coach pages: ' + [...old].join(', '));
console.log({ directions: runs.length, places: places.length, pages: pages.length, largest });
