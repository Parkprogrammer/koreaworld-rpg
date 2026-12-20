// Same startup layout as the 960 x 540 performance gate, before exploration mounts.
export const views = { pc: [960, 540, false] };

export async function run({ page, url, side, capture }) {
  await page.route('https://cdn.jsdelivr.net/**', r => r.fulfill({status: 200, body: '', contentType: 'text/css'}));
  await page.goto(new URL('?lang=ko', url).href, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => window.__game && document.getElementById('start')?.style.display === 'block', null, {timeout: 120000});
  await page.evaluate(async () => {
    await window.__game.ensureAll();
    document.getElementById('loading').style.display = 'none';
    if (document.body.classList.contains('explore')) throw Error('Expected the startup HUD');
    const prompt = document.getElementById('seoul-metro-prompt');
    prompt.textContent = '시청역 (1호선,2호선), 클릭하거나 E로 지하 승강장 보기, [U] 노선도 환승';
    for (const id of ['quest-hud', 'speed', 'perf', 'seoul-metro-prompt']) document.getElementById(id).style.display = 'block';
  });
  await page.waitForFunction(() => getComputedStyle(document.getElementById('quest-hud')).position === 'fixed');
  // The empty card has no text or fill. Trace its bounds without changing layout.
  await page.addStyleTag({content: '#quest-hud { outline: 2px solid #ffda76; }'});
  const overlaps = await page.evaluate(() => {
    const boxes = ['topbar', 'seoul-metro-prompt', 'quest-hud'].map(id => document.getElementById(id).getBoundingClientRect());
    if (boxes.some(r => !r.width || !r.height)) throw Error('Missing HUD rectangle');
    const q = boxes.pop();
    return boxes.filter(r => q.left < r.right && r.left < q.right && q.top < r.bottom && r.top < q.bottom).length;
  });
  console.log(side, 'quest overlaps', overlaps);
  if (side === 'after' && overlaps) throw Error('Quest card covers another control');
  await capture('startup', '#topbar, #seoul-metro-prompt, #quest-hud');
}
