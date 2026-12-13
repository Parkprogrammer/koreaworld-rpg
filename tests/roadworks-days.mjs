// 도로 공사(roadworks worksDay): 일요일, 공휴일은 쉬고(토요일은 함), 비나 눈이 오면 새로 차로를 막지 않는다
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const R = await import('../public/traffic-ext/roadworks.js');
assert.equal(R.worksDay(false, 'clear'), true);
assert.equal(R.worksDay(true, 'clear'), false, '쉬는 날');
assert.equal(R.worksDay(false, 'rain'), false, '비');
assert.equal(R.worksDay(false, 'snow'), false, '눈');
assert.equal(R.worksDay(false, 'haze'), true);
for (const [wd, want] of [[3, true], [6, true], [0, false]]) { globalThis.__game = { weekday: wd, weather: { mode: 'clear' } }; await new Promise(r => setTimeout(r, 0)); assert.equal(R.worksDay(), want, `weekday ${wd}`); }
globalThis.__game = { weekday: 3, weather: { mode: 'rain' } }; assert.equal(R.worksDay(), false);
const F = await import('../public/traffic-ext/freight.js');
assert.equal(F.wetWx('rain'), true); assert.equal(F.wetWx('snow'), true); assert.equal(F.wetWx('wind'), false);
// 눈이 그쳐도 실황으로 쌓여 있으면(snowCover 0.3) 공사 쉼
assert.equal(F.wetWx('clear', .3), true); assert.equal(F.wetWx('clear', .1), false);
globalThis.__game = { weather: { mode: 'clear', snowCover: .8 } }; assert.equal(F.wetWx(), true); delete globalThis.__game;
assert.match(readFileSync(new URL('../public/traffic-ext/freight.js', import.meta.url), 'utf8'), /z === 'site' \? h >= 7 && h < 19 && !restDay\(\) && !wetWx\(\) && !heatStop\(h\) && nearSite/);
// 폭염: 35도 이상 14~17시 옥외 작업 중지
assert.equal(F.heatStop(15, 36), true); assert.equal(F.heatStop(13.5, 36), false); assert.equal(F.heatStop(15, 33), false); assert.equal(F.heatStop(17, 37.9), false); assert.equal(F.heatStop(17, 38), true, "38 이상 폭염중대경보는 종일");
globalThis.__game = { weather: { liveData: { tempC: 35.2 } } }; assert.equal(F.heatStop(14), true);
assert.match(readFileSync(new URL('../public/traffic-ext/roadworks.js', import.meta.url), 'utf8'), /const on = workHours\(h\) && worksDay\(\) && !heatStop\(h\);/);
console.log('roadworks-days OK');
