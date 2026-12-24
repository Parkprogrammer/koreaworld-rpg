// Namdaemun Market: hours, goods, the haggling rule and the English of every new sentence
import assert from 'node:assert/strict';
import { phase, KINDS, SEASON, goodsOf, bulk, mood, MOOD, reasons, haggle, ASKS, bargain, BULK } from '../public/sites/namdaemun-market-rules.js';
const D = [9.5, 21.5];
assert.equal(phase(12, D, 3), 'day'); assert.equal(phase(12, null, 3), 'shut'); assert.equal(phase(7, D, 3), 'shut'); assert.equal(phase(22, D, 3), 'shut');
assert.equal(phase(23, D, 3), 'night'); assert.equal(phase(2, D, 6), 'night', 'Friday night runs into Saturday'); assert.equal(phase(23, D, 6), 'shut'); assert.equal(phase(2, D, 1), 'shut');
for (const [k, [icon, name, ...goods]] of Object.entries(KINDS)) { assert.ok(icon && name && goods.length === 3, k); for (const [n, w] of goods) assert.ok(n && w >= 1000 && w % 500 === 0, n); }
for (const [k] of SEASON) assert.ok(KINDS[k]);
assert.equal(goodsOf('socks', 12).at(-1)[0], '털장갑'); assert.equal(goodsOf('socks', 1).length, 4); assert.equal(goodsOf('socks', 7).at(-1)[0], '팔토시'); assert.equal(goodsOf('socks', 4).length, 3);
for (const k of BULK.kinds) for (const [, w] of goodsOf(k, 4)) assert.ok(bulk(w) < w * BULK.n);
// the rule: every reason counts once and shows its number; the sum is the limit, the mood on top of it
const why = (o = {}) => reasons({ hour: 13, open: D, ...o }), sum = r => r.reduce((a, x) => a + x[1], 0);
assert.equal(sum(why()), 5); assert.equal(sum(why({ hour: 10 })), 12); assert.equal(sum(why({ hour: 20.5 })), 12); assert.equal(sum(why({ n: 3, cash: true, days: 9, wet: true, hour: 10 })), 35);
for (let m = 0; m < 3; m++) for (const ask of ASKS) for (const o of [{}, { n: 3 }, { n: 3, cash: true, hour: 10, days: 2 }]) {
  const r = haggle(ask, 30000, why(o), m), lim = sum(why(o)) + MOOD[m];
  assert.equal(r.ok, ask <= lim + 6); assert.ok(r.pct <= lim && r.won <= 30000 && r.won % 500 === 0); if (!r.ok) assert.equal(r.won, 30000);
}
assert.ok(haggle(10, 10000, why(), 0).met); assert.equal(haggle(20, 10000, why(), 0).ok, false);
// moods and bargains change with the day and reach everything
assert.equal(new Set(Array.from({ length: 60 }, (_, d) => mood(3, d))).size, 3); assert.ok(new Set(Array.from({ length: 60 }, (_, d) => bargain(70, d))).size > 30); assert.equal(mood(3, 5), mood(3, 5)); assert.equal(bargain(0, 1), -1);
console.log('site-namdaemun-market ok');
