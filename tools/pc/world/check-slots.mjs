// Manual end-to-end check with a synthetic resident and two independent
// loopback origins. No existing profile or browser session is read.
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { seedOf,swap } from '../../../public/god/body.js';
import { FUEL,BATT } from '../../../public/app-ext/fleet.js';
import { planAt } from '../../../public/npc/core.js';
import { noteAdvance,paidIv,slotReward } from '../../../public/npc/life-pay.js';
import { logSpend } from '../../../public/lib/spend-log.js';
import { ACTIVE,RESUME,QUEST,sampleStorage } from '../life-state.mjs';
import { regions,residents } from './nation.mjs';
import { playGame } from './session.mjs';

import { launchLocal } from './checkpoint.mjs';
import { openSlot } from './slots.mjs';
import { openPlaySlot } from './exchange.mjs';
import { installBody } from './link.mjs';
import { worldFrame } from './frame.mjs';
import { JOURNEY,FLIGHT } from './progress.mjs';
import { REWARD } from '../../../public/journey/city-discovery.js';

const local=()=>playGame({pack:process.env.KOOP_TEST_PACK,built:process.argv.includes('--built')});
const root=mkdtempSync(join(tmpdir(),'KO-OP handoff '));
const storage=values=>({
  getItem:k=>values[k]??null,
  setItem:(k,v)=>{values[k]=String(v);},
  removeItem:k=>{delete values[k];}
});
const now=Date.now();
const resident=residents(regions.find(r=>r.sido==='부산').key,now)
  .find(n=>n.age>25 && n.age<50 && n.anchors?.home && n.plan?.length);
const initial=storage({});
swap(initial,resident.uuid,()=>seedOf(resident,{},now),now);
initial.setItem(ACTIVE,resident.uuid);
const {lat,lon}=resident.anchors.home;
const expectedWon=432100+REWARD.arrive[1]+REWARD.spot[1];
// A workday at home can finish an actual schedule slot on arrival.
const block=planAt(resident,12.5);
const homeXp=block[2]==='home_rest' && block[3]==='home'?slotReward(block[2]).xp:0;
const expectedXp=123+REWARD.arrive[0]+REWARD.spot[0]+homeXp;
let firstStamp,native,hover,portrait;
initial.setItem(RESUME,JSON.stringify({u:resident.uuid,nm:resident.displayName,
  pl:resident.district,h:12.5,t:now,lat,lon}));
initial.setItem(QUEST,JSON.stringify({won:432100,xp:123}));
noteAdvance(10320,initial,'day-test',[[8,9]]);
logSpend('☕','동네 카페',3000,now,initial);

let browser;
async function closeTab(page) {
  // An ordinary window close asks the document to unload. Playwright's
  // default hard close may destroy a busy WebGL renderer before pagehide.
  await Promise.all([page.waitForEvent('close'),page.close({runBeforeUnload:true})]);
}

async function visit(slot,byTab) {
  const server=await local();
  const origin=JSON.parse(slot.rows[RESUME]);
  let page;
  try {
    const session=await launchLocal(browser,server.url,slot,
      {viewport:{width:960,height:600},timezoneId:'Asia/Seoul',locale:'ko-KR',reducedMotion:'reduce'});
    page=session.page;
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.setDefaultTimeout(120000);
    await page.addInitScript(()=>{
      localStorage.setItem('seoulworld.ui.v1','{"guide":1}');
      localStorage.setItem('unrelated','private');
    });
    await page.goto(session.start+'&lang=ko',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__game && document.querySelector('#start').style.display==='block');
    const label=await page.locator('#start').innerText();
    assert.match(label,/이어서 살기/);
    assert.ok(label.includes(resident.displayName));
    const boot=await page.evaluate(({lat,lon})=>{
      const {st,manifest:{origin:o}}=window.__game;
      return Math.hypot(st.pos.x-(lon-o.lon)*o.kx,st.pos.z-(o.lat-lat)*o.kz);
    },origin);
    console.log('Initial position error',boot,'m');
    assert.ok(boot<.1);
    await page.evaluate(()=>{
      window.__game.env.setQuality('low');
      window.__game.renderer.setPixelRatio(.25);
    });
    await page.click('#start');
    await page.waitForFunction(()=>window.__game.worldFrames>1 &&
      getComputedStyle(document.querySelector('#loading')).display==='none');
    if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
    await page.waitForFunction(id=>window.__game.npc?.life?.n?.uuid===id,resident.uuid);
    await page.evaluate(installBody);
    const live=await page.evaluate(worldFrame);
    assert.ok(!JSON.stringify(live).includes(resident.uuid));
    if (!hover) {
      portrait={model:live.player.model,scale:live.player.scale};
      console.log('Walking body',portrait);
    }
    if (hover) {
      await page.waitForFunction(()=>window.__game.st.mode==='fly',null,{timeout:10000});
      const pose=await page.evaluate(()=>{
        const {mode,pos,flyVel,yaw}=window.__game.st;
        return {mode,alt:pos.y,speed:flyVel.length(),yaw};
      });
      assert.equal(pose.mode,'fly');
      assert.ok(Math.abs(pose.alt-hover.alt)<.01 && pose.speed<.01);
      assert.ok(Math.abs(pose.yaw-hover.yaw)<.001);
      console.log('Resumed above Busan',pose);
    }
    await page.waitForFunction(key=>window.__game.quests?.state?.xp>=key,expectedXp);
    await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)||'{}').cities?.['부산'],JOURNEY);
    // A regenerated arrival might otherwise be queued just after checking
    // the restored wallet. Exercise the game's real discovery tick.
    await page.evaluate(async()=>{
      const g=window.__game, city=await g.loadCities();
      city.tick(g.st.pos.x,g.st.pos.z);
    });
    const amounts=await page.evaluate(async()=>{
      const {fuelLoadBy,battLoadBy}=await import('/app-ext/fleet.js');
      return [fuelLoadBy('sedan_c'),battLoadBy('suv_ev')];
    });
    assert.deepEqual(amounts,[17.456789,42.2026]);
    const info=await page.evaluate(key=>({
      frames:window.__game.worldFrames,
      balance:JSON.parse(localStorage.getItem(key)).won,
      live:window.__game.quests.state.won,
      xp:window.__game.quests.state.xp
    }),QUEST);
    assert.equal(info.balance,expectedWon);
    assert.equal(info.live,expectedWon);
    assert.equal(info.xp,expectedXp);
    console.log('Resumed a Busan resident',info,byTab?'close tab':'close sidecar');
    // Test both the user closing the tab and the UE process exiting.
    if (byTab) await closeTab(page);
    await session.finish();
    assert.deepEqual(errors,[]);
    const rows=slot.rows;
    assert.equal(rows[ACTIVE],resident.uuid);
    assert.equal(JSON.parse(rows[RESUME]).u,resident.uuid);
    assert.equal(JSON.parse(rows[QUEST]).won,expectedWon);
    assert.deepEqual(paidIv('day-test',storage(rows)),[[8,9]]);
    if (homeXp) {
      const progress=JSON.parse(rows['seoulworld-rpg.life.v1']).autoOrders;
      assert.equal(progress.uuid,resident.uuid);
      assert.equal(progress.slots.filter(s=>s===JSON.stringify(block.slice(0,4))).length,1);
    }
    assert.equal(rows.unrelated,undefined);
    assert.equal(JSON.parse(rows[QUEST]).xp,expectedXp);
    const ledger=JSON.parse(rows[JOURNEY]);
    const stamps=[ledger.cities['부산'],ledger.spots['부산/부산 해운대해수욕장']];
    assert.ok(stamps.every(Number.isFinite));
    if (byTab) firstStamp=stamps;
    else assert.deepEqual(stamps,firstStamp);
    const delta=JSON.parse(rows[RESUME]);
    if (native) {
      const error=Math.hypot((delta.lat-native.lat)*111000,(delta.lon-native.lon)*91000);
      console.log('Distance from last native fix',error,'m');
      assert.ok(error<.1);
      const airborne=JSON.parse(rows[FLIGHT]);
      assert.ok(Math.abs(airborne.alt-hover.alt)<.01);
    } else {
      assert.ok(Math.hypot((delta.lat-origin.lat)*111000,(delta.lon-origin.lon)*91000)<.1);
      assert.equal(rows[FLIGHT],undefined);
    }
    console.log('After pagehide',delta.h,Math.round(Math.hypot((delta.lat-lat)*111000,(delta.lon-lon)*91000)),'m');
  } finally {
    await page?.context().close();
    await server.close();
  }
}
async function refusePartialSnapshot(slot) {
  const server=await local();
  const before=slot.revision;
  let page;
  try {
    const session=await launchLocal(browser,server.url,slot);
    page=session.page;
    await page.route(session.start,r=>r.fulfill({contentType:'text/html',body:'<!doctype html>'}));
    await page.goto(session.start);
    await page.evaluate(key=>{
      addEventListener('koop:body-save',event=>{
        localStorage.setItem(key,'{"won":1}');
        event.preventDefault();
      });
    },QUEST);
    await closeTab(page);
    await assert.rejects(session.finish(),/Incomplete body snapshot/);
    assert.equal(slot.revision,before);
    console.log('[PASS] A cancelled flush leaves the previous slot intact');
  } finally {
    await page?.context().close();
    await server.close();
  }
}

try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
    args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
  const across=process.argv.includes('--motion');
  const open=device=>openPlaySlot('부산',root,join(root,device));
  const left=across?await open('web'):await openSlot('web',root);
  const vehicles={[FUEL.keyBy]:JSON.stringify({sedan_c:17.456789}),
    [BATT.keyBy]:JSON.stringify({suv_ev:42.2026})};
  await left.save({...sampleStorage(initial),...vehicles});
  await visit(left,true);
  if (across) {
    assert.equal(await left.finishExchange(),'published');
    const right=await open('pc');
    assert.equal(right.exchangeOnOpen,'received');
    const {travel}=await import('./test-trip.mjs');
    const trip=await travel(right,root,Date.now());
    assert.deepEqual([trip.won,trip.xp],[0,0]);
    assert.deepEqual({model:trip.model,scale:trip.scale},portrait);
    native=trip.after;
    hover=trip.flight;
    console.log('Independent movement',trip.horizontal,'m without a browser renderer');
    assert.equal(await right.finishExchange(),'published');
    const home=await open('web');
    assert.equal(home.revision,right.revision);
    await visit(home,false);
    assert.equal(await home.finishExchange(),'published');
    const pc=await open('pc');
    assert.equal(home.revision,pc.revision);
    assert.equal(JSON.parse(pc.rows[FLIGHT]).alt,hover.alt);
    await refusePartialSnapshot(home);
    console.log('[PASS] Web to PC to web to PC through one private folder');
  } else {
    const go=join(root,'go.json'),back=join(root,'back.json');
    left.exportTo(go);
    const right=await openSlot('pc',root);
    await right.importFrom(go);
    await visit(right,false);
    right.exportTo(back);
    await left.importFrom(back);
    assert.equal(left.revision,right.revision);
    await refusePartialSnapshot(left);
  }
  console.log('[PASS] Two local game origins, same body, location, wallet and paid interval');
} finally {
  await browser?.close();
  rmSync(root,{recursive:true,force:true});
}
