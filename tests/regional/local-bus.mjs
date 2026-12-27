import assert from 'node:assert/strict';

export async function ruralRide({ page, click, inp, first, savedBefore }) {
  await page.locator('[data-region="access:tripkeep"]').waitFor();
  await page.evaluate(() => { window.search.close(); window.search.openModal(''); });
  await click('menu');
  await inp.fill('평창버스터미널');
  await first.filter({ hasText: '평창버스터미널' }).waitFor();
  await click('access:choose');
  await click('access:start:0');
  await click('access:tripkeep');
  await page.locator('[data-region="access:tripclear"]').waitFor();
  await inp.fill('장평시외버스터미널');
  await first.filter({ hasText: '장평시외버스터미널' }).waitFor();
  await click('access:choose');
  await click('access:tripchoose');
  await click('access:tripadd:0');
  await click('access:local');
  await click('access:localleg:0');
  await page.locator('[data-region="access:localride:0"]').filter({ hasText: '316' }).waitFor();
  await click('access:localride:0');
  await page.locator('#sw-list').filter({ hasText: '이미 승하차 위치가 포함된 구간입니다' }).waitFor();
  assert.ok(await page.locator('#sw-list').evaluate(el => el.scrollWidth <= el.clientWidth));
  await click('access:back');
  await click('access:tripclear');
  await page.locator('[data-region="access:tripkeep"]').waitFor();
  await page.evaluate(() => { window.search.close(); window.search.openModal(''); });
  assert.equal(await page.evaluate(() => JSON.stringify(window.saved)), savedBefore);
}
