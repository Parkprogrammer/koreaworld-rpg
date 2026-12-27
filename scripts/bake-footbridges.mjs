#!/usr/bin/env node
// Footbridges outside Seoul: data/skywalks/footbridges.json (facts and where they come from) -> public/data/skywalks/footbridges.json (what the game reads)
// and the list of places in public/skywalks/places.js. A bridge over water gets its line here, from the ESA WorldCover classes of the game's own land
// cover (public/korea/lc_*.bin, CC BY 4.0): it has to reach from shore to shore with the published length at the published place. A bridge over a gorge
// gets its line in the game, from the ground itself (public/skywalks/fit.js).   node scripts/bake-footbridges.mjs [--check]
import fs from 'node:fs';
import { fitWater } from '../public/skywalks/fit.js';
import { lcAt } from './lib/korea-landcover.mjs';

const root = new URL('../', import.meta.url), WATER = 13;
const { origin: O } = JSON.parse(fs.readFileSync(new URL('public/chunks/manifest.json', root)));
const { bridges } = JSON.parse(fs.readFileSync(new URL('data/skywalks/footbridges.json', root)));
const round = (v, k) => Math.round(v * k) / k;

const seen = new Map();
export function wet(x, z) {
  const k = Math.round(x / 5) + ',' + Math.round(z / 5);
  if (!seen.has(k)) seen.set(k, lcAt(x, z) === WATER);
  return seen.get(k);
}

/** What the game needs of one bridge. Its line only when the water settles it */
export function bakeBridge({ id, ko, lat, lon, at, src, fit, reach = 60, ...facts }) {
  const x = (lon - O.lon) * O.kx, z = -(lat - O.lat) * O.kz;
  const row = { id, ko, x: round(x, 10), z: round(z, 10), ...facts };
  if (fit === 'ground') return { row: { ...row, reach }, fit: null };
  const line = fitWater({ x, z, len: facts.len }, wet, { reach });
  return { row: { ...row, x: round(line.x, 10), z: round(line.z, 10), yaw: round(line.yaw, 1000) }, fit: line };
}

/** Metres from the middle at which a bridge is fetched: it is seen from farther away the longer it is */
export const reachOf = len => Math.round(500 + len * .9);

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const baked = bridges.map(bakeBridge);
  for (const { row, fit } of baked) if (fit) console.log(row.id.padEnd(9), `${row.len} m, ${Math.round(fit.off)} m from the source, ${Math.round(fit.over * 100)} % over water, ends ${fit.dry ? 'on land' : 'WET'}`);
  const files = {
    'public/data/skywalks/footbridges.json': '[\n' + baked.map(b => JSON.stringify(b.row)).join(',\n') + '\n]\n',
    'public/skywalks/places.js': '// scripts/bake-footbridges.mjs output, do not edit: id, x, z, metres from which the bridge is fetched\nexport const PLACES = [\n'
      + baked.map(({ row: { id, x, z, len } }) => `  ['${id}', ${Math.round(x)}, ${Math.round(z)}, ${reachOf(len)}],\n`).join('') + '];\n',
  };
  for (const [name, text] of Object.entries(files)) {
    const f = new URL(name, root);
    if (!process.argv.includes('--check')) fs.writeFileSync(f, text);
    else if (!fs.existsSync(f) || fs.readFileSync(f, 'utf8') !== text) { console.error(name, 'differs from the bake'); process.exitCode = 1; }
  }
}
