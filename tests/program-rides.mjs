import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { matchPage } from '../public/journey/rural/villages/ride-data.js';
import { files } from '../public/journey/rural/villages/ride-files.js';
import { provinces } from '../public/journey/rural/villages/catalog.js';
import { remember } from '../scripts/journey/program-rides.mjs';
import { options, addPins } from '../scripts/journey/program-pages.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';

const districts = new Set(), counties = new Set();
let n = 0, routes = 0, pins = 0, rural = 0;
for (const [province,,url] of provinces) {
  if (!files.has(province)) continue;
  const data = JSON.parse(readFileSync(url));
  const bytes = readFileSync(files.get(province));
  assert.ok(bytes.length <= 32000 && gzipSync(bytes).length <= 10000);
  const page = JSON.parse(bytes);
  const index = matchPage(page, data);
  assert.equal(index.size, page.rows.length);
  for (const [row, {stop, rides}] of index) {
    const area = province + ' ' + data.towns[row[1]];
    districts.add(area);
    if (area.endsWith('군')) { counties.add(area); rural++; }
    n++;
    if (stop) pins++;
    const seen = [0,0];
    const [x,z] = xz(row[3] / 1e6, row[2] / 1e6);
    function checkGap(pin) {
      const [a,b] = xz(pin[2] / 1e6, pin[1] / 1e6);
      assert.ok(Math.abs(Math.hypot(a-x,b-z) - pin[3]) < 0.6);
    }
    if (stop) checkGap(stop);
    for (const [back, days,,,, from,, to] of rides) {
      assert.equal(seen[back] & days, 0);
      seen[back] |= days;
      checkGap(back ? from : to);
      routes++;
    }
  }
  const bad = structuredClone(page);
  bad.rows[0][1]++;
  assert.throws(() => matchPage(bad, data));
  const broken = structuredClone(page);
  const entry = broken.rows[0];
  if (entry[3]) entry[3][0] = '<x>';
  else entry[4][0][1] = 0;
  assert.throws(() => matchPage(broken, data));
}
assert.ok(n >= 700 && routes >= 200 && pins >= 600 && rural >= 400);

// Preserve opposite directions and weekend service when a documented
// weekday option displaces an estimated one.
const site = {};
const stop = {name:'승차', x:20, z:102};
const ride = {
  terminal:{name:'역'}, route:{est:2,no:'7'}, days:7, cost:20, back:false,
  start:{stop,gap:100}, end:{stop:{...stop,name:'하차'},gap:70}, next:stop, count:5,
};
remember(site, ride);
remember(site, {...ride, back:true, days:2});
remember(site, {...ride, route:{est:0,no:'8'}, days:1, cost:90});
assert.deepEqual(options(site.choices).map(r => r.slice(0,3)), [[0,1,0],[0,6,1],[1,2,1]]);

// Ignore duplicate official ids, retired stops, water and wrong jurisdictions.
const source = {id:'a', name:'마을입구', city:'강원도 홍천군', lat:37.7, lon:127.9};
const [x,z] = xz(source.lon, source.lat);
const p = {type:'program', x, z};
const town = () => '강원|홍천군|서면';
const dry = () => [0,1,0,0];
addPins([p], [source,source], town, dry);
addPins([p], [source], town, () => [0,13,0,0]);
addPins([p], [{...source, name:'폐지'}], town, dry);
addPins([p], [source], () => '강원|정선군|북면', dry);
assert.equal(p.pin, undefined);
addPins([p], [source], town, dry);
assert.equal(p.pin[0], source.name);
console.log({n, routes, pins, rural, districts:districts.size, counties:counties.size});
