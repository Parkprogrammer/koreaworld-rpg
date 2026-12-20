// 지방 시민 1인 가구 (public/npc/regional-citizen.js ALONE_SIDO, regionAlone): 2025 등록센서스 표 51 시도별 1인 가구 비율의 서울 대비만큼 혼자 사는 사람을 남긴다
import assert from 'node:assert/strict';
import { ALONE_SIDO, regionAlone } from '../public/npc/regional-citizen.js';
const N = 4000, share = (sido, age = 40) => { let k = 0; for (let i = 0; i < N; i++) if (/^혼자/.test(regionAlone('혼자 거주', sido, age, (i + .5) / N))) k++; return k / N; };
assert.equal(share('서울'), 1, '서울은 그대로');
assert.equal(share('없는 곳'), 1, '모르는 시도는 그대로');
for (const sd of Object.keys(ALONE_SIDO)) assert.ok(Math.abs(share(sd) - ALONE_SIDO[sd] / ALONE_SIDO.서울) < .002, sd);
assert.ok(share('경기') < share('강원') && share('강원') < 1, '경기는 강원보다 혼자 사는 사람이 적다');
assert.equal(regionAlone('혼자 거주', '경기', 28, .99), '부모와 동거');
assert.equal(regionAlone('혼자 거주 (배우자 별거)', '울산', 50, .99), '배우자와 거주');
assert.equal(regionAlone('배우자와 거주', '경기', 50, .99), '배우자와 거주', '혼자가 아니면 그대로');
console.log('[PASS] region-alone');
