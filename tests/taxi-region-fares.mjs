// 지방 도시 택시 요금표(city-interact.json taxiRegion)와 요금 계산이 시도 값을 쓰는지 확인
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const J = JSON.parse(readFileSync(new URL('../public/data/city-interact.json', import.meta.url)));
const A = JSON.parse(readFileSync(new URL('../public/data/korea-atlas.json', import.meta.url)));
const src = readFileSync(new URL('../public/interact/city-interact.js', import.meta.url), 'utf8');
const R = J.taxiRegion, sidos = new Set(A.regions.map(r => r[0]));
// 1. 표의 키는 지도(detectRegion)가 돌려주는 시도 이름이고, 값 모양이 맞다
for (const [k, v] of Object.entries(R)) {
  if (k === 'note') continue;
  assert.ok(sidos.has(k), `시도 이름 ${k}`);
  assert.ok(v.base >= 3000 && v.base <= 6000 && v.baseM >= 1000 && v.baseM <= 2500 && v.stepM >= 100 && v.stepM <= 160, `${k} 값 범위`);
  assert.ok(Array.isArray(v.night) && v.night.every(([a, b, m]) => a < b && b <= 24 && m > 1 && m <= 1.5), `${k} 할증`);
}
// 2. 고시 값 몇 개 (2026-11 시도 고시 비교표)
assert.equal(R['부산'].base, 4800); assert.equal(R['부산'].baseM, 2000);
assert.equal(R['대구'].base, 4500); assert.equal(R['제주'].base, 4300);
assert.equal(R['서울'], undefined, '서울은 J.fare');
// 3. 계산식이 시도 표를 쓴다
assert.match(src, /const p = st\.pos, F = taxiFare\(p\)/);
assert.match(src, /F\.base \+ Math\.max\(0, Math\.ceil\(\(m - F\.baseM\) \/ F\.stepM\)\)/);
assert.match(src, /J\.taxiRegion\?\.\[sd\]/);
// 4. 같은 5 km라도 부산이 서울보다 싸다(기본거리 길다)
const fare = (F, m) => Math.round((F.base + Math.max(0, Math.ceil((m - F.baseM) / F.stepM)) * J.fare.taxiStep) / 100) * 100;
const S = { base: J.fare.taxiBase, baseM: J.fare.taxiBaseM, stepM: J.fare.taxiStepM };
assert.ok(fare(R['부산'], 5000) < fare(S, 5000), `부산 ${fare(R['부산'], 5000)} 서울 ${fare(S, 5000)}`);
console.log('taxi-region-fares OK', fare(S, 5000), fare(R['부산'], 5000), fare(R['대구'], 5000));
