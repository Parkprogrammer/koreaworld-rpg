// 낮(정오 프리셋) 동안 해가 게임 시각 따라 옮겨 감 (src/sun-pos.js daySun, src/environment.js sunDrift)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { daySun, presetSun } from '../src/sun-pos.js';
const t = Date.parse('2026-12-14T12:00:00+09:00');
const a = daySun(37.57, 126.98, t, 10), b = daySun(37.57, 126.98, t, 12.5), c = daySun(37.57, 126.98, t, 15);
assert.ok(a.az < 160 && a.az > 130, 'morning sun south-east ' + a.az); assert.ok(c.az > 205 && c.az < 235, 'afternoon sun south-west ' + c.az);
assert.ok(b.alt > a.alt && b.alt > c.alt, 'highest near noon');
const p = presetSun('noon', 37.57, 126.98, t); assert.ok(Math.abs(p.phi - b.phi) < .05 && Math.abs(p.theta - b.theta) < .05, 'same as the noon preset at 12:30');
assert.equal(daySun(37.57, 126.98, t, 17).alt, 15, 'kept at 15 degrees or higher for the noon preset light');
const j = daySun(37.57, 126.98, Date.parse('2027-06-21T12:00:00+09:00'), 12.5); assert.ok(j.alt > 70, 'summer noon high ' + j.alt);
assert.equal(daySun(NaN, 1, t, 12), null);
const src = fs.readFileSync('src/environment.js', 'utf8');
assert.match(src, /const DR = \{ noon: \[15, 90\], morning: \[8, 35\] \}\[curP\?\.id\]/); assert.match(src, /if \(disposed \|\| !DR \|\| !sunAt\?\.real/); assert.match(src, /sunCheck\(\); \} sunDrift\(dt\);/); assert.match(src, /envSky\.material\.uniforms\.sunPosition\.value\.copy\(sunDir\)/);
// 아침 프리셋: 8~35도로 묶고 시각 따라 방위가 옮겨 감, 8.3시는 presetSun 아침과 같음
{ const m = presetSun('morning', 37.57, 126.98, t), d = daySun(37.57, 126.98, t, 8.3, 8, 35); assert.ok(Math.abs(m.theta - d.theta) < .05 && Math.abs(m.phi - d.phi) < .05);
  assert.ok(daySun(37.57, 126.98, t, 9.5, 8, 35).az > d.az); assert.equal(daySun(37.57, 126.98, Date.parse('2027-06-21T12:00:00+09:00'), 11, 8, 35).alt, 35); }
console.log('sun-drift OK');
