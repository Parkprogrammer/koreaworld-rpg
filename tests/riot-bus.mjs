// 경찰 기동대 버스 (public/traffic-ext/riot-bus.js, dispatch.js, pursuit.js)
//  1. 둘러서는 자리: 겹치지 않고, 앞줄 절반은 방패를 들고, 먼저 내린 사람이 먼 쪽으로 간다
//  2. 실제 서울 도로망: ★2에서는 오지 않고, ★3에서 서 있으면 버스 한 대가 경찰서에서 와서 선다. 대원이 한 명씩 이어서 내려 플레이어를 둘러싼다
//  3. 수배가 풀리면 모두 다시 타고 버스는 떠나고, 예비 칸으로 돌아간다. 다 타기 전에는 떠나지 않는다
//  4. 버스 모델: 흰 번호판, 파란 띠, 노선 표시 없음
// Run: node tests/riot-bus.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack, readPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { ringOf, RULE } from '../public/traffic-ext/riot-bus.js';
import { FORMS } from '../public/traffic-ext/bus-forms.js';
import { GESTURES } from '../public/people/gestures.js';
import '../public/people/fight-moves.js';

for (const n of [8, 20]) {
  const L = ringOf(n, 1).map(([a, r, s]) => [Math.sin(a) * r, Math.cos(a) * r, s]);
  assert.equal(L.length, n); assert.equal(L.filter(q => q[2]).length, Math.max(4, n / 2));
  L.forEach((p, i) => L.forEach((q, j) => assert.ok(i === j || Math.hypot(p[0] - q[0], p[1] - q[1]) > .9, `${n}명 ${i} ${j}`)));
  assert.ok(Math.sin(1) * L[0][0] + Math.cos(1) * L[0][1] < -2.5, '첫 사람은 버스 반대쪽');
}
assert.ok(GESTURES.shield_up?.need === 'riot-shield');

const json = p => JSON.parse(fs.readFileSync(p, 'utf8')), file = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async u => {
  const p = 'public/' + String(u).replace(/^.*\/public\//, '').replace(/\?.*/, '').replace(/^\.?\//, '');
  return fs.existsSync(p) ? new Response(file(p)) : { ok: false, status: 404 };
};
{ // 4
  const p = await readPack('models/bus-forms/police.fmb', false), g = p.getGeo(p.models.near), C = g.attributes.color, P = g.attributes.position; let blue = 0, led = 0;
  for (let i = 0; i < P.count; i++) { const r = C.getX(i), v = C.getY(i), b = C.getZ(i); if (b > .25 && b > 6 * r && Math.abs(P.getX(i)) > 1.2) { blue++; assert.ok(v < 1.7 * r, '버스 유리로 읽히는 파랑'); } if (v > .8 && r < .05) led++; }
  assert.ok(blue > 40, '옆 띠'); assert.equal(led, 0, '행선 LED 없음'); assert.equal(FORMS.police.route, false);
}
const el = () => ({ firstChild: { style: {} }, style: {}, dataset: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: el, querySelectorAll: () => [el(), el()], focus() {}, remove() {}, replaceChildren() {}, appendChild() {}, append() {}, addEventListener() {}, setAttribute() {},
  getContext: () => new Proxy({}, { get: (t, k) => k === 'measureText' ? () => ({ width: 10 }) : /Gradient/.test(k) ? () => ({ addColorStop() {} }) : k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : () => {} }) });
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: () => null, body: el(), head: el(), createElement: el, addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] };
const warn = console.warn; console.warn = (...a) => /\[er\]|er-room/.test(String(a[0])) || warn(...a);
const meta = json('public/data/traffic-meta.json'); setTrafficMeta(meta); await loadTrafficPack('models/traffic-pack.fmb');
const worn = [], body = p => ({ size: 1, obj: new THREE.Object3D(), dispose() {}, step() {}, acts: { start: name => (worn.push(name), { g: { name } }) } });
const G = globalThis.__game = { env: { tod: 'noon' }, hour: 12, weekday: 3, weather: { mode: 'clear' }, avatar: { makeDouble: async () => body() }, coverAt: () => 0, fires: [] }; G.ensureAvatar = async () => G.avatar; globalThis.dispatchEvent = () => true; globalThis.addEventListener ||= () => {};
const st = G.st = { pos: new THREE.Vector3(), mode: 'walk', yaw: 0, vy: 0, onGround: true, camYaw: 0, camDist: 5 }, said = [];
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null, roofAt: () => -Infinity };
const T = G.traffic = createTrafficManager({ scene: new THREE.Scene(), manifest: json('public/chunks/manifest.json'), heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null, onToast: s => said.push(s), isLowSpec: () => false });
await T.readySignals;
const tick = ms => new Promise(r => setTimeout(r, ms)), DT = 1 / 20;
const run = async (sec, until, each) => { for (let i = 0; i < sec / DT && !until?.(); i++) { T.update(DT, st.pos, null, null); each?.(); if (i % 5 === 0) await new Promise(r => setImmediate(r)); } return !until || until(); };
st.pos.set(-4513, 0, 8504); T.onTeleport(st.pos); await run(1);
for (let k = 0; k < 200 && !(T.dispatch?.bases('police').length && T.dispatch.custody); k++) { await tick(20); await run(.05); }
const D = T.dispatch, W = T.wanted, tickW = W.tick, buses = () => D.runs.filter(r => r.kind === 'policecoach'), rest = T.agents.length;
W.tick = () => {}; // 체포와 식는 시간은 다른 시험이 본다
W.add(2); await run(20); assert.equal(buses().length, 0, '★2에는 오지 않는다'); assert.equal(D.custody.pursuit?.riotBus ?? null, null, '★3 전에는 모듈도 받지 않는다');
W.add(1); const PU = () => D.custody.pursuit, R = () => PU()?.riotBus;
assert.ok(await run(40, () => { if (!buses().length) return false; return true; }), '버스를 부른다 ' + D.why); await tick(50);
let most = 0; const t0 = { n: 0 }; assert.ok(await run(150, () => R()?.phase === 'out', () => { most = Math.max(most, buses().length); t0.n += DT; }), `버스가 온다 ${R()?.phase} ${D.why} ${JSON.stringify(D.stats)}`);
const b = buses()[0], m = b.ag.motion; assert.equal(b.ag.kind, 'policecoach'); assert.ok(Math.hypot(m[4] - st.pos.x, m[6] - st.pos.z) < 95); assert.ok(m[1] < .1); console.log(`arrived after ${t0.n.toFixed(0)} s from ${b.base?.name}, ${Math.hypot(m[4] - st.pos.x, m[6] - st.pos.z).toFixed(0)} m away`);
const N = meta.wanted.riotCrew, out = []; let clock = 0, was = 0;
assert.ok(await run(60, () => PU().riot.length === N, () => { clock += DT; const n = PU().riot.length; if (n > was) { assert.equal(n, was + 1, '한 번에 한 명'); out.push(clock); was = n; } }), `${PU().riot.length}명`);
const gaps = out.slice(1).map((v, i) => v - out[i]); console.log(`${N} out in ${(out.at(-1) - out[0]).toFixed(1)} s`); assert.ok(gaps.every(g => g < 1.2), gaps.join()); assert.ok(out.at(-1) - out[0] < N * .9);
const dist = q => Math.hypot(q.x - st.pos.x, q.z - st.pos.z);
assert.ok(await run(40, () => PU().riot.every(q => dist(q) < RULE.second + .8)), PU().riot.map(q => dist(q).toFixed(1)).join());
{ const a = PU().riot.map(q => Math.atan2(q.x - st.pos.x, q.z - st.pos.z)).sort((p, q) => p - q), gap = Math.max(...a.map((v, i) => (i + 1 < a.length ? a[i + 1] : a[0] + 2 * Math.PI) - v)); assert.ok(gap < 1.1, '빙 둘러선다 ' + gap); }
assert.ok(PU().sees); assert.ok(worn.includes('shield_up')); assert.ok(said.some(s => s.includes('기동대원 20명')));
{ // 플레이어가 달아나면 따라온다
  await run(6, null, () => { st.pos.x += 3 * DT; }); await run(8); assert.ok(PU().riot.every(q => dist(q) < 8), '따라온다'); }
// 3
W.clear(); let early = false; assert.ok(await run(140, () => !PU().riot.length && !R().run, () => { if (PU().riot.length && !R().run) early = true; }), `다시 탄다 ${PU().riot.length} ${R().phase}`); assert.ok(!early, '다 타기 전에 떠나지 않는다');
assert.equal(R().phase, ''); assert.equal(buses().length, 0); assert.ok(b.ag.home || !b.ag.active || b.ag.off, '돌아간다'); assert.equal(most, 1);
st.pos.x += 4000; T.onTeleport(st.pos); assert.ok(await run(120, () => !T.agents.some(a => a.kind === 'policecoach')), '예비 칸으로'); assert.ok(T.agents.length <= rest + 1);
W.tick = tickW; console.log('ok riot-bus'); process.exit(0);
