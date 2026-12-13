// 자동 생활 의지(public/npc/will.js) 시험: 돈(월급날까지 하루 몫), 하루 다양성, 다음 의무까지 남은 시간
import assert from 'node:assert/strict';
const { createWill } = await import('../public/npc/will.js');
// 가게 정기 휴무(lib/shop-hours.js WEEKLY, 일, 월, 화)는 실제 요일 따라 바뀌므로 이 검사는 수요일로 고정
globalThis.__game = { weekday: 3 };
const ci = { re: [['food', /식당/, '🍚'], ['cafe', /카페/, '☕'], ['conv', /편의점/, '🏪']], menu: { cafe: [['커피', 4500, 'boost']], conv: [['삼각김밥', 1500, 'eat']] }, meal: { food: ['백반', 9000] }, open: {} };
const signs = [[100, 0, 0, '먼 식당', 1], [20, 0, 0, '가까운 식당', 1], [30, 0, 0, '편의점', 1], [25, 5, 0, '카페', 1], [60, 10, 0, '다른 식당', 1]];
const g = { streamer: { root: { children: [{ children: [{ userData: { signInfo: signs } }] }] } }, heightAt: () => 0 };
const n = { plan: [[12, 13, 'lunch_local', 'home'], [13, 18, 'work_focus', 'work']] };
const ctx = h => ({ b: [12, 13, 'lunch_local', 'home'], h, n, tx: 0, tz: 0, done: false });
const st = won => ({ need: { hun: 30, ene: 80, fun: 70, soc: 80, hyg: 80 }, won, home: null, p: { x: 0, z: 0, y: 0 } });
async function day(won) {
  let conv = 0, varied = 0;
  for (let i = 0; i < 200; i++) {
    const W = await createWill({ g, n: { uuid: 'p' + i }, ci, b5: [0, 0, 0, 0, 0] }), pk = [];
    for (const h of [12.1, 12.2, 12.3]) { const sh = W.choose(ctx(h), st(won))?.do?.shop; pk.push(sh?.name); if (sh) W.seen((sh.x | 0) + ',' + (sh.z | 0), h, sh.k); }
    if (pk[0] === '편의점') conv++; if (new Set(pk).size === 3) varied++;
  }
  return { conv: conv / 200, varied: varied / 200 };
}
const poor = await day(40000), rich = await day(400000);
assert.ok(poor.conv > .7, `thin wallet eats at the convenience store (${poor.conv})`);
assert.ok(rich.conv < .3, `with money, lunch is at a restaurant (${rich.conv})`);
assert.ok(rich.varied > .8, `three picks in a row differ (${rich.varied})`);
const W = await createWill({ g, n: { uuid: 'x' }, ci });
assert.equal(W.choose(ctx(12.97), st(400000))?.do?.shop, undefined, 'no shop trip 2 minutes before work');
// The chunk's shop list arrives between picking lunch and the next 8-second decision.
// On the accelerated clock this used to cross a score threshold and turn p4
// around despite having time and money to finish the original lunch.
{
  const signs = [[20, 0, 0, '한식당', 1]];
  const g = { streamer: {
    root: { children: [{ children: [{ userData: { signInfo: signs } }] }] },
    shopsAt: async (x, z) => x === 0 && z === 0 ? [[5, 0, 0, 1, '서울식당']] : [],
  } };
  const w = await createWill({ g, n: { uuid: 'p4' }, ci, secondsPerHour: 90 });
  const state = { ...st(40000), need: { hun: 12 } };
  const first = w.choose(ctx(12), state);
  assert.equal(first.do.shop.name, '한식당');
  w.cur = first;
  const next = ctx(12 + 8 / 90);
  state.p.x = 11.2;
  await Promise.resolve();
  assert.equal(w.choose(next, state).do.shop.name, '한식당', 'a late sign behind does not reverse an ongoing lunch walk');
  signs.push([3, 0, 0, '편의점', 1]);
  assert.ok(w.same(w.choose(next, state), first), 'new cheaper shop does not restart a feasible walk');
  assert.equal(w.choose(next, { ...state, won: 2000 }).do.shop.k, 'conv', 'replan when the original lunch becomes unaffordable');
  assert.equal(w.choose(ctx(12.7), state).do.shop.k, 'conv', 'replan if only a quick snack fits before work');
  w.failed(first);
  assert.notEqual(w.choose(next, state).do.shop.key, first.do.shop.key, 'failed paths release the destination');
}
console.log('will ok', JSON.stringify({ poor, rich }));
// 청소년보호법: 만 19세 미만 시민은 밤 22시 넘어 PC방, 노래방에 가지 않는다 (city-interact.json minor와 같은 규칙)
{
  const ci2 = { ...ci, re: [['pc', /PC방/, '🎮'], ['kara', /노래/, '🎤']], menu: { pc: [['1시간 이용', 1500, 'game']], kara: [['1곡', 500, 'song']] }, minor: { nightKinds: ['pc', 'kara'], night: [22, 9] } };
  const sg = [[20, 0, 0, 'PC방', 1], [25, 0, 0, '노래연습장', 1]], g2 = { streamer: { root: { children: [{ children: [{ userData: { signInfo: sg } }] }] } }, heightAt: () => 0 };
  const night = [[21, 24, 'home_rest', 'home']], cx = h => ({ b: night[0], h, n: { plan: night }, tx: 0, tz: 0, done: false });
  const fun = () => ({ need: { hun: 80, ene: 80, fun: 5, soc: 80, hyg: 80 }, won: 400000, home: null, p: { x: 0, z: 0, y: 0 } });
  let teen = 0, adult = 0;
  for (let i = 0; i < 40; i++) {
    const T = await createWill({ g: g2, n: { uuid: 't' + i, age: 16 }, ci: ci2 }), A = await createWill({ g: g2, n: { uuid: 'a' + i, age: 30 }, ci: ci2 });
    if (T.choose(cx(22.1), fun())?.do?.shop) teen++; if (A.choose(cx(22.1), fun())?.do?.shop) adult++;
  }
  assert.ok(adult > 0, `adults still go (${adult})`);
  assert.equal(teen, 0, 'no PC room or karaoke for a 16-year-old at 22:06');
  console.log('will youth night ok', { teen, adult });
}
