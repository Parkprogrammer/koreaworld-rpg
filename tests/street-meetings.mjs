import assert from 'node:assert/strict';
import fs from 'node:fs';
import { create } from '../public/npc/npc-sim.js';

const raw = fs.readFileSync('public/data/citizens/capacity.bin');
const sim = create(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), { econ: false });
const J = sim.so.J = JSON.parse(fs.readFileSync('public/data/npc/social.json', 'utf8'));
let id = 0;
function pair(distance) {
  const agent = ++id;
  return [0, 1].map(replica => ({
    isCrowd: true, _sj: 1, hs0: agent * 2 + replica, x: replica * distance, y: .1 * replica, z: 0, spd: 1.2,
    npc: { uuid: agent + ':' + replica, displayName: '김' + replica, sim: { agent, replica } },
  }));
}
const blocked = (distance, properties = {}) => {
  const [a, b] = pair(distance);
  Object.assign(b, properties);
  sim.tick([a, b], .6);
  assert.ok(!a.st && !b.st && !a.npc.met && !sim.so.say.length);
};
blocked(13);
blocked(1, { y: 3.5 });
blocked(1, { _crossWalk: true });
blocked(1, { xg: 1 });
blocked(4, { spd: .45 });
blocked(.3);
sim.o.ok = x => x < 2.1 || x > 2.9;
blocked(4);
sim.o.ok = () => true;
sim.o.coll = { push: (p, r, y) => y > .6 && Math.abs(p.x - .78) < r };
blocked(1.4);
delete sim.o.coll;

const [a, b] = pair(4);
sim.tick([a, b], .6);
assert.ok(a.st && b.st);
assert.equal(sim.so.say.length, 0);
assert.equal(sim.so.log.length, 0);
assert.ok(!a.npc.met);
sim.tick([a], .05);
assert.ok(!a.st && !b.st && !a.wt && !sim.so.log.length, 'interrupted approach releases both');
sim.tick([a, b], .6);
while (b.x > b.st.x + .15) {
  assert.equal(sim.so.say.length, 0);
  b.x = Math.max(b.x - b.spd * .1, b.st.x);
  sim.tick([a, b], .1);
}
assert.equal(sim.so.say.length, 4);
assert.equal(a.npc.met[b.npc.displayName], 1);
assert.ok(a.wt >= sim.so.say[3].t0 - sim.so.t + J.bubble, 'wait through the reply');
const lines = J.lines.fam;
const topic = lines.c.indexOf(sim.so.say[2].s);
assert.ok(topic >= 0);
assert.equal(sim.so.say[3].s, lines.d[topic]);
const seat = b.st = { s: 0 };
sim.tick([a, b], .1);
assert.ok(!a.st && b.st === seat && sim.so.say.length === 0, 'do not clobber a newer task');
b.st = b.wt = a.wv = 0;
sim.tick([b, a], 65);
assert.ok(!a.st && !b.st, 'same pair, reversed order is still cooling down');
assert.equal(sim.so.log.length, 1);
const [c, d] = pair(1.5);
sim.tick([c, d], .6);
assert.equal(c.st.x, c.x);
assert.equal(d.st.x, d.x, 'no step closer when already within speaking distance');
assert.equal(sim.so.say.length, 4);
const [e, f] = pair(30);
e._sj = f._sj = 0;
f.st = { s: 0 };
sim.tick([e, f], .6);
assert.ok(!e._cp && f.x === 30 && f.st, 'a seated person is not reassigned to a companion');
const [g, h] = pair(30);
g._sj = h._sj = 0;
sim.tick([g, h], .6);
assert.equal(g._cp, h);
sim.tick([g, h], 14);
assert.equal(sim.so.say.length, 2);
sim.tick([g], .1);
assert.equal(sim.so.say.length, 0, 'no reply after the companion leaves');
sim.tick([g], .5);
assert.ok(!g._cp && !h._cp, 'both are available even if one left the roster');
for (const reason of ['floor', 'person', 'identity', 'bus', 'seated', 'separated', 'crossing', 'scene']) {
  const [left, right] = pair(30);
  const both = [left, right];
  if (reason === 'scene') {
    // Two citizens reconciled and continued along the same path.
    left._cp = right; right._cp = left; right.x = .8;
  } else left._sj = right._sj = 0;
  sim.tick(both, .6);
  right.y = left.y;
  sim.tick([right, left], 14);
  assert.equal(sim.so.say.filter(q => q.walkWith).length, 2, reason);
  if (reason === 'person') right.npc = { ...right.npc, uuid: 'new occupant' };
  if (reason === 'identity') right.npc.uuid = 'new occupant';
  if (reason === 'bus') { right._rd = 1; right.st = { in: true }; }
  if (reason === 'seated') right.sit = true;
  if (reason === 'floor') right.y = 4.5;
  if (reason === 'separated' || reason === 'crossing') right.z += 5;
  if (reason === 'crossing') right._crossWalk = true;
  if (reason === 'scene') continue;
  sim.tick(both, .05);
  assert.ok(!sim.so.say.some(q => q.walkWith), reason + ' interrupts the exchange');
  sim.tick(both, .6);
  sim.tick(both, 7);
  if (reason === 'crossing') {
    assert.ok(left._cp === right && right._cp === left, 'wait for the other pedestrian');
    right._crossWalk = false; right.z = left.z;
    sim.tick([right, left], 21);
    assert.equal(sim.so.say.filter(q => q.walkWith).length, 2, 'resume once together');
  } else assert.ok(!left._cp && !right._cp, reason + ' releases both');
}
{
  const [a, b] = pair(30);
  a._sj = b._sj = 0;
  sim.tick([a,b], .6);
  b.y = a.y;
  b.wsPh = true;
  sim.tick([a,b], 14);
  assert.ok(a._wt.focus && a._wt === b._wt);
  assert.equal(sim.so.say.length, 0, 'wait for a phone call or a reader');
  b.wsPh = false; b.wsB = .4;
  sim.tick([b,a], .55);
  assert.equal(sim.so.say.length, 0, 'the hand is still coming down');
  b.wsB = 0;
  sim.tick([b,a], .55);
  assert.equal(sim.so.say.length, 2, 'talk once both are ready');
  b.cmp = a.npc.uuid;
  sim.tick([a,b], .55);
  assert.equal(sim.so.say.length, 2, 'a companion holding the same hand can still answer');
  a.wsPh = true;
  sim.tick([a,b], .05);
  assert.equal(sim.so.say.length, 0, 'a new call interrupts the pending reply');
  sim.tick([a,b], 5);
  assert.ok(!a._wt.focus, 'the pair need not keep their phones away after the exchange');
}
// A long walk should not turn into the same person's question on repeat.
{
  const [a, b] = pair(30);
  a._sj = b._sj = 0;
  sim.tick([a,b], .6);
  b.y = a.y;
  let previous;
  for (let i = 0; i < 3; i++) {
    const topics = new Set();
    for (let j = 0; j < lines.c.length; j++) {
      sim.tick(j % 3 ? [b,a] : [a,b], 27);
      const [ask, answer] = sim.so.say;
      assert.equal(ask.walkWith, answer.a);
      assert.equal(answer.walkWith, ask.a);
      assert.equal(ask.a, previous?.walkWith ?? a, 'both people start conversations');
      const topic = lines.c.indexOf(ask.s);
      assert.ok(topic >= 0 && !topics.has(topic));
      assert.notEqual(ask.s, previous?.s, 'also vary the question across rounds');
      assert.equal(answer.s, lines.d[topic]);
      topics.add(topic);
      previous = ask;
    }
  }
}
sim.tick([], 1);
console.log('[PASS] Street meetings wait for arrival, keep matched replies, respect barriers and release interrupted peers');

// Reuse the actual simulator and its Korean lines, with the actors in reverse order.
for (const mode of ['complete','interrupted','expired','other']) {
  const [p,q] = pair(1.5);
  sim.tick([p,q],.6);
  const initial = sim.so.say.map(s => s.s);
  const follow = lines.again[lines.c.indexOf(initial[2])];
  assert.equal(follow.length,4);
  for (let i=0;i<86;i++) sim.tick(mode === 'interrupted' ? [p] : [p,q],.1);
  sim.tick([],mode === 'expired' ? 610 : 143.4);
  p.wv = q.wv = 0;
  if (mode === 'other') q.npc = {...q.npc,uuid:'different'};
  sim.tick([q,p],.6);
  if (mode === 'complete') {
    assert.deepEqual(sim.so.say.map(s => s.s),follow);
    assert.deepEqual(sim.so.say.map(s => s.a.npc.uuid),[p,q,p,q].map(s => s.npc.uuid));
  } else assert.ok(lines.b.includes(sim.so.say[1].s),mode);
}

// A family member passing a conversation joins it: three stand in a triangle,
// everyone turns to the middle, and all three are released together.
{
  const pf = J.p.fam; J.p.fam = 2;
  const [p, q] = pair(1.5);
  sim.tick([p, q], .6);
  assert.ok(p.st && q.st && sim.so.say.length);
  const c = { isCrowd: true, _sj: 1, hs0: p.hs0 + 7, x: .75, y: .05, z: 4, spd: 1.2,
    npc: { uuid: p.npc.uuid + ':c', displayName: '김2', sim: { ...q.npc.sim } } };
  sim.tick([p, q, c], .6);
  assert.ok(c.st && c.st.peer === p, 'the passer-by joins');
  assert.ok(sim.so.say.some(s => s.a === c && J.lines.fam.d.includes(s.s)), 'and adds a line');
  const d = (u, v) => Math.hypot(u.x - v.x, u.z - v.z);
  assert.ok(Math.abs(d(c.st, p) - 1.1) < .25 && Math.abs(d(c.st, q) - 1.1) < .25 && c.st.z > 0, 'a triangle on the near side');
  const mx = (p.x + q.x + c.st.x) / 3, mz = (p.z + q.z + c.st.z) / 3;
  for (const [u, s] of [[p, p.st], [q, q.st], [c, c.st]]) assert.ok(Math.abs(Math.atan2(mx - (u === c ? s.x : u.x), mz - (u === c ? s.z : u.z)) - s.yaw) < 1e-6, 'facing the middle');
  c.x = c.st.x; c.z = c.st.z;
  for (let i = 0; i < 300 && (p.st || c.st); i++) sim.tick([p, q, c], .1);
  assert.ok(!p.st && !q.st && !c.st && !c.wt, 'all three released');
  J.p.fam = pf;
  console.log('[PASS] a third person joins a street conversation in a triangle');
}
