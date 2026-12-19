// 골목 화분은 가로수와 같은 철을 따른다: 잎 없는 철(12/1~4/4)에는 마른 풀과 흙만 남은 텃밭 상자.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { treeSeason } from '../src/season.js';

const src = readFileSync(new URL('../src/alley-pots.js', import.meta.url), 'utf8');
assert.match(src, /const dry = treeSeason\(\)\.k === 'bare'/, 'pots read the shared tree season');
assert.match(src, /dry \? soil : leaf2/, 'the vegetable box shows soil in winter');
assert.match(src, /leaf = dry \? \[[\d., ]+\] : \[0\.16, 0\.36, 0\.1\]/, 'summer leaf colour is unchanged');
const at = (m, d) => treeSeason(Date.UTC(2026, m - 1, d, 3)).k;
assert.equal(at(12, 19), 'bare'); assert.equal(at(1, 20), 'bare'); assert.equal(at(7, 1), 'summer'); assert.equal(at(10, 1), 'summer');
// 마른 풀 색은 초록이 아니다 (R > G), 사철나무는 초록으로 남는다
const dryRgb = src.match(/leaf = dry \? \[([\d., ]+)\]/)[1].split(',').map(Number);
assert.ok(dryRgb[0] > dryRgb[1] && dryRgb[1] > dryRgb[2], 'dry stalks are brown');
console.log('PASS alley-pots-winter');

// 번들 밖 소품(옥상 텃밭, 창 화분대)이 쓰는 bareAt은 가로수의 잎 없는 철과 같은 날짜다
const { bareAt } = await import('../public/lib/tree-season.js');
for (let day = 0; day < 366; day++) {
  const t = Date.UTC(2026, 0, 1 + day, 3);
  for (const lat of [37.5665, 35.1, 33.25]) assert.equal(bareAt(t, lat), treeSeason(t, lat).k === 'bare', `bareAt day ${day} lat ${lat}`);
}
for (const f of ['roof-life.js', 'villa-windows.js']) assert.match(readFileSync(new URL('../public/props/' + f, import.meta.url), 'utf8'), /dry = bareAt\(\)/, f + ' reads the season');
console.log('PASS winter roof beds and window pots');
