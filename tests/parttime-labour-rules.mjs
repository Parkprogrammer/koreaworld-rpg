// 12차 비평: 알바가 실제 노동 규칙을 따른다 (public/economy/job-rules.js, economy.js 연결)
//   15세 미만 금지, 18세 미만 밤 10시~아침 6시 금지, 19세 미만 청소년 고용금지업소 금지,
//   4시간에 쉬는 시간 30분(무급, 시계는 4.5시간), 고용보험료 0.9% (65세 이상 제외)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const R = await import('../public/economy/job-rules.js');

assert.equal(R.barred(12, '동네분식', 14, 4), 'child');
assert.equal(R.barred(14, '동네분식', 14, 4), 'child');
assert.equal(R.barred(15, '동네분식', 14, 4), '');
assert.equal(R.barred(17, '동네분식', 17, 4), '', '17:00 to 21:30 ends before 22:00');
assert.equal(R.barred(17, '동네분식', 18, 4), 'night', '18:00 to 22:30 runs past 22:00');
assert.equal(R.barred(17, '새벽빵집', 5, 4), 'night');
assert.equal(R.barred(18, '동네분식', 20, 4), '', '18 year olds may work at night');
for (const n of ['별빛 코인노래방', '스타PC방', '한잔포차', '을지로 호프', '강남모텔', '달빛 이자카야', '재즈 바']) { assert.equal(R.barred(18, n, 14, 4), 'venue', n); assert.equal(R.barred(19, n, 14, 4), '', n); }
for (const n of ['김밥천국', '바른치킨', '바다횟집', '바나나우유카페', '올리브영']) assert.equal(R.barred(16, n, 14, 4), '', n);
assert.equal(R.barred(undefined, '한잔포차', 23, 4), '', 'the god body has no age: treated as an adult');
assert.equal(R.breakMin(4), 30); assert.equal(R.breakMin(3), 0); assert.equal(R.breakMin(8), 60); assert.equal(R.span(4), 4.5);
assert.equal(R.insurance(41280, 30), 370, '0.9% of 4 hours at the 2026 minimum wage, won below 10 dropped');
assert.equal(R.insurance(41280, 70), 0);

const eco = fs.readFileSync('public/economy/economy.js', 'utf8');
assert.match(eco, /const bar = jobBar\(o, me\);\s*if \(bar\) return toast/);
assert.match(eco, /jobBar\(job, me\)/, 'checked again at the shop door');
assert.match(eco, /pay = gross - ins; G\.quests\?\.addWon\?\.\(pay\)/);
assert.match(eco, /JR\.span\(job\.hours\) \* 60 - done/);
assert.match(eco, /p\[Math\.floor\(clk\(\) \+ JR\.span\(o\.hours\) - \.01\) % 24\] >= \.1/, 'the shop must stay open through the break too');
console.log('[PASS] part time labour rules: no work under 15, no night work under 18, no banned venues under 19, 30 min break on 4 hours (4.5 h on the clock), employment insurance 370 won on 41,280 won');
