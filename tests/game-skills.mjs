// Exercise the same paths shown in the quick start. A fix may cross two layers.
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { check, exampleFiles, suggest } from '../scripts/game-skills.mjs';

assert.deepEqual(suggest(['src/walking.js']), ['koop-playtest', 'koop-collision']);
assert.deepEqual(suggest([fileURLToPath(new URL('../src/walking.js', import.meta.url))]), ['koop-playtest', 'koop-collision']);
assert.deepEqual(suggest(['public/interact/loose.js', 'public/interact/loose.js']), ['koop-playtest', 'koop-collision']);
assert.deepEqual(suggest(['.\\src\\streamer.js']), ['koop-collision', 'koop-webgl-performance']);
// The benchmark appears in both skills. No special case for its name in the router.
assert.deepEqual(suggest(['scripts/bench-street-decks.mjs']), ['koop-collision', 'koop-webgl-performance']);
for (const test of ['visit-ikseon-pay.mjs', 'visit-namsangol.mjs'])
  assert.deepEqual(suggest(['tests/' + test]), ['koop-playtest']);
assert.deepEqual(suggest(['src/ui/exploration.css']), ['koop-playtest']);
for (const file of ['public/caves/walk.js', 'public/caves/trail.js', 'tests/caves-build.mjs'])
  assert.deepEqual(suggest([file]), ['koop-collision']);
assert.deepEqual(suggest(['tests/activity-phone.mjs']), ['koop-playtest', 'koop-collision']);
assert.deepEqual(suggest(['public/caves/room.js']), ['koop-playtest', 'koop-visit-state', 'koop-collision']);
assert.deepEqual(suggest(['tests/nearby-actions.mjs']), ['koop-playtest', 'koop-visit-state']);
assert.deepEqual(suggest(['public/lib/visitor.js']), ['koop-visit-state']);
assert.deepEqual(suggest(['public/visit/kit.js']), ['koop-playtest', 'koop-visit-state']);
// These files import the helper without being named in any skill.
assert.deepEqual(suggest(['tests/market-jungbu.mjs']), ['koop-visit-state']);
assert.deepEqual(suggest(['tests/neungdong-houses.mjs']), ['koop-visit-state']);
assert.deepEqual(suggest(['public/sights/nonexistent.js', 'tests/harbour-body-tickets.mjs']), []);
assert.deepEqual(suggest(['scripts/boot-smoke.mjs']), ['koop-webgl-performance']);
assert.deepEqual(suggest(['scripts/bench-stream-commits.mjs']), ['koop-webgl-performance']);
assert.deepEqual(exampleFiles('node tests/new-motion.mjs --quick'), ['tests/new-motion.mjs']);
assert.deepEqual(exampleFiles('node scripts/ci-tests.mjs only floor.mjs top.mjs'), ['tests/floor.mjs', 'tests/top.mjs']);
for (const text of ['public/../outside.js', 'src/*.js', 'node ../outside.mjs', 'node tests/../outside.mjs', 'node tests/*.mjs', 'node scripts/ci-tests.mjs only ok.mjs ../else.mjs', 'node https://example.org/test.mjs', 'npm run smoke'])
  assert.deepEqual(exampleFiles(text), []);
for (const path of ['scripts/lib/park-props/furniture.mjs', 'tests/promote-local-assets.mjs'])
  assert.deepEqual(suggest([path]), ['koop-collision']);
assert.deepEqual(suggest(['public/models/roof.glb']), ['korea-game-media']);
assert.deepEqual(suggest(['data/ngii/README.md']), ['real-world-reconstruction']);
assert.deepEqual(suggest(['src/landmarks/palace-grounds.js']), ['koop-collision', 'real-world-reconstruction']);
for (const file of ['src/arrival.js', 'tests/landmark-raised-collision.mjs', 'scripts/regional-landmarks/gangwon/r3-caves.json'])
  assert.deepEqual(suggest([file]), ['koop-collision']);
assert.deepEqual(suggest(['src/districts.js']), ['add-city-rpg']);
assert.deepEqual(suggest(['docs/unrelated.md']), []);
assert.deepEqual(check(), []);
console.log('Game skill routes, links and commands OK');
