// 겨울 호수 얼음(weather.lakeIce, tree-wind.js waveLake uIce): 평년 하루 평균 0도에서 -3도까지 얼음 조각이 넓어짐
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
import { waveLake, iceSync, SWAY_U } from '../src/tree-wind.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const W = createWeatherSystem({ scene: new THREE.Scene() });
const real = Date.now, at = (iso, la, lo) => { Date.now = () => Date.parse(iso); W.setOrigin({ lat: la, lon: lo, kx: 88000, kz: 110950 }); try { return W.lakeIce; } finally { Date.now = real; } };
const se1 = at('2027-01-15T03:00Z', 37.5665, 126.978), ch1 = at('2027-01-15T03:00Z', 37.9, 127.74), bs1 = at('2027-01-15T03:00Z', 35.18, 129.07), se7 = at('2026-07-15T03:00Z', 37.5665, 126.978), se11 = at('2026-11-20T03:00Z', 37.5665, 126.978);
assert.ok(se1 > .5 && se1 < 1, 'seoul 1월 ' + se1); assert.equal(ch1, 1, '춘천 1월'); assert.equal(bs1, 0, '부산'); assert.equal(se7, 0); assert.equal(se11, 0, '11월은 아직');
assert.equal(iceSync({ lakeIce: .4 }), .4); assert.equal(iceSync(undefined), 0);
const SH = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url), 'utf8')), f = waveLake(SH.lake[1]);
for (const k of ['uniform float uWave,uIce;', 'float ic=uIce>0.', 'uWave*(1.-ic)', 'col=mix(col,iC,ic);float fg=']) assert.ok(f.includes(k), '셰이더 치환 ' + k);
assert.match(readFileSync(new URL('../src/streamer.js', import.meta.url), 'utf8'), /uIce: SWAY_U\.uIce/);
console.log('lake-ice OK', { se1, ch1, bs1 });
// 휴대폰 날씨: 얼음 0.3 넘으면 얼음 위 올라가지 말라는 줄
{ const ph = readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8'), J = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
  assert.match(ph, /w\.lakeIce >= \.3 && T\.lakeIce \? note\(T\.lakeIce\)/); assert.ok(J.t.lakeIce); }
