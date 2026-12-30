import { readFileSync } from 'node:fs';
import { requestSites } from '../public/journey/district-sites-data.js';
import { encode, decode, merge } from '../public/journey/save-code.js';
import assert from 'node:assert/strict';
import { districtRows } from '../public/journey/district-tour-data.js';
import { linkedRows } from '../public/journey/district-links.js';
import { circuitIndex, projectCircuit, resolveDistrict } from '../public/journey/district-tour-core.js';
import { createTourCore, REACH_M } from '../public/journey/tour-core.js';

const rows = districtRows();
const cities = rows.map(([id]) => ({ id, name: id.split(' ')[1] }));
const toXZ = (lat, lon) => [(lon - 127) * 88000, (38 - lat) * 111000];
const resolve = async (id, signal) => resolveDistrict(id, cities, toXZ, signal);
const index = done => circuitIndex(cities, { x: 0, z: 0 }, toXZ, done);
const links = linkedRows(rows);
assert.equal(links.length, 34);
assert.equal(index({}).length, rows.length);
const seen = new Set();
for (const [a, b, row] of links) {
  const name = a + ' ↔ ' + b;
  const id = 'district:link:' + name;
  assert.equal(row[0], name);
  for (const city of [a, b]) {
    assert.doesNotMatch(city, /^(서울|경기|인천) /);
    assert.ok(!seen.has(city), city);
    seen.add(city);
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
console.log('Verified linked district circuits:', links.length);
