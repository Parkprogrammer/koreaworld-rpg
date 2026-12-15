// 혼자 사는 일 없는 25~64세(연금 전)는 생계급여 1인 가구 최대액(god/body.js LIVELIHOOD), 가족과 살면 가족 용돈 60만 원 그대로
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { payOf, onLivelihood, livelihoodAt, LIVELIHOOD } from '../public/god/body.js';
assert.equal(livelihoodAt(Date.parse('2026-12-31T14:00Z')), 820556, '2026-12-31 23시 한국'); assert.equal(livelihoodAt(Date.parse('2026-12-31T15:00Z')), 875533, '2027-01-01 0시 한국');
const one = { age: 40, occupation: '무직', family_type: '혼자 사는 가구' };
assert.ok(onLivelihood(one)); assert.ok(Math.abs(payOf(one) - livelihoodAt() / 1e4) < .06, String(payOf(one)));
assert.equal(payOf({ ...one, family_type: '부부' }), 60, '가족과 살면 용돈'); assert.equal(payOf({ ...one, age: 22 }), 40, '25세 아래');
assert.equal(payOf({ ...one, age: 70 }), 120, '65세 넘으면 연금'); assert.ok(!onLivelihood({ ...one, occupation: '학생' }) && !onLivelihood({ ...one, occupation: '회사원' }));
assert.ok(LIVELIHOOD.every(([ym, w]) => /^\d{4}-\d\d$/.test(ym) && w > 8e5 && w < 1e6));
const ph = fs.readFileSync('public/phone/phone.js', 'utf8'); assert.ok(ph.includes('BD.onLivelihood?.(me) ? T.livFrom'));
const en = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8')), PJ = JSON.parse(fs.readFileSync('public/data/phone.json', 'utf8')); assert.ok(en[(PJ.t || PJ).livFrom]);
console.log('livelihood OK');
