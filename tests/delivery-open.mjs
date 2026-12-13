// 휴대폰 배달 앱은 지금 문 연 가게만 보인다 (가게 분류와 영업시간은 city-interact.json, lib/shop-hours.js isOpenAt)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isOpenAt } from '../public/lib/shop-hours.js';
const J = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const kindOf = n => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(n))?.[0] || 'food';
globalThis.__game = { weekday: 3 };
const t = Date.UTC(2026, 11, 16, 3);
assert.equal(isOpenAt(kindOf('행복식당'), 3, J, t, '행복식당@1,2'), false, '새벽 3시 보통 식당은 닫힘');
assert.equal(isOpenAt(kindOf('24시 전주콩나물해장국'), 3, J, t, '24시 전주콩나물해장국@1,2'), true, '24시 가게는 열림');
assert.equal(isOpenAt(kindOf('OO치킨'), 1, J, t, 'OO치킨@1,2'), true, '치킨집 새벽 1시');
assert.equal(isOpenAt(kindOf('행복식당'), 12, J, t, '행복식당@1,2'), true);
const ph = fs.readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
assert.match(ph, /near\(S\.filter\(x => x\.c === 0 && openNow\(x\)\), 12, 1500\)/);
assert.match(ph, /SH\.isOpenAt\(k, gameHour\(\) \?\? 12, CIJ, Date\.now\(\)/);
console.log('delivery-open ok');
