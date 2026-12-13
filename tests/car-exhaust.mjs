// 추운 날 배기 김: 기온 6도부터 짙어지고 -6도에서 가장 짙음(추정), 전기차(ev, 경찰차)와 전기 시내버스 일부는 김이 없음
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { exhaust, plumeK, electric, COLD } from '../public/traffic-ext/exhaust.js';

assert.equal(plumeK(10), 0); assert.equal(plumeK(COLD[0]), 0); assert.equal(plumeK(NaN), 0); assert.equal(plumeK(undefined), 0);
assert.equal(plumeK(0), .5); assert.equal(plumeK(-6), 1); assert.equal(plumeK(-20), 1);
assert.ok(electric({ kind: 'ev', slot: 1 }) && electric({ kind: 'police', slot: 2 }));
assert.ok(!electric({ kind: 'sedan', slot: 3 }));
let eb = 0; for (let s = 0; s < 1000; s++) eb += electric({ kind: 'blueBus', isBus: true, slot: s });
assert.ok(eb > 250 && eb < 450, `전기 시내버스 비율 ${eb / 10}%`);

const root = new THREE.Group(), uNight = { value: 0 };
const car = (slot, x, kind = 'sedan') => { const m = new Float32Array(14); m[1] = 5; m[4] = x; m[6] = 0; return { slot, kind, active: true, wid: 1.8, len: 4.5, motion: m }; };
const agents = [car(1, 5), car(2, 10), car(3, 15, 'ev'), car(4, 200)];
const X = exhaust(THREE, root, false, uNight), mesh = root.getObjectByName('traffic-exhaust');
X.update(.1, agents, 0, 0, 12);
assert.equal(mesh.visible, false, '따뜻하면 김 없음');
X.update(.1, agents, 0, 0, -3);
assert.equal(X.stats.cars, 2, '가까운 내연 차 둘만(전기차, 먼 차 빼고)');
assert.ok(mesh.visible && mesh.count === 6);
// 김은 차 뒤(진행 방향 +Z의 반대)에
const mat = new THREE.Matrix4(), p = new THREE.Vector3();
for (let i = 0; i < mesh.count; i++) { mesh.getMatrixAt(i, mat); p.setFromMatrixPosition(mat); assert.ok(p.z < -2.2, `뒤쪽 ${p.z}`); }
// 125cc 스쿠터(폭 .74)도 작은 김
{ const r2 = new THREE.Group(), X2 = exhaust(THREE, r2, false, uNight), sc = { ...car(9, 4, 'meal'), wid: .74, len: 1.9 }; X2.update(.1, [sc], 0, 0, -3); assert.equal(X2.stats.cars, 1, '스쿠터'); X2.dispose(); }
assert.equal(exhaust(THREE, new THREE.Group(), true, uNight).update(.1, agents, 0, 0, -10), undefined);
X.dispose(); assert.equal(root.children.length, 0);
// 교통이 게임 시각 기온으로 부르고 6도 밑에서만 모듈을 받음
const src = readFileSync(new URL('../src/traffic/index.js', import.meta.url), 'utf8');
assert.match(src, /xT < 6 && !lowSpec && !xhP/);
assert.match(src, /xh\?\.update\(dt, agents, px, pz, xT\)/);
console.log('car-exhaust ok');
