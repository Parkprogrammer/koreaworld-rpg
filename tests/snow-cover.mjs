// 쌓인 눈(실황 snow_depth)은 눈이 그친 맑은 날에도 땅을 덮는다: setWeatherPbr 눈 값, 하늘(weather.snow)은 그대로
import assert from 'node:assert/strict';
import * as THREE from '../src/three-ns.js';
import { createWeatherSystem } from '../src/weather.js';
globalThis.document ??= { createElement: () => ({ width: 64, height: 64, getContext: () => ({ createRadialGradient: () => ({ addColorStop() {} }), fillRect() {} }) }) };
const NOW = { v: { temperature_2m: -2, rain: 0, snowfall: 0, weather_code: 0, wind_speed_10m: 1, wind_direction_10m: 0, visibility: 20000, snow_depth: 0.04 } };
globalThis.fetch = async url => ({ ok: true, json: async () => ({ current: /air-quality/.test(url) ? { pm2_5: 10, pm10: 20 } : NOW.v }) });
const pbr = []; const streamer = { setWeatherPbr: (w, s) => pbr.push(s) };
const W = createWeatherSystem({ scene: new THREE.Scene(), origin: { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 }, streamer, autoFetch: true });
await new Promise(r => setTimeout(r, 0));
const P = new THREE.Vector3();
for (let i = 0; i < 5; i++) W.update(0.5, P, 'noon');
assert.equal(W.mode, 'clear'); assert.equal(W.snowCover, 1, '4 cm 쌓임 -> 다 덮음');
assert.equal(pbr.at(-1), 1, '땅은 하얗게'); assert.equal(W.snow, 0, '하늘은 맑은 날 그대로');
// 1.5 cm는 절반
NOW.v = { ...NOW.v, snow_depth: 0.015 }; await W.syncLiveWeather(globalThis.fetch, P); W.update(0.5, P, 'noon');
assert.ok(Math.abs(W.snowCover - 0.5) < 1e-9, String(W.snowCover));
// 날씨를 직접 바꿔 두면(비) 쌓인 눈을 쓰지 않음
W.setWeather('rain', true); W.update(0.5, P, 'noon'); assert.equal(W.snowCover, 0);
// 눈이 다 녹으면 0
W.setWeather('clear', true); NOW.v = { ...NOW.v, snow_depth: 0 }; await W.syncLiveWeather(globalThis.fetch, P); W.update(0.5, P, 'noon');
assert.equal(W.snowCover, 0);
console.log('snow-cover OK');
process.exit(0);
