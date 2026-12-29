// The start screen once the game is ready (index.html #loading), before anyone presses start.
export const views = { pc: [1280, 720, false], mobile: [390, 844, true] };

export async function run({ page, url, capture }) {
  for (const lang of ['ko', 'en']) {
    await page.goto(url + '?lang=' + lang, { waitUntil: 'commit' });
    await page.waitForSelector('#loading.ld-ready', { timeout: 60000 });
    await page.waitForFunction(() => [...document.querySelectorAll('#loading img')].every(i => i.complete));
    await capture('start-' + lang, '#loading');
  }
}
