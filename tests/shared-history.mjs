import assert from 'node:assert/strict';
import { sharedHistory } from '../public/npc/citizen-ties.js';

const H = 3600000, D = H * 24, start = Date.parse('2026-12-21T08:00:00+09:00');
const a = 'census:1079', b = 'census:53', park = 0, office = 0xffffffff;
const pair = sharedHistory();
assert.equal(pair.recall(a,b,start,park),null);
assert.ok(pair.record(a,b,start,park,'talk'));
assert.ok(pair.record(b,a,start+20000,park,'walk'));
const first = {talks:1,walks:1,familiar:true,ageMs:30000};
assert.deepEqual(pair.recall(b,a,start+50000,park),first);
assert.deepEqual(pair.recall(a,b,start+50000,office),{...first,familiar:false});
assert.equal(pair.recall(a,'census:54',start+50000,park),null);
assert.equal(pair.recall(a,b,start,park),null);
assert.ok(!pair.record(b,a,start,office,'walk'));
assert.ok(!pair.record(b,a,start+10*H,office,'talk'));
assert.ok(!pair.record(a,b,start+10*H,office,'walk'));
assert.deepEqual(pair.recall(a,b,start+10*H,office),{...first,ageMs:10*H-20000,familiar:false});

// Reopen a slot. Never share live rows across slots or with the save.
const json = JSON.parse(JSON.stringify(pair.save(start+D)));
const same = sharedHistory(json,start+D), other = sharedHistory(json,start+D);
json.rows[0][2][0][1] = office;
json.rows.length = 0;
assert.deepEqual(same.save(start+D),pair.save(start+D));
assert.ok(same.record(a,b,start+D,office,'walk'));
assert.equal(other.recall(a,b,start+D,office).familiar,false);
assert.deepEqual(same.recall(a,b,start+7*D,park),{talks:0,walks:2,familiar:true,ageMs:6*D});
assert.deepEqual(same.recall(a,b,start+7*D+20000,park),{talks:0,walks:1,familiar:false,ageMs:6*D+20000});
assert.equal(same.recall(a,b,start+8*D,office),null);
assert.deepEqual(same.save(start+8*D).rows,[]);
assert.ok(same.record(a,b,start+8*D,office,'talk'));
assert.deepEqual(same.recall(a,b,start+8*D,office),{talks:1,walks:0,familiar:true,ageMs:0});
same.clear();
assert.equal(same.recall(a,b,start+8*D,office),null);

// Adjacent days around KST midnight still count as the same outing.
const late = start+16*H-1000;
const town = sharedHistory();
assert.ok(town.record(a,b,late,park,'walk'));
assert.ok(!town.record(b,a,late+1000,park,'walk'));
assert.ok(town.record(a,b,late+6*H,office,'walk'));
for (let i=1;i<=4;i++) {
  const t = late+6*H+i*D;
  assert.ok(town.record(a,b,t,office,'walk'));
  assert.ok(town.record(b,a,t,office,'talk'));
}
assert.deepEqual(town.recall(a,b,late+6*H+4*D,park),{talks:3,walks:3,familiar:false,ageMs:0});
assert.equal(town.save(late+6*H+4*D).rows[0][2].length,6);

// Local, regional, streamed and server replicas never borrow each other's memories.
const ids = ['sim:10','sim:r-3,7:10','sim:r2,7:10','sim:seoul:10:1','nsim:10:1','nsim:10:2','10:1'];
for (const id of ids) {
  assert.equal(town.recall(id,b,start,park),null);
  assert.ok(town.record(b,id,start,park,'talk'));
  assert.equal(town.recall(id,b,start,park).talks,1);
}
for (const id of [b,'me','census:053','Kim','sim:1|sim:3','',null,4,{},'sim:1'.repeat(1000)]) {
  assert.ok(!town.record(b,id,start,park,'talk'));
  assert.equal(town.recall(id,b,start,park),null);
}
for (const place of [-1,4294967296,1.5,NaN,Infinity,null,'private',{x:9,z:7}])
  assert.ok(!town.record(b,a,start+6*D,place,'talk'));
for (const kind of ['invite','cancel','interrupt',null,{},'part'])
  assert.ok(!town.record(a,b,start+6*D,park,kind));
for (const at of [NaN,Infinity,-1,'123',Number.MAX_SAFE_INTEGER+1])
  assert.ok(!town.record(a,b,at,park,'walk'));

const malformed = {version:1,rows:[
  null, [a,b,'private'],[a,a,[[start,park,'talk']]],
  [a,b,[[start-7*D,0,'walk'], [start,'private','walk'], [start,office,'interrupt'], [start,park,'talk','private'],[start+2,office,'walk']]],
  [b,a,[[start,office,'talk']]], ['private',a,[[start,park,'talk']]]
]};
assert.deepEqual(sharedHistory(malformed,start).save(start),{version:1,rows:[[a,b,[[start,park,'talk']]]]});
assert.deepEqual(sharedHistory({...malformed,version:2},start).save(start).rows,[]);

// Bound even a busy station. Looking at a pair cannot extend its retention.
const station = sharedHistory();
const id = i => 'sim:' + i;
for (let i=1;i<=128;i++) assert.ok(station.record(id(0),id(i),start+i,park,'walk'));
assert.ok(station.record(id(1),id(0),start+129,office,'talk'));
assert.ok(station.recall(id(0),id(2),start+130,park));
assert.ok(station.record(id(0),id(129),start+131,park,'walk'));
const ends = station.save(start+132);
assert.equal(ends.rows.length,128);
assert.equal(station.recall(id(0),id(2),start+132,park),null);
assert.equal(station.recall(id(0),id(1),start+132,park).talks,1);
assert.deepEqual(sharedHistory(ends,start+132).save(start+132),ends);
console.log('Shared street history: a pair remembers real talks and walks, places, elapsed days, separation and reload');
