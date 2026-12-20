// Temporary, synthetic saves only. No access to a player's data directory.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { QUEST, PHONE, ACTIVE } from '../life-state.mjs';
import { openSlot,openTransfer } from './slots.mjs';
import { openPlaySlot } from './exchange.mjs';
import { JOURNEY,PENDING } from './progress.mjs';
import { SPEND } from '../../../public/lib/spend-log.js';

const root=mkdtempSync(join(tmpdir(),'KO-OP slots '));
const profile=(name,machine='a')=>openSlot(name,join(root,machine));
const file=name=>join(root,name+'.json');
const wallet=won=>({[QUEST]:JSON.stringify({won,xp:22}),[PHONE]:'{"ct":[],"wall":"private"}'});
const balance=slot=>JSON.parse(slot.rows[QUEST]).won;

try {
  // A real v1 export made before the monthly ledger belonged to each body.
  const legacy=file('before-monthly');
  const stamp='6d8dcb362210f213b0d5ec7c588dd422cb4b957ac0be9915adb8b9aec4ca8a80';
  writeFileSync(legacy,JSON.stringify({format:'koop-handoff',version:1,life:{
    format:'koop-life',version:1,world:'seoulworld-rpg',
    revision:'15be329eb5cc8829309f0b9cff44717d25c8e69d7e6245b0a0f11915ace1c2fc',
    rows:{[PHONE]:'{"ct":[]}',[QUEST]:'{"won":13000}'}},
    player:{quest:{xp:22}},parents:[],stamp}));
  const old=await profile('legacy');
  await old.importFrom(legacy);
  assert.equal(balance(old),13000);
  assert.equal(old.stamp,stamp);
  assert.equal(await old.save(old.rows),false);
  const total=JSON.stringify({m:'2026-12',n:1,by:{'☕':1200}});
  await old.save({...old.rows,[SPEND.monthKey]:total});
  const now=await profile('legacy');
  assert.ok(now.follows(stamp));
  assert.equal(now.rows[SPEND.monthKey],total);
  await assert.rejects(now.importFrom(legacy),/Different histories/);
  assert.equal(now.rows[SPEND.monthKey],total);
  for (const bad of ['','A','a/../../b','../slot','x.y','/','a '.repeat(80)])
    await assert.rejects(profile(bad),/letters/);
  const a=await profile('서울');
  assert.equal(a.revision,null);
  assert.throws(()=>a.exportTo(file('empty')),/Empty/);
  assert.ok(await a.save(wallet(13000)));
  assert.equal(await a.save(wallet(13000)),false);
  await assert.rejects(a.save({...wallet(9000),[ACTIVE]:'unavailable'}),/slots disagree/);
  await assert.rejects(a.save({...wallet(9000),token:'no'}),/unrecognized/);
  assert.deepEqual(a.rows,{[QUEST]:'{"xp":22,"won":13000}',[PHONE]:'{"ct":[]}'});
  a.exportTo(file('out'));
  assert.throws(()=>a.exportTo(file('out')),e=>e.code==='EEXIST');
  const b=await profile('부산','b');
  assert.ok(await b.importFrom(file('out')));
  assert.equal(await b.importFrom(file('out')),false);
  assert.equal(b.revision,a.revision);
  // Longer than a 128-checkpoint drive, with only five copies on disk.
  for(let i=1;i<=135;i++) await b.save(wallet(13000-i));
  const entries=readdirSync(join(root,'b','slot-부산'));
  assert.equal(entries.length,5);
  b.exportTo(file('back'));
  assert.ok(await a.importFrom(file('back')));
  assert.equal(balance(await profile('서울')),12865);
  await assert.rejects(a.importFrom(file('out')),/Different histories/);
  await a.save(wallet(12000));
  await b.save(wallet(11999));
  b.exportTo(file('fork'));
  await assert.rejects(a.importFrom(file('fork')),/Different histories/);
  assert.equal(balance(a),12000);
  assert.equal(balance(b),11999);

  const other=await profile('서울');
  await a.save(wallet(11000));
  await assert.rejects(other.save(wallet(9000)),/Concurrent edit/);
  const dir=join(root,'a','slot-서울');
  const backup=readdirSync(dir).find(k=>k.startsWith('conflict-'));
  const c=await profile('복구');
  await c.importFrom(join(dir,backup));
  assert.equal(balance(c),9000);
  assert.equal(balance(await profile('서울')),11000);

  const traveler=await profile('visitor');
  const journey={cities:{'부산':10},spots:{'부산/부산 해운대해수욕장':11},shelf:{'부산':12}};
  const pending=[{xp:120,won:1000,gift:'부산',msg:'first'}];
  const record={...wallet(5000),[JOURNEY]:JSON.stringify(journey),[PENDING]:JSON.stringify(pending)};
  await traveler.save(record);
  const receipt=traveler.revision;
  traveler.exportTo(file('trip'));
  const moved=await profile('visitor','c');
  await moved.importFrom(file('trip'));
  assert.deepEqual(JSON.parse(moved.rows[JOURNEY]),journey);
  assert.deepEqual(JSON.parse(moved.rows[PENDING]),pending);
  const packed=await openTransfer(file('trip'));
  assert.deepEqual(packed.player.quest,{xp:22});
  assert.deepEqual(JSON.parse(packed.life.rows[QUEST]),{won:5000});
  assert.ok(!Object.hasOwn(packed.life.rows,JOURNEY));
  assert.equal(moved.revision,receipt);
  await moved.save({...record,[PENDING]:'[]'});
  assert.notEqual(moved.revision,receipt,'zero-won changes also move the save forward');
  for (const extra of [{[PENDING]:'[{"won":1000}]'}, {[QUEST]:'{"xp":-5}'},
      {[QUEST]:'{"won":0,"login":"bad"}'}, {[JOURNEY]:'{"shelf":{"unknown":1}}'},
      {[JOURNEY]:'{"future":0}'}, {[JOURNEY]:'{"spots":{"__proto__":1}}'}]) {
    await assert.rejects(traveler.save({...record,...extra}));
    assert.equal(traveler.revision,receipt);
  }
  writeFileSync(file('changed'),JSON.stringify({...packed,player:{...packed.player,quest:{xp:999}}}));
  await assert.rejects(openTransfer(file('changed')),/Damaged/);
  const outgoing=JSON.parse(readFileSync(file('fork')));
  for (const broken of [{...outgoing,parents:[]},{...outgoing,version:42},
      {...outgoing,life:{...outgoing.life,rows:wallet(99999)}},{...outgoing,extra:1}]) {
    writeFileSync(file('bad'),JSON.stringify(broken));
    await assert.rejects(openTransfer(file('bad')));
  }
  writeFileSync(c.latest,'{"partial":');
  await assert.rejects(profile('복구'));
  await assert.rejects(openPlaySlot(undefined,root,root),/PRIVATE_DIRECTORY/);
  await assert.rejects(openPlaySlot('seoul',file('bad'),root),/PRIVATE_DIRECTORY/);
  const shared=join(root,'private'), replica=join(root,'offline');
  mkdirSync(shared);
  mkdirSync(replica);
  const open=(device,folder=shared)=>openPlaySlot('부산',folder,join(root,'device-'+device));
  const web=await open('web');
  assert.equal(web.exchangeOnOpen,'current');
  await web.save(wallet(15000));
  assert.equal(await web.finishExchange(),'published');
  const pc=await open('pc');
  assert.equal(pc.exchangeOnOpen,'received');
  assert.equal(balance(pc),15000);
  for(let i=0;i<8;i++) await pc.save(wallet(15000-100*i));
  assert.equal(await pc.finishExchange(),'published');
  const back=await open('web');
  assert.equal(balance(back),14300);
  assert.equal(await back.finishExchange(),'current');
  const history=join(shared,'KO-OP-부산'), away=join(replica,'KO-OP-부산');
  const list=()=>readdirSync(history).sort();
  assert.equal(list().length,2);
  mkdirSync(away);
  const mirror=name=>copyFileSync(join(history,name),join(away,name));
  // Another device may receive the latest file before the older one.
  mirror(list()[1]);
  await assert.rejects(open('laptop',replica),/Incomplete/);
  mirror(list()[0]);
  const laptop=await open('laptop',replica);
  await laptop.save(wallet(13000));
  await laptop.finishExchange();
  // Both players started at the same point. Do not add up their money.
  await pc.save(wallet(14100));
  await pc.finishExchange();
  await back.save(wallet(14200));
  await assert.rejects(back.finishExchange(),/Different play histories/);
  assert.equal(balance(await profile('부산','device-web')),14200);
  assert.equal(balance(await open('pc')),14100);
  // A file service delivering two versions of turn three cannot overwrite
  // either. A new device must refuse to pick a winner automatically.
  const fork=readdirSync(away).sort().at(-1);
  assert.notEqual(fork,list()[2]);
  copyFileSync(join(away,fork),join(history,fork));
  assert.equal(list().length,4);
  await assert.rejects(open('laptop'),/conflicting/);
  assert.equal(balance(await profile('부산','device-laptop')),13000);
  assert.equal(balance(await profile('부산','device-pc')),14100);
  console.log('[PASS] Private folder return trip, out-of-order copies and concurrent offline sessions');
  console.log('[PASS] Slot return trip, long session, divergent edits, same-device race, private fields and interrupted save');
} finally { rmSync(root,{recursive:true,force:true}); }
