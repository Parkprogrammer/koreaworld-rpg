// 서울 밤 차 교통(src/traffic/index.js sNight): 'night' 조명(.58) 아래에서도 게임 시각으로 새벽은 적게(지방과 같은 추정 시간 곡선, 20.2시 대비),
// 늦은 밤 택시, 화물 몫(nightShare)도 서울에 씀.
// Run: node tests/seoul-night-traffic.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { rushDensity, TOD_HOUR, nightShare } from '../public/traffic-ext/regional.js';
const r = H => Math.min(1, rushDensity(H) / Math.max(0.05, rushDensity(TOD_HOUR.night)));
assert.equal(r(20.2), 1); assert.equal(r(19), 1, 'never above the preset');
assert.ok(r(3) < 0.25 && r(3) > 0.05, `03:00 ${r(3).toFixed(2)}`); assert.ok(r(23) > r(1) && r(1) > r(3), 'falls through the night');
assert.ok(r(4.5) > r(3), 'first cars before dawn');
const dn = 0.58 * r(3); assert.ok(nightShare('taxi', dn) / dn > nightShare('car', dn) / dn * 2, 'taxis are most of the 03:00 traffic');
const tr = fs.readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(tr, /if \(!krN && globalThis\.__game\?\.env\?\.tod === 'night' && RX\?\.rushDensity\) \{ const H = globalThis\.__game\?\.hour \?\? globalThis\.__game\?\.clockH\?\.\(\); if \(Number\.isFinite\(H\)\) \{ dn \*= Mmin\(1, RX\.rushDensity\(H\) \/ Mmax\(0\.05, RX\.rushDensity\(RX\.TOD_HOUR\?\.night \?\? 20\.2\)\)\); sNight = true; \} \}/);
assert.match(tr, /const dnW = k => \(\(krN \|\| sNight\) && RX\?\.nightShare/);
console.log(`[PASS] Seoul night traffic: 21:00 ${(0.58 * r(21)).toFixed(2)}, 01:00 ${(0.58 * r(1)).toFixed(2)}, 03:00 ${(0.58 * r(3)).toFixed(2)} of the day level`);
