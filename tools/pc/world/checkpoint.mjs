// One disposable Playwright context and one loopback origin. Keep browser
// cookies, preferences and logins out of both the player and the body.
import { slotKeys } from './progress.mjs';
import { localOnly } from './session.mjs';

export async function launchLocal(browser,url,slot,options={}) {
  if (!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(url)) throw Error('Expected loopback');
  const storageState=slot && {cookies:[],origins:[{origin:new URL(url).origin,
    localStorage:Object.entries(slot.rows).map(([name,value])=>({name,value}))}]};
  const context=await browser.newContext({...options,viewport:options.viewport??null,
    serviceWorkers:'block',storageState});
  await localOnly(context,url);
  const page=await context.newPage();
  // A failed body flush can leave half of a wallet or a receipt updated.
  // Require positive confirmation even if the user closed the original tab.
  const seal='koop.checkpoint.'+crypto.randomUUID();
  if (slot) await page.addInitScript(({origin,seal})=>{
    if (location.origin!==origin || window!==window.top || location.pathname!=='/') return;
    localStorage.removeItem(seal);
    function checkpoint() {
      // A window close can destroy a busy WebGL process before pagehide.
      // Flush before teardown, then again on a normal navigation. A failed
      // first write must never be hidden by a later listener.
      if (localStorage.getItem(seal)==='blocked') return;
      localStorage.setItem(seal,'blocked');
      const saved=dispatchEvent(new CustomEvent('koop:body-save',{cancelable:true}));
      if (saved) localStorage.setItem(seal,'ok');
    }
    addEventListener('beforeunload',checkpoint,{capture:true});
    addEventListener('pagehide',checkpoint,{capture:true});
  },{origin:new URL(url).origin,seal});
  const blank=url+'__slot_'+crypto.randomUUID();
  // Navigating here runs the game's normal pagehide handlers. If the user
  // has already closed the tab, read the same context from an inert page.
  if (slot) await context.route(blank,r=>r.fulfill({status:200,contentType:'text/html',
      headers:{'Content-Security-Policy':"default-src 'none'"},body:'<!doctype html>'}));
  // Avoid sampling mid-swap or between the wallet and a receipt. Only
  // persist a complete pagehide snapshot after a normal shutdown.
  async function finish() {
    if (!slot) return;
    try {
      const reader=page.isClosed() ? await context.newPage() : page;
      await reader.goto(blank,{waitUntil:'domcontentloaded',timeout:15000});
      // A close notification can beat the old renderer's pagehide task.
      // Do not treat a missing signal as a successful flush.
      await reader.waitForFunction(key=>localStorage.getItem(key)!==null,seal,
        {polling:50,timeout:8000}).catch(error=>{
          if (error.name!=='TimeoutError') throw error;
          throw Error('No body snapshot received, local slot unchanged');
        });
      const rows=await reader.evaluate(({origin,keys,seal})=>{
        if (location.origin!==origin) throw Error('Wrong game origin');
        if (localStorage.getItem(seal)!=='ok') throw Error('Incomplete body snapshot, local slot unchanged');
        return Object.fromEntries(keys.map(key=>[key,localStorage.getItem(key)]).filter(([,v])=>v!==null));
      },{origin:new URL(url).origin,keys:slotKeys,seal});
      if (Object.keys(rows).length) await slot.save(rows);
    } catch (error) {
      if (error.message==='KO-OP life: no body state') return;
      throw error;
    }
  }
  return {page,finish,start:slot ? url+'?spawn=life' : url};
}
