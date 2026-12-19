// 자동 주행이 한 차로를 다 옮기기 전에 다음 차로로 또 옮길 때, 사이 차로에 나란히 있는 차를 간격 확인에 넣는다
// (public/traffic-ext/autopilot.js nbLane). 강남역 합류에서 차를 152대로 늘린 시험에서 박스 경차와 차체가 겹쳤다 (docs/street-log.md 4차).
// 실제 주행은 tests/autopilot-drive.mjs가 본다. 여기서는 규칙이 지워지지 않았는지를 본다.
// Run: node tests/autopilot-two-lane-gap.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
const ap = fs.readFileSync(new URL('../public/traffic-ext/autopilot.js', import.meta.url), 'utf8');
assert.ok(ap.includes('if (abs(l - tOff) > hw && !(abs(tOff) > 3.8 && l * tOff > 0 && abs(l) > hw - 0.4 && abs(l) < abs(tOff))) return;'), 'cars in the lane between count for a two lane move');
// 같은 식을 여기서도 계산해 본다: 목표가 5.6 m 옆일 때 2.3 m 옆 차는 보고, 한 차로(2.5 m) 옮길 때 반대쪽 차와 내 차로 차는 보지 않는다.
const seen = (l, tOff, hw = 1.85) => !(Math.abs(l - tOff) > hw && !(Math.abs(tOff) > 3.8 && l * tOff > 0 && Math.abs(l) > hw - 0.4 && Math.abs(l) < Math.abs(tOff)));
assert.ok(seen(2.3, 5.56) && seen(5.2, 5.56) && !seen(0.4, 5.56) && !seen(-2.5, 5.56) && !seen(8, 5.56));
assert.ok(seen(2.3, 2.5) && !seen(-2.5, 2.5) && !seen(0.2, 2.5) && seen(-2.3, -5.56));
console.log('[PASS] autopilot two lane gap check');
