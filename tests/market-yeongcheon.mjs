// Yeongcheon Market: numbers of the plan. The aisle stays free, signs hang clear of heads and of the shop fronts, hours and prices, the seven turns.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as Y from '../public/markets/yeongcheon-plan.js';
import { cut } from '../public/markets/kit/row.js';

// a place on the line and back again
for (const [s, off] of [[3, 0], [60, 2.4], [131, -3.2], [172.6, 3.2], [240, -1]]) { const p = Y.at(s, off), w = Y.where(p.x, p.z); assert.ok(Math.abs(w.s - s) < .5 && Math.abs(w.off - off) < .15, `${s}, ${off}: ${w.s}, ${w.off}`); }
assert.ok(Y.LONG > 230 && Y.LONG < 260);

// shops: none in a side lane, none over the doughnut shop or the snack counter, and at least 3.4 m to walk between the tables
const shops = cut(Y.ROW), shut = [...Y.OPEN, ...Object.values(Y.SHOPS)];
assert.ok(shops.length > 60, `${shops.length} shops`); assert.ok((Y.ROW.half - Y.ROW.out) * 2 > 3.4);
for (const q of shops) for (const [a, b, side] of shut) assert.ok(q.side !== side || q.at + q.w / 2 <= a + .3 || q.at - q.w / 2 >= b - .3, `shop at ${q.at} stands in ${a} to ${b}`);
for (const [a, b, side] of Object.values(Y.SHOPS)) for (const [c, d, e] of Y.OPEN) assert.ok(side !== e || b <= c || a >= d);

// hanging signs: over head height, inside the shop fronts, away from the boards of my two shops
const signs = Y.hanging(); assert.ok(signs.length > 150);
for (const q of signs) { assert.ok(q.y - q.h / 2 > 2.2, `sign ${q.i} at ${q.s} hangs at ${q.y - q.h / 2}`); assert.ok(q.off + q.w / 2 < Y.ROW.half && q.off - q.w / 2 > .5); }
for (const S of Y.SIGNS) assert.ok(S.words.length && S.words.every(w => /^[가-힣 ]+$/.test(w[0]) && Y.FACE[w[1]]), 'trade words only');

// hours and prices
assert.ok(!Y.marketOpen(7.9) && Y.marketOpen(8) && !Y.marketOpen(21)); assert.ok(Y.twistOpen(7, 1) && !Y.twistOpen(15.5, 1) && !Y.twistOpen(11, 0));
assert.deepEqual(Object.values(Y.SELL).map(q => [q.n, q.won]), [[3, 1000], [5, 1000], [2, 1000]]);
assert.deepEqual([7, 6.8, 6.2, 5, 9].map(Y.grade), ['best', 'best', 'good', 'loose', 'tight']);

// what a buyer reads has English
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
for (const k of ['꽈배기 꼬아 보기', '분식 매대에 앉기', '{name} {n}개 사기 ({w}원)']) assert.ok(en[k], k);
// ground that the map's own clutter leaves to the market: the lane and both shops, but no upper floor and no other street
const mid = Y.at(120, 0), t = Y.at(172, 3.4), far = Y.at(120, 12);
assert.ok(Y.taken(mid.x, mid.z) && Y.taken(t.x, t.z) && !Y.taken(t.x, t.z, 6) && !Y.taken(far.x, far.z));
console.log(`yeongcheon: ${shops.length} shops, ${signs.length} signs, ok`);
