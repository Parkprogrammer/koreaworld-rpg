import assert from 'node:assert/strict';
import fs from 'node:fs';
import { create } from '../public/npc/npc-sim.js';
import { daySchedule, ACT, ROLE } from '../public/npc/citizen-sim.js';
import { dailyNeeds, planOutings } from '../public/npc/daily-life.js';
import { createWill } from '../public/npc/will.js';

const raw = fs.readFileSync('public/data/citizens/capacity.bin');
const S = create(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length), {
  count: 2500, econ: false, toLL: (x, z) => [37.5665 - z / 110950, 126.978 + x / 88200],
});
const P = S.P, seg = new Float32Array(70), seen = new Set();
let shortTrips = 0, nightOut = 0;
for (let i = 0; i < P.N; i++) {
  const { npc } = S.person(i, 0, 12, false, []);
  const plan = npc.plan, size = daySchedule(P, i, S.day, false, seg);
  assert.equal(plan[0][0], 0);
  assert.equal(plan.at(-1)[1], 24);
  for (const [a, b, act, anchor] of plan) {
    assert.ok(b > a && npc.anchors[anchor]);
    seen.add(act);
  }
  for (let j = 0; j < size; j++) {
    const [a, b, code, from, to] = seg.subarray(j * 5, j * 5 + 5);
    const r = plan.find(row => a >= row[0] && a < row[1]);
    assert.ok(r[1] >= b);
    if (code === ACT.TRANSIT) {
      assert.equal(r[2], 'commute_transit');
      if (b - a < .25) shortTrips++;
      const dest = npc.anchors[r[3]];
      assert.deepEqual([dest.lat, dest.lon], S.chunkLL(to));
      if (P.role[i] === ROLE.NIGHT && to === P.work[i]) assert.equal(from, P.home[i]);
    }
    if (P.role[i] === ROLE.NIGHT && code === ACT.OUT) {
      nightOut++;
      assert.ok(a >= 15 && b < 20);
    }
  }
}
assert.ok(shortTrips && nightOut);
for (const key of ['cafe_break', 'lunch_local', 'social_chat', 'park_leisure', 'exercise_run', 'errand_shop']) assert.ok(seen.has(key), key);

const n = { plan: [[0, 7, 'home_rest'], [7, 12, 'work_focus'], [12, 12.5, 'lunch_local'], [12.5, 14, 'social_chat']] };
assert.ok(dailyNeeds(n, 7).ene > dailyNeeds(n, 12).ene);
assert.ok(dailyNeeds(n, 12.5).hun > dailyNeeds(n, 12).hun);
assert.ok(dailyNeeds(n, 14).soc > dailyNeeds(n, 12.5).soc);
const night = { plan: [[0, 7, 'work_focus'], [7, 15, 'home_rest']] };
assert.ok(dailyNeeds(night, 7).ene < dailyNeeds(night, 15).ene);
const rows = [[0, 7, 'home_rest'], [7, 12, 'work_focus'], [12, 13, 'errand_shop']];
assert.equal(planOutings(rows, 1, 1, 25)[2][2], 'lunch_local');
const peer = { npc: { age: 35, uuid: 'peer' }, x: 10, z: 12 };
const will = await createWill({ n: { uuid: 'me' }, g: {}, active: () => [peer] });
const context = { b: [13, 14, 'social_chat'], h: 13.2, tx: 10, tz: 10 }, state = { won: 30000, p: { x: 0, z: 0 } };
assert.equal(will.choose(context, state).do.talk, peer);
will.talked('peer');
assert.ok(!will.choose(context, state).do.talk);
console.log('NPC daily life passed', { people: P.N, shortTrips, nightOut, activities: seen.size });

const ci = { re: [['food', /meal/]], open: { food: [10, 13] }, menu: {}, meal: { food: ['meal', 8000] } };
const g = { streamer: { root: { children: [{ children: [{ userData: { signInfo: [[20, 0, 0, 'meal', 1]] } }] }] } } };
const diner = await createWill({ g, n: { uuid: 'diner' }, ci });
const lunch = h => diner.choose({ b: [12, 13, 'lunch_local'], h, tx: 0, tz: 0 }, state);
assert.equal(lunch(12).do.shop.name, 'meal');
assert.ok(!lunch(12.8).do.shop, 'avoids a restaurant closing before the meal ends');
// 24차 비평: 밤 넘기기 한 번에 주거비가 두 번. 자정 언저리에서 시계가 흔들려 날이 두 번 넘어가도 하루 마감은 한 번
// 25차 비평: 24차의 실제 시간 30초 막기는 T로 빨리 감은 둘째 밤의 주거비를 빠뜨렸다 (3밤에 2번). 이제 게임 시계로 센다
{
  const { syncDay: sd, dayTurn } = await import('../public/npc/daily-life.js');
  const l = { done: new Set() };
  let charged = 0;
  for (const h of [18, 22, 23.9, 0.1, 23.95, 0.2, 3, 7.4]) { const prev = l.done, today = sd(l, h); if (prev && today !== prev && dayTurn(l)) charged++; }
  assert.equal(charged, 1, 'one housing charge for one night');
  for (const h of [12, 23.9, 0.1]) { const prev = l.done, today = sd(l, h); if (prev && today !== prev && dayTurn(l)) charged++; }
  assert.equal(charged, 2, 'the next night charges again');
  console.log('day end once per night ok');
}
// 25차 비평: T를 1.5초, 2.5초, 5초 간격으로 눌러 밤 세 번. npc-ui.js lifeStep의 순서(syncDay, dayTurn, 일 칸이 바뀌면 payWork,
//   게임 날이 바뀌면 newWageDay, 일 칸이면 accrue)를 15분 걸음(skipBand)으로 그대로 따라 한다. 실제 시간 간격은 이제 셈에 들어가지 않는다
{
  const { syncDay: sd, dayTurn } = await import('../public/npc/daily-life.js');
  const { accrue, workPay, noteAdvance, paidIv, newWageDay, dayPaidH } = await import('../public/npc/life-pay.js');
  const mem = () => { const m = new Map(); return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
  const lawyer = { uuid: 'r25', age: 51, occupation: '변호사', district: '서울-종로구' };
  const plan = [[0, 7, 'home_rest'], [7, 8.25, 'commute_transit'], [8.25, 12, 'work_focus'], [12, 13, 'lunch_local'], [13, 18, 'work_focus'], [18, 19.5, 'commute_transit'], [19.5, 24, 'home_rest']];
  const slot = h => plan.find(r => h >= r[0] && h < r[1]);
  // 잠깐 멈춘 화면 프레임(실제 시간 gap 동안 1배속, 90초에 1시간)과 T 한 번(15분씩 다음 시간대 들머리까지)
  const bands = [5, 7, 10.5, 16, 17.75];
  for (const gap of [1.5, 2.5, 5]) {
    const ls = mem(), l = { done: new Set() }, days = [], rent = [];
    let h = 11.55, day = 0, wk = null, wd = null, wallet = 1e6, earned = 0, spent = 0;
    const pay = () => { if (!wk || !(wk.hrs >= .05)) return; const r = workPay(lawyer, wk.hrs, wk.iv, false, dayPaidH(ls)); noteAdvance(r.won, ls, wk.k, wk.iv); days[day] = (days[day] || 0) + r.won; wallet += r.won; earned += r.won; };
    const step = dh => {
      h = (h + dh) % 24;
      const prev = l.done, today = sd(l, h);
      if (prev && today !== prev && dayTurn(l)) { day++; rent.push(16400); wallet -= 16400; spent += 16400; }
      const b = slot(h), k = b[0] + b[2];
      if (wk && wk.k !== k) { pay(); wk = null; }
      if (wd !== today) { if (wd) newWageDay(ls); wd = today; }
      if (b[2] === 'work_focus') accrue(wk ||= { k, h: null, hrs: 0, iv: [], pd: paidIv(k, ls) }, h, b[1] - b[0]);
      else if (wk) wk.h = null;
    };
    while (rent.length < 3) {
      for (let t = 0; t < gap; t += 1 / 60) step(1 / 60 / 90); // 누르기 사이 화면이 흐르는 동안
      const i0 = bands.findIndex(x => x > h), to = i0 < 0 ? bands[0] + 24 : bands[i0]; // T: 다음 시간대 들머리까지
      for (let x = h; x < to; x += .25) step(.25);
    }
    assert.equal(rent.length, 3, `gap ${gap}s: rent once per night`);
    assert.equal(rent.reduce((a, b) => a + b, 0), 16400 * 3, `gap ${gap}s: three days of rent`);
    // 첫날은 11:33에 시작해 오전 근무가 없다. 둘째, 셋째 날의 임금이 서로 10 % 안
    const full = days.slice(1, 3);
    assert.ok(full.every(w => w > 0) && Math.abs(full[0] - full[1]) / Math.max(...full) <= .1, `gap ${gap}s: daily wages ${full}`);
    assert.equal(wallet - 1e6, earned - spent, `gap ${gap}s: wallet = earned - spent`);
    console.log('fast nights ok', { gap, rent: rent.length, wages: days });
  }
}
