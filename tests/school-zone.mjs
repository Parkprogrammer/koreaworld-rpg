// School zone fences, signs and markings (public/props-ext/school-zone.js)
//  1. inZone follows the road shader's rectangle (long axis ux, uz, half sizes hx, hz)
//  2. a straight street past a school: fence posts 0.3 m behind the kerb on the school side only, a 4 m gap either side of a
//     painted crossing, none where the pavement is narrower than 1.2 m
//  3. entries: one inbound point where a street crosses the zone edge, pointing into the zone
// Run: node tests/school-zone.mjs
import assert from 'node:assert/strict';
import { inZone, samples, fenceRuns, entries } from '../public/props-ext/school-zone.js';

const Z = [0, 0, 1, 0, 50, 30];
assert.ok(inZone(Z, 49, 29) && !inZone(Z, 51, 0) && !inZone(Z, 0, 31) && !inZone(Z, 40, 0, 18));
const R = [0, 0, Math.SQRT1_2, Math.SQRT1_2, 50, 10];
assert.ok(inZone(R, 30, 30) && !inZone(R, 30, -30));
assert.equal(samples([[0, 0], [10, 0], [10, 10]]).length, 10);

// street along z = 40 (6 m wide, kerbs at z 37 and 43), pavements 3 m on both sides; the school ground is z < 30
const kind = (x, z) => Math.abs(z - 40) < 3 ? 1 : Math.abs(z - 40) < 6 ? 2 : 0;
const way = { c: 4, w: 6, pts: [[-60, 40], [60, 40]] };
const front = (x, z) => z < 39;
const xw = (x, z) => Math.abs(x - 10) < 2 && Math.abs(z - 40) < 3;
const south = fenceRuns(way, -1, kind, xw, front), north = fenceRuns(way, 1, kind, xw, front);
assert.equal(north.length, 0, 'no fence on the far side');
assert.equal(south.length, 2, 'the crossing splits the fence in two');
for (const run of south) for (const [x, z] of run) {
  assert.ok(Math.abs(z - 36.7) < .01, 'kerb + 0.3 m ' + z);
  assert.ok(Math.abs(x - 10) > 5, 'clear of the crossing ' + x);
}
const narrow = (x, z) => Math.abs(z - 40) < 3 ? 1 : Math.abs(z - 40) < 4 ? 2 : 0;
assert.equal(fenceRuns(way, -1, narrow, () => false, front).length, 0, 'pavement under 1.2 m');

const E = entries({ pts: [[-100, 5], [100, 5]] }, Z);
assert.equal(E.length, 2);
for (const [x, z, ux] of E) assert.ok(Math.abs(Math.abs(x) - 50) < .01 && Math.abs(z - 5) < 1e-9 && Math.sign(ux) === -Math.sign(x), 'inbound at the edge');
console.log('PASS school-zone');
