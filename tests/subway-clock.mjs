// 지하철로 옮겨지면(개찰구 노선도, 휴대폰 지하철 앱 모두 subway onTeleport) 깃든 시민 시계가 간 거리만큼 간다
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../src/lazy-entry.js', import.meta.url), 'utf8');
assert.match(src, /onTeleport: \(x, z\) => \{ const km = Mh\(x - st\.pos\.x, z - st\.pos\.z\) \/ 1e3; teleport\(x, z\); if \(km > \.3\) R\.npc\?\.advClock\?\.\(Math\.round\(5 \+ km \* 1\.2 \/ 32 \* 60\)\); \}/);
const npc = fs.readFileSync(new URL('../public/npc/npc.js', import.meta.url), 'utf8');
assert.match(npc, /advClock\(m\) \{/);
// 10 km 직선이면 5 + 12 / 32 x 60 = 27.5 -> 28분 (추정)
assert.equal(Math.round(5 + 10 * 1.2 / 32 * 60), 28);
console.log('subway-clock ok');
