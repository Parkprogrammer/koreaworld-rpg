// Source, coverage, compatibility and allocation checks for provincial albums.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createCityCore } from '../public/journey/city-core.js';
import { PHOTO_DATA, regionalPhotoRows } from '../public/journey/photo-data.js';
import { VIEW_DATA } from '../public/journey/view-data.js';
import { VIEW_TOP } from '../public/journey/view-top.js';
import { SCENE_R, AVOID_M, KINDS, SKIP, scenicSpots, nearestScenic } from '../public/journey/scenic-core.js';
import { supplementalPhotos } from '../scripts/journey/scenic-sources.mjs';

const read = path => readFileSync(new URL('../' + path, import.meta.url));
const O = JSON.parse(read('public/chunks/manifest.json')).origin;
const en = JSON.parse(read('public/i18n/en.json'));
const heritage = JSON.parse(read('data/journey/heritage.json'));
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const projected = createCityCore(CITY_DATA, toXZ, {}).cities;
const skipCities = PHOTO_DATA.cities.map(c => c.id);
const pos = ([, , la, lo]) => {
  const [x, z] = toXZ(la, lo);
  return { x, z };
};
const avoid = [...PHOTO_DATA.cities.flatMap(c => c.spots.map(pos)), ...VIEW_DATA.views.map(pos)];
const rows = regionalPhotoRows();
assert.deepEqual(rows, supplementalPhotos(CITY_DATA.cities, PHOTO_DATA.cities, toXZ));
assert.equal(new Set(rows.map(r => r[1])).size, rows.length);
assert.ok(gzipSync(read('public/journey/photo-data.js')).length < 8192);

let calls = 0;
const spots = scenicSpots(CITY_DATA.cities, (...args) => {
  calls++;
  return toXZ(...args);
}, { projected, skipCities, avoid });
assert.equal(calls, rows.length, 'project only supplemental points');
assert.deepEqual(new Set(spots.map(s => s.city)), new Set(projected.map(c => c.id).filter(id => !skipCities.includes(id))));
const original = projected.filter(c => !skipCities.includes(c.id)).flatMap(c => c.spots).filter(s =>
  KINDS.includes(s.kind) && !SKIP.test(s.name) && avoid.every(p => Math.hypot(p.x - s.x, p.z - s.z) >= AVOID_M));
assert.equal(spots.length, original.length + rows.length);
for (const [i, spot] of original.entries()) {
  assert.equal(spots[i], spot, 'reuse the exact projected point');
  assert.equal(spot.id, spot.city + '/' + spot.name, 'preserve the original album key');
}

for (const [city, id, name, , lat, lon] of rows) {
  const s = spots.find(q => q.id === id);
  assert.equal(s.city, city);
  assert.ok(en[name] && !/[가-힣]/.test(en[name]), name);
  if (id.startsWith('h')) {
    const site = heritage[city].find(row => row[0] === id.slice(1));
    assert.deepEqual(site.slice(1), [name, lat, lon]);
  } else assert.match(id, /^o\d+$/);
  assert.equal(nearestScenic(spots, s.x, s.z), s);
  assert.ok(spots.every(t => t === s || Math.hypot(t.x - s.x, t.z - s.z) > 2 * SCENE_R), id);
  for (const top of Object.values(VIEW_TOP)) {
    if (!top) continue;
    const [x, z] = toXZ(...top);
    assert.ok(Math.hypot(x - s.x, z - s.z) >= AVOID_M, name);
  }
}

// Equal distances preserve source order. The edge is outside and rejecting
// the nearest candidate must leave more distant candidates eligible.
const a = { x: -1, z: 0 }, b = { x: 1, z: 0 }, c = { x: 0, z: SCENE_R };
assert.equal(nearestScenic([a, b], 0, 0), a);
assert.equal(nearestScenic([c], 0, 0), null);
assert.equal(nearestScenic([a, b, c], 0, 0, Infinity, s => s === c), c);
assert.equal(nearestScenic([a, b], 0, 0, Infinity, () => false), null);
console.log(`[PASS] ${original.length} shared photo points, ${rows.length} additions, all regional municipalities covered`);
