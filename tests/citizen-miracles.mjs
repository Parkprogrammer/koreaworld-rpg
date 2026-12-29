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

// Optional manual stress run. Supply the same checkout root URL used by the visual comparison.
// Collect after closing. Browser code caches can grow, so gate on retained UI and listeners,
// and show post-GC heap size as a measurement rather than a fixed limit across Chromium builds.
if (process.argv.includes('--browser')) {
  const url = process.argv[process.argv.indexOf('--browser')+1];
  if (!url?.startsWith('http')) throw Error('Use --browser <checkout root URL>');
  const { chromium } = await import('playwright');
  const { setup, views } = await import('../design-principle/citizen-miracles.mjs');
  const browser = await chromium.launch({ executablePath:process.env.CHROME_PATH || undefined });
  try {
    for (const lang of ['ko','en']) {
      const page = await browser.newPage({ viewport:{width:390,height:844}, hasTouch:true, isMobile:true, reducedMotion:'reduce' });
      const requests = [], errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('request', r => {
        const path = new URL(r.url()).pathname;
        if (/\/god\/(?:miracle(?:-view)?\.js|prayer\.js|prayers\.json)$/.test(path)) requests.push(path);
      });
      await setup(page,url,true);
      if (lang === 'en') {
        await page.addScriptTag({url:'i18n/i18n.js'});
        await page.evaluate(() => window.__i18n.enable());
      }
      await page.evaluate(() => window.__game.ui.close());
      // Install Playwright's selector helpers before measuring the first page.
      await page.locator('#mb-btn-power').waitFor();
      const cdp = await page.context().newCDPSession(page);
      async function sample(round) {
        await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
        await cdp.send('HeapProfiler.collectGarbage');
        const { nodes, jsEventListeners } = await cdp.send('Memory.getDOMCounters');
        const { usedSize } = await cdp.send('Runtime.getHeapUsage');
        console.log(lang, { round, nodes, jsEventListeners, usedSize });
        return { nodes, jsEventListeners };
      }
      await sample(0);
      assert.deepEqual(requests,[]);
      let warm;
      for (let i = 1; i <= 120; ++i) {
        await page.evaluate(() => window.__god.miracle(document.getElementById('mb-btn-power')));
        await page.locator('#god-miracle fieldset').waitFor({ timeout:10000 });
        await page.evaluate(async i => {
          const dialog = document.getElementById('god-miracle'), state = window.__game.life.state;
          const before = state.miracle, ok = dialog.querySelector('button.primary');
          const confirm = i % 2 === 0;
          if (i > 2 && !dialog.querySelector('.yesterday')) throw Error('Missing follow-up');
          dialog.querySelectorAll('input')[Math.floor(i / 2) % 2].click();
          if (confirm) {
            ok.click();
            ok.click();
            if (before === state.miracle || !dialog.classList.contains('answered')) throw Error('Grant failed');
          }
          dialog.querySelector('header button').click();
          if (!confirm && before !== state.miracle) throw Error('Cancelling spent the wish');
          if (dialog.isConnected) throw Error('Dialog still mounted');
          if (confirm) (await import('./lib/game-day.js')).nextGameDay();
        },i);
        if (i === 20) warm = await sample(i);
      }
      const end = await sample(120);
      assert.ok(end.nodes <= warm.nodes && end.jsEventListeners <= warm.jsEventListeners);
      assert.equal(requests.filter(p => p.endsWith('.js')).length,3);
      // Adding a fifth power must leave the other four tappable on short and narrow screens.
      const power = page.locator('#mb-btn-power');
      for (const [width,height] of [views.compact, [320,480], views.landscape, views.fold]) {
        await page.setViewportSize({ width,height });
        await page.evaluate(() => window.__game.mobile.update(0));
        await power.tap();
        const visible = await page.locator('#mb-powers button').evaluateAll(buttons => buttons.filter(b => {
          const r = b.getBoundingClientRect();
          return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight &&
            r.height >= 44 && b.scrollWidth <= b.clientWidth &&
            b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
        }).map(b => b.dataset.power));
        assert.deepEqual(visible, ['suit','warp','time','sky','miracle'], lang+' '+width+'x'+height);
        await page.locator('#mb-powers [data-power=miracle]').tap();
        const dialog = page.locator('#god-miracle');
        await dialog.locator('label').first().tap();
        assert.ok(await dialog.locator('button.primary').evaluate(b => {
          const r = b.getBoundingClientRect();
          return [r.top + 1, r.bottom - 1].every(y => b.contains(document.elementFromPoint(r.left + r.width / 2, y)));
        }), 'Confirm is clipped at '+width+'x'+height);
        await dialog.locator('footer button').first().tap();
      }
      // A phone may dispatch its compatibility click much later than pointerup.
      // The same tap must not toggle twice, nor swallow the next keyboard press.
      await page.clock.install();
      const point = { pointerType:'touch', pointerId:2 };
      await power.dispatchEvent('pointerdown', point);
      await power.dispatchEvent('pointerup', point);
      await page.clock.fastForward(900);
      await power.dispatchEvent('click', { ...point, detail:1 });
      assert.equal(await power.getAttribute('aria-expanded'), 'true', 'a delayed click closed Powers');
      await power.tap();
      assert.equal(await power.getAttribute('aria-expanded'), 'false');
      await power.press('Enter');
      assert.equal(await power.getAttribute('aria-expanded'), 'true', 'Enter after a touch was ignored');
      await power.press('Space');
      assert.equal(await power.getAttribute('aria-expanded'), 'false');
      assert.deepEqual(errors,[]);
      await page.close();
    }
    console.log('[PASS] On-demand loading, 120 open/close cycles per language, no retained UI or handlers, five reachable powers, delayed taps and keyboard input');
  } finally { await browser.close(); }
}
