// Temporary, synthetic saves only. No access to a player's data directory.
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { QUEST, PHONE, ACTIVE } from '../life-state.mjs';
import { openSlot,openTransfer } from './slots.mjs';

const root=mkdtempSync(join(tmpdir(),'KO-OP slots '));
const profile=(name,machine='a')=>openSlot(name,join(root,machine));
const file=name=>join(root,name+'.json');
const wallet=won=>({[QUEST]:JSON.stringify({won,xp:22}),[PHONE]:'{"ct":[],"wall":"private"}'});
const balance=slot=>JSON.parse(slot.rows[QUEST]).won;

try {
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

  const outgoing=JSON.parse(readFileSync(file('fork')));
  for (const broken of [{...outgoing,parents:[]},{...outgoing,version:42},
      {...outgoing,life:{...outgoing.life,rows:wallet(99999)}},{...outgoing,extra:1}]) {
    writeFileSync(file('bad'),JSON.stringify(broken));
    await assert.rejects(openTransfer(file('bad')));
  }
  writeFileSync(c.latest,'{"partial":');
  await assert.rejects(profile('복구'));
  console.log('[PASS] Slot return trip, long session, divergent edits, same-device race, private fields and interrupted save');
} finally { rmSync(root,{recursive:true,force:true}); }
