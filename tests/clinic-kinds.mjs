// 한의원, 치과는 사람 병원(hosp) 간판 분류 안에서 메뉴와 시간이 따로 (city-interact.json byName.hosp kmed, dent)
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { hoursFor, subKind } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const src = readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
assert.equal(subKind('hosp', J, '경희한의원@1,2'), 'kmed'); assert.equal(subKind('hosp', J, '서울치과의원@1,2'), 'dent'); assert.equal(subKind('hosp', J, '연세내과의원@1,2'), 'hosp');
for (const k of ['kmed', 'dent']) assert.ok(!J.menu[k].some(([n]) => /검진|예방접종|예방주사/.test(n)), k);
assert.match(src, /const mk2 = subKind\(k, J, c\.name\), rows = k === 'bank' && !J\.menu\[mk2\] \? \[atm\(\)\] : buy\(J\.menu\[mk2\] \? mk2 : J\.menu\[k\] \? k : 'conv', c\.icon, c\.name \+ '@' \+ Math\.round\(c\.x\) \+ ',' \+ Math\.round\(c\.z\), k, c\.name\);/);
delete globalThis.__game;
const day = d => Date.UTC(2026, 11, d, 3);
assert.deepEqual(hoursFor('hosp', J, day(15), '서울치과의원@1,2'), [9, 19]);
assert.deepEqual(hoursFor('hosp', J, day(19), '경희한의원@1,2'), [9, 14]);
assert.equal(hoursFor('hosp', J, day(20), '경희한의원@1,2'), null);
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
for (const k of ['kmed', 'dent']) for (const [n] of J.menu[k]) assert.ok(en[n], n);
// 간판 이름이 '의원'으로 끝나지 않는 전문과(이비인후과, 피부과 등)도 병원, 이용원과 이발소는 미용실
const kindOf = name => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(name))?.[0];
for (const n of ['밝은이비인후과', '맑은피부과', '연세산부인과', '서울비뇨기과', '튼튼재활의학과']) assert.equal(kindOf(n), 'hosp', n);
for (const n of ['명동이용원', '종로이발소']) assert.equal(kindOf(n), 'hair', n);
console.log('clinic-kinds OK');
// 토요일, 공휴일 진찰료 가산: 어른 본인부담 약 1,500원 더 (dayPrice, 추정)
{
  const J2 = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
  assert.equal(J2.dayPrice['진료 받기 (본인부담금)'].sat, J2.menu.hosp[0][1] + 1500);
  assert.equal(J2.dayPrice['침 치료 (본인부담금)'].rest, J2.menu.kmed[0][1] + 1500);
  assert.ok(J2.agePrice['진료 받기 (본인부담금)'].elder < 2000, '어르신 정액은 그대로');
  console.log('clinic-kinds weekend OK');
}
