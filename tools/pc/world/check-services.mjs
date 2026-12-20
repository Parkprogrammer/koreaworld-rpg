// Original panels in a disposable game. The desktop presents them from
// the same page. This test exercises the web commands, not a native renderer.
import assert from 'node:assert/strict';
import { QUEST,PHONE } from '../life-state.mjs';
import { purchase } from './purchase.mjs';
import { taxiTrip } from './work-trip.mjs';

export async function checkServices(page,probe) {
  const work=await page.evaluate(taxiTrip,{quest:QUEST});
  assert.equal(work.completed,1);
  console.log('Taxi cancellation, pickup and single fare',work);
  await probe?.end('jobs');
  const receipt=await page.evaluate(purchase,{quest:QUEST});
  assert.ok(receipt.month.n>0 && receipt.receipt[3]===receipt.amount);
  console.log('Store cancellation, duplicate confirm and single charge',receipt.amount);
  await probe?.end('purchase');

  const show=css=>page.locator(css).waitFor({state:'visible',timeout:30000});
  const close=css=>page.locator(css).waitFor({state:'hidden',timeout:30000});
  const press=async css=>{
    await show(css);
    await page.locator(css).click({timeout:30000});
  };
  await page.evaluate(async()=>{(await window.__game.phone()).go('pay');});
  const wallet='#ph.on [data-page=pay] .balance';
  await show(wallet);
  const gift=await page.evaluate(async()=> (await (await fetch('data/phone.json')).json()).fare.gift);
  const balance=receipt.balance+gift;
  const checkBalance=async()=>{
    await page.waitForFunction(({wallet,value,key})=>{
      const status=window.__game.quests.stats();
      return status.won===value && JSON.parse(localStorage.getItem(key)).won===value &&
        document.querySelector(wallet)?.textContent.includes(value.toLocaleString());
    },{wallet,value:balance,key:QUEST},{timeout:30000});
    await page.evaluate(async()=>{(await window.__game.phone()).close();});
    await close('#ph:is(.on,.pending,.stowing)');
  };
  await checkBalance();
  assert.equal(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)).gift,PHONE),1);
  await page.evaluate(async()=>{(await window.__game.phone()).go('pay');});
  await checkBalance();
  console.log('Wallet includes one activation credit after two opens',gift);
  await probe?.end('phone');

  await press('#menu-btn');
  await press('#ui-menu.open [data-t="places"]');
  await show('#ui-menu.open [data-p="places"]:not([hidden])');
  await press('#ui-menu.open .ui-x');
  await close('#ui-menu.open');
  await probe?.end('places');
  await press('#mini');
  await show('#bigmap[open] #bigc');
  assert.ok(await page.locator('#map-fast').isChecked());
  await press('label:has(#map-details)');
  assert.ok(await page.locator('#map-details').isChecked());
  await probe?.end('map');
  const field=page.locator('#map-inp');
  await field.fill('서울역');
  const result=page.locator('#map-chips button').filter({hasText:'서울역'}).first();
  await result.click({timeout:30000});
  await show('#ui-place[open] #up-route');
  await press('#up-close');
  await close('#ui-place[open]');
  assert.ok(await page.locator('#map-details').isChecked());
  await press('#bigmap .map-x');
  await close('#bigmap[open]');
  console.log('Places, Seoul Station search and return to map');
  await probe?.end('search');
}
