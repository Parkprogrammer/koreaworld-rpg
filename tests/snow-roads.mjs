// 눈 오는 날 통행량(public/traffic-ext/regional.js snowRoads): 고속도로 TCS 강설일 비교(백승걸 외 2010) 평일 -5.8%, 주말 -11.3%.
// 교통 밀도(src/traffic/index.js dn)와 휴게소 방문(rest-stops.js restShare)에 곱한다.
// Run: node tests/snow-roads.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { snowRoads, SNOW_ROADS } from '../public/traffic-ext/regional.js';
import { restShare, restDayMul } from '../public/traffic-ext/rest-stops.js';

assert.equal(snowRoads(3, 'clear'), 1); assert.equal(snowRoads(3, 'rain'), 1);
assert.equal(snowRoads(3, 'snow'), SNOW_ROADS.wd); assert.equal(snowRoads(6, 'snow'), SNOW_ROADS.we); assert.equal(snowRoads(0, 'snow'), SNOW_ROADS.we);
assert.ok(Math.abs(SNOW_ROADS.wd - (1 - 0.058)) < 1e-9 && Math.abs(SNOW_ROADS.we - (1 - 0.113)) < 1e-9);
// 기본값: __game.weekday, __game.weather.mode
globalThis.__game = { weekday: 2, weather: { mode: 'snow' } }; assert.equal(snowRoads(), SNOW_ROADS.wd);
const sn = restShare(12); globalThis.__game.weather.mode = 'clear'; const cl = restShare(12);
assert.ok(Math.abs(sn / cl - SNOW_ROADS.wd) < 1e-9, `rest stops ${sn} vs ${cl}`); assert.equal(restDayMul(), 1);
const tr = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(tr, /if \(RX\?\.snowRoads\) dn \*= RX\.snowRoads\(\);/, 'traffic density');
console.log('[PASS] snow days: fewer cars and rest stop visits');
