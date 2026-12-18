// 12차 비평 C2: 모든 일과가 +40 XP, +2,000원. public/npc/life-pay.js 의 종류별 보상(모형 추정)을 확인한다.
//   일은 직장에 머문 시간 x 시급(최저임금 10,320원 아래 없음), 수다와 여가는 0원, 카페와 식사는 가게 값(city-interact.json)만큼 냄,
//   일한 몫은 다음 월급날 실수령에서 먼저 받은 몫으로 빠진다(god/body.js settleWallet adv).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { hourly, workPay, slotReward, accrue, MIN_WAGE } from '../public/npc/life-pay.js';
import { settleWallet } from '../public/god/body.js';

const ci = JSON.parse(fs.readFileSync(new URL('../public/data/city-interact.json', import.meta.url), 'utf8'));
const cafe = ci.menu.cafe.find(m => m[0] === '아메리카노')[1], lunch = ci.meal.food[1], errand = ci.menu.mart.find(m => /라면/.test(m[0]))[1];
const server = { uuid: 'x1', age: 20, occupation: '음식 서비스 종사원', district: '서울-마포구' };
const office = { uuid: 'x2', age: 41, occupation: '총무 사무원', district: '서울-강남구' };
const lawyer = { uuid: 'x3', age: 45, occupation: '변호사', district: '서울-서초구' };

// 6시간 서비스 근무는 최저임금 x 6 이상
const shift = workPay(server, 6);
assert.ok(shift.won >= 6 * MIN_WAGE, `6 h shift ${shift.won}`);
assert.ok(hourly(server) >= MIN_WAGE && hourly(office) > hourly(server) && hourly(lawyer) > hourly(office), [hourly(server), hourly(office), hourly(lawyer)].join(' '));
// 일한 시간만: 출근 도착만으로는 0원, 시계가 크게 뛴 몫(택시, 지하철)은 넣지 않는다
assert.equal(slotReward('work_focus', { place: 'x' }).won, 0);
const wk = { h: null, hrs: 0 };
accrue(wk, 9, 8); accrue(wk, 10.5, 8); accrue(wk, 15, 8); accrue(wk, 15.5, 8);
assert.equal(wk.hrs, 2);
assert.equal(workPay(server, 0).won, 0);
// 종류마다 지갑 변화: 일 +, 수다 0, 카페, 점심, 장보기는 낸 값
const chat = slotReward('social_chat', { name: '이웃과 담소', place: 'x', manual: true });
assert.equal(chat.won, 0);
assert.ok(chat.xp > 0 && slotReward('park_leisure').won === 0);
for (const [act, price] of [['cafe_break', cafe], ['lunch_local', lunch], ['errand_shop', errand]]) {
  const r = slotReward(act, { name: act, place: 'x', price });
  assert.equal(r.won, 0);
  assert.ok(price > 0 && r.a.includes(price.toLocaleString()), act);
}
const net = [shift.won, chat.won, -cafe, -lunch, -errand];
assert.ok(new Set(net).size >= 4, net.join(' '));
// 월급날: 먼저 받은 임금만큼 실수령이 줄고, 남은 몫은 다음 달로
const t = Date.UTC(2026, 11, 26, 3), a = settleWallet(office, 0, 72, t), b = settleWallet(office, 0, 72, t, shift.won);
assert.ok(a.pay === 1 && a.inc - b.inc >= shift.won - 100 && b.adv === 0, `${a.inc} ${b.inc} ${b.adv}`);
console.log(`[PASS] life-pay: 6 h service shift ${shift.won.toLocaleString()} won (${hourly(server).toLocaleString()}/h), office ${hourly(office).toLocaleString()}/h, chat 0, cafe -${cafe}, lunch -${lunch}, errand -${errand}, payday advance deducted`);
