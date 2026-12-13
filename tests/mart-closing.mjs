// 대형마트 의무휴업 (lib/shop-hours.js martOff, MART_OFF): 둘째, 넷째 일요일, 기업형 슈퍼 포함, 동네 마트는 해당 없음, 영업 10~24시
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { hoursFor, martOff, subKind } from '../public/lib/shop-hours.js';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const src = readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
delete globalThis.__game;
// 1. 가게 분류: 이마트 성수점 -> mart, 이마트24 -> 편의점, 동네 마트 -> mart(시간 분류 mart)
const kindOf = name => J.shop.find(([, re]) => re && new RegExp(re, 'i').test(name))?.[0];
assert.equal(kindOf('이마트 성수점'), 'mart'); assert.equal(kindOf('이마트24 성수역점'), 'conv');
assert.equal(kindOf('홈플러스 익스프레스 상도점'), 'mart'); assert.equal(kindOf('행복마트'), 'mart');
assert.equal(subKind('mart', J, '이마트 성수점@1,2'), 'martBig');
assert.equal(subKind('mart', J, '행복마트@1,2'), 'mart');
// 2. 2026-12: 13일(둘째 일요일), 27일(넷째 일요일) 휴무, 6일(첫째)과 20일(셋째)은 영업
const day = d => Date.UTC(2026, 11, d, 3);
assert.equal(martOff('martBig', day(13)), true); assert.equal(martOff('martBig', day(27)), true);
assert.equal(martOff('martBig', day(6)), false); assert.equal(martOff('martBig', day(20)), false);
assert.equal(martOff('martBig', day(14)), false, '월요일');
assert.equal(martOff('mart', day(13)), false, '동네 마트');
assert.equal(hoursFor('mart', J, day(13), '이마트 성수점@1,2'), null);
assert.deepEqual(hoursFor('mart', J, day(20), '이마트 성수점@1,2'), [10, 24]);
assert.deepEqual(hoursFor('mart', J, day(13), '행복마트@1,2'), [9, 23]);
// 요일을 고정한 시험(__game.weekday)에서는 쉬지 않음
globalThis.__game = { weekday: 0 }; assert.equal(martOff('martBig', day(13)), false); delete globalThis.__game;
// 3. 명절 당일 휴무, 닫힌 이유 문구, 메뉴
assert.equal(J.openDay.lunar.martBig, null);
assert.ok(J.menu.mart.length >= 5 && J.menu.mart.every(([n, p]) => n && p > 0));
assert.match(src, /s === null && martOff\(subKind\(k, J, c\.name\)\) \? fmt\(T\.closedMart/);
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
assert.ok(en[J.t.closedMart]);
console.log('mart-closing OK');
