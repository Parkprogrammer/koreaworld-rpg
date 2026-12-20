// 날마다 달라지는 일과 (public/npc/work-day.js dayPlan): 쉬는 날 산행은 그날의 일부만 간다.
//   전에는 쉬는 날 산행이 있는 시민이 쉬는 날마다 산에 갔다 (docs/research/frontiers/findings/2026-12-21-day-to-day-variation.md).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { dayPlan, HIKE_DAY } from '../public/npc/work-day.js';
const R = JSON.parse(fs.readFileSync(new URL('../public/data/npc/routines.json', import.meta.url), 'utf8'));
const hikers = Object.entries(R.plansRest).filter(([, p]) => p.some(r => r[2] === 'hike'));
assert.ok(hikers.length >= 10, `rest day hikers ${hikers.length}`);
const days = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2027, 0, 1 + i)).toISOString().slice(0, 10));

let go = 0, all = 0;
for (const [uuid, plan] of hikers) {
  const before = JSON.stringify(plan); let mine = 0;
  for (const d of days) {
    const p = dayPlan(plan, { uuid }, d);
    assert.deepEqual(p, dayPlan(plan, { uuid }, d), 'same day, same plan');
    all++;
    if (p === plan) { go++; mine++; continue; }
    // 산에 가지 않는 날: 산행 행이 없고, 하루가 빈틈없이 이어지며, 그 시간은 집이다
    assert.ok(!p.some(r => r[2] === 'hike' || /^hike/.test(r[3])), `${uuid} ${d}: no hike row left`);
    assert.equal(p[0][0], 0); assert.equal(p.at(-1)[1], 24);
    for (let i = 1; i < p.length; i++) assert.equal(p[i][0], p[i - 1][1], `${uuid} ${d}: rows are contiguous`);
    const h = plan.find(r => r[2] === 'hike'), at = p.find(r => r[0] <= h[0] && r[1] > h[0]);
    assert.ok(at[2] === 'home_rest' && at[3] === 'home' && at[6] !== 'sleep', `${uuid} ${d}: home and awake at the hike hour`);
    // 다른 집 밖 행은 그대로다
    assert.deepEqual(p.filter(r => r[3] !== 'home'), plan.filter(r => r[2] !== 'hike' && r[3] !== 'home'));
  }
  assert.equal(JSON.stringify(plan), before, 'the baked plan is not changed');
  assert.ok(mine < days.length, `${uuid} does not hike on every rest day`);
}
const share = go / all;
assert.ok(share > .1 && share < .35, `hike day share ${share.toFixed(3)} (HIKE_DAY ${HIKE_DAY})`);
// 산행이 없는 일과, 날짜가 없는 호출(요일을 고정한 점검)은 같은 배열을 돌려준다
const [u0, p0] = Object.entries(R.plansRest).find(([, p]) => !p.some(r => r[2] === 'hike'));
assert.equal(dayPlan(p0, { uuid: u0 }, days[0]), p0);
assert.equal(dayPlan(hikers[0][1], { uuid: hikers[0][0] }, null), hikers[0][1]);
assert.equal(dayPlan(null, {}, days[0]), null);
// 실행 쪽은 쉬는 날 일과를 고를 때 이 단계를 거친다
assert.match(fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8'), /if \(on && c\.plan === c\.planR\) c\.plan = dayPlan\(c\.plan, c, dk\)/);
console.log(`[PASS] day plan: ${hikers.length} rest day hikers, hike on ${(share * 100).toFixed(1)}% of rest days over ${days.length} days`);
