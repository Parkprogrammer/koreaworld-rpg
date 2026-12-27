// The journey atlas can grow independently of the rideable 3D track set.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RAIL_DATA } from '../public/journey/rail-data.js';
import { railNetwork } from '../public/metro/intercity.js';

const json = path => JSON.parse(readFileSync(new URL('../public/'+path+'.json', import.meta.url)));
const {origin:o} = json('chunks/manifest');
const {names} = json('data/regional-names');
// Decode independently of the search and stamp code to catch stale pins.
const points = RAIL_DATA.stations.map(row => row.slice());
for (let i = 0; i < RAIL_DATA.exits.length; i += 3) {
  const point = points[RAIL_DATA.exits[i]];
  point[1] += RAIL_DATA.exits[i + 1] / 1e6;
  point[2] += RAIL_DATA.exits[i + 2] / 1e6;
}
const expected = points.map(([name,a,b])=>[
  name.endsWith('역') ? name : name+'역', 'rail', Math.round((b-o.lon)*o.kx), Math.round((o.lat-a)*o.kz)
]);
assert.deepEqual(names.filter(row=>row[1]==='rail'), expected, 'rebuild with bake-regional-atlas.mjs --names-only');
for (const [station,,x,z] of expected) {
  const here = names.filter(([name,,u,v])=>name===station && Math.hypot(x-u,z-v)<=25);
  assert.equal(here.length,1,station+' has a duplicate map pin');
}

const {lines,stations,services} = railNetwork(o);
const codes = ['K1','K2','K3','K4','S1','S2','K5','K6','M1'];
assert.deepEqual(Object.keys(lines),codes);
assert.deepEqual(services.map(s=>s.line),codes);
for (const [i,s] of stations.entries()) {
  assert.equal(s.id,'rail-'+i);
  assert.ok(s.lines.length>0);
  for (const code of s.lines) assert.ok(lines[code].indices.includes(i));
}
for (const [code,line] of Object.entries(lines)) {
  assert.equal(line.brand, {K:'ktx',S:'srt',M:'mugunghwa'}[code[0]]);
  assert.ok(line.indices.every(i=>stations[i]?.lines.includes(code)));
}
console.log('[PASS]',expected.length,'rail map labels and',services.length,'physical services');
