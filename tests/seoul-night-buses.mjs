// 서울 밤 버스(public/traffic-ext/regional.js seoulBusShare, src/traffic/index.js sBus): 1~4시에는 심야버스 몫 약 2%만, 낮에는 모두.
// Run: node tests/seoul-night-buses.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { seoulBusShare } from '../public/traffic-ext/regional.js';
for (const h of [6, 9, 12, 18, 22.9]) assert.equal(seoulBusShare(h), 1, `${h}`);
for (const h of [1, 2, 3, 3.9]) assert.ok(Math.abs(seoulBusShare(h) - 0.02) < 1e-9, `${h}`);
assert.ok(seoulBusShare(0.5) > 0.02 && seoulBusShare(0.5) < 0.35);
assert.ok(seoulBusShare(23.75) < 0.6 && seoulBusShare(23.75) > 0.35); assert.ok(Math.abs(seoulBusShare(24) - seoulBusShare(0)) < 1e-9, 'continuous at midnight');
assert.ok(seoulBusShare(4.5) > 0.2 && seoulBusShare(4.5) < 0.7); assert.equal(seoulBusShare(NaN), 1); assert.equal(seoulBusShare(undefined), 1);
// 슬롯 몫: 서울 버스 100대 중 3시에 2대 안팎
let n = 0; for (let s = 0; s < 100; s++) if (((s * 0.6180339887 + 0.29) % 1) < seoulBusShare(3)) n++; assert.ok(n >= 1 && n <= 4, `${n} of 100 at 03:00`);
const tr = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(tr, /const sBus = !krN && RX\?\.seoulBusShare \? RX\.seoulBusShare\(globalThis\.__game\?\.hour \?\? globalThis\.__game\?\.clockH\?\.\(\)\) : 1;/);
assert.match(tr, /ag\.off = ag\.c0 \|\| sBus < 1 && ag\.isBus && !krN && ag !== ridingAgent/);
console.log(`[PASS] Seoul night buses: ${n} of 100 at 03:00, all by day`);
