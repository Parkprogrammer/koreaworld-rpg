// Verify the checks themselves with controlled browser regressions.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { measureDesign } from './ui-design-check.mjs';
import { checkStation, checkWalk } from './ui-interaction-check.mjs';

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true });
  await page.setContent(`<!doctype html><body class="mb-touch">
    <div id="ui-menu"><div class="ui-acts"><button class="ui-b pri">Open</button></div></div>
    <div id="mb-stick"></div><div id="mb-btn-jump"></div>
    <div id="seoul-metro-prompt" hidden></div>
    <style>
      button { font: 14px system-ui; width: 64px; height: 44px; }
      #mb-stick,#mb-btn-jump { position: fixed; bottom: 20px; width: 64px; height: 64px; }
      #mb-btn-jump { right: 12px; }
    </style>`);
  await page.addStyleTag({ path: 'public/ui/controls.css' });
  const audit = () => page.evaluate(measureDesign, true);
  assert.deepEqual(await audit(), { count: 1, warnings: [] });
  await page.addStyleTag({ content: '#ui-menu button { height: 40px; font-size: 11px } body { --task-sky: red }' });
  await page.locator('button').evaluate(b => b.className = '');
  const { warnings } = await audit();
  for (const issue of ['44x44', 'font 11px', '--task-sky', 'shared menu control'])
    assert.ok(warnings.some(w => w.includes(issue)), issue + JSON.stringify(warnings));

  await page.evaluate(() => {
    window.__uo = { shown: sel => document.querySelector(sel) };
    window.__game = { st: { mode: 'walk' }, subway: {
      nearestStation: {}, nearestDist: 0,
      update() { document.querySelector('#seoul-metro-prompt').style.display = 'block'; },
    } };
  });
  await checkWalk(page, true);
  await page.addStyleTag({ content: 'body::after { content:""; position:fixed; inset:0 }' });
  await assert.rejects(checkWalk(page, true), /unreachable/);
  await checkStation(page, false);
  await page.evaluate(() => { window.__game.st.mode = 'drive'; });
  await assert.rejects(checkStation(page, true), /unexpected station action/);
  console.log('UI quality self-test passed');
} finally {
  await browser.close();
}
