import assert from 'node:assert/strict';
import { createClosures, shareAlong } from '../public/fivedays/streets.js';

const edge = (pts, more) => ({
  kr: 1, c: 3, pts,
  mx: (pts[0] + pts[2]) / 2,
  mz: (pts[1] + pts[3]) / 2,
  cf: 0, ...more,
});
const edges = [
  edge([0, 0, 60, 0]),
  edge([30, -30, 30, 30]),
  edge([0, 0, 60, 0], { c: 2 }),
  edge([0, 0, 60, 0], { cf: 1 }),
];
const closures = createClosures(() => ({ edges }));
const market = { no: 4, x: 0, z: 0, closed: [[0, 0, 60, 0]], traders: [1], now: { hour: 10 } };

assert.equal(shareAlong([0, 1, 60, 1], market.closed), 1);
assert(shareAlong([-60, 1, 60, 1], market.closed) < .6);
closures.update(market);
assert.deepEqual(edges.map(e => e.cf), [1, 0, 0, 1]);
assert.deepEqual(closures.status, { active: true, market: 4, edges: 1, metres: 60 });

closures.update({ ...market, now: { hour: 19 } });
assert.deepEqual(edges.map(e => e.cf), [0, 0, 0, 1]);
assert.deepEqual(closures.status, { active: false, market: null, edges: 0, metres: 0 });

console.log('Five-day market road closure status passed');
