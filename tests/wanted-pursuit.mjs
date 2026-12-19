// 수배 단계별 경찰 대응 (traffic-meta wanted, src/traffic/index.js, public/traffic-ext/police-heli.js)
//  1. ★마다 쫓는 순찰차 수: ★1 2대, ★5 9대(예비 순찰차 포함), 수배가 풀리면 예비 차는 물러남
//  2. 광화문, 강남에서 시속 80 km로 달아나도 ★3 순찰차가 90초 중 60초 넘게 120 m 안에 있고 수배가 줄지 않음
//     (예전: 순찰차 4대가 엇갈린 뒤 되돌지 못해 강남에서 120 m 안 35초, 광화문에서는 0초에 78초 만에 놓침)
//  3. 차를 세우면 순찰차가 서서 체포하고 takeBust가 그 사건의 최고 ★을 한 번 돌려줌
//  4. ★4: 앞길 300 m 쯤에 순찰차 두 대가 서서 차로를 막음
//  5. 헬기: 들어와 플레이어를 보고, 터널(가림) 안에서는 놓치고, 수배가 내려가면 떠남
// 실행: node tests/wanted-pursuit.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { createPoliceHeli } from '../public/traffic-ext/police-heli.js';

const manifest = JSON.parse(fs.readFileSync('public/chunks/manifest.json', 'utf8')), O = manifest.origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const B = p => { const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
globalThis.fetch = async url => {
  const s = String(url);
  if (s.includes('traffic-pack.fmb')) return { ok: true, arrayBuffer: async () => B('public/models/traffic-pack.fmb') };
  if (s.includes('seoul-signals.bin')) return { ok: true, arrayBuffer: async () => B('public/data/seoul-signals.bin') };
  return { ok: false, status: 404 };
};
const meta = JSON.parse(fs.readFileSync('public/data/traffic-meta.json', 'utf8')), WS = meta.wanted;
setTrafficMeta(meta);
await loadTrafficPack('models/traffic-pack.fmb');
globalThis.__game = { env: { tod: 'day' } };
globalThis.dispatchEvent = () => true;
const st = { pos: new THREE.Vector3(), mode: 'drive', yaw: 0, vy: 0, onGround: true, car: { pos: null, yaw: 0, speed: 0 } };
st.car.pos = st.pos;
const coll = { hasRoad: () => true, roadAt: () => 0, sidewalkAt: () => 0, kindAt: () => 1, push: () => null };
const T = createTrafficManager({ scene: new THREE.Scene(), manifest, heightAt: () => 0, coverAt: () => 0, coll, st, streamer: null, isLowSpec: () => false });
await T.readySignals;
const { edges: E, nodes: N } = T.graph;
const step = n => { for (let i = 0; i < n; i++) T.update(1 / 30, st.pos, st.mode === 'drive' ? st.pos : null, null); };
const cops = T.agents.filter(a => a.police);
const chasing = () => cops.filter(a => a.pursuit && a.active);

// 1) 대수
assert.equal(cops.length, 4 + WS.reserve, '일반 순찰차 4대 + 예비');
const [X0, Z0] = toXZ(37.5716, 126.9769);
st.pos.set(X0, 0, Z0); T.onTeleport(st.pos); step(30);
T.wanted.add(1); step(2);
await new Promise(r => setTimeout(r, 200)); // 추격 모듈(traffic-ext/pursuit.js)은 처음 수배될 때 받는다
assert.equal(cops.filter(a => a.pursuit).length, WS.units[1], '★1');
T.wanted.add(4); step(2);
assert.equal(cops.filter(a => a.pursuit).length, WS.units[5], '★5');
T.wanted.clear(); step(2);
assert.equal(cops.filter(a => a.pursuit).length, 0);

// 2) 달아나기: 그래프를 따라 일정 속도로(갈림길은 정해진 순서의 의사 난수)
function drive(la, lo, L, V, secs, seed = 7) {
  const [X, Z] = toXZ(la, lo);
  st.mode = 'drive'; st.pos.set(X, 0, Z); T.onTeleport(st.pos); T.wanted.clear(); step(30);
  let e = null, bd = Infinity;
  for (const ed of E) { if (!ed.pts || ed.c > 3 || ed.dead) continue; const d = (ed.pts[0] - X) ** 2 + (ed.pts[1] - Z) ** 2; if (d < bd) { bd = d; e = ed; } }
  let s = 0, r = seed, near = 0, lost = false;
  const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  T.wanted.add(L);
  for (let f = 0; f < secs * 30; f++) {
    s += V / 30;
    while (s >= e.L) { s -= e.L; const outs = N[e.v][3].map(i => E[i]).filter(x => !x.dead && (x.v !== e.u || N[e.v][3].length === 1)); if (!outs.length) { s = e.L; break; } e = outs[Math.floor(rnd() * outs.length)]; }
    const P = e.pts, C = e.cumLen; let i = 1; while (i < C.length - 1 && C[i] < s) i++;
    const t = (s - C[i - 1]) / Math.max(.01, C[i] - C[i - 1]), ax = P[i * 2 - 2], az = P[i * 2 - 1], bx = P[i * 2], bz = P[i * 2 + 1];
    st.pos.set(ax + (bx - ax) * t, 0, az + (bz - az) * t); st.car.yaw = Math.atan2(-(bx - ax), -(bz - az)); st.yaw = st.car.yaw + Math.PI; st.car.speed = V;
    T.update(1 / 30, st.pos, st.pos, null);
    if (f % 30 === 0) { if (chasing().some(a => Math.hypot(a.motion[4] - st.pos.x, a.motion[6] - st.pos.z) < 120)) near++; if (T.wanted.level < L) lost = true; }
  }
  return { near, lost, e, s };
}
for (const [la, lo, name] of [[37.5716, 126.9769, '광화문'], [37.4979, 127.0276, '강남']]) {
  const r = drive(la, lo, 3, 22, 90);
  console.log(`${name} ★3 at 22 m/s: a patrol within 120 m for ${r.near}/90 s, level kept: ${!r.lost}`);
  assert.ok(r.near >= 60, `${name}: ${r.near}`);
  assert.ok(!r.lost, name);
}

// 3) 서면 체포
{
  st.car.speed = 0; let t = -1;
  for (let f = 0; f < 45 * 30 && t < 0; f++) { T.update(1 / 30, st.pos, st.pos, null); if (T.wanted.held) t = f / 30; }
  console.log('stopped: arrested after', t, 's');
  assert.ok(t > 0 && t < 45, '45초 안 체포');
  assert.equal(T.wanted.level, 0);
  assert.ok(T.wanted.takeBust() >= 3);
  assert.equal(T.wanted.takeBust(), 0, '한 번만');
  step(60);
}

// 4) ★4 차단선
{
  let rb = 0;
  for (const seed of [3, 11, 19]) {
    const [X, Z] = toXZ(37.5665, 126.978);
    st.pos.set(X, 0, Z); T.onTeleport(st.pos); T.wanted.clear(); step(10);
    drive(37.5665, 126.978, 4, 18, 12, seed);
    rb = Math.max(rb, cops.filter(a => a.rb && a.active && a.motion[1] === 0).length);
    if (rb >= 2) break;
  }
  console.log('roadblock cars:', rb);
  assert.ok(rb >= 2, '두 대가 막아 섬');
  T.wanted.clear(); step(30);
}

// 5) 헬기
{
  const scene = new THREE.Scene(), H = createPoliceHeli({ THREE, scene, heightAt: () => 0, spec: WS });
  let sees = false, t = 0;
  for (; t < 40 && !sees; t += 1 / 30) sees = H.update(1 / 30, 0, 0, 0, true, 0, false);
  console.log('heli on scene after', t.toFixed(1), 's at', H.pos && Math.round(H.pos.y), 'm');
  assert.ok(sees && t < 30);
  assert.ok(H.pos.y > 80 && H.pos.y < 200, '높이');
  for (let i = 0; i < 300; i++) sees = H.update(1 / 30, i * 0.6, 0, 0, true, 1, false);
  assert.ok(sees, '따라온다');
  assert.equal(H.update(1 / 30, 180, 0, 0, true, 1, true), false, '가리면 놓침');
  for (let i = 0; i < 60 * 30 && H.active; i++) H.update(1 / 30, 180, 0, 0, false, 0, false);
  assert.ok(!H.active, '떠남');
  H.dispose();
}
T.dispose?.();
console.log('wanted-pursuit ok');
