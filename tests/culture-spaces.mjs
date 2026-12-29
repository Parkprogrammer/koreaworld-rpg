import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import vm from 'node:vm';
import { calendarRegions, hasSpaces, spacesOnly } from '../public/journey/culture-calendar-core.js';
import { pages, forDistrict, locationOf } from '../public/journey/culture-spaces/catalog.js';
import { englishSite } from '../public/journey/heritage-directory-core.js';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const calendar = JSON.parse(read('public/journey/culture-months.json'));
const reviewed = JSON.parse(read('scripts/journey/culture-spaces/reviewed.json'));
const dict = JSON.parse(read('public/i18n/en.json'));
const window = { __i18nStrict:false, __i18nDict: Promise.resolve({ ok:true, json:async () => dict }) };
const context = vm.createContext({
  window, URL, fetch:() => window.__i18nDict,
  document:{ documentElement:{ lang:'en', nodeType:0 }, baseURI:'https://local.test/' },
  MutationObserver:class { observe() {} disconnect() {} takeRecords() { return []; } },
});
vm.runInContext(read('public/i18n/i18n.js'), context);
await window.__i18n.enable();

const { districts } = calendarRegions(calendar, [], { x:0, z:0 });
assert.equal(districts.size, 197);
for (const key of spacesOnly) assert(!districts.has(key));
const selected = [...districts.keys(), ...spacesOnly].filter(hasSpaces);
assert.equal(selected.length, 180);
const unique = new Set(), lines = new Set(), counties = new Set();
let count = 0, rural = 0, size = 0, zip = 0, sum = 0;
for (const [region, url] of pages) {
  const text = readFileSync(url, 'utf8').replaceAll('\r\n', '\n');
  const page = JSON.parse(text);
  assert.deepEqual(Object.keys(page), ['v','date','region','rows']);
  const bytes = Buffer.byteLength(text), gz = gzipSync(text).length;
  assert(bytes <= 5120 && gz <= 1536);
  size = Math.max(size, bytes);
  zip = Math.max(zip, gz);
  sum += gz;
  const reached = new Set();
  for (const key of selected) {
    const [p, district] = locationOf(key);
    if (p !== region) continue;
    for (const row of forDistrict(page, region, district)) {
      assert(!reached.has(row));
      reached.add(row);
      const [area, name, sheet, id] = row;
      assert.equal(area, district);
      assert.ok(reviewed[sheet].includes(id));
      assert.doesNotMatch(name, /폐관|휴관|공사중|이전|임시|미술관|박물관/);
      assert.doesNotMatch(englishSite(name, window.__i18n), /[가-힣]/, name);
      unique.add(name.replaceAll(/\s/g,'').toLowerCase());
      lines.add(sheet + '/' + id);
      count++;
      if (area.endsWith('군')) {
        counties.add(key);
        rural++;
      }
    }
  }
  assert.equal(reached.size, page.rows.length);
}
assert.deepEqual([count,unique.size,lines.size,rural,counties.size], [457,457,457,156,73]);
assert.equal(Object.values(reviewed).flat().length, count);
assert.deepEqual(locationOf('전남광주 여수시'), ['전남','여수시']);
assert.deepEqual(locationOf('전남광주 북구'), ['광주','북구']);
assert.deepEqual(locationOf('경기 광주시'), ['경기','광주시']);
assert.deepEqual(locationOf('세종시'), ['세종','세종시']);
assert.throws(() => locationOf('서울 강남구'));
const north = JSON.parse(readFileSync(pages.get('강원')));
const south = JSON.parse(readFileSync(pages.get('경남')));
const get = page => forDistrict(page, '강원', '고성군');
assert.equal(get(north)[0][1], '고성군 문화복지센터');
assert.equal(forDistrict(south, '경남', '고성군')[0][1], '고성군문화체육센터');
assert.throws(() => get(south));
const record = forDistrict(north, '강원', '평창군').find(row => row[1] === '평창문화예술회관');
assert.deepEqual(record.slice(4), [0,373,180,1,0]);
const row = get(north)[0];
for (const rows of [[], [null], [row,row], [row.concat(0)], [row.slice(0,4).concat(0,0,0,0,0)],
  [row.slice(0,4).concat(1.5,0,0,0,0)], [row.slice(0,4).concat(1,0,0,101,0)],
  [['고성군','<img>',6,55,100,0,0,0,0]]]) assert.throws(() => get({...north,rows}));
assert.throws(() => get({...north,date:'2025-01-01'}));
console.log({ count, rural, size, zip, sum });
