import assert from 'node:assert/strict';
import { beginTalk, canTalk } from '../public/npc/npc-life.js';
import { rememberGreeting } from '../public/npc/npc-ui.js';
import { createWill, goalKey } from '../public/npc/will.js';
import { sleepPeriod, syncDay, SECONDS_PER_HOUR } from '../public/npc/daily-life.js';
// 가게 정기 휴무(lib/shop-hours.js WEEKLY, 일, 월, 화)는 실제 요일 따라 바뀌므로 이 검사는 수요일로 고정
globalThis.__game = { weekday: 3 };

const sign = (x, name) => [x, 0, 0, name, 0];
const signInfo = [sign(100, 'A')];
const g = { st: {}, streamer: { root: { children: [{ children: [{ userData: { signInfo } }] }] } } };
const ci = { re: [['food', /./]], menu: {}, meal: { food: ['meal', 7000] }, open: { food: [10, 19] } };
const n = { uuid: 'auto', plan: [[12, 13, 'lunch_local'], [13, 18, 'work_focus']] };
const context = { n, b: n.plan[0], h: 12, tx: 0, tz: 0 };
const state = { p: { x: 0, z: 0 }, need: { hun: 12 }, won: 20000 };
const will = await createWill({ n, g, ci, secondsPerHour: SECONDS_PER_HOUR });
const choose = (c, s) => will.choose({ ...context, ...c }, { ...state, ...s });
assert.ok(!choose()?.do.shop, 'cannot walk 100 m and eat before work on accelerated clock');
signInfo.unshift(sign(20, 'B'));
assert.ok(!choose({}, { won: null })?.do.shop, 'cannot spend an unknown balance');
const first = choose();
assert.equal(first.do.shop.name, 'B');
assert.ok(first.plan, 'satisfying hunger also completes the planned meal');
assert.ok(!will.open(first.do.shop, 19));
will.cur = first;
signInfo.push(sign(18, 'C'));
assert.equal(choose().do.shop.name, 'B', 'new nearby alternative does not interrupt a feasible trip');
will.failed(first);
const second = choose();
assert.equal(second.do.shop.name, 'C', 'unreachable shop is skipped');
will.seen(second.do.shop.key, 12, 'food');
assert.ok(!choose({ h: 12.04 })?.do.shop, 'no immediate second purchase');
assert.ok(!choose({ h: 12.98 })?.do.shop);
const target = { x: 2, z: 1 };
assert.notEqual(goalKey({ t: target, do: { fx: 'wash' } }), goalKey({ t: target, do: { stay: 1 } }));
assert.notEqual(goalKey({ t: target, do: { stroll: 1 } }), goalKey({ t: target, do: { stay: 1 } }));
const home = [0, 7, 'home_rest', 'home', 1, 1, 'sleep'];
assert.equal(sleepPeriod(n, home, 3), true);
assert.equal(sleepPeriod({ plan: [[0, 6, 'work_focus']] }, [7, 18, 'home_rest'], 12), true);
assert.equal(sleepPeriod(n, [7, 18, 'home_rest'], 12), false);
assert.equal(choose({ sleeping: true, b: home, h: 1 }, { need: { fun: 0, ene: 0 } }).k, 'stay');
const life = { done: new Set(['breakfast']), k: 'dinner' };
const before = syncDay(life, 23.9);
const after = syncDay(life, .2);
assert.equal(after.size, 0);
assert.notEqual(before, after);
assert.equal(syncDay(life, 1), after);
const player = { x: 0, y: 4, z: 0 }, passer = { npc: { uuid: 'peer' }, x: 8, y: 4, z: 0 };
assert.equal(beginTalk(passer, player, 20, 'hi'), null, 'do not chase a distant pedestrian');
passer.x = 1.8;
const wall = { push(p, r, y) { return y > 5 && Math.abs(p.x - .8) < r; } };
assert.ok(!canTalk(passer, player, null, wall), 'wall between speakers at eye height');
assert.ok(canTalk(passer, player, null, { push: () => null }));
assert.ok(!canTalk({ ...passer, y: 7 }, player), 'other floor');
assert.ok(!canTalk({ ...passer, xg: 1 }, player), 'crossing');
assert.ok(!canTalk({ ...passer, talkT: 2 }, player), 'already talking');
const chat = beginTalk(passer, player, 20, 'hi');
assert.ok(chat.present([passer]) && passer.w === player && passer.talkT >= 20);
assert.ok(!chat.present([]), 'speaker left the active neighborhood');
player.z = 5;
assert.ok(!chat.present([passer]), 'interrupt when separated');
chat.release();
assert.equal(passer.talkT, 0);
assert.equal(passer.w, null);
player.z = 0;
const interrupted = beginTalk(passer, player, 5, 'hi');
passer.w = { x: 2, z: 0 }; passer.talkT = 3;
assert.ok(!interrupted.present([passer]));
interrupted.release();
assert.equal(passer.talkT, 3, 'preserve new conversation');
// A nearby familiar face wins close ties. A passer outside conversational range never wins.
const self = { uuid: 'me', displayName: 'Ada', plan: [[12, 13, 'social_chat'], [13, 18, 'work_focus']] };
const actor = (uuid, x) => ({ npc: { uuid, age: 33, displayName: uuid }, x, z: 0, y: 4 });
const stranger = actor('Sam', 1.5), known = actor('Kim', 1.8), distant = actor('Far', 2.7);
const affinity = new Map([['Kim', .1], ['Far', 1]]);
const nearby = [stranger, known, distant];
const social = await createWill({ g, n: self, affinity, active: () => nearby.filter(a => canTalk(a, player)), secondsPerHour: SECONDS_PER_HOUR });
const meeting = h => social.choose({ n: self, b: self.plan[0], h, tx: 0, tz: 0 }, { p: player })?.do.talk;
assert.equal(meeting(12), known);
known.x = 2.4;
assert.equal(meeting(12), stranger, 'affinity has a limited effect on distance');
known.x = 1.8;
known.xg = 1;
assert.equal(meeting(12), stranger, 'busy peers stay ineligible');
known.xg = 0;
known._crossWalk = true;
assert.equal(meeting(12), stranger, 'crossing is still in progress after release from the signal');
known._crossWalk = false;

// Talk takes up to 30 real seconds and washing takes 15, independent of the world clock.
const wash = h => social.choose({ n: self, b: [12, 13, 'home_rest'], h, tx: 0, tz: 0, done: true }, { p: player, home: player, need: { hyg: 0 } })?.do.fx;
for (const scale of [SECONDS_PER_HOUR, 3600]) {
  globalThis.__game.online = scale === 3600 ? { hour: 12 } : null;
  assert.equal(meeting(13 - 30 / scale), known);
  assert.equal(meeting(13 - 29 / scale), undefined);
  assert.equal(wash(13 - 15 / scale), 'wash');
  assert.equal(wash(13 - 14 / scale), undefined);
}
delete globalThis.__game.online;

const entries = [], writes = [];
const memory = {
  pAff: affinity, st: { pos: player }, toLL: (x, z) => [37 + x, 127 + z],
  getMem: peer => { assert.equal(peer, known.npc); return entries; },
  addMem: (list, ...args) => list.push(args),
  saveMem: peer => writes.push([peer.uuid, affinity.get(peer.uuid)]),
};
const greet = () => beginTalk(known, player, 20, 'Morning!', (peer, line) => {
  social.talked(peer.uuid);
  rememberGreeting(memory, self, peer, line);
});
const missed = greet();
assert.equal(missed.finish([stranger]), false);
assert.equal(meeting(12), known, 'leaving early does not use the conversation cooldown');
assert.equal(entries.length, 0);
assert.equal(writes.length, 0);
const completed = greet();
assert.equal(completed.finish(nearby), true);
assert.equal(completed.finish(nearby), false);
assert.equal(entries.length, 1);
assert.match(entries[0][0], /Kim.*Ada.*Morning!/);
assert.deepEqual(entries[0].slice(3, 5), [37, 127]);
assert.ok(entries[0][5].includes('p'), 'the active body saves this memory');
assert.deepEqual(writes, [['Kim', .14]]);
assert.equal(meeting(12), stranger, 'do not pick a familiar person twice in succession');
console.log('auto-life passed');
