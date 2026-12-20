// 지방 시민 출퇴근길 (public/npc/commute-time.js): 서울에서 구운 일과의 출퇴근 행(30분~1시간)을 2025 인구주택총조사 표본 표 28
//   시도별 평균 통근 시간 / 서울 값으로 줄인다. regional-citizen regionalize와 national-citizens list가 쓴다 (모형 추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { COMMUTE_MIN, commuteK, shortCommute, COMMUTE_FLOOR } from '../public/npc/commute-time.js';
import { WALK_SHARE } from '../public/npc/regional-crowd.js';
import { regionalize } from '../public/npc/regional-citizen.js';
assert.deepEqual(Object.keys(COMMUTE_MIN).sort(), Object.keys(WALK_SHARE).sort(), '17개 시도');
assert.equal(commuteK('서울'), 1); assert.equal(commuteK('없는 곳'), 1);
assert.ok(commuteK('전남') < .55 && commuteK('경기') > .9 && commuteK('경기') < 1);
const P = [[0, 7.25, 'home_rest', 'home', 1, 1, 'sleep'], [7.25, 7.75, 'home_rest', 'home', 1, 1, 'home_rest'], [7.75, 8.5, 'commute_transit', 'shelter', 1.3, 0, 'commute'],
  [8.5, 12, 'work_focus', 'work', 1.2, 1, 'work'], [12, 13, 'lunch_local', 'work', 1.05, 0, 'work_lunch'], [13, 17.5, 'work_focus', 'work', 1.2, 1, 'work'],
  [17.5, 18.5, 'commute_transit', 'shelter', 1.3, 0, 'commute'], [18.5, 24, 'home_rest', 'home', 1, 1, 'home_rest']];
const snap = JSON.stringify(P);
assert.equal(shortCommute(P, 1), P); assert.equal(shortCommute(P, 1.2), P);
const q = shortCommute(P, commuteK('전남'));
assert.equal(JSON.stringify(P), snap, '원래 일과는 안 바뀜');
const len = r => r[1] - r[0], com = p => p.filter(r => r[2] === 'commute_transit');
console.log('[info] 전남 출퇴근', com(q).map(r => (len(r) * 60).toFixed(0) + '분').join(', '));
assert.ok(Math.abs(len(com(q)[0]) - .75 * commuteK('전남')) < 1 / 60 && Math.abs(len(com(q)[1]) - commuteK('전남')) < 1 / 60);
assert.equal(q[3][0], 8.5, '출근 시각은 그대로'); assert.equal(q[6][0], 17.5, '퇴근 시각은 그대로');
assert.ok(q[1][1] > 7.75 && q[1][1] === q[2][0], '집에서 더 있다가 나섬');
assert.ok(q[7][0] < 18.5 && q[7][0] === q[6][1], '집에 일찍 닿음');
for (let i = 1; i < q.length; i++) assert.equal(q[i][0], q[i - 1][1], '빈틈 없음');
assert.ok(com(shortCommute(P, .01)).every(r => len(r) >= COMMUTE_FLOOR - 1e-9), '바닥 12분');
// regionalize: 전남 시민은 줄고, 서울 이름 그대로인 plan 참조도 같이
const base = { uuid: 'x1', age: 40, sex: '남자', occupation: '사무직', planW: P, planR: P.slice(0, 1).concat([[7.25, 24, 'home_rest', 'home', 1, 1, 'home_rest']]) }; base.plan = base.planW;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const T = { npk: [] };
const jn = regionalize(base, { sido: '전남', sigungu: '나주시', lat: 35.0, lon: 126.7 }, [], T, hash, []);
if (jn.occupation === base.occupation) { assert.ok(len(com(jn.planW)[0]) < .5, '전남 출근길 짧아짐'); }
assert.equal(jn.plan, jn.planW, 'plan은 새 planW를 가리킴');
const se = regionalize(base, { sido: '서울', sigungu: '종로구', lat: 37.57, lon: 126.98 }, [], T, hash, []);
assert.equal(se.planW, P, '서울은 그대로');
const src = fs.readFileSync('public/npc/national-citizens.js', 'utf8');
assert.match(src, /shortCommute\(varyDay\(/); assert.match(src, /planR = shortCommute\(/);
console.log('[PASS] commute-time');
