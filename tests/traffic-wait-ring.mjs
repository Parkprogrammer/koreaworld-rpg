// Cars that wait for each other in a ring must not stand for good: one of them goes, and only one (Yeongdeungpo rotary).
import assert from 'node:assert/strict';
import { waitRing } from '../src/traffic/index.js';

const car = (v = 0) => ({ active: true, motion: [0, v], _who: 0, _wr: null, blockT: 5, goT: -9, goQ: undefined });
const go = (a, o, now) => { const r = waitRing(a, o, now); if (r) { a.goQ = o; a.goT = now; } return r; }; // aheadLimit takes the turn when nothing else holds the car
const ring = n => { const c = Array.from({ length: n }, () => car()); c.forEach((a, i) => { a._wr = c[(i + 1) % n]; }); return c; };

for (const n of [2, 3, 4, 8]) {
  const c = ring(n);
  assert.deepEqual(c.map(a => go(a, a._wr, 100)), c.map((_, i) => i === 0), `ring of ${n}: exactly one goes`);
}
// The one that goes keeps its turn once it rolls, and the others still wait for it.
let c = ring(3); go(c[0], c[1], 100); c[0].motion[1] = 4; c[0].blockT = 0;
assert.equal(go(c[0], c[1], 100.5), true);
assert.equal(waitRing(c[1], c[2], 100.5), false);
// A car that something else holds takes no turn, so the next one in the ring can go.
{ const r = ring(3); assert.equal(waitRing(r[0], r[1], 100), true); assert.equal(go(r[1], r[2], 100), true); }
// It loses the turn when a second goes by without using it.
assert.equal(waitRing(c[0], c[1], 103), false);
// No ring: the queue ends at a red light, at a moving car or at nobody.
c = ring(4); c[2]._who = 3; assert.equal(waitRing(c[0], c[1], 100), false, 'red light');
c = ring(4); c[2].motion[1] = 2; assert.equal(waitRing(c[0], c[1], 100), false, 'moving car');
c = ring(4); c[2]._wr = null; assert.equal(waitRing(c[0], c[1], 100), false, 'nobody');
// A car kept out of its next road by the tail of another one (gw) is a link of the ring too.
c = ring(4); Object.assign(c[2], { _who: -1, _wr: null, gw: c[3] }); assert.equal(waitRing(c[0], c[1], 100), true, 'full exit');
// A ring further on that this car is not part of, and a wait that has only begun.
c = ring(3); const late = car(); late._wr = c[0]; assert.equal(waitRing(late, c[0], 100), false, 'not in the ring');
c = ring(3); c[0].blockT = 1; assert.equal(waitRing(c[0], c[1], 100), false, 'just stopped');
console.log('traffic-wait-ring ok');
