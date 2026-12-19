// Exercise the same running world as the layout scanner. No reference images.
import assert from 'node:assert/strict';

export async function checkWalk(page, touch) {
  await page.waitForFunction(() => window.__game.st.mode === 'walk' &&
    !document.body.matches('.ui-modal,.ui-quiet,.map-open') && !document.querySelector('#ui-menu.open,#ph.on,#ph.stowing,#ph.pending'),
  null, { timeout: 15000 });
  await page.locator(touch ? '#mb-stick' : '#menu-btn').waitFor({ state: 'visible', timeout: 10000 });
  await page.evaluate(touch => {
    const controls = touch ? ['#mb-stick', '#mb-btn-jump'] : ['#menu-btn'];
    for (const sel of controls) {
      const el = window.__uo.shown(sel);
      const { x, y, width, height } = el.getBoundingClientRect();
      const cx = x + width / 2, cy = y + height / 2;
      if (x < 0 || y < 0 || x + width > innerWidth || y + height > innerHeight ||
          !el.contains(document.elementFromPoint(cx, cy))) throw Error('unreachable after close: ' + sel);
      if (touch && (cy < innerHeight / 2 || (cx < innerWidth / 2) !== (sel === '#mb-stick')))
        throw Error('walking control in wrong corner: ' + sel);
    }
  }, touch);
}

// Tap the real toolbar entries in their shared PC / touch order, not a game API.
export async function checkScreens(page, touch, sample) {
  const tools = page.locator((touch ? '#mb-top' : '#topbar') + ' > .explore-tool');
  const press = locator => touch ? locator.tap({ timeout: 45000 }) : locator.click({ timeout: 45000 });
  const screens = [
    ['life', '#life-win .lf-x'], ['people', '#npc-drawer #ni-close'],
    ['quests', '#quest-modal .qclose'], ['search', '#sw-srch #sw-x'],
  ];
  for (const [i, [name, close]] of screens.entries()) {
    await press(tools.nth(i));
    const button = page.locator(close);
    await button.waitFor({ timeout: 30000 });
    await sample(name);
    // The live stats view rebuilds its close button while updating. Use a
    // real pointer at the visible button centre, independent of DOM identity.
    const { x, y } = await page.waitForFunction(sel => {
      const el = document.querySelector(sel);
      if (!el) return false;
      const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      return el.contains(document.elementFromPoint(x, y)) && { x, y };
    }, close, { timeout: 20000 }).then(handle => handle.jsonValue());
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y);
    await button.waitFor({ state: 'hidden', timeout: 15000 });
    await checkWalk(page, touch);
  }
}

// Run the real station update at a known station in both states. An empty
// street or CSS hiding the legacy prompt must not make this test pass.
export async function checkStation(page, driving) {
  await page.waitForFunction(() => window.__game.subway?.nearestStation, null, { timeout: 30000 });
  await page.evaluate(driving => {
    const { st, subway } = window.__game;
    const prompt = document.querySelector('#seoul-metro-prompt');
    if (!prompt || st.mode !== (driving ? 'drive' : 'walk')) throw Error('station setup failed');
    try {
      subway.update(0, subway.nearestStation);
      if (subway.nearestDist >= 45 || (prompt.style.display === 'block') !== !driving)
        throw Error('unexpected station action in ' + st.mode);
      if (driving && (prompt.getClientRects().length || document.querySelector('#explore-use:not([hidden])')))
        throw Error('station prompt or walking interaction while driving');
    } finally {
      subway.update(0, st.pos);
    }
  }, driving);
}

const extras = ['#mb-ctx .mb-cap:not(#mb-btn-view)', '#mb-btn-view', '#mb-btn-veh-cycle', '#mb-btn-auto'];
export async function checkDriving(page, touch, racing) {
  const check = (sel, visible) => page.locator(sel).waitFor({
    state: visible ? 'visible' : 'hidden', timeout: 15000,
  });
  await check('#speed', true);
  await check('#speed .nitro', racing);
  if (touch) {
    for (const control of extras) {
      assert.equal(await page.locator(control).count(), 1, 'missing driving control ' + control);
      await check(control, !racing);
    }
    await check('#mb-gas', true);
    await check('#mb-btn-jump', true);
  }
  assert.equal(await page.evaluate(() => window.__game.st.mode), 'drive');
}

export async function checkRace(page, touch, sample) {
  await page.evaluate(async () => { await window.__game.startRace(undefined, { skipCountdown: true }); });
  await checkDriving(page, touch, true);
  const menu = page.locator('#rc-act summary');
  const press = async locator => touch ? locator.tap({ timeout: 15000 }) : locator.click({ timeout: 15000 });
  await menu.waitFor({ timeout: 15000 });
  await sample('race');
  await press(menu);
  await page.locator('#rc-r').waitFor({ timeout: 10000 });
  await sample('race-options');
  await page.evaluate(() => { window.__uo.tag = 'race-ended'; });
  await press(page.locator('#rc-x'));
  await page.locator('#rc-hud').waitFor({ state: 'hidden', timeout: 15000 });
  await checkDriving(page, touch, false);
  await sample('race-ended');
  // This timed reward may already have expired on a slow runner. Exercise
  // the full slot even if the district was previously discovered.
  await page.locator('#gov-chip').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => {
    const chip = document.querySelector('#gov-chip');
    const previous = chip.getAttribute('style'), wasOn = chip.classList.contains('on');
    try {
      chip.classList.add('on');
      chip.style.cssText = 'transition:none;width:260px;height:56px';
      window.__uo.tag = 'district-after-race';
      window.__uo.scan();
    } finally {
      chip.classList.toggle('on', wasOn);
      if (previous === null) chip.removeAttribute('style');
      else chip.setAttribute('style', previous);
    }
  });
}

export async function checkHome(page, touch, sample) {
  await page.evaluate(async () => {
    if (document.querySelector('#hud.xp')) document.querySelector('#where').click();
    const ready = window.__game.enterHome();
    const loading = document.querySelector('#room-transition[open]');
    if (!loading?.querySelector('[role=status]')?.textContent || !loading.querySelector('strong')?.textContent)
      throw Error('missing home loading screen');
    await ready;
    if (loading.isConnected) throw Error('home loading screen did not close');
  });
  const exit = page.locator('body.hm-in #hm-ui [data-u="0"]');
  await exit.waitFor({ timeout: 30000 });
  await page.locator('#mini').waitFor({ timeout: 10000 });
  await sample('home');
  if (touch) await exit.tap({ timeout: 15000 });
  else await exit.click({ timeout: 15000 });
  await page.locator('body.hm-in').waitFor({ state: 'detached', timeout: 15000 });
  await checkWalk(page, touch);
}
