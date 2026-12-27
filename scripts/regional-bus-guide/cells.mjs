// A tile may have operators from more than one region. Keep all of them.
// Existing bus tiles remain the only source for stop order and schedules.
import { readFileSync, writeFileSync } from 'node:fs';
import { REGIONS } from '../../public/app-ext/regional/access/local-cells.js';

const root = new URL('../../public/', import.meta.url);
const grid = Object.create(null);
REGIONS.forEach((region, i) => {
  const keys = JSON.parse(readFileSync(new URL('bus/' + region + '/index.json', root)));
  for (const key of keys) {
    if (!/^-?\d+_-?\d+$/.test(key)) throw Error('Invalid bus tile ' + key);
    grid[key] = (grid[key] || 0) | (1 << i);
  }
});
const target = new URL('app-ext/regional/bus-cells.json', root);
const text = JSON.stringify({ v: 1, grid }) + '\n';
if (Buffer.byteLength(text) > 24576) throw Error('Bus grid exceeds 24 KiB');
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== text) throw Error('Stale regional bus grid');
} else writeFileSync(target, text);
console.log('Local bus cells', Object.keys(grid).length, 'bytes', Buffer.byteLength(text));
