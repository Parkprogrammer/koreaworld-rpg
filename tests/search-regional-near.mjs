// Exercise real building packs, overflow signs and shelters without a renderer.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createKoreaStreamer } from '../src/korea-stream.js';
import { createNear, categoryMatch, queryCategory } from '../public/app-ext/search-near.js';

const file = p => new URL('../public/' + p, import.meta.url);
const json = p => JSON.parse(readFileSync(file(p)));
const manifest = json('chunks/manifest.json');
const { lat, lon, kx, kz } = manifest.origin;
const requests = [];
globalThis.fetch = async url => {
  const path = String(url).split('?')[0];
  requests.push(path);
  if (!existsSync(file(path))) return new Response(null, { status: 404 });
  return new Response(readFileSync(file(path)));
};
const kr = createKoreaStreamer({ scene: null, manifest, assetUrl: p => p });
await kr.readyP;
const pos = {};
const near = createNear({ manifest, pos, streamer: { korea: kr }, fetchJson: p => {
  requests.push(p);
  return json(p);
} });
for (const [city, a, o] of [
  ['Busan', 35.1578, 129.0592], ['Daegu', 35.869, 128.596],
  ['Gwangju', 35.148, 126.916], ['Daejeon', 36.35, 127.385],
  ['Jeju', 33.499, 126.53], ['Gangneung', 37.754, 128.898],
  ['Jeonju', 35.82, 127.148], ['Mokpo', 34.791, 126.386],
]) {
  pos.x = (o - lon) * kx;
  pos.z = (lat - a) * kz;
  requests.length = 0;
  await near.ensure('cafe');
  assert.ok(!requests.some(p => p.includes('bs_') || p.includes('bus-stops') || p.includes('korea/r_')));
  const local = near.rows.filter(r => r[2] === 'b');
  assert.ok(local.length, city);
  for (const [, , , x, z] of local)
    assert.ok(Math.abs(pos.x - x) <= 1010 && Math.abs(pos.z - z) <= 1010, city);
  const coffee = local.filter(r => categoryMatch(queryCategory('카페'), r));
  assert.ok(coffee.length, city);
  assert.deepEqual(local.filter(r => categoryMatch(queryCategory('coffee'), r)), coffee);
  await near.ensure('bus stop');
  const stops = near.stops.filter(r => Math.hypot(r[3] - pos.x, r[4] - pos.z) <= 1500);
  assert.ok(stops.length, city);
  assert.ok(stops.every(r => categoryMatch(queryCategory('근처 버스 정류장'), r)));
  assert.ok(requests.filter(p => p.includes('bs_')).length <= 4);
  console.log(city, local.length, 'signs,', coffee.length, 'cafes,', stops.length, 'stops');
}

// A late A response must not overwrite B, even after moving back to A.
let release, calls = 0;
const place = { x: 0, z: 0 };
const search = createNear({ pos: place, fetchJson: () => [], streamer: { korea: {
  searchShops(x, z) {
    if (x || z) return [];
    if (++calls === 1) return new Promise(done => { release = done; });
    if (calls === 2) return null;
    return [[10, 15, 0, 2, '약국']];
  }
} } });
const pending = search.ensure('pharmacy');
assert.equal(search.ensure('약국'), pending);
await Promise.resolve();
place.x = -3000;
await search.ensure('약국');
place.x = 0;
await search.ensure('약국');
assert.equal(search.rows.length, 0);
await search.ensure('약국');
release([[0, 0, 0, 1, 'old']]);
await pending;
assert.deepEqual(search.rows.map(r => r[0]), ['약국']);
assert.equal(search.platformQuery('bus stop 09239'), '09239');
assert.equal(search.platformQuery('윗반송역 정류장'), '윗반송역');
assert.equal(search.platformQuery('train station'), null);
console.log('[PASS] regional sign and platform search');
