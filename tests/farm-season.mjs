// 농기계 농사철(public/traffic-ext/farm-vehicles.js farmWork, farmPick): 봄, 가을에 많고 한겨울 드묾, 비와 눈에는 쉼. 추정 비율.
// Run: node tests/farm-season.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { farmWork, farmPick, FARM_MONTH } from '../public/traffic-ext/farm-vehicles.js';

assert.equal(FARM_MONTH.length, 12);
assert.equal(farmWork(5, 'clear'), 1); assert.equal(farmWork(10, undefined), 1);
assert.ok(farmWork(1, 'clear') < 0.3 && farmWork(12, 'clear') < 0.5, 'winter');
assert.ok(farmWork(5) > farmWork(7) && farmWork(10) > farmWork(8), 'busy seasons');
assert.equal(farmWork(5, 'rain'), 0); assert.equal(farmWork(10, 'snow'), 0);
assert.equal(farmWork(13), farmWork(1));
// 경로 몫이 고르게 퍼져서 비율 f면 경로 약 f만큼
const ph = Array.from({ length: 97 }, (_, i) => i);
for (const f of [0.15, 0.5, 0.8]) { const k = ph.filter(p => farmPick(p) < f).length / 97; assert.ok(Math.abs(k - f) < 0.06, `${f}: ${k}`); }
const src = fs.readFileSync(new URL('../public/traffic-ext/farm-vehicles.js', import.meta.url), 'utf8');
assert.match(src, /fw = farmWork\(g\?\.month \?\? kstMonth\(\), g\?\.weather\?\.mode\)/);
assert.match(src, /if \(farmPick\(r\.ph\) >= fw\) continue;/);
console.log('[PASS] farm season: tractors by month and weather');
