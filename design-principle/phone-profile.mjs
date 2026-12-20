// Keep the portrait and counters fixed while comparing a long English name.
export const views = { mobile: [390, 664, true] };

export async function run({ page, url, side, capture }) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', {get: () => false}));
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({status: 200, body: '', contentType: 'text/css'}));
  await page.goto(new URL('?touch=1&lowspec=1&lang=en', url).href, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, {timeout: 120000});
  await page.locator('#ld-who .wh-c').first().tap();
  await page.locator('#start').tap();
  await page.locator('#life-pill .explore-name').waitFor({state: 'attached', timeout: 120000});
  await page.locator('#nw-pill').waitFor({state: 'attached', timeout: 60000});
  // Freeze the two real controls and their loaded styles for the comparison.
  // This leaves out the intro dialog backdrop and the running simulation.
  await page.waitForFunction(() => document.querySelector('#ui-clock') && document.querySelector('#hud-time #nw-pill'));
  const fixture = await page.evaluate(() => {
    const local = [...document.styleSheets].filter(s => !s.href || new URL(s.href).origin === location.origin);
    const css = local.map(sheet => [...sheet.cssRules].map(r => r.cssText).join('\n')).join('\n');
    const controls = ['hud-time', 'life-pill'].map(id => document.getElementById(id).outerHTML).join('');
    return { css, controls, root: document.documentElement.style.cssText, style: document.body.style.cssText };
  });
  await page.goto('about:blank');
  await page.setContent('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><body>' + fixture.controls);
  await page.addStyleTag({content: fixture.css});
  await page.evaluate(({root, style}) => {
    document.documentElement.style.cssText = root;
    document.body.className = 'mb-touch mb-port explore nearby-mode';
    document.body.style.cssText = style;
  }, fixture);
  await page.addStyleTag({content: `html, body, #life-pill, #hud-time, .explore-name, .explore-name *, #ui-clock, #nw-pill {opacity:1 !important;visibility:visible !important;}
    #life-pill, #hud-time, #hud-time #nw-pill, #hud-time #ui-clock { animation: none !important; transition: none !important; }
    #life-pill canvas { opacity: 0 !important; } .life-meters { visibility: hidden !important; }`});
  for (const width of [320, 360, 375, 430, 390]) {
    await page.setViewportSize({width, height: 664});
    await page.waitForTimeout(350);
    const gap = await page.evaluate(() => {
      const el = sel => document.querySelector(sel);
      el('#ui-clock').hidden = el('#nw-pill').hidden = el('#life-pill canvas').hidden = false;
      el('#ui-clock').textContent = '🌅 08:49';
      el('#nw-pill').textContent = '📰 1';
      el('.explore-name span').textContent = 'Kang Haechang';
      el('.explore-name b').textContent = 'Lv.1';
      const time = el('#hud-time').getBoundingClientRect(), life = el('#life-pill').getBoundingClientRect();
      if (!time.width || !life.width || !el('.explore-name').checkVisibility({opacityProperty: true, visibilityProperty: true})) throw Error('Missing time or profile ' + JSON.stringify([time, life, document.body.className]));
      return life.left - time.right;
    });
    console.log(side, width, gap);
    if (side === 'after' && gap < 0) throw Error('Name obscures news');
  }
  await capture('profile', '#hud-time, #life-pill');
}
