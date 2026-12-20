// 멀티플레이 택시: 시계가 현실 시간이므로 화면을 어둡게 하고 옮기는 대신 실제 찻길을 자동 주행으로 달린다 (public/phone/phone.js).
// 브라우저 확인(2026-12-20): 700 m 호출에서 찻길 380 m를 달리고, 길 자료가 닿지 않는 남은 319 m는 옮겨서 도착.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const ph = readFileSync(new URL('../public/phone/phone.js', import.meta.url), 'utf8');
const J = JSON.parse(readFileSync(new URL('../public/data/phone.json', import.meta.url), 'utf8'));
const en = JSON.parse(readFileSync(new URL('../public/i18n/en.json', import.meta.url), 'utf8'));
// 멀티플레이일 때만, 그리고 먼저 실제 주행을 해 본다
assert.match(ph, /if \(G\.online\?\.hour != null && !trip\.solo && await liveRide\(\)\) return;/);
// 내 차를 길가에 세우고 목적지로 자동 주행
assert.match(ph, /toggleCar\(true\);[^\n]*G\.st\.mode !== 'drive'/);
assert.match(ph, /tr\.autopilot\(true, tp\.p\.x, tp\.p\.z\)/);
// 주행을 못 하면 예전 방식으로 돌아간다 (돈만 내고 못 타는 일이 없게)
assert.match(ph, /if \(G\.st\.mode === 'drive'\) G\.setMode\?\.\('walk'\); return false;/);
assert.match(ph, /tp\.solo = 1;[^\n]*return void ride\(\);/);
// 도착(자동 주행 끝)과 중간 하차(직접 내림, 운전대를 잡음)를 가른다
assert.match(ph, /arr = !!live\.apm\?\.AP\?\.done && G\.st\.mode === 'drive'/);
assert.match(ph, /!arr && left > 150 \? f\('taxiOff'/);
// 멀티플레이 탑승은 시계를 건너뛰지 않는다: advClock은 예전 경로에만
const live = ph.slice(ph.indexOf('const liveRide'), ph.indexOf('const ride = async'));
assert.ok(live.length > 200 && !/advClock/.test(live));
assert.ok(J.t?.taxiOff || J.taxiOff || JSON.stringify(J).includes('"taxiOff"'));
assert.ok(en['{p} 중간 하차, {n}까지 {d} 남았어요']);
console.log('[PASS] multiplayer taxi: real drive on the road graph, fallback to the old hop, early exit told apart from arrival, no clock jump');
