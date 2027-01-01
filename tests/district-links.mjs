import { readFileSync } from 'node:fs';
import { requestSites } from '../public/journey/district-sites-data.js';
import { encode, decode, merge } from '../public/journey/save-code.js';
import assert from 'node:assert/strict';
import { districtRows } from '../public/journey/district-tour-data.js';
import { walkRows } from '../public/journey/district-walk-data.js';
import { linkedRows } from '../public/journey/district-links.js';
import { circuitIndex, districtQuery, filterCircuits, projectCircuit, resolveDistrict } from '../public/journey/district-tour-core.js';
import { createTourCore, REACH_M } from '../public/journey/tour-core.js';

const rows = districtRows();
const cities = rows.map(([id]) => ({ id, name: id.split(' ')[1] }));
const toXZ = (lat, lon) => [(lon - 127) * 88000, (38 - lat) * 111000];
const resolve = async (id, signal) => resolveDistrict(id, cities, toXZ, signal);
const index = done => circuitIndex(cities, { x: 0, z: 0 }, toXZ, done);
const links = linkedRows(rows);
assert.equal(links.length, 163);
const pairs = new Set();
const provinces = {
  강원: '강원특별자치도', 경남: '경상남도', 경북: '경상북도',
  전남: '전라남도', 전북: '전북특별자치도', 충남: '충청남도',
  충북: '충청북도', 제주: '제주특별자치도',
};
for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1][0] < rows[i][0]);
const walks = new Set(walkRows().map(row => row[0]));
assert.equal(index({}).length, rows.length);
const seen = new Set();
for (const [a, b, row] of links) {
  const pair = [a,b].sort().join('/');
  assert.notEqual(a,b);
  assert.ok(!pairs.has(pair), pair);
  pairs.add(pair);
  const name = a + ' ↔ ' + b;
  const id = 'district:link:' + name;
  assert.equal(row[0], name);
  for (const city of [a, b]) {
    assert.doesNotMatch(city, /^(서울|경기|인천) /);
    // The original routes are still disjoint. New links share towns.
    if (pairs.size <= 46) assert.ok(!seen.has(city), city);
    seen.add(city);
    assert.ok(walks.has(city), 'no unlocking walk for ' + city);
    const area = city.split(' ')[1].replace(/[시군]$/, '');
    const matches = query => districtQuery(query)(name, name, row);
    assert.ok(matches(area), city);
    const province = provinces[city.split(' ')[0]];
    assert.ok(matches(province + area), name);
    assert.ok(matches(province + area + row[1][0]), name);
    assert.ok(matches(province + city.split(' ')[1]), name);
    assert.ok(matches(area + row[1][0]), city);
    assert.ok(matches(row[5][0]), city);
    assert.ok(!matches('없는지역' + row[1][0]), city);
    const local = rows.find(r => r[0] === city).slice(1);
    assert.ok(row.slice(1).some(stop => local.some(s => s[0] === stop[0])), city);
    const entries = index({ ['district:walk:' + city]: 1 }).filter(e => e.city.id === name);
    assert.equal(entries.length, 1, city);
    assert.equal(entries[0].completed, false);
  }
  const done = { ['district:' + a]: 1, ['district:' + b]: 2 };
  assert.ok(!index(done).some(e => e.city.id === name));
  const route = await resolve(id);
  assert.equal(route.id, id);
  assert.equal(route.stops.length, 5);
  assert.equal(new Set(route.stops.map(s => s.name)).size, 5);
  for (const [i, stop] of route.stops.entries()) {
    const source = route.sources[i === 0 || i === 4 ? 0 : 1];
    assert.ok(source.stops.some(s => s.name === stop.name && s.x === stop.x && s.z === stop.z));
  }
  if (pairs.size > 46) {
    // Distances are straight lines in game space, not road distances.
    assert.ok(route.len <= 110000, name);
    const stops = route.stops;
    for (const [i, s] of stops.entries()) {
      const gap = t => Math.hypot(s.x - t.x, s.z - t.z);
      assert.ok(gap(stops[(i+1) % stops.length]) <= 50000, name);
      for (const other of stops.slice(i+1)) assert.ok(gap(other) > 2 * REACH_M, name);
    }
  }
  const saved = { tour: { done } };
  const tour = createTourCore([], saved, resolve);
  assert.equal(tour.startIfIdle(id, route), null);
  saved.tour.done['district:walk:' + b] = 3;
  const card = index(saved.tour.done).find(e => e.city.id === name);
  assert.deepEqual(projectCircuit(card.row, card.city, toXZ), route);
  assert.deepEqual(tour.startIfIdle(id, route), route);
  const [first, second, third, fourth, last] = route.stops;
  assert.equal(tour.step(second.x, second.z), null);
  assert.equal(tour.step(first.x + REACH_M + 1, first.z), null);
  assert.equal(tour.step(first.x, first.z).next.stop.name, second.name);
  assert.equal(tour.step(first.x, first.z), null);
  tour.stop();
  assert.deepEqual(tour.progress(id), [first.name]);
  tour.startIfIdle(id, route);
  assert.equal(tour.step(second.x, second.z).n, 2);

  // Rebuild the route from a persisted ID without opening the directory.
  const { data: copy } = await decode(await encode(saved));
  const resumed = createTourCore([], copy, resolve);
  await resumed.restore();
  assert.equal(resumed.next().stop.name, third.name);
  assert.equal(resumed.step(last.x, last.z), null);
  assert.equal(resumed.step(third.x, third.z).n, 3);
  assert.equal(resumed.step(fourth.x, fourth.z).n, 4);
  assert.equal(resumed.step(last.x, last.z, 100).done, true);
  assert.equal(copy.tour.done[id], 100);
  const joined = merge(copy, saved);
  assert.ok(!joined.tour.active);
  assert.ok(!joined.tour.paused?.[id]);
  const requests = [];
  const sites = await requestSites(route, toXZ, new AbortController().signal, async url => {
    requests.push(url);
    return { ok: true, json: async () => JSON.parse(readFileSync(url, 'utf8')) };
  });
  assert.equal(requests.length, 2);
  assert.deepEqual(sites.map(s => s[0]), route.stops.map(s => s.name));
  assert.equal(copy.tour.active, null);
  assert.equal(resumed.step(last.x, last.z, 101), null);
  assert.equal(resumed.startIfIdle(id, route), null);
  assert.equal(index(copy.tour.done).find(e => e.city.id === name).completed, true);
}

assert.equal(seen.size, 102);
const shared = links.filter(([a,b]) => [a,b].includes('강원 영월군'));
assert.ok(shared.length >= 3);
const stamps = { 'district:walk:강원 영월군': 1 };
const runs = createTourCore([], { tour: { done: stamps } }, resolve);
for (const [,,row] of shared) {
  const key = 'district:link:' + row[0];
  const route = await resolve(key);
  runs.start(key, route);
  const start = route.stops[0];
  assert.equal(runs.step(start.x,start.z).n,1);
  runs.stop();
}
for (const [,,row] of shared) {
  const key = 'district:link:' + row[0];
  const route = await resolve(key);
  runs.start(key,route);
  assert.equal(runs.next().i,1);
  for (const s of route.stops.slice(1)) assert.ok(runs.step(s.x,s.z));
  assert.ok(stamps[key]);
}
assert.equal(runs.saved.paused,undefined);

// Province filters work from both ends before a player opens a card.
{
  const all = index(Object.fromEntries([...seen].map(city => ['district:walk:' + city, 1])));
  for (const province of Object.keys(provinces)) {
    const group = filterCircuits(all, { province, query: '' });
    const expected = rows.filter(([id]) => id.startsWith(province + ' ')).length +
      links.filter(([a,b]) => [a,b].some(id => id.startsWith(province + ' '))).length;
    assert.equal(group.length, expected);
  }
  const result = filterCircuits(all, { province: '충북', query: '강원도영월' });
  assert.ok(result.some(item => item.city.id.includes('제천시')));
  assert.deepEqual(filterCircuits(all, { status: 'done', query: '' }), []);
}

// Loading a single route must not read landmarks of any locked district.
const [from, to, firstRow] = links[0];
const guarded = rows.map(row => {
  if (row[0] === from || row[0] === to) return row;
  return new Proxy(row, { get(target, key) {
    assert.equal(key, '0', 'unexpected landmark access in ' + target[0]);
    return target[key];
  } });
});
assert.deepEqual(linkedRows(guarded, (a, b) => a === from && b === to), [links[0]]);
const key = 'district:link:' + firstRow[0];
assert.equal(resolveDistrict(key, cities.filter(c => c.id !== to), toXZ), null);
assert.equal(await resolve(key + ' ↔ '), null);
assert.equal(await resolve('district:link:' + to + ' ↔ ' + from), null);
assert.equal(await resolve(key, AbortSignal.abort()), null);
const unlocked = Object.fromEntries(links.map(([a]) => ['district:walk:' + a, 1]));
assert.equal(index(unlocked).length, rows.length + links.length);
// A space or punctuation inside a stop may be omitted, but a query
// must not join neighbouring landmarks.
const sample = ['강원 동해시', ['추암 촛대-바위'], ['망상해변'.normalize('NFD')]];
const search = term => districtQuery(term)(sample[0], '동해시', sample);
assert.ok(search('촛대바위'));
assert.ok(search('추암촛대'));
assert.ok(search('망상해변'));
assert.ok(!search('바위망상'));
console.log('Verified linked district circuits:', links.length);
