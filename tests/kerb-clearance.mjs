import assert from 'node:assert/strict';
import { gap } from '../public/traffic-ext/bypass.js';
import { tuckPath } from '../public/traffic-ext/kerb.js';

// A patrol car is already abreast of an engine in a two-way alley.
// It can pass parallel to the engine and then steer into the free bay.
const len = 4.635, wid = 1.89;
const truck = [45.4, 1.07, 1, 0, 8.6, 2.45];
const road = {
  s: 44.16, lo: -1.21, len, wid, from: 5, to: 101,
  inner: () => -1.355, kerb: () => 1.355, at: s => [s, 0, 1, 0],
  dots: [], cars: [truck], cost: s => Math.abs(s - 60),
};
const clearance = p => gap(p.x, p.z, p.tx, p.tz, len, wid, ...truck);
const path = tuckPath(road);
assert.ok(path, 'clear the engine before moving over');
assert.ok(path.every(p => clearance(p) >= .11 - 1e-6));
assert.ok(clearance(path.at(-1)) >= .25);
assert.equal(path.at(-1).z, road.kerb());

// Less than ten centimetres of clearance, or no free parallel exit.
assert.equal(tuckPath({ ...road, lo: -1.17 }), null);
assert.equal(tuckPath({
  ...road, cars: [truck, [36, -1.21, 1, 0, 4.7, 1.89], [52, -1.21, 1, 0, 4.7, 1.89]],
}), null);
console.log('[PASS] parallel kerb clearance');
