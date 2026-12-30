// 하루 쉬는 가게 (public/props/shop-hours.js DAY_OFF, 전국 1층 가게 셔터): 정기 휴무(일, 월, 화)와 설날, 추석 당일 휴무. 24시간 가게는 쉬지 않음
// Run: node tests/shop-day-off.mjs
import assert from 'node:assert/strict';
const HR = await import('../public/props/shop-hours.js');
const N = 20000, keys = Array.from({ length: N }, (_, i) => (i + 0.5) / N);
const share = (dense, t) => keys.filter(r => HR.closesAt(r, dense, t) === 0).length / N;
const res = {};
for (const dense of [true, false]) {
  const i = dense ? 0 : 1, p = dense ? HR.ALLDAY[0] : HR.ALLDAY[1];
  let sum = 0;
  for (let wd = 0; wd < 7; wd++) {
    globalThis.__game = { weekday: wd };
    const s = share(dense), want = HR.DAY_OFF.weekly[i] * (1 - p) * (HR.DAY_OFF.days.find(d => d[0] === wd)?.[1] || 0);
    assert.ok(Math.abs(s - want) < 0.01, `${dense ? 'downtown' : 'town'} weekday ${wd}: off ${s} vs ${want}`);
    res[(dense ? 'dt' : 'town') + wd] = +s.toFixed(3); sum += s;
  }
  // 정기 휴무 가게는 한 주에 딱 하루
  assert.ok(Math.abs(sum - HR.DAY_OFF.weekly[i] * (1 - p)) < 0.01, 'weekly share');
  for (const r of keys) { if (r >= p) continue; for (let wd = 0; wd < 7; wd++) { globalThis.__game = { weekday: wd }; assert.equal(HR.closesAt(r, dense), Infinity, '24 h stores never take a day off'); } }
}
// 쉬는 가게는 하루 종일 닫힘
globalThis.__game = { weekday: 0 };
const off = keys.find(r => HR.closesAt(r, true) === 0);
for (const h of [9, 10, 12, 15, 20, 23]) assert.ok(!HR.isOpen(h, HR.closesAt(off, true)), 'closed all day');
delete globalThis.__game;
// 2027 추석 당일(9/15, 수) 정오 KST: 도심 약 70 %, 읍내 약 85 % (24시간 가게 빼고) 셔터. 전날(9/14)은 평소 화요일
const chuseok = Date.UTC(2027, 8, 15, 3), eve = Date.UTC(2027, 8, 14, 3);
for (const dense of [true, false]) {
  const i = dense ? 0 : 1, p = dense ? HR.ALLDAY[0] : HR.ALLDAY[1];
  const s = share(dense, chuseok), want = HR.DAY_OFF.lunar[i] * (1 - p);
  assert.ok(Math.abs(s - want) < 0.015, `chuseok ${dense}: ${s} vs ${want}`);
  const e = share(dense, eve), wantE = HR.DAY_OFF.weekly[i] * (1 - p) * HR.DAY_OFF.days.find(d => d[0] === 2)[1];
  assert.ok(Math.abs(e - wantE) < 0.01, `chuseok eve is a plain Tuesday: ${e} vs ${wantE}`);
  res[(dense ? 'dt' : 'town') + 'Chuseok'] = +s.toFixed(3);
}
// 요일 고정(점검용)에는 명절 휴무 없음
globalThis.__game = { weekday: 3 };
assert.equal(share(true, chuseok), 0, 'weekday override ignores holidays');
delete globalThis.__game;
console.log('[PASS] shop-day-off', JSON.stringify(res));
