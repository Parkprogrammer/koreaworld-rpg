// 실시간 예보를 못 받을 때 휴대폰 평년 주간(weather.normalDays)과 맑은 날 자외선 추정(lib/air-grade.js uvClear)
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { uvClear } from '../public/lib/air-grade.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const W = createWeatherSystem({ scene: new THREE.Scene() });
const dec = W.normalDays(Date.parse('2026-12-15T03:00Z'), 7, 37.57, 126.98);
assert.equal(dec.length, 7);
const d0 = dec[0]; assert.ok(d0.lo >= -7 && d0.lo <= -1 && d0.hi >= 1 && d0.hi <= 7, '서울 12월 중순 최저 -4 최고 4 무렵 ' + JSON.stringify(d0));
assert.ok(d0.p >= 15 && d0.p <= 35, '12월 강수일수 7.8/31 ' + d0.p);
const jul = W.normalDays(Date.parse('2026-07-20T03:00Z'), 1, 37.57, 126.98)[0]; assert.ok(jul.p >= 45 && jul.hi >= 27 && jul.hi <= 33, '7월 ' + JSON.stringify(jul));
const bs = W.normalDays(Date.parse('2026-12-15T03:00Z'), 1, 35.18, 129.07)[0]; assert.ok(bs.lo > d0.lo + 2, '부산이 더 따뜻함');
const hi = W.normalDays(Date.parse('2026-12-15T03:00Z'), 1, 37.57, 126.98, 1000)[0]; assert.ok(hi.hi < d0.hi - 4, '높은 곳은 더 추움');
const u6 = uvClear(37.57, Date.parse('2026-06-21T03:00Z')), u12 = uvClear(37.57, Date.parse('2026-12-21T03:00Z'));
assert.ok(u6 >= 10 && u6 <= 12.5, '6월 ' + u6); assert.ok(u12 >= 1.5 && u12 <= 3, '12월 ' + u12); assert.ok(uvClear(33.5, Date.parse('2026-12-21T03:00Z')) > u12, '제주가 높음');
const ph = readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), J = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
assert.match(ph, /if \(!F0\) return note\(T\.fcNo\) \+ normView\(\);/); assert.ok(J.t.fcNorm && J.t.fcNormSrc && J.t.uvClear);
console.log('normal-week OK', d0, jul, { u6, u12 });
// 평년 하늘 구름(climSky)으로 아이콘: c 0~100
{ const d = W.normalDays(Date.parse('2026-07-01T03:00Z'), 7, 37.57, 126.98); assert.ok(d.every(x => x.c >= 0 && x.c <= 100));
  assert.match(readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), /d\.c >= 70 \? '☁️' : d\.c >= 35 \? '⛅' : '☀️'/); }
