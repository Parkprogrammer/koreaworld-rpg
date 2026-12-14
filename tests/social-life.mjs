import assert from 'node:assert/strict';
import { bondStatus } from '../public/npc/bond-greeting.js';
import { bondMenu, bondTurn, canWaitHere } from '../public/npc/social-life.js';

const noon = Date.parse('2026-03-10T12:00:00+09:00'), day = 86400000;
const A = {id:'named',age:32,near:true,place:'마포구',at:noon,outgoing:0};
const B = {...A,id:'census:72',outgoing:1,at:noon+1000,hostHere:true};
const C = {...A,id:'census:102',at:noon+2000};
const cooling = {at:noon,status:'cooling',friends:true,trust:4};
assert.equal(bondStatus(cooling,noon+179999),'cooling');
assert.equal(bondStatus(cooling,noon+180000),'close');
assert.equal(bondStatus({...cooling,friends:false},noon+180000),'trusted');
assert.equal(bondStatus(cooling,noon-1),'new');
const reload = book => JSON.parse(JSON.stringify(book));
const actions = (book,c) => bondMenu(book,c)?.choices.map(o => o.action);
function event(book,c,action) {
  const {ref,revision,link} = bondMenu(book,c);
  return {id:c.id,action,ref,revision,from:link?.from,planAt:link?.ref};
}
function choose(book,c,action) {
  const input = reload(book);
  const res = bondTurn(book,c,event(book,c,action));
  assert.deepEqual(book,input,'the event reducer must not mutate the book');
  assert.ok(res,action);
  if (res.bond) book[c.id] = {bond:res.bond};
  if (res.note) book[res.from] = {bond:res.note};
  return res;
}
for (const patch of [{age:18},{near:false},{place:''},{id:''},{self:A.id},{at:NaN}]) {
  assert.equal(bondMenu({}, {...A,...patch}),undefined);
}
for (const patch of [{ab:true},{xg:true},{_crossWalk:true},{hl:true},{cmp:1},{isCrowd:true},
  {_escort:true},{dgT:1},{kdT:1},{wt:2},{st:{}},{talkT:1},{activity:'commute_transit'}])
  assert.ok(!canWaitHere({activity:'park_leisure',...patch}));
assert.ok(canWaitHere({activity:'park_leisure'}));

for (const [context,need] of [[A,'cheer'],[B,'joke'],[{...B,busy:true},'quiet'],
  [{...B,raining:true},'cheer'],[{...B,stressed:true},'quiet'],[{...A,outgoing:-1},'quiet']]) {
  let book = {};
  assert.equal(choose(book,context,'listen').bond.need,need);
  // The request still stands even if the weather or the actor's mood changes.
  book = reload(book);
  const response = {...context,busy:!context.busy};
  const turn = event(book,response,need);
  const {bond,affinity} = choose(book,response,need);
  assert.equal(bond.status,'friendly');
  assert.ok(affinity > 0);
  assert.equal(bondTurn(book,response,turn),undefined,'duplicate response at the same timestamp');
  assert.ok(!actions(book,context).includes('listen'));
}

{
  const book = {};
  choose(book,A,'listen');
  const wrong = choose(book,A,'joke');
  assert.equal(wrong.bond.trust,0);
  assert.equal(wrong.bond.need,'cheer');
  assert.equal(choose(book,A,'quiet').bond.status,'cooling');
  assert.deepEqual(actions(book,{...A,at:noon+179999}),[]);
  assert.ok(!actions(book,{...A,at:noon+180000}).includes('listen'));
  assert.ok(!actions(book,{...A,at:noon+11*3600000}).includes('listen'));
  assert.ok(actions(book,{...A,at:noon+12*3600000}).includes('listen'),'KST midnight');
}
{
  const book = {};
  assert.ok(choose(book,A,'tease').affinity < 0);
  assert.deepEqual(actions(reload(book),A),['apology','space']);
  assert.equal(bondMenu(book,{...A,at:noon-1}),undefined);
  const wait = reload(book);
  assert.equal(choose(wait,A,'space').bond.status,'cooling');
  assert.deepEqual(actions(wait,A),[]);
  assert.equal(choose(book,A,'apology').affinity,0);
  assert.deepEqual(actions(book,A),['listen']);
  assert.deepEqual(actions(book,B),['listen','tease']);
}

const plan = {};
choose(plan,A,'listen');
choose(plan,A,'cheer');
choose(plan,A,'invite');
const initial = reload(plan);
assert.ok(!actions(plan,A).includes('pass'));
assert.ok(!actions(plan,A).includes('keep'));
assert.ok(!actions(plan,{...B,place:'종로구'}).includes('pass'));
assert.ok(!actions({},B).includes('pass'),'another body cannot receive this invitation');
assert.ok(!actions(plan,{...B,at:noon+day}).includes('pass'));
assert.deepEqual(actions(plan,{...A,at:noon+day}),['apology','decline']);
const pass = event(plan,B,'pass');
for (const patch of [{id:A.id},{ref:noon},{planAt:1},{from:C.id}])
  assert.equal(bondTurn(plan,B,{...pass,...patch}),undefined);
assert.equal(bondTurn(plan,B,{...pass,text:'discard-me'}).bond.receipt.kind,'joke');
assert.ok(!JSON.stringify(bondTurn(plan,B,{...pass,text:'discard-me'})).includes('discard-me'));
assert.equal(choose(plan,B,'pass').bond.receipt.from,A.id);
assert.equal(bondTurn(plan,B,pass),undefined);
assert.ok(!actions(plan,C).includes('pass'));
assert.ok(!actions(plan,{...A,place:'종로구'}).includes('keep'));
assert.equal(choose(plan,B,'find').pin,A.id);
assert.ok(!actions(plan,B).includes('note'));
const later = {...A,at:noon+3000}, mailed = reload(plan);
const note = choose(mailed,{...B,hostHere:false},'note');
assert.ok(!actions(mailed,later).includes('keep'));
assert.equal(note.note.trust,3);
assert.ok(!actions(mailed,{...B,hostHere:false}).includes('note'));
const reunion = reload(plan);
const kept = choose(reunion,later,'keep');
assert.equal(kept.bond.status,'trusted');
assert.equal(kept.bond.trust,4);
assert.ok(!actions(reunion,later).includes('keep'));
assert.ok(!actions(reunion,later).includes('invite'));
assert.ok(!actions(reunion,{...B,hostHere:false}).includes('note'));
choose(initial,A,'decline');
assert.equal(bondTurn(initial,B,pass),undefined,'a cancellation invalidates stale UI');

const tomorrow = {...A,at:noon+day,outgoing:1};
const teased = reload(reunion);
assert.equal(choose(teased,tomorrow,'tease').bond.status,'trusted');
assert.equal(choose(reload(reunion),{...tomorrow,stressed:true},'tease').bond.status,'hurt');
choose(reunion,tomorrow,'listen');
choose(reunion,tomorrow,'joke');
assert.deepEqual(actions(reload(reunion),tomorrow),['accept','later']);
assert.equal(choose(reload(reunion),tomorrow,'later').bond.status,'trusted');
assert.equal(choose(reunion,tomorrow,'accept').bond.status,'close');
assert.ok(!actions(reunion,tomorrow).includes('accept'));
assert.deepEqual(choose(reunion,tomorrow,'support'),{support:true});
const request = {...tomorrow,support:true};
assert.equal(bondTurn(reunion,tomorrow,event(reunion,tomorrow,'askQuiet')),undefined);
for (const k of ['askQuiet','askCheer','askJoke']) {
  const body = reload(reunion);
  const result = choose(body,request,k);
  assert.ok(result.received);
  assert.equal(result.affinity,0);
  assert.ok(!actions(reload(body),request).includes('support'));
  assert.ok(!actions(body,request).includes(k));
  assert.ok(actions(body,{...tomorrow,at:noon+2*day}).includes('support'));
}
console.log('[PASS] Social life: local support, boundaries, daily limits, relay, return, notes and mutual friendship');
