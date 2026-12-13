// 휴대폰 날씨 앱 미세먼지 등급 (public/lib/air-grade.js aqGrade, 환경부 예보 기준)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { aqGrade, AQ_CUT } from '../public/lib/air-grade.js';

assert.equal(aqGrade(10, 20), 0); assert.equal(aqGrade(15, 30), 0, 'edges are still good');
assert.equal(aqGrade(16, 20), 1); assert.equal(aqGrade(10, 31), 1);
assert.equal(aqGrade(36, 40), 2, 'PM2.5 36 bad'); assert.equal(aqGrade(20, 81), 2, 'PM10 81 bad');
assert.equal(aqGrade(76, 40), 3); assert.equal(aqGrade(30, 151), 3, 'yellow dust day: PM10 very bad');
assert.equal(aqGrade(null, null), 0); assert.equal(aqGrade(40, null), 2);
// 나쁨 경계가 weather.js DUST_BAD(뿌연 하늘)와 같다
const wx = fs.readFileSync(new URL('../public/app-ext/weather.js', import.meta.url), 'utf8');
const m = wx.match(/DUST_BAD = \{ pm25: (\d+), pm10: (\d+) \}/);
assert.equal(+m[1], AQ_CUT.pm25[1] + 1); assert.equal(+m[2], AQ_CUT.pm10[1] + 1);
// 배선과 문구
const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), J = JSON.parse(fs.readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
assert.match(ph, /import\(\/\* @vite-ignore \*\/ U\('lib\/air-grade\.js'\)\)\.then\(m => \{ aqGrade = m\.aqGrade; /);
assert.match(ph, /aqGrade \? esc\(J\.aqG\[aqGrade\(L\.pm25, L\.pm10\)\]\) \+ ': ' : ''/);
assert.deepEqual(J.aqG, ['좋음', '보통', '나쁨', '매우 나쁨']); for (const k of J.aqG) assert.ok(en[k], k);
// 날씨 앱 일출, 일몰 (lib/sun-times.js, 플레이어 자리)
assert.match(ph, /import\(\/\* @vite-ignore \*\/ U\('lib\/sun-times\.js'\)\)\.then\(m => \{ sunT = m\.sunTimes; \}/);
assert.match(ph, /sunT\(O\.lat - P\.z \/ O\.kz, O\.lon \+ P\.x \/ O\.kx\)/);
assert.equal(J.t.sunRS, '일출 {r}, 일몰 {s}'); assert.ok(en[J.t.sunRS]);
// 자외선 지수 단계 (기상청 생활기상지수: 낮음 0~2, 보통 3~5, 높음 6~7, 매우 높음 8~10, 위험 11 이상)
{ const { uvGrade, UV_CUT } = await import('../public/lib/air-grade.js');
  assert.deepEqual(UV_CUT, [2, 5, 7, 10]);
  assert.deepEqual([0, 2.4, 2.6, 5, 6, 7.4, 8, 10.4, 11, 13].map(uvGrade), [0, 0, 1, 1, 2, 2, 3, 3, 4, 4]);
  assert.equal(uvGrade(NaN), -1);
  assert.equal(J.uvG.length, 5); assert.equal(J.uvC.length, 5);
  for (const k of [...J.uvG, J.t.uv]) assert.ok(en[k], 'en ' + k);
  assert.match(ph, /uv_index_max&forecast_days=7/);
  assert.match(ph, /uvGrade = m\.uvGrade/);
  assert.match(ph, /uvRow\(dl\.uv_index_max\?\.\[0\]\)/); }
// 황사면 날씨 앱에 한 줄 (weather.dustY, 추정 표시)
assert.match(ph, /\$\{w\.dustY \? note\(T\.yDust\) : ''\}/); assert.match(J.t.yDust, /황사/); assert.match(J.t.yDust, /추정/); assert.ok(en[J.t.yDust]);
// 실황 가시거리가 10 km 아래면 한 줄 (안개, 먼지, 비)
assert.match(ph, /w\.liveOn && L\.visM > 0 && L\.visM < 1e4 \? note\(f\('visKm'/); assert.ok(en[J.t.visKm]); assert.match(J.t.visKm, /\{v\} km/);
console.log('air-grade OK');
