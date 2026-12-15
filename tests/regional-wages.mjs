// 시도별 임금(lib/kr-paycheck.js WAGE_SIDO, wageK; god/body.js payOf): 고용노동부 2026년 4월 시도별 임금, 근로시간 조사
//  (상용근로자 1인당 월 임금총액, 천 원). 연령대 평균 임금 x 시도 / 전국.
// Run: node tests/regional-wages.mjs
import assert from 'node:assert/strict';
import { WAGE_SIDO, wageK } from '../public/lib/kr-paycheck.js';
import { REGIONS } from '../public/lib/kr-life-economy.js';
import { payOf, monthOf } from '../public/god/body.js';

// 1. 모든 생활 경제 지역 id에 값이 있고, 발표 값 몇 개와 순서
for (const id of Object.keys(REGIONS)) assert.ok(WAGE_SIDO[id] > 3000, 'wage for ' + id);
assert.equal(WAGE_SIDO.national, 4294); assert.equal(WAGE_SIDO.seoul, 4852); assert.equal(WAGE_SIDO.jeju, 3408); assert.equal(WAGE_SIDO.ulsan, 4545);
const top = Object.entries(WAGE_SIDO).filter(([k]) => k !== 'national' && k !== 'gangnam').sort((a, b) => b[1] - a[1]).map(([k]) => k);
assert.deepEqual(top.slice(0, 3), ['seoul', 'ulsan', 'chungnam'], 'top three'); assert.equal(top.at(-1), 'jeju', 'lowest');
assert.equal(wageK('national'), 1); assert.equal(wageK('nowhere'), 1);
// 2. 같은 나이, 같은 일, 다른 시도
const w = d => payOf({ age: 42, occupation: '회사원', district: d });
assert.equal(w(''), 469, 'unknown place: national 40s average');
assert.equal(w('마포구'), Math.round(469 * 4852 / 4294));
assert.equal(w('제주특별자치도 제주시'), Math.round(469 * 3408 / 4294));
assert.ok(w('울산 남구') > w('부산 해운대구') && w('부산 해운대구') > w('대구 수성구'), 'Ulsan > Busan > Daegu');
// 3. 일하지 않는 사람, 정해 둔 임금은 그대로
assert.equal(payOf({ age: 70, occupation: '은퇴', district: '마포구' }), 120);
assert.equal(payOf({ age: 30, occupation: '회사원', district: '마포구', sim: { wageMan: 300 } }), 300);
// 4. 한 달 돈 흐름에 들어감
assert.ok(monthOf({ uuid: 'w1', age: 42, occupation: '회사원', district: '마포구', household_type: '1인 가구' }, Date.UTC(2026, 4, 10, 3)).gross > monthOf({ uuid: 'w1', age: 42, occupation: '회사원', district: '제주시', household_type: '1인 가구' }, Date.UTC(2026, 4, 10, 3)).gross, 'gross');
// 5. 배우자 벌이도 같은 시도 비
const { spouseOf } = await import('../public/god/body.js');
const sp = d => spouseOf({ uuid: 'w2', age: 42, occupation: '주부', district: d, household_type: '부부' }, [{ k: 'sp' }]);
assert.ok(sp('마포구').net > sp('제주시').net, 'spouse pay by region ' + sp('마포구').net + ' ' + sp('제주시').net);
console.log('[PASS] regional-wages');
