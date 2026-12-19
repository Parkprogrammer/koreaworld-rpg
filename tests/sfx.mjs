// 효과음: 걸음 박자, 기어와 회전수, 전기차 경고음, 빗소리 세기, 충돌 세기 계산과, 가짜 WebAudio 로 돌린 재생기(발소리, 엔진, 비, 충돌, 끄기)
import assert from 'node:assert/strict';
import { stepsBetween, gearRpm, engineKind, engineMix, rainLevel, crashLevel, AVAS_MS } from '../public/sfx/sfx-core.js';
import { createSfx } from '../public/sfx/sfx.js';

// 걸음: 반 바퀴(π)마다 한 발, 긴 프레임에도 두 발까지
assert.equal(stepsBetween(0, 3), 0); assert.equal(stepsBetween(3, 3.2), 1); assert.equal(stepsBetween(3, 3 + 10 * Math.PI), 2); assert.equal(stepsBetween(5, 4), 0);

// 기어: 속도가 오르면 기어가 오르고, 변속 직후 회전수가 떨어진다
let prev = gearRpm(0, 36);
assert.equal(prev.gear, 1); assert.ok(prev.rpm < .2, 'idle at rest');
let shifts = 0, drop = 0;
for (let v = .5; v <= 40; v += .5) { const g = gearRpm(v, 36); if (g.gear > prev.gear) { shifts++; if (g.rpm < prev.rpm) drop++; } assert.ok(g.gear >= prev.gear && g.rpm >= .12 && g.rpm <= 1); prev = g; }
assert.equal(shifts, 4); assert.equal(drop, 4, 'rpm falls after each upshift');

// 차종: 제원 표의 실제 행
assert.equal(engineKind({ id: 'police_ev', name: '전기 순찰차', kind: 'car' }), 'ev');
assert.equal(engineKind({ id: 'roadster', name: '전기 로드스터', kind: 'car' }), 'ev');
assert.equal(engineKind({ id: 'sedan_mid', name: '서울 중형 택시', kind: 'car' }), 'car');
assert.equal(engineKind({ id: 'scooter_125', name: '125cc 스쿠터', kind: 'moto' }), 'moto');
assert.equal(engineKind({ id: 'firetruck', name: '소방 펌프차', kind: 'bus' }), 'diesel');
assert.equal(engineKind({ id: 'truck_1t', name: '1톤 탑차', kind: 'car' }), 'diesel');
assert.equal(engineKind({ id: 'heli', kind: 'heli' }), 'air');

// 전기차: 엔진 소리 없음, 시속 20 km 아래에서만 경고음
assert.equal(engineMix('ev', 3, 40).gain, 0); assert.ok(engineMix('ev', 3, 40).avas > 0); assert.equal(engineMix('ev', AVAS_MS + .5, 40).avas, 0); assert.equal(engineMix('ev', 0, 40).avas, 0);
// 내연기관: 밟으면 커지고, 같은 기어에서 빠를수록 높다
assert.ok(engineMix('car', 10, 36, 1).gain > engineMix('car', 10, 36, 0).gain);
assert.ok(engineMix('car', 4, 36).rate > engineMix('car', 1, 36).rate);
assert.ok(engineMix('diesel', 5, 28).rate < engineMix('moto', 5, 30).rate, 'diesel lower than scooter');

// 비: 날씨가 비일 때만, 강수량이 많을수록 크게(1 이하)
assert.equal(rainLevel('clear', 5), 0); assert.equal(rainLevel('snow', 5), 0); assert.equal(rainLevel('rain'), .6);
assert.ok(rainLevel('rain', 0.5) < rainLevel('rain', 10) && rainLevel('rain', 100) === 1);

// 충돌: 살짝 스침은 조용, 7 m/s 이상은 큰 충돌
assert.equal(crashLevel(1), null); assert.equal(crashLevel(4).big, false); assert.equal(crashLevel(9).big, true); assert.ok(crashLevel(40).gain <= 1);

// ---- 가짜 WebAudio 재생기 ----
let t = 1, started = 0, live = 0;
const param = () => ({ value: 0, setTargetAtTime(v) { this.value = v; }, setValueAtTime(v) { this.value = v; }, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} });
const node = () => ({ connect(n) { return n; }, disconnect() {}, start() { started++; live++; }, stop() { live--; }, gain: param(), frequency: param(), Q: param(), playbackRate: param(), loop: false, type: '' });
const ctx = { state: 'running', sampleRate: 8000, get currentTime() { return t; }, destination: {}, createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }),
  createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, decodeAudioData: (a, ok) => ok({ fake: 1 }) };
globalThis.__koopAC = ctx;
const frames = [];
const st = { mode: 'walk', onGround: true, walkPhase: 0, car: { speed: 0, drift: 0 } };
const game = { st, velVec: { x: 1.4, z: 0 }, weather: { mode: 'clear', liveData: {} }, fleet: { isAircraft: false, currentSpec: { id: 'sedan_mid', name: '서울 중형 택시', kind: 'car', maxSpeed: 36 } }, traffic: {} };
const fetchFn = async () => ({ ok: false });
const sfx = createSfx({ G: () => game, AC: function () { return ctx; }, doc: { hidden: false, baseURI: 'http://x/', addEventListener() {} }, base: 'http://x/', fetchFn, raf: f => (frames.push(f), frames.length) });
sfx.set(true);
const step = () => { t += 1 / 60; frames.shift()?.(); };
// 걷기: 다리 박자마다 소리
let s0 = started; for (let i = 0; i < 10; i++) { st.walkPhase += Math.PI / 2; step(); }
assert.ok(started - s0 >= 4 && started - s0 <= 6, 'five footsteps over ten half-steps ' + (started - s0));
// 비: 고리 하나가 생기고 세기가 맞다
game.weather.mode = 'rain'; game.weather.liveData.precipMm = 10; step();
assert.ok(sfx.loops.rain && Math.abs(sfx.loops.rain.g.gain.value - rainLevel('rain', 10) * .5) < 1e-9);
// 차: 엔진 고리, 속도가 오르면 높아짐, 전기차로 바꾸면 엔진은 줄고 경고음
st.mode = 'drive'; game.velVec = { x: 0, z: 0 };
st.car.speed = 2; step(); const e = sfx.loops.engine_car; assert.ok(e && e.g.gain.value > 0);
st.car.speed = 4; step(); assert.ok(sfx.loops.road.g.gain.value >= 0);
game.fleet.currentSpec = { id: 'suv_ev', name: '전기 SUV', kind: 'car', maxSpeed: 40 }; step();
assert.equal(sfx.loops.engine_car.g.gain.value, 0); assert.ok(sfx.loops.ev_avas.g.gain.value > 0);
// 충돌: 한 번만(0.35초 안 반복 무시)
s0 = started; sfx.hit(9); sfx.hit(9); assert.ok(started - s0 >= 1 && started - s0 <= 2, 'one crash (noise + thump) ' + (started - s0));
sfx.hit(.5); assert.equal(started - s0 <= 2, true);
// 숨은 탭: 전체 소리 0
const sfx2 = createSfx({ G: () => game, AC: function () { return ctx; }, doc: { hidden: true, addEventListener() {} }, base: 'http://x/', fetchFn, raf: () => 0 });
sfx2.set(true); sfx2.tick(); assert.equal(Object.keys(sfx2.loops).length, 0, 'nothing runs while hidden');
sfx2.set(false);
// 끄면 고리가 멈추고 새 화면을 예약하지 않는다
sfx.set(false); frames.length = 0; await new Promise(r => setTimeout(r, 700));
assert.equal(Object.keys(sfx.loops).length, 0); sfx.tick(); assert.equal(frames.length, 0);
// 표본: manifest 에 적힌 파일이 모두 있고, 받으면 합성 고리를 표본 고리로 바꾸며 앞뒤 인코더 무음을 뺀다
import { readFileSync, existsSync } from 'node:fs';
const man = JSON.parse(readFileSync(new URL('../public/sfx/manifest.json', import.meta.url)));
for (const [k, fs] of Object.entries(man)) for (const f of fs) assert.ok(existsSync(new URL('../public/sfx/' + f, import.meta.url)), k + ' ' + f);
const pad = 1105, n = 8000 * 3, data = new Float32Array(n + 2 * pad).map((_, i) => (i < pad || i >= n + pad ? 0 : Math.sin(i / 3) * .3));
ctx.decodeAudioData = (a, ok) => ok({ duration: data.length / 8000, sampleRate: 8000, getChannelData: () => data });
const fetchMan = async u => ({ ok: true, json: async () => man, arrayBuffer: async () => new ArrayBuffer(4) });
const fr = [], sfx3 = createSfx({ G: () => game, AC: function () { return ctx; }, doc: { hidden: false, addEventListener() {} }, base: 'http://x/', fetchFn: fetchMan, raf: f => (fr.push(f), 1) });
game.weather.mode = 'rain'; st.mode = 'walk'; sfx3.set(true); fr.shift()?.(); await new Promise(r => setTimeout(r, 20)); fr.shift()?.();
const R = sfx3.loops.rain; assert.ok(R.real, 'rain loop switched to the sample');
assert.ok(Math.abs(R.src.loopStart - pad / 8000) < 1e-3 && Math.abs(R.src.loopEnd - (n + pad) / 8000) < 2e-3, 'encoder padding trimmed');
sfx3.set(false);
console.log('[PASS] sfx: samples listed in the manifest exist and replace synth loops without padding gaps');
console.log('[PASS] sfx: steps follow the leg swing, 4 upshifts with rpm drops, EV warning under 20 km/h, rain scales with mm/h, crash once per 0.35 s, hidden tab and off stop everything');
