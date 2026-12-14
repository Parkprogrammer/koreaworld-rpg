// 건강보험료 연말정산(public/lib/kr-paycheck.js hiSettle, HI_SETTLE; 건보공단 2026-04-22 발표 비율, 금액은 월급 비 어림):
//  1) 4월: 62 % 남짓 추가 납부(열 달 나눔), 21 % 남짓 환급, 나머지 0; 평균 월급이면 추가분 한 달 21,900원, 환급 115,000원
//  2) 추가 납부는 4월부터 다음 해 1월까지 같은 값, 2~3월은 0, 환급은 4월만
//  3) 일하지 않으면(gross 0) 0; body.js monthOf가 hi를 내고 phone 월급 문자에 줄이 있음(소스)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { hiSettle, HI_SETTLE, YEAR_END } from '../public/lib/kr-paycheck.js';
const G = YEAR_END.avgGross; let ex = 0, rf = 0, zero = 0;
for (let i = 0; i < 4000; i++) { const v = hiSettle(G, 'p' + i, 2027, 4); if (v < 0) { ex++; assert.equal(v, -21900); } else if (v > 0) { rf++; assert.equal(v, 115000); } else zero++; }
assert.ok(Math.abs(ex / 4000 - .62) < .03 && Math.abs(rf / 4000 - .21) < .03, `shares ${ex} ${rf} ${zero}`);
{ let seed = 0; while (hiSettle(G, 's' + seed, 2027, 4) >= 0) seed++; const s = 's' + seed;
  for (const m of [5, 8, 12]) assert.equal(hiSettle(G, s, 2027, m), -21900, 'installment month ' + m);
  assert.equal(hiSettle(G, s, 2028, 1), -21900, 'tenth installment in January'); assert.equal(hiSettle(G, s, 2028, 2), 0); assert.equal(hiSettle(G, s, 2027, 3), 0); }
{ let seed = 0; while (!(hiSettle(G, 'r' + seed, 2027, 4) > 0)) seed++; assert.equal(hiSettle(G, 'r' + seed, 2027, 5), 0, 'refund once in April'); }
assert.equal(hiSettle(0, 'x', 2027, 4), 0); assert.equal(HI_SETTLE.split, 10);
const body = fs.readFileSync('public/god/body.js', 'utf8'), ph = fs.readFileSync('public/phone/phone.js', 'utf8');
assert.match(body, /const hi = job && month \? hiSettle\(/); assert.match(body, /\+ hiSettle\(gross, n\.uuid \|\| n\.name \|\| '', kd\(t\)\.y, kd\(t\)\.m \+ 1\)/);
assert.match(ph, /\['hi', 'payHi'\]/); assert.match(ph, /k === 'hi' \? 'payHiOut'/);
console.log('[PASS] health insurance settlement: April refunds and ten installments');
