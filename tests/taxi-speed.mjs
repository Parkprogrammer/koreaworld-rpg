// 택시 타는 시간의 도로 속도 (city-interact taxiKmh, J.taxiSpeed: 서울시 2024 차량 통행속도)
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { dayType } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const src = readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
const S = J.taxiSpeed;
assert.equal(S.wd, 22.0); assert.equal(S.rest, 24.1);
assert.deepEqual(S.peak, [[7, 9, 22.8], [18, 20, 19.9]]);
// 계산식을 그대로 꺼내 돌림
const line = src.match(/const taxiKmh = h => \{.*\};/)?.[0];
assert.ok(line, 'taxiKmh');
const make = new Function('J', 'dayType', line + '; return taxiKmh;');
const at = wd => { globalThis.__game = { weekday: wd }; return make(J, dayType); };
assert.equal(at(3)(19), 19.9, '평일 퇴근');
assert.equal(at(3)(8), 22.8, '평일 출근');
assert.equal(at(3)(14), 22.0, '평일 낮');
assert.equal(at(0)(19), 24.1, '일요일');
assert.equal(at(6)(8), 24.1, '토요일');
// 걸리는 시간에 쓰임: 10 km 평일 퇴근 34분, 일요일 29분
assert.match(src, /const t = Math\.round\(4 \+ m \/ 1e3 \/ taxiKmh\(h\) \* 60\);/);
const t = (k, m = 1e4) => Math.round(4 + m / 1e3 / k * 60);
assert.equal(t(19.9), 34); assert.equal(t(24.1), 29);
console.log('taxi-speed OK');
// 휴대폰 택시 앱도 같은 속도표로 걸린 분만큼 깃든 시민 시계를 앞당긴다
{
  const ph = (await import('node:fs')).readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
  assert.match(ph, /const S = CIJ\?\.taxiSpeed, h = gameHour\(\) \?\? 12, kmh = !S \? 22 : SH && SH\.dayType\(\) !== 'wd' \? S\.rest : S\.peak\.find/);
  assert.match(ph, /if \(min\) \(typeof G\.npc === 'function' \? G\.npc\(\) : G\.npc\)\?\.advClock\?\.\(min\)/);
  console.log('taxi-speed phone ok');
}
