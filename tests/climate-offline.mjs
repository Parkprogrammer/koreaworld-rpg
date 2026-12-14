// 실황 없을 때 평년 날씨(public/app-ext/weather.js RAIN_DAYS, rainBlock, climateMode; public/app-ext/weather.js climTick):
//  1) 한 해 비 오는 날 수가 표(108.8일)에 가깝고 7월이 1월보다 훨씬 많음
//  2) 덩어리는 4~11시간, 시작 3~18시; 덩어리 안이면 rain, 평년 기온 1도 아래면 snow, 밖이면 clear; 자정 넘는 덩어리 이어짐
//  3) weather.js: liveTick 끝에 climTick, 실황이 있으면 손 뗌, 맑음이거나 지난 평년 모드일 때만 바꿈(소스)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RAIN_DAYS, rainBlock, climateMode, climGround } from '../public/app-ext/weather.js';
const D = 864e5, t0 = Date.parse('2027-01-01T12:00:00+09:00');
let n = 0, jan = 0, jul = 0; const yrs = 6;
for (let d = 0; d < 365 * yrs; d++) { const t = t0 + d * D, b = rainBlock(t), m = new Date(t + 9 * 36e5).getUTCMonth(); if (b) { n++; if (m === 0) jan++; if (m === 6) jul++; assert.ok(b[0] >= 3 && b[0] <= 18 && b[1] - b[0] >= 4 && b[1] - b[0] <= 11, String(b)); } }
const want = RAIN_DAYS.reduce((a, b) => a + b, 0);
assert.ok(Math.abs(n / yrs - want) < 12, `rain days a year ${n / yrs} vs ${want}`); assert.ok(jul > jan * 1.8, `july ${jul} january ${jan}`);
{ let d = 0, b; while (!(b = rainBlock(t0 + d * D))) d++; const day = Date.parse(new Date(t0 + d * D + 9 * 36e5).toISOString().slice(0, 10) + 'T00:00:00+09:00');
  assert.equal(climateMode(day + (b[0] + .5) * 36e5, 10), 'rain'); assert.equal(climateMode(day + (b[0] + .5) * 36e5, -3), 'snow');
  if (b[0] >= 1 && !rainBlock(day - D)) assert.equal(climateMode(day + (b[0] - .5) * 36e5, 10), 'clear');
  if (b[1] > 24) assert.equal(climateMode(day + D + (b[1] - 24 - .5) * 36e5, 10), 'rain', 'block runs past midnight'); }
// 4) climGround: 추운 날 눈 덩어리 뒤엔 눈이 쌓여 있고(0.5 cm/시), 따뜻하면 녹음; 비 덩어리 뒤 dryH는 그친 뒤 시간
{ let d = 0, b; while (!(b = rainBlock(t0 + d * D)) || b[1] > 22) d++; const day = Date.parse(new Date(t0 + d * D + 9 * 36e5).toISOString().slice(0, 10) + 'T00:00:00+09:00');
  const after = day + (b[1] + 1.2) * 36e5, L = b[1] - b[0];
  const cold = climGround(after, () => -5); assert.ok(Math.abs(cold.cm - .5 * L) < .51 + .5 * 24 * 3, 'snow piles up ' + cold.cm); assert.ok(cold.cm >= .5 * L - .01, 'at least this block ' + cold.cm + ' ' + L);
  const warm = climGround(after + 36e5 * 2, () => 8); assert.notEqual(climGround(after + 36e5 * 2, () => -9, 'north').cm, warm.cm, 'cache keyed by place'); assert.ok(warm.cm < cold.cm, 'melts when warm'); assert.ok(warm.dryH >= 2 && warm.dryH <= 4, 'dry hours ' + warm.dryH); }
const src = fs.readFileSync('public/app-ext/weather.js', 'utf8');
assert.match(src, /climOn = climM !== null && mode === climM && !liveData\.live;/); assert.match(src, /cg = climOn \? climGround\(Date\.now\(\), ms => normalTempC\(ms, null, cLa\), cLa\)/);
assert.match(src, /finally\(\(\) => \{ liveBusy = false; climTick\(p\); \}\)/); assert.match(src, /if \(liveData\.live\) \{ climM = null; return; \}/); assert.match(src, /climM === null \? mode === 'clear' : mode === climM/);
// 5) 평년 날씨가 맡을 때 서리(맑은 영하 아침)와 빙판(영하에 젖거나 눈 덮인 땅)도(소스)
assert.match(src, /\|\| climOn\) && mode === 'clear' && t <= 0 && gh >= 4\.5/); assert.match(src, /\|\| climOn && liveData\.tempC <= 0\) && \(wetCover > 0 \|\| snowCover > 0\)/);
console.log('[PASS] offline climate weather: rain days by month, rain or snow in a daily block');
