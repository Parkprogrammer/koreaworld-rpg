// Offline audit only. Neither the boundary index nor the raw village register
// should be imported by the regional pass at runtime.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { provinces } from '../public/journey/regional-pass/outings-data.js';
import { districts } from '../scripts/regional-relay/districts.mjs';
import { loadBoundaries } from '../scripts/regional-relay/geography.mjs';
import { near, segD, xz } from '../scripts/lib/korea-cells.mjs';
import { groundAt, lcAt } from '../scripts/lib/korea-landcover.mjs';

const root = new URL('../', import.meta.url);
const json = path => JSON.parse(readFileSync(new URL(path, root), 'utf8'));
const areas = districts(json('data/gov/korea-sigungu-2025.json').rows);
const lookup = loadBoundaries(fileURLToPath(root), areas);
const village = json('data/places/portal-regions.json').groups.village;
assert.equal(village.url, 'https://www.data.go.kr/data/15013113/standard.do');
const register = new Set(village.rows.map(row => row.join(':')));

function checkApproach(lat, lon, label) {
  const [x,z] = xz(lon,lat);
  for (const c of [lcAt(x,z), ...groundAt(x,z)]) {
    assert(c !== 13 && c !== 255, label + ': water or unknown terrain');
  }
  const accessible = near(x,z,cell => cell.r.some(([,pts,cls,bridge]) => {
    if (bridge || cls < 2 || cls > 6) return false;
    for (let i = 2; i < pts.length; i += 2) {
      if (segD(x,z,pts[i-2],pts[i-1],pts[i],pts[i+1]) <= 120) return true;
    }
    return false;
  }));
  assert(accessible, label + ': no ordinary road within 120 m');
}

const covered = new Set(), locations = new Set(), regions = new Set();
for (const {id} of provinces) {
  const rows = json('public/journey/regional-pass/outings/' + id + '.json');
  const refs = new Map(json('data/journey/outings/' + id + '.json')
    .map(([key,...sources]) => [key,sources]));
  const older = rows.filter(([key]) => !key.includes('-village-'));
  for (const [key,theme,[[town]],stops] of rows) {
    const records = refs.get(key);
    if (!records.some(([code]) => code === '15013113')) continue;
    assert(key.startsWith(id + '-village-'));
    const district = id + ':' + town;
    assert(town.endsWith('군') && id !== 'gg');
    assert(!covered.has(district), district);
    covered.add(district);
    regions.add(id);
    assert(older.some(([,other,[[name]]]) =>
      name === town && other !== 'link' && other !== theme), district);
    for (const [i,[name,,lat,lon]] of stops.entries()) {
      const area = lookup({lat,lon});
      assert.equal(area?.region, id, name);
      assert.equal(area?.name, town, name);
      const [code,ref] = records[i];
      if (code !== '15013113') continue;
      assert.equal(ref, [name,lat,lon].join(':'));
      assert(register.has(ref), ref);
      const point = lat + ',' + lon;
      assert(!locations.has(point), ref);
      locations.add(point);
      checkApproach(lat, lon, name);
    }
  }
}
assert.deepEqual([regions.size, covered.size, locations.size], [7,35,69]);
console.log('Village outings OK', { provinces:regions.size, counties:covered.size, villages:locations.size });
