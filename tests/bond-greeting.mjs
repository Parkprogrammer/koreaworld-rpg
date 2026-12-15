import assert from 'node:assert/strict';
import { bondGreeting, inviteOnFoot } from '../public/npc/bond-greeting.js';
const at = 1797242400000, day = 86400000;
const see = (last,fields = {},delay = 10) => bondGreeting({at,last,...fields},at+delay,'Mapo');
assert.equal(bondGreeting(undefined,at,'Mapo'),undefined);
assert.equal(see('accept',{},-1),undefined);
assert.equal(see('cheer',{need:'quiet'}),undefined);
assert.equal(see('keep',{greeted:true}),undefined);
assert.equal(see('accept',{},7*day),undefined);
assert.equal(see('invite',{plan:{place:'Songpa',at}}),undefined);
assert.equal(see('invite',{plan:{place:'Mapo',at}},day),undefined);
assert.ok(see('invite',{plan:{place:'Mapo',at}},day-1).line.includes('안부'));
assert.deepEqual(see('tease',{status:'hurt'},day),{quiet:true});
assert.deepEqual(see('space',{status:'cooling'},179999),{quiet:true});
assert.ok(see('space',{status:'cooling'},180000).line);
for (const last of ['keep','accept','askQuiet','askJoke','askCheer']) {
  assert.equal(inviteOnFoot(see(last,{friends:true})).event.walk,true);
  assert.equal(inviteOnFoot(see(last,{friends:true,walked:true})),undefined);
}
assert.ok(!inviteOnFoot(see('space',{status:'cooling'})));
assert.ok(!inviteOnFoot(see('apology')));
const lines = new Set();
for (const last of ['apology','quiet','note','pass','cheer','joke','keep','accept']) {
  const b = {last,at}, other = {...b};
  const {line,event} = bondGreeting(b,at,'Mapo');
  assert.ok(line && !lines.has(line));
  lines.add(line);
  assert.equal(event.wave,['cheer','joke','keep','accept'].includes(last));
  // A closer speaker can take the bubble. Only a displayed greeting counts.
  assert.deepEqual(b,other);
  assert.equal(bondGreeting(b,at+100,'Mapo').line,line);
  event.bond.greeted = true;
  assert.equal(bondGreeting(JSON.parse(JSON.stringify(b)),at+200,'Mapo'),undefined);
  assert.ok(bondGreeting(other,at+200,'Mapo').line);
}
console.log('[PASS] Return greetings follow the actual reply, district, privacy, clock and visibility');
