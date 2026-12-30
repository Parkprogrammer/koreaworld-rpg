#!/usr/bin/env node
// End-to-end choices in the mind service. Time and the opportunity to meet
// are controlled. The service chooses partners; the test never creates ties.
import assert from 'node:assert/strict';
import { MindService } from '../research/seoulsim/society/mind-service.mjs';
import { runSocialRound } from '../research/seoulsim/society/social-loop.mjs';
import { relationship, saveBonds } from '../research/seoulsim/society/shared-ties.mjs';
import { readCircle, circleScore, meetNeighbors } from '../research/seoulsim/society/shared-circle.mjs';

// Use three volunteers with different but sufficiently social model traits.
const citizen = i => [0, 5, 2, 6][i];
const id = i => 'nsim:' + citizen(i) + ':0';
const at = d => d * 24 + 12;
const abc = [1, 2, 3], keys = abc.map(id);
const make = () => new MindService({ personaCorpusPath: null });
const visit = async (ms, day, people = abc, patches = {}, minutes = 0) => {
  const t = at(day) + minutes / 60;
  const profiles = Object.fromEntries(people.map(i => [id(i), {
    nsim: citizen(i), activity: 'out', age: 39, job: '회사원', region: '서울/영등포구',
    stopX: -341, stopZ: 282, stopStart: at(day) - 0.3, stopEnd: at(day) + 0.4, seenAt: t, ...patches[i],
  }]));
  await ms.tick(t, people.map(id), profiles);
};
const choose = (ms, d) => ms.socialTick(at(d), { maxPairs: 2, seed: 9, eps: 2 });
const init = async (legs = [[1, 2], [1, 3], [2, 3]]) => {
  const ms = make();
  for (const [d, pair] of legs.entries()) {
    await visit(ms, d, pair);
    assert.equal(choose(ms, d).pairs, 1);
  }
  return ms;
};

for (const bad of [null, {}, [id(1), id(2), 0], [id(2), id(2), 1],
  [id(2), id(3), NaN], [id(2), 'nsim:6:1', 1], [id(2), id(3), 2, 3]]) {
  assert.equal(readCircle(id(1), bad), undefined);
}
const strangers = make();
await visit(strangers, 0);
assert.equal(choose(strangers, 0).gatherings, undefined);
assert.ok(keys.every(k => !strangers.hot.get(k).circle));

// Two people have not yet spoken to each other. Only an acquaintance
// who is actually there can help, and the introduction itself grants nothing.
const open = await init([[1, 3], [2, 3]]);
await visit(open, 2);
const a = open.hot.get(id(1)), b = open.hot.get(id(2)), c = open.hot.get(id(3));
const bonus = () => circleScore(open.hot, a, b, at(2));
assert.ok(bonus() > 0);
assert.equal(relationship(a, b.id, at(2)), null);
c.visit.x += 8;
assert.equal(bonus(), 0);
c.visit.x -= 8;
c.observedAt -= 0.2;
assert.equal(bonus(), 0);
c.observedAt = at(2);
c.mood = -0.4;
assert.equal(bonus(), 0);

// An unavailable introducer cannot change anyone's ranking. Even a
// willing one cannot displace a close friend or speak for a reluctant guest.
for (const situation of ['far', 'rushed', 'friends', 'declined']) {
  const legs = [[1, 3], [2, 3]];
  if (situation === 'friends') legs.push([1, 3], [2, 3], [1, 3], [2, 3]);
  const ms = await init(legs), day = legs.length;
  const patches = {
    far: { 2: { stopX: -338 }, 3: { stopX: -342 } },
    rushed: { 3: { stopEnd: at(day) + 3 / 60 } },
    declined: { 2: { stopX: -338 }, 3: { stopX: -340, stopZ: 285 } },
  };
  await visit(ms, day, abc, patches[situation]);
  const [a, b, c] = keys.map(k => ms.hot.get(k));
  if (situation === 'declined') {
    a.psyche.traits.openness = a.psyche.traits.agreeableness = 1;
    b.psyche.traits.openness = b.psyche.traits.agreeableness = 0;
    b.psyche.lonely = false;
  }
  assert.equal(circleScore(ms.hot, a, b, at(day)) > 0, ['friends', 'declined'].includes(situation));
  const r = choose(ms, day);
  assert.equal(r.pairs, 1, situation);
  assert.equal(c.encounter.at, at(day), situation);
  assert.equal(relationship(a, b.id, at(day)), null, situation);
}

// Two strained conversations erase both support ties. After cooling off,
// neither participant is a stranger who could benefit from an introduction.
{
  const ms = make();
  for (const day of [0, 1]) {
    await visit(ms, day, [1, 2]);
    for (const i of [1, 2]) {
      const m = ms.hot.get(id(i));
      m.psyche.stress = true;
      m.psyche.na = 3.5;
      m.opinions.bike = m.opinions.local = i === 1 ? -0.6 : 0.6;
    }
    assert.equal(ms.socialTick(at(day), { eps: 0.45 }).pairs, 1);
  }
  for (const day of [2, 3]) {
    await visit(ms, day, [day - 1, 3]);
    assert.equal(choose(ms, day).pairs, 1);
  }
  await visit(ms, 4, abc, { 3: { stopX: -338, stopZ: 284 } });
  const [a, b, c] = keys.map(k => ms.hot.get(k));
  for (const m of [a, b, c]) {
    m.mood = 0;
    m.psyche.lonely = false;
    m.psyche.traits.openness = m.psyche.traits.agreeableness = 0.5;
  }
  for (const [m, other] of [[a, b], [b, a]]) {
    assert.equal(m.ties[other.id], undefined);
    const r = relationship(m, other.id, at(4));
    assert.ok(r.tension > 0 && !r.avoiding);
    assert.equal(circleScore(ms.hot, m, other, at(4)), 0);
  }
  assert.equal(choose(ms, 4).pairs, 1);
  assert.equal(c.encounter.at, at(4));
  assert.equal(relationship(a, b.id, at(4)).last, at(1));
}

// In an idle 40 m square the visitors are at most one 20 m cell apart
// on each axis. Check both ends of that range and the wider street case.
// Only the history with an introduction leads to a group tomorrow.
for (const [dx, dz] of [[0, 0], [1, 1], [3, 0]]) for (const introduce of [false, true]) {
  const ms = await init([[1, 3], [2, 3]]);
  await visit(ms, 2, abc, { 3: { stopX: -341 + dx, stopZ: 282 + dz } });
  const before = saveBonds(ms.hot.get(id(3)));
  const r = introduce ? choose(ms, 2) : runSocialRound(ms.hot, {
    t: at(2), maxPairs: 2, seed: 9, eps: 2,
    onEncounter: (a, b, t) => meetNeighbors(ms.hot, a, b, t),
  });
  assert.equal(r.pairs, 1);
  assert.equal(ms.hot.get(id(1)).encounter.peer, introduce ? id(2) : id(3));
  assert.ok(keys.every(k => !ms.hot.get(k).circle));
  if (introduce) assert.deepEqual(saveBonds(ms.hot.get(id(3))), before);
  await visit(ms, 3);
  assert.equal(choose(ms, 3).gatherings ?? 0, Number(introduce));
  if (introduce) {
    await visit(ms, 4);
    assert.equal(choose(ms, 4).reunions, 1);
  }
}

// Restoring just one member cannot hold a live break open. All three
// observations must still support the meeting. Any departure ends it.
{
  const ms = await init();
  await visit(ms, 3);
  assert.equal(choose(ms, 3).gatherings, 1);
  const before = keys.map(k => saveBonds(ms.hot.get(k)));
  for (const k of keys) ms.demote(k);
  const states = () => Object.values(ms.snapshot(keys)).map(s => s.circle);
  await visit(ms, 3, [1], {}, 1);
  assert.deepEqual(states(), ['known']);
  await visit(ms, 3, [2, 3], { 3: { stopX: -320 } }, 2);
  assert.deepEqual(states(), ['known', 'known', 'known']);
  await visit(ms, 3, [3], { 3: { stopStart: at(3) - 1 / 60 } }, 2.5);
  assert.deepEqual(states(), ['known', 'known', 'known']);
  await visit(ms, 3, [3], {}, 3);
  assert.deepEqual(states(), ['together', 'together', 'together']);
  await visit(ms, 3, [2], { 2: { activity: 'transit' } }, 4);
  assert.deepEqual(states(), ['known', 'known', 'known']);
  assert.deepEqual(keys.map(k => saveBonds(ms.hot.get(k))), before);
}

for (const patch of [{ activity: 'home' }, { stopX: -200 }, { stopStart: at(3) - 0.01 },
                     { stopEnd: at(3) + 0.01 }, { seenAt: 0 }]) {
  const ms = await init();
  await visit(ms, 3, abc, { 3: patch });
  assert.equal(choose(ms, 3).gatherings, undefined);
}
for (const order of [abc, [...abc].reverse()]) {
  const ms = await init();
  await visit(ms, 3, order);
  const before = keys.map(k => saveBonds(ms.hot.get(k)));
  const result = choose(ms, 3);
  assert.equal(result.pairs, 1);
  assert.equal(result.gatherings, 1);
  assert.equal(result.reunions, 0);
  const snap = ms.snapshot(keys);
  assert.match(snap[keys[0]].thought, /셋이/);
  assert.match((await ms.chat(keys[0], at(3), '동네에 친구가 있어요?')).reply, /지금 셋이서/);
  assert.match((await ms.chat(keys[1], at(3), 'Are you here together?')).reply, /three of us/);
  const changed = keys.filter((k, i) => JSON.stringify(before[i]) !== JSON.stringify(saveBonds(ms.hot.get(k))));
  assert.equal(changed.length, 2, 'no free friendship for joining');
  for (const k of keys) {
    assert.equal(snap[k].circle, 'together');
    assert.doesNotMatch(JSON.stringify(snap[k]), /nsim:|stopX|stopZ|peer/);
    ms.demote(k);
    assert.doesNotMatch(JSON.stringify(ms.cold.get(k)), /stopX|stopZ|seenAt|homeX|workX/);
  }
  await visit(ms, 3, order);
  assert.equal(choose(ms, 3).pairs, 0);
  await visit(ms, 4, order);
  assert.equal(ms.snapshot(keys)[keys[0]].circle, 'known');
  assert.match((await ms.chat(keys[0], at(4), '친한 이웃이 있어요?')).reply, /이웃이 둘/);
  assert.ok(circleScore(ms.hot, ms.hot.get(keys[0]), ms.hot.get(keys[1]), at(4)) > 0);
  assert.equal(choose(ms, 4).reunions, 1);
  await visit(ms, 5, abc, { 1: { activity: 'transit' } });
  assert.notEqual(ms.snapshot(keys)[keys[0]].circle, 'together');
  assert.equal(choose(ms, 5).gatherings, undefined);
  await visit(ms, 21);
  assert.ok(keys.every(k => !ms.snapshot(keys)[k].circle));
}
console.log('mind-circle ok: introductions, consent, break, reunion, privacy, expiry and cold restore');
