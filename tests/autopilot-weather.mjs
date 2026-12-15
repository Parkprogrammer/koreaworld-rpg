// 자동 주행(public/traffic-ext/autopilot.js)의 날씨 감속이 다른 차와 같은 법정 값(regional.js wetSpeed, 다리 bridgeSpeed)인지
import assert from 'node:assert/strict';
import fs from 'node:fs';
const src = fs.readFileSync('public/traffic-ext/autopilot.js', 'utf8');
assert.match(src, /import \{ wetSpeed, bridgeSpeed \} from '\.\/regional\.js';/);
assert.match(src, /wf = wetSpeed\(wx\?\.mode, wL, !!wx\?\.foggy\), bf = bridgeSpeed\(wx\?\.mode, wL, !!wx\?\.foggy\)/);
assert.match(src, /\* \(ed\.bridge \? bf : ed\.tun \? 1 : wf\);/);
assert.doesNotMatch(src, /wm === 'rain' \? 0\.88/, '예전 자체 값(비 0.88, 눈 0.7) 없음');
assert.match(src, /const lim = ed => min\(ed\.szR \|\| ed\.sz \? SZ_LIM : ed\.vl/, '어린이보호구역 30 km/h');
const AP = await import('../public/traffic-ext/autopilot.js'); assert.ok(Math.abs(AP.SZ_LIM * 3.6 - 30) < 1e-9); 
console.log('[PASS] autopilot-weather');
