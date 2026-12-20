// 지방 시민 1인 가구 (public/npc/regional-citizen.js ALONE_SIDO, regionAlone): 2025 등록센서스 표 51 시도별 1인 가구 비율의 서울 대비만큼 혼자 사는 사람을 남긴다
import assert from 'node:assert/strict';
import { ALONE_SIDO, regionAlone, OLD_ALONE_SIDO, oldAloneT, OLD_ALONE0, OLD_SP0 } from '../public/npc/regional-citizen.js';
const N = 4000, share = (sido, age = 40) => { let k = 0; for (let i = 0; i < N; i++) if (/^혼자/.test(regionAlone('혼자 거주', sido, age, (i + .5) / N))) k++; return k / N; };
assert.equal(share('서울'), 1, '서울은 그대로');
assert.equal(share('없는 곳'), 1, '모르는 시도는 그대로');
for (const sd of Object.keys(ALONE_SIDO)) assert.ok(Math.abs(share(sd) - ALONE_SIDO[sd] / ALONE_SIDO.서울) < .002, sd);
assert.ok(share('경기') < share('강원') && share('강원') < 1, '경기는 강원보다 혼자 사는 사람이 적다');
assert.equal(regionAlone('혼자 거주', '경기', 28, .99), '부모와 동거');
assert.equal(regionAlone('혼자 거주 (배우자 별거)', '울산', 50, .99), '배우자와 거주');
assert.equal(regionAlone('배우자와 거주', '경기', 50, .99), '배우자와 거주', '혼자가 아니면 그대로');
// 65세 이상: 표 56 고령자 1인가구 비율로 혼자 사는 몫 T. 서울 묶음(혼자 4, 배우자와 16, 나머지 21 / 41)을 옮기면 T에 맞음
assert.equal(Object.keys(OLD_ALONE_SIDO).length, 17);
assert.ok(oldAloneT('전남') > oldAloneT('부산') && oldAloneT('부산') > oldAloneT('서울') && oldAloneT('서울') > .18 && oldAloneT('전남') < .3, 'old alone order');
for (const sd of ['전남', '경기', '세종']) { let a = 0; const N = 4100; for (let i = 0; i < N; i++) { const u = ((i * 7919) % 997) / 997, k = i % 41; const ft = k < 4 ? '혼자 거주' : k < 20 ? '배우자와 거주' : '기타2세대'; if (/^혼자/.test(regionAlone(ft, sd, 70, u))) a++; }
  assert.ok(Math.abs(a / N - oldAloneT(sd)) < .02, sd + ' ' + a / N + ' ' + oldAloneT(sd)); }
assert.equal(regionAlone('기타2세대', '전남', 70, 0), '기타2세대'); assert.equal(regionAlone('혼자 거주', '서울', 70, .99), '혼자 거주');
console.log('[PASS] region-alone');
