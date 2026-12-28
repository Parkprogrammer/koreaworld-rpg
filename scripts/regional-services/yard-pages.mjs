// Join to a visible game yard only through a single nearby register point.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { boundaryTowns } from '../lib/country/town-boundaries.mjs';
import { xz } from '../lib/korea-cells.mjs';
import { createPlaces } from '../../public/countryside/town/places.js';
import { validate } from '../../public/countryside/town/yard-records.js';

const root = new URL('../../', import.meta.url);
const raw = readFileSync(new URL('data/places/official-machinery.json', root));
const catalog = JSON.parse(raw);
const stock = JSON.parse(readFileSync(new URL('data/places/machinery-stock.json', root)));
const columns = ['TRCTOR', 'CULTVT', 'MANAGE', 'HARVEST', 'THRESHER', 'PLANTER', 'TRANSPLANT', 'RCEPNT'];
if (stock.columns.join() !== columns.map(k => k + '_HOLD_CO').join() ||
    stock.locations !== createHash('sha256').update(raw).digest('hex') ||
    stock.counts.length !== catalog.rows.length) throw Error('Mismatched machine categories or location snapshot');

const { towns } = JSON.parse(readFileSync(new URL('public/data/country/towns.json', root)));
const locate = boundaryTowns();
const points = catalog.rows.map(([lat, lon, stamp, province, district], i) => {
  const [x, z] = xz(lon, lat);
  return { x, z, stamp, province, district, counts:stock.counts[i] };
});
const used = new Set();
const rows = [];
for (const group of towns) {
  const [name, x, z] = group;
  for (const p of createPlaces([group]).near(x, z, 600)) {
    if (p.role !== 'rental') continue;
    const match = points.filter(a => Math.hypot(a.x - p.x, a.z - p.z) < 100);
    if (match.length !== 1) continue;
    const [a] = match;
    if (a.province !== p.sido || a.district !== p.county ||
        locate(a.x, a.z) !== name || locate(p.x, p.z) !== name) continue;
    if (used.has(a)) throw Error('Two yards refer to one office');
    used.add(a);
    rows.push([p.x, p.z, name, a.stamp, a.counts]);
  }
}
const data = { version:1, rows };
validate(data);
const path = new URL('public/data/country/yard-records.json', root);
const text = JSON.stringify(data) + '\n';
if (process.argv.includes('--check')) {
  if (readFileSync(path, 'utf8') !== text) throw Error('Refresh yard-records.json');
} else writeFileSync(path, text);
console.log(rows.length, 'field records');
