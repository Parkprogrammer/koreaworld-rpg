// Pure rules stay independent of NPC simulation and the browser. Actual click paths are
// exercised by the matching desktop/touch scenario in design-principle/citizen-miracles.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { letter, grant, needs, skills } from '../public/god/prayer.js';
import { hydrateLifeState } from '../public/life/life.js';

const data = JSON.parse(readFileSync('public/data/god/prayers.json'));
const life = JSON.parse(readFileSync('public/data/life.json'));
const en = JSON.parse(readFileSync('public/i18n/en.json'));
const day = '2026-12-31', tomorrow = '2027-01-01';
const person = { uuid:'kr:123', family_type:'혼자' };
const keys = life.needs.map(([id]) => id);
assert.deepEqual(Object.keys(needs).sort(), [...keys].sort());
const make = low => ({ room:{ w:0, f:0, it:[] }, owned:{ w:[0], f:[0] }, n:Object.fromEntries(keys.map(k => [k, k === low ? 13 : 80])) });
const seen = new Set();
for (const k of keys) {
  const state = make(k);
  for (const n of [person, { ...person, family_type:'3인 가구' }, { ...person, rel:[['other','f']] }]) {
    const a = letter(data,n,state,day);
    assert.deepEqual(letter(data,n,state,day),a);
    assert.equal(a.entry.need,k);
    assert.equal(state.miracle,undefined,'reading and cancelling leave no save');
    if (n === person) assert.ok(!['family','friend'].includes(a.id));
    seen.add(a.id);
    const b = letter(data,n,{ ...state, miracle:[day,a.id,0] },tomorrow);
    assert.notEqual(b.id,a.id);
    assert.equal(b.yesterday,a.entry.answers[0].tomorrow);
    seen.add(b.id);
  }
}
assert.deepEqual(seen,new Set(Object.keys(data)),'each story can be heard');
const wants = (info, key='soc') => letter(data,{ ...person,...info },make(key),day).id;
assert.equal(wants({ family_type:'부부 가구' }),'family');
assert.equal(wants({ rel:[['friend','f']] }),'friend');
assert.ok(!['family','friend'].includes(wants({})));
assert.equal(wants({ hobbies_and_interests:'독서' },'fun'),'library');
assert.equal(wants({ hobbies_and_interests:'노래' },'fun'),'duet');

let count = 0;
for (const [id,entry] of Object.entries(data)) {
  const [a,b] = entry.answers;
  assert.ok(en[entry.wish]);
  assert.notEqual(a.power,b.power);
  assert.notEqual(a.extra,b.extra);
  assert.notEqual(a.reply,b.reply);
  assert.notEqual(a.tomorrow,b.tomorrow);
  for (const [i,answer] of entry.answers.entries()) {
    for (const line of [answer.power,answer.reply,answer.tomorrow]) assert.ok(en[line],line);
    assert.ok(life.moodlets[answer.mood]?.[2] > 0);
    assert.ok(life.skills.some(([k,,name]) => k === answer.skill && skills[k] === name));
    const state = make(entry.need);
    const offer = { day,id,entry };
    const calls = [], subject = { state, apply(effect, text) {
      calls.push([effect,text]);
      assert.deepEqual(state.miracle,[day,id,i],'save includes the receipt');
      state.n[entry.need] = 100;
      return false; // storage failure: retry must only save, never reapply
    } };
    assert.equal(grant(subject,offer,i,tomorrow),undefined);
    assert.equal(grant(subject,offer,2,day),undefined);
    assert.equal(calls.length,0);
    assert.equal(grant(subject,offer,i,day).saved,false);
    assert.equal(grant(subject,offer,1-i,day),undefined);
    assert.deepEqual(calls,[[[answer.power,{[entry.need]:100,[answer.extra]:20},answer.mood,answer.skill,8],answer.reply]]);
    const reloaded = hydrateLifeState(make(),JSON.parse(JSON.stringify(state)),keys);
    assert.equal(letter(data,person,reloaded,day).reply,answer);
    assert.equal(letter(data,person,reloaded,tomorrow).yesterday,answer.tomorrow);
    assert.equal(letter(data,person,reloaded,'2027-01-02').yesterday,'');
    assert.equal(letter(data,person,reloaded,'2026-12-30').later,day);
    ++count;
  }
}
const old = hydrateLifeState(make(),{ n:{soc:1} },keys);
assert.equal(letter(data,person,old,day).entry.need,'soc');
assert.throws(() => letter({},person,old,day));
console.log('[PASS] Citizen wishes, '+count+' answers, old saves, replay, failed save and day rollover');
