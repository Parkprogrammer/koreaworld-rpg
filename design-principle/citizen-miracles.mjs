// Serve each revision's checkout root over localhost. Isolate the actual menu, touch controls
// and life module with one fixed citizen. No camera, live NPCs, WebGL or random HUD messages.
export const views = {
  pc:[1280,720,false], mobile:[390,844,true], landscape:[844,390,true],
  compact:[320,440,true], fold:[653,280,true],
};

export async function setup(page, url, touch) {
  const base = new URL('/public/', url).href;
  const html = await (await page.request.get(new URL('/', url).href)).text();
  const skin = html.slice(html.indexOf(':root {'), html.indexOf('canvas#c {'));
  const css = ['/src/mobile-touch','/src/ui/ui','/src/ui/exploration','/src/ui/panels','/src/ui/map',
    'ui/controls','ui/instruments','ui/screens','ui/menus','ui/transport'];
  await page.route(base, r => r.fulfill({ contentType:'text/html', body:`<!doctype html>
    <html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <style>${skin}#god-miracle::backdrop{background:transparent!important}</style>
    ${css.map(p => '<link rel="stylesheet" href="'+p+'.css">').join('')}
    <body class="explore"><div id="ui-menu" role="dialog"><div class="ui-card world">
      <div class="ui-body" data-p="quick"><div class="ui-overview"></div><div class="ui-sections"></div></div>
      <div class="ui-body" data-p="help" hidden></div>
    </div></div></body></html>` }));
  await page.clock.setFixedTime(new Date('2026-12-20T12:15:00Z'));
  await page.goto(base);
  // Reuse the HUD icon definitions from the revision being captured.
  const src = await (await page.request.get(new URL('ui/exploration.js', base).href)).text();
  await page.addScriptTag({content:src.slice(src.indexOf('const draw ='),src.indexOf('const $ =')) +
    'const body=document.body;' + src.slice(src.indexOf('for (const key of Object.keys(draw))'),src.indexOf("body.classList.add('explore')"))});
  await page.evaluate(async ({ touch, html }) => {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const group = doc.querySelector('#ui-god').closest('details');
    group.open = true;
    group.querySelectorAll('.ui-grid,[data-a=door],#ui-goal-shelf').forEach(el => el.remove());
    document.querySelector('.ui-sections').append(group);
    const help = doc.querySelector('#ui-help-empty + details');
    help.open = true;
    document.querySelector('[data-p=help]').append(help);
    const n = { uuid:'kr:10103', displayName:'김지윤', age:31, districtShort:'마포구', rel:[] };
    const st = { mode:'walk', pos:{x:0,y:0,z:0}, onGround:true };
    const menu = document.getElementById('ui-menu');
    const ui = { addBusy() {}, open:() => menu.classList.add('open'), close:() => menu.classList.remove('open') };
    const game = window.__game = { st, npc:{life:{n}}, keys:new Set(), clockH:() => 21.25, ui, ensureUi:async () => ui };
    window.__god = { s:{ a:{possess:1} }, sv() {}, hit(id) { this.s.a[id] = 1; } };
    localStorage.setItem('seoulworld-rpg.life.v1', JSON.stringify({ n:{hun:27,ene:54,fun:75,soc:62,hyg:85} }));
    await (await import('./life/life.js')).createLife({ G:game });
    if (touch) {
      game.mobile = (await import('./mobile/mobile.js')).createMobileTouch({ st, keys:game.keys, env:{}, map:{} });
      game.mobile.update(0);
    }
    (await import('./god/god.js')).menu();
    ui.open();
    await document.fonts.ready;
    group.scrollIntoView({ block:'start' });
  }, { touch, html });
  // Execute only the actual click entry, without boot-time events elsewhere in the enclosing script.
  if (html.includes('window.__god.miracle = ')) {
    const code = html.slice(html.indexOf('const gm = f => import('),html.indexOf('// 카드가 뜰'));
    await page.addScriptTag({ content:code });
  }
}

export async function run({ page, url, device, side, capture }) {
  const touch = views[device][2], before = side === 'before';
  await setup(page, url, touch);
  const press = selector => touch ? page.locator(selector).tap() : page.locator(selector).click();
  const open = async () => {
    if (touch) await press('#mb-btn-power');
    await press(touch ? '[data-power=miracle]' : '[data-gp=miracle]');
  };
  // Two extra sizes exercise wrapping and the shortest three-column touch menu.
  if (device === 'compact' || device === 'fold') {
    await page.evaluate(() => window.__game.ui.close());
    await press('#mb-btn-power');
    await capture('powers','#mb-powers, #mb-btn-power');
    return;
  }
  await capture('menu', '#ui-menu .ui-sections details');
  const tab = help => page.evaluate(help => {
    for (const el of document.querySelectorAll('.ui-body')) el.hidden = (el.dataset.p === 'help') !== help;
  }, help);
  await tab(true);
  await capture('help','#ui-menu [data-p=help] details');
  await tab(false);
  if (touch) {
    await page.evaluate(() => window.__game.ui.close());
    await press('#mb-btn-power');
    await capture('powers','#mb-powers, #mb-btn-power');
  }
  const dialog = '#god-miracle';
  const compare = name => capture(name, dialog, { allowMissing:before });
  if (!before) {
    await press(touch ? '[data-power=miracle]' : '[data-gp=miracle]');
    await press(dialog + ' label:first-of-type');
  }
  await compare('wish');
  if (!before) {
    await press(dialog + ' .primary');
    await page.locator(dialog + '.answered').waitFor();
  }
  await compare('reply');
  if (!before) {
    await press(dialog + ' header button');
    await page.evaluate(async () => {
      (await import('./lib/game-day.js')).nextGameDay();
      window.__game.clockH = () => 10;
    });
    await open();
    await page.locator(dialog + ' .yesterday').waitFor();
  }
  await compare('tomorrow');
}
