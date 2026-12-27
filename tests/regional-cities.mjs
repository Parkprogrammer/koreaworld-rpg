import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, cities, makeCity } from '../tools/regional-transit/cities.mjs';
import { PASS } from '../scripts/lib/bus-place.mjs';
import { clean } from '../scripts/bus/lib.mjs';

const read = path => JSON.parse(readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
const folder = 'public/data/regional-transit/';
const manifest = read(folder + 'index.json');
const areaNames = new Set(manifest.regions.map(r => r.name));
assert.equal(areaNames.size, manifest.regions.length);
let lists = 0, estimates = 0, byCount = 0, explicitOrder = 0, variantCount = 0;
for (const [region, slug, name] of cities) {
  const id = 'kr-' + region + '-' + slug;
  const city = read('data/bus/routes/' + region + '/' + slug + '.json');
  const pack = read(folder + id + '.json');
  assert.equal(pack.name, name);
  const { links, ...area } = manifest.regions.find(a => a.id === id);
  assert.deepEqual(area, describe(pack));
  assert.deepEqual(pack.sources, city.sources);
  if (city.sources.some(source => source.license.includes('ODbL'))) assert.match(pack.source, /OpenStreetMap/);
  // Road matching can move only the game shelter, never a feed coordinate.
  for (const stop of pack.stops) delete stop.shelter;
  assert.deepEqual(pack, makeCity(region, slug, name, city));
  const retained = city.routes.filter(r => slug !== 'jeju' || typeof r.wd[2] !== 'number');
  assert.equal(pack.routes.length, retained.length);
  if (slug === 'jeju') {
    assert.equal(pack.coverage.sourceRoutes, city.routes.length);
    assert.equal(pack.coverage.selection, 'weekday-lists');
  }
  for (const [i, r] of retained.entries()) {
    const actual = pack.routes[i];
    assert.equal(actual.id, slug + '-' + r.id);
    assert.equal(actual.name, clean(r.no));
    for (const field of ['wd', 'sat', 'sun', 'est']) {
      assert.deepEqual(actual.service[field], r[field]);
    }
    // Keep an out-and-back journey together even when both ends use one bay.
    const expected = r.stops.map(index => city.stops[index]).filter(s => !PASS.test(s[1]));
    const sequence = expected.filter((s, j) => s !== expected[j - 1]);
    assert.equal(actual.stops.length, sequence.length);
    for (const [j, [code, label, lat, lon]] of sequence.entries()) {
      const stop = pack.stops[actual.stops[j]];
      assert.equal(stop.id, slug + '-' + code);
      assert.equal(stop.name, clean(label));
      assert.equal(stop.lat, lat);
      assert.equal(stop.lon, lon);
    }
    if (r.turn != null && !PASS.test(city.stops[r.stops[r.turn]][1])) {
      const terminal = city.stops[r.stops[r.turn]];
      assert.equal(pack.stops[actual.stops[actual.turn]].id, slug + '-' + terminal[0]);
    }
    assert.equal(actual.orderEstimated, !!r.est?.includes('stops'));
    if (!actual.orderEstimated) explicitOrder++;
    if (r.est?.some(e => e === 'hours' || e === 'runs')) estimates++;
    else if (typeof r.wd[2] === 'number') byCount++;
    else lists++;
    variantCount++;
  }
}
assert.ok(lists && byCount && estimates && explicitOrder);
const sample = {
  sources: [{ name: 'Example', license: 'test', for: 'stops' }],
  stops: [['a', 'Pier', 34, 127], ['b', 'Pass', 34.1, 127]],
  routes: [{ id: 1, no: '001', kind: 'city', stops: [0, 1], wd: ['23:10', '25:12'], sun: ['09:00', '09:00', 0] }]
};
const bake = changes => makeCity('r', 's', 'Example', { ...sample, ...changes });
assert.throws(() => bake({ sources: [] }), /attribution/);
assert.throws(() => bake({ routes: [{ ...sample.routes[0], wd: ['06:70'] }] }), /time/);
assert.throws(() => bake({ routes: [{ ...sample.routes[0], wd: ['06:10', '08:20', -1] }] }), /count/);
assert.deepEqual(bake({}).routes[0].service.sun, sample.routes[0].sun);
console.log('PASS municipal feeds', { areas: cities.length, variantCount, lists, byCount, estimates, explicitOrder });
