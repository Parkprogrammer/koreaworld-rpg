// 13차 비평 W1: 식사, 장보기, 수다 목표가 집이나 랜드마크라 끝낼 수 없었다. public/npc/life-goal.js 가
//   그 일과 자리 둘레의 맞는 종류 가게(E로 들어가 사면 일과가 끝나는 곳)를 고르는지 본다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { kindOf, pickShop, SHOP_KINDS } from '../public/npc/life-goal.js';
import { meetsPlan } from '../public/npc/npc-ui.js';

const ci = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const re = ci.shop.map(([k, r]) => [k, r && new RegExp(r, 'i')]), K = (name, cat) => kindOf(re, ci.notFood, name, cat);
assert.equal(K('GS25 역삼점', 2), 'conv');
assert.equal(K('스타벅스 강남점', 0), 'cafe');
assert.equal(K('할매밥상', 0), 'food');
assert.equal(K('어느 사무소', 3), 'info');
const list = [
  { name: '집 앞 사무소', k: 'info', x: 1, z: 0, sign: 1 },
  { name: 'GS25', k: 'conv', x: 30, z: 0, sign: 1 },
  { name: '동네마트', k: 'mart', x: 200, z: 0 },
  { name: '할매순대국', k: 'food', x: 90, z: 0 },
  { name: '백반집', k: 'food', x: 70, z: 0, sign: 1 },
  { name: '카페', k: 'cafe', x: 500, z: 0, sign: 1 },
];
assert.equal(pickShop(list, 'lunch_local', 0, 0, 400).name, '백반집', 'meal: signed restaurant first');
assert.equal(pickShop(list, 'errand_shop', 0, 0, 400).name, '동네마트', 'errand: mart before convenience store');
assert.equal(pickShop(list, 'errand_shop', 0, 0, 400, s => s.k !== 'mart').name, 'GS25', 'errand: closed mart, then convenience store');
assert.equal(pickShop(list, 'cafe_break', 0, 0, 400), null, 'cafe out of range');
assert.equal(pickShop(list, 'cafe_break', 0, 0, 1000).name, '카페');
// 고른 가게 종류의 구매는 그 일과를 끝낸다 (npc-ui.js meetsPlan, city-interact.js 영수증)
const item = { lunch_local: ['food', '김치찌개'], cafe_break: ['cafe', '아메리카노'], errand_shop: ['mart', '라면'] };
for (const [act, [k, it]] of Object.entries(item)) {
  assert.ok(SHOP_KINDS[act][0].includes(k) && meetsPlan(act, k, [it]), act);
}
for (const k of SHOP_KINDS.errand_shop.flat()) assert.ok(meetsPlan('errand_shop', k, ['x']), 'errand kind ' + k);
// 14차 비평: 이름만 마트, 카페인 곳은 그 일과 목표가 아니다 (신용전기.마트, 프린트카페)
const mis = [{ name: '신용전기.마트', k: 'mart', x: 5, z: 0, sign: 1 }, { name: '프린트카페서울과기대점', k: 'cafe', x: 5, z: 0, sign: 1 }, { name: '우리슈퍼', k: 'mart', x: 60, z: 0, sign: 1 }, { name: '이디야', k: 'cafe', x: 80, z: 0, sign: 1 }];
assert.equal(pickShop(mis, 'errand_shop', 0, 0, 400).name, '우리슈퍼');
assert.equal(pickShop(mis, 'cafe_break', 0, 0, 400).name, '이디야');
// 간판 가게는 서는 자리(x, z) 없이 간판 자리(sx, sz)로 거리를 잰다
assert.equal(pickShop([{ name: 'A', k: 'cafe', sx: 300, sz: 0, sign: 1 }, { name: 'B', k: 'cafe', sx: 20, sz: 0, sign: 1 }], 'cafe_break', 0, 0, 400).name, 'B');
console.log('[PASS] life-goal: meal, cafe and errand goals pick an open shop of the right kind near the slot place (signed shops first, never home)');
