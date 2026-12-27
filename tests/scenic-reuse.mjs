import assert from 'node:assert/strict';
import { CITY_DATA } from '../public/journey/city-data.js';
import { createCityCore } from '../public/journey/city-core.js';
import { scenicSpots, closestScene, SCENE_R } from '../public/journey/scenic-core.js';

const project = (lat, lon) => [(lon - 126.978) * 88237.38, (37.5665 - lat) * 110950];
const core = createCityCore(CITY_DATA, project);
const raw = scenicSpots(CITY_DATA.cities, project);
const options = { skipCities: ['부산', '대구'], avoid: [raw[0], raw.at(-1)] };
const expected = scenicSpots(CITY_DATA.cities, project, options);
const scenes = scenicSpots(core.cities, () => assert.fail('projected twice'), options);
const byID = new Map(core.cities.flatMap(c => c.spots.map(s => [s.id, s])));
assert.equal(scenes.length, expected.length);
for (const [i, scene] of scenes.entries()) {
  assert.equal(scene, byID.get(scene.id), 'reuse the city stamp object');
  const { r, ...fields } = scene;
  assert.deepEqual(fields, expected[i]);
  const { x, z } = scene;
  assert.equal(closestScene(scenes, x, z), scene);
  const candidates = scenes.filter(s => s.id !== scene.id);
  const nearest = candidates.sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
  assert.equal(closestScene(scenes, x, z, Infinity, s => s.id === scene.id), nearest);
}
const pair = [{ x: 10, z: 0 }, { x: -10, z: 0 }];
assert.equal(closestScene(pair, 0, 0), pair[0]);
assert.equal(closestScene(pair, 0, 0, Infinity, () => true), null);
assert.equal(closestScene(pair, 10, SCENE_R), null);
assert.equal(closestScene(pair, 10, SCENE_R - 0.001), pair[0]);
console.log('[PASS]', scenes.length, 'shared photo sites, nearest uncollected, radius and ties');
