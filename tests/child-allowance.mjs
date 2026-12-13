// 아동수당과 부모급여(public/lib/kr-paycheck.js CHILD_ALLOW, childAllow)와 몸의 한 달(body.js childAgeOf, monthOf ca, settleWallet) 검사
import assert from 'node:assert/strict';
import { CHILD_ALLOW, childAllow } from '../public/lib/kr-paycheck.js';
import { childAgeOf, familyOf, monthOf, settleWallet } from '../public/god/body.js';

// 나이 상한: 2025년 8세 미만, 2026년 9세 미만(1~3월 소급), 2027년 10세 미만(예정)
assert.equal(childAllow(7, 'seoul', '2025-06'), 100000);
assert.equal(childAllow(8, 'seoul', '2025-06'), 0);
assert.equal(childAllow(8, 'seoul', '2026-02'), 100000);
assert.equal(childAllow(9, 'seoul', '2026-12'), 0);
assert.equal(childAllow(9, 'seoul', '2027-01'), 100000);
// 비수도권 +5,000원, 수도권(서울, 경기, 인천)은 그대로
assert.equal(childAllow(3, 'busan', '2026-12'), 105000);
assert.equal(childAllow(3, 'gyeonggi', '2026-12'), 100000);
// 부모급여: 0세 100만, 1세 50만 원을 함께
assert.equal(childAllow(0, 'seoul', '2026-12'), 1100000);
assert.equal(childAllow(1, 'jeju', '2026-12'), 605000);
assert.equal(childAllow(-1, 'seoul', '2026-12'), 0);
assert.equal(CHILD_ALLOW.under.at(-1)[1], 13);

// 몸: 자녀가 있는 38세면 아이 나이를 어림(2~8세), 자녀 없으면 -1
const base = { uuid: 'ca-test', age: 38, sex: '여', family_type: '배우자,자녀와 거주', district: '부산 해운대구', job: '사무원', occupation: '사무원', housing_type: '아파트 전세' };
const fam = familyOf(base);
assert.ok(fam.some(f => f.k === 'ch'), JSON.stringify(fam));
const ca = childAgeOf(base, fam);
assert.ok(ca >= 2 && ca <= 8, 'age ' + ca);
assert.equal(childAgeOf({ ...base, family_type: '혼자 거주' }), -1);
const dec = Date.UTC(2026, 11, 10, 3), mo = monthOf(base, dec);
assert.equal(mo.ca, childAllow(ca, mo.regId, '2026-12'), JSON.stringify({ ca: mo.ca, reg: mo.regId }));
assert.ok(mo.ca > 0);
// 25일(월급날)을 지나는 통장에 아동수당이 더해짐
const a = settleWallet(base, 0, 24 * 3, Date.UTC(2026, 11, 26, 3)), b = settleWallet({ ...base, family_type: '배우자와 거주' }, 0, 24 * 3, Date.UTC(2026, 11, 26, 3));
assert.ok(a.inc - b.inc >= mo.ca - 1000, JSON.stringify({ a: a.inc, b: b.inc, ca: mo.ca }));
console.log('child-allowance OK', ca, mo.ca);
