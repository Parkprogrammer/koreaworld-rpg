// Running water, ice and rain of the valley falls: the sheet hangs on the lip that the model script draws, water follows the months, ice the frost.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { lcAt } from '../scripts/lib/korea-landcover.mjs';
import { xz } from '../public/visit/kit.js';
import { createFall } from '../public/waterfalls/visit.js';
import { FALLS, jiktangLip } from '../public/waterfalls/falls.js';
import { pillars } from '../public/waterfalls/ice.js';
import { WATERFALLS } from '../public/waterfalls/list.js';
import { baseFlow, flowOf, iceOf, rainOf, soak } from '../public/waterfalls/season.js';
import { createWater, sheets } from '../public/waterfalls/water.js';

const heroes = new Map(JSON.parse(readFileSync('public/data/world-static.json', 'utf8')).heroLandmarks.map(h => [h.id, h]));
const words = JSON.parse(readFileSync('public/i18n/en.json', 'utf8'));

assert.equal(WATERFALLS.length, Object.keys(FALLS).length);
for (const [id, lat, lon, wake] of WATERFALLS) {
  const fall = FALLS[id.slice(5)];
  const hero = heroes.get(fall.model);
  assert.deepEqual([lat, lon], [hero.lat, hero.lon], `${id} wakes where its model stands`);
  assert.deepEqual(fall.at, [lat, lon]);
  assert(wake >= 250 && wake <= 600);
  for (const text of [fall.name, ...fall.facts]) assert(words[text], `English for ${text}`);
  for (const part of fall.parts) {
    const [top, foot] = [part.at(0, 0), part.at(0, 1)];
    assert(Math.abs(top[1] - foot[1] - part.h) < .3, `${id}: falls ${part.h} m`);
    for (let t = 0; t < 1; t += .1) assert(part.at(0, t)[1] >= part.at(0, t + .1)[1], `${id}: water never climbs`);
    assert(Math.hypot(foot[0] - part.foot[0], foot[2] - part.foot[2]) < 2.2, `${id}: it lands in its foam`);
  }
}
// the lip drawn here is the one of the model: its white water lies between the lip and 5 m in front of it
assert(jiktangLip(-36) > 29 && jiktangLip(25) < 13 && Math.abs(jiktangLip(1.5) - 22.2) < 1.2);

// the year: most water in July, least in January; rain fills a valley in minutes and leaves it over hours
const days = Array.from({ length: 365 }, (_, d) => baseFlow(.7, d));
const month = d => new Date(Date.UTC(2027, 0, 1 + d)).getUTCMonth() + 1;
assert([7, 8].includes(month(days.indexOf(Math.max(...days)))));
assert([12, 1].includes(month(days.indexOf(Math.min(...days)))));
assert.equal(rainOf('clear'), 0);
let left = 0;
for (let i = 0; i < 1200; i++) left = soak(left, rainOf('storm'), .5);
assert(left > .85, 'ten minutes of a storm');
const wet = left;
for (let i = 0; i < 1200; i++) left = soak(left, 0, .5);
assert(left > wet * .85 && left < wet, 'still high ten minutes after it');

// the winter: solid in the Gangwon mountains in January, open water from April to November
for (const fall of Object.values(FALLS)) {
  for (const d of [105, 200, 300]) assert.equal(iceOf(fall, d), 0);
  const [autumn, deep] = [flowOf(fall, 280, 0, 0), flowOf(fall, 25, 0, iceOf(fall, 25))];
  assert(deep < autumn * .8);
}
assert(iceOf(FALLS.yongso, 25) > .7 && iceOf(FALLS.yongso, 25) > iceOf(FALLS.yongchu, 25), 'colder in the north');

// what the graphics card gets
for (const [id, fall] of Object.entries(FALLS)) {
  const s = sheets(fall.parts);
  const full = pillars(fall.parts, 1);
  const thin = pillars(fall.parts, .3);
  assert(s.I.length / 3 + full.i.length / 3 < 12000, `${id}: ${s.I.length / 3} + ${full.i.length / 3} triangles`);
  assert(full.i.length > thin.i.length, 'a hard winter has more ice');
  assert(s.P.every(Number.isFinite) && full.p.every(Number.isFinite));
  assert(Math.max(...s.I) < s.P.length / 3 && full.p.length / 3 < 65536);
  const water = createWater(THREE, fall);
  water.freeze(.8);
  assert.equal(water.meshes().length, 2);
  water.freeze(0);
  assert.equal(water.meshes().length, 1, 'the ice is gone in spring');
  water.dispose();
}
// A dry viewpoint for the river-wide falls. The ordinary prompt at the foam stays available.
{
  const fall = FALLS.jiktang, scene = new THREE.Scene(), [x, z] = xz(...fall.at);
  const G = () => ({ st: { pos: { x, z } } }), out = [];
  const it = createFall({ THREE, scene, xz, G, kst: () => new Date(0), L: text => text, onFoot: () => true }, fall);
  assert.equal(it.destination(), null);
  const model = new THREE.Group();
  model.name = 'lm-near-' + fall.model;
  model.position.set(x, 0, z);
  model.add(new THREE.Group());
  scene.add(model);
  it.step(1);
  const at = it.destination();
  assert.notEqual(lcAt(at.x, at.z), 13, 'viewpoint stands on dry land');
  it.near(x, z, out);
  assert.equal(out.length, 0, 'not at the river centre');
  it.near(at.x, at.z, out);
  assert.equal(out.length, 1);
  assert.equal(out[0].label, at.label);
  const [fx, , fz] = fall.parts[0].foot;
  it.near(x + fx, z + fz, out);
  assert.equal(out.length, 2);
  it.dispose();
  assert.equal(it.destination(), null);
}
console.log(`[OK] ${WATERFALLS.length} waterfalls run, swell and freeze`);
