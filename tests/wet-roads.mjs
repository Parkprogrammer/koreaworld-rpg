// 비, 눈 오는 날 차가 20/100 줄인 속도로 달린다 (도로교통법 시행규칙 제19조; traffic-ext/regional.js wetSpeed, src/traffic 배선)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { wetSpeed } from '../public/traffic-ext/regional.js';

assert.equal(wetSpeed('rain'), 0.8); assert.equal(wetSpeed('snow'), 0.8);
for (const m of ['clear', 'haze', 'wind', undefined]) assert.equal(wetSpeed(m), 1, String(m));
const src = fs.readFileSync('src/traffic/index.js', 'utf8');
assert.match(src, /wetK = RX\?\.wetSpeed \? RX\.wetSpeed\(W\?\.mode, W\?\.liveOn \? W\.liveData : null\) : 1;/);
// 50/100: 실황 가시거리 100 m 이내(안개, 폭우, 폭설) 또는 눈 20 mm 이상 쌓임. 실황 아닌 날씨(권능으로 바꾼 하늘)에는 안 씀
assert.equal(wetSpeed('haze', { visM: 80 }), 0.5); assert.equal(wetSpeed('rain', { visM: 60, snowDepthM: null }), 0.5);
assert.equal(wetSpeed('haze', { visM: 900 }), 1); assert.equal(wetSpeed('rain', { visM: 3000 }), 0.8);
assert.equal(wetSpeed('snow', { visM: 2000, snowDepthM: 0.03 }), 0.5); assert.equal(wetSpeed('snow', { visM: 2000, snowDepthM: 0.01 }), 0.8);
assert.equal(wetSpeed('clear', { visM: null, snowDepthM: 0.05 }), 1, 'old snow on a clear day: not the snowfall rule');
assert.equal(wetSpeed('snow', null), 0.8);
const wx = fs.readFileSync('public/app-ext/weather.js', 'utf8');
assert.match(wx, /current=[^&]*visibility,snow_depth&/); assert.match(wx, /get liveOn\(\) \{ return autoMode !== null && mode === autoMode; \}/);
assert.match(src, /if \(wetK < 1 && !ag\.pursuit && !ag\.sr && !ag\.emg && !ag\.police\) sp \*= wetK;/);
console.log('[PASS] wet and snowy roads: 20/100 slower, fog under 100 m and deep snow 50/100');
