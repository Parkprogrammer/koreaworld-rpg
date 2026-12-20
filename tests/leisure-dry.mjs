// A stand-in leisure spot and a possessed body's start never stand on water.
// node tests/leisure-dry.mjs
import assert from 'node:assert/strict';
import { nearLeisure } from '../public/npc/npc-ui.js';
import { sidewalkNear } from '../public/npc/life-spawn.js';

const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 };
// A river band 900 m wide between z 3500 and 4400 (north bank to south bank).
const wetZ = z => z > 3500 && z < 4400;
globalThis.__game = { manifest: { origin: O }, coverAt: (x, z) => (wetZ(z) ? 3 : 0) };
const ll = (x, z) => ({ lat: O.lat - z / O.kz, lon: O.lon + x / O.kx });
const zOf = p => (O.lat - p.lat) * O.kz;

// Home on the south bank, the usual chat place 3.5 km north across the river: the 1.8 km stand-in lands mid-river on the line.
const home = { ...ll(0, 5600), label: '반포동 집' }, far = { ...ll(0, 2100), label: '이웃' };
const n = { age: 40, anchors: { home } };
const c = nearLeisure(n, 'social_chat', far, null, null);
assert.ok(!wetZ(zOf(c)), 'stand-in is dry: z ' + zOf(c).toFixed(0));
assert.ok(zOf(c) >= 4400 && zOf(c) < 5600, 'stays on the home side of the river');
delete globalThis.__game;
assert.ok(wetZ(zOf(nearLeisure(n, 'social_chat', far, null, null))), 'without a game the old line point is kept');

// Loose ground fallback skips water; pavement (kind 2) is still taken first.
const col = { kindAt: (u, v) => (v < 3500 ? 2 : 0), push: () => false, inTrafficLane: () => false };
const wet = (u, v) => wetZ(v);
assert.equal(sidewalkNear(col, 0, 3700, 80, null, wet), null, 'nothing dry within 80 m mid-river');
const s = sidewalkNear(col, 0, 3700, 300, null, wet);
assert.ok(s && !wetZ(s.z), 'dry spot found further out');
const g = sidewalkNear({ ...col, kindAt: () => 0 }, 0, 4380, 80, null, wet);
assert.ok(g && !wetZ(g.z), 'loose ground is on the bank, not the river');
console.log('leisure-dry ok');
