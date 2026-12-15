// 119 출동 시간대 몫(public/traffic-ext/emergency.js EMG_HOUR, emgK): 아침(8~10시)이 가장 잦고 새벽(4~6시)이 가장 뜸하다, 평균 1
import assert from 'node:assert/strict';
import { EMG_HOUR, emgK, createEmergency } from '../public/traffic-ext/emergency.js';
assert.equal(EMG_HOUR.length, 12);
assert.ok(Math.abs(EMG_HOUR.reduce((a, b) => a + b, 0) - 100) < 1e-9, 'sum 100');
assert.equal(Math.max(...EMG_HOUR), 10.5); assert.equal(EMG_HOUR[4], 10.5); assert.equal(EMG_HOUR[5], 9.6); assert.equal(EMG_HOUR[10], 9.5);
assert.equal(Math.min(...EMG_HOUR), EMG_HOUR[2]);
assert.ok(emgK(9) > 1.2 && emgK(5) < 0.65 && Math.abs(emgK(25) - emgK(1)) < 1e-12 && emgK(NaN) === 1);
// 출동 뒤 다음 출동까지: 새벽 5시는 아침 9시의 두 배쯤 김
async function gapAt(h) {
  globalThis.__game = { hour: h };
  const E = createEmergency({ bases: Promise.resolve([[300, 0, 1]]) }); await new Promise(r => setTimeout(r, 0));
  let t = 0, r = null; while (!(r = E.due(t, 0, 0))) t += 1;
  E.done(r, true); const t0 = t; t += 1; while (!E.due(t, 0, 0)) t += 1;
  return t - t0;
}
const g5 = await gapAt(5), g9 = await gapAt(9);
assert.ok(g9 >= 180 / 1.26 - 2 && g9 <= 300 / 1.26 + 2, 'g9 ' + g9);
assert.ok(g5 >= 180 / 0.6 - 2 && g5 <= 300 / 0.6 + 2, 'g5 ' + g5);
console.log('emergency-hours OK', g5, g9);
