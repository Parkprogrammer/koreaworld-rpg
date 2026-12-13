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
assert.match(readFileSync(new URL('../public/traffic-ext/roadworks.js', import.meta.url), 'utf8'), /const on = workHours\(h\) && worksDay\(\);/);
const F = await import('../public/traffic-ext/freight.js');
assert.equal(F.wetWx('rain'), true); assert.equal(F.wetWx('snow'), true); assert.equal(F.wetWx('wind'), false);
assert.match(readFileSync(new URL('../public/traffic-ext/freight.js', import.meta.url), 'utf8'), /z === 'site' \? h >= 7 && h < 19 && !restDay\(\) && !wetWx\(\) && nearSite/);
console.log('roadworks-days OK');
