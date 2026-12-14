// 지방 여객 열차 운행 시간(public/props-ext/trains.js passengerOpen): 5:00 ~ 0:50 여객(KTX, 무궁화), 그 밖에는 화물만. 추정 시각.
// Run: node tests/train-hours.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { passengerOpen } from '../public/props-ext/trains.js';
for (const h of [1, 2, 3, 4, 4.9]) assert.equal(passengerOpen(h), false, `${h}`);
for (const h of [5, 8, 12, 23.5, 0.5]) assert.equal(passengerOpen(h), true, `${h}`);
assert.equal(passengerOpen(0.9), false); assert.equal(passengerOpen(NaN), true); assert.equal(passengerOpen(undefined), true);
const src = fs.readFileSync(new URL('../public/props-ext/trains.js', import.meta.url), 'utf8');
assert.match(src, /if \(kind !== 'freight' && !passengerOpen\(h\)\) return null;/, 'night: freight only');
assert.match(src, /nextT = now \+ \(spawn\(\) !== false \? \(0\.5 \+ H\(nSp, 3\)\) \/ R/, 'a skipped passenger slot keeps the gap');
console.log('[PASS] train hours: passenger trains 05:00 to 00:50, freight at night');
