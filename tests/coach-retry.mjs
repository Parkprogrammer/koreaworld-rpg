import assert from 'node:assert/strict';
import { coachRetryActive } from '../public/traffic-ext/bus-boarding.js';

const firstStop = {};
const otherStop = {};
const bus = {};
const retry = { bus, stop: firstStop, until: 100 };

assert.equal(coachRetryActive(99, retry, firstStop), true,
  'the stalled vehicle is held out while the same stop is re-searched');
assert.equal(coachRetryActive(100, retry, firstStop), false,
  'the vehicle becomes eligible at the retry boundary');
assert.equal(coachRetryActive(99, retry, otherStop), false,
  'a different stop must not inherit the local retry block');
assert.equal(coachRetryActive(99, null, firstStop), false,
  'a fresh search has no stale retry state');
console.log('coach retry recovery ok');
