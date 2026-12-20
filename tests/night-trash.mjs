// Night rubbish at shop fronts (public/props-ext/night-trash.js): bags go out in the evening and are gone by morning.
//  1. a pile is out only between its out hour (20:00 to 23:30) and its collection (00:30 to 05:30), never by day
//  2. food places put out more often than other trades; the pile contents are fixed per shop
// Run: node tests/night-trash.mjs
import assert from 'node:assert/strict';
import { pileTimes, isOut, nightOf, pileOf } from '../public/props-ext/night-trash.js';

let out = [0, 0, 0], n = 0;
for (let s = 0; s < 3000; s++) for (const cat of [0, 1, 2]) {
  const t = pileTimes(cat, s * 131, 20440);
  if (!t) continue;
  out[cat]++;
  assert.ok(t[0] >= 20 && t[0] <= 23.5 && t[1] >= .5 && t[1] <= 5.5, 'hours ' + t);
  for (const h of [6, 9, 12, 15, 18, 19.9]) assert.ok(!isOut(t, h), 'nothing out by day');
  assert.ok(isOut(t, 23.6) && isOut(t, .4), 'out late at night');
  n++;
}
assert.ok(out[0] > out[1] && out[1] > out[2] && out[2] > 0, 'food places most often: ' + out);
assert.equal(nightOf(100, 2), 99); assert.equal(nightOf(100, 22), 100);
assert.deepEqual(pileOf(0, 77), pileOf(0, 77));
console.log('[PASS] night rubbish hours and piles', { piles: n, byTrade: out });
