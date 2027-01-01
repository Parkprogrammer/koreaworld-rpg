// Exercise the same paths shown in the quick start. A fix may cross two layers.
import assert from 'node:assert/strict';
import { check, suggest } from '../scripts/game-skills.mjs';

assert.deepEqual(suggest(['src/walking.js']), ['koop-playtest', 'koop-collision']);
assert.deepEqual(suggest(['public/interact/loose.js', 'public/interact/loose.js']), ['koop-playtest', 'koop-collision']);
assert.deepEqual(suggest(['.\\src\\streamer.js']), ['koop-collision', 'koop-webgl-performance']);
assert.deepEqual(suggest(['public/models/roof.glb']), ['korea-game-media']);
assert.deepEqual(suggest(['data/ngii/README.md']), ['real-world-reconstruction']);
assert.deepEqual(suggest(['src/districts.js']), ['add-city-rpg']);
assert.deepEqual(suggest(['docs/unrelated.md']), []);
assert.deepEqual(check(), []);
console.log('Game skill routes, links and commands OK');
