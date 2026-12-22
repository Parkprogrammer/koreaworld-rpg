// 비행기, 헬리콥터, A321neo급 여객기, 낙하산, 발사체 형상(public/app-ext/aircraft-models.js, public/space/rocket.js)과 여객기 비행(fleet-aircraft.js).
// 크기가 제원과 맞는지, 법선과 면 방향이 성한지, 땅을 파고들지 않는지, 여객기가 이륙 속도 전에는 뜨지 않고 그 뒤 떠서 바퀴를 접는지 본다.
// Run: node tests/aircraft-models.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import { craft } from '../public/app-ext/aircraft-models.js';
import { weld } from '../public/app-ext/smooth-mesh.js';
import { stage1, stage2 } from '../public/space/rocket.js';

const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
function check(name, M) {
  assert.ok(M.p.length > 0 && M.p.length % 9 === 0 && M.n.length === M.p.length && M.c.length === M.p.length, name);
  assert.ok(M.p.every(Number.isFinite) && M.c.every(v => v >= 0 && v <= 1), name + ' finite');
  let against = 0;
  for (let i = 0; i < M.p.length; i += 9) {
    const q = k => [M.p[i + k], M.p[i + k + 1], M.p[i + k + 2]], [a, b, c] = [q(0), q(3), q(6)], u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    const g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    let d = 0;
    for (let k = 0; k < 9; k += 3) { const n = [M.n[i + k], M.n[i + k + 1], M.n[i + k + 2]]; assert.ok(Math.abs(Math.hypot(...n) - 1) < 1e-6, name + ' unit normal'); d += n[0] * g[0] + n[1] * g[1] + n[2] * g[2]; }
    if (d < 0) against++;
  }
  assert.equal(against, 0, name + ' winding follows the normals');
}
const bounds = list => { const b = new T.Box3(), v = new T.Vector3(); for (const [M, at = [0, 0, 0]] of list) for (let i = 0; i < M.p.length; i += 3) b.expandByPoint(v.set(M.p[i] + at[0], M.p[i + 1] + at[1], M.p[i + 2] + at[2])); return b; };
const near = (a, b, tol, m) => assert.ok(Math.abs(a - b) <= tol, `${m}: ${a.toFixed(2)} vs ${b}`);

const spec = Object.fromEntries(JSON.parse(read('data/world-static.json')).fleetSpecs.map(r => [r[0], r]));
const SIZE = { plane: [spec.plane_4s, 11, .12], heli: [spec.heli, 10.8, .12], airliner: [spec.airliner, 35.8, .1] };
for (const [id, [[, , length, , height], width, tol]] of Object.entries(SIZE)) {
  const d = craft(id);
  check(id, d.body); check(id + ' glass', d.glass); d.parts.forEach(p => check(id + ' ' + p.name, p.mesh));
  const b = bounds([[d.body], [d.glass], ...d.parts.map(p => [p.mesh, p.at])]), s = b.getSize(new T.Vector3());
  near(s.z, length, tol, id + ' length'); near(s.x, width, tol, id + ' width'); near(b.max.y, height, tol, id + ' height'); near(b.min.y, 0, .02, id + ' stands on the ground');
}
{ // 경찰 헬기는 도색만 다르고 유리와 로터는 같다
  const a = craft('heli'), p = craft('heli', 'police');
  check('police', p.body); assert.deepEqual(p.glass.p, a.glass.p); assert.deepEqual(p.parts[0].mesh.p, a.parts[0].mesh.p); assert.notDeepEqual(p.body.c.slice(0, 3000), a.body.c.slice(0, 3000));
}
{
  const { body } = craft('para', JSON.parse(read('data/fleet-meta.json')).para); check('parachute', body);
  const s1 = stage1(), s2 = stage2(); check('stage1', s1); check('stage2', s2);
  near(bounds([[s1]]).min.y, 0, .01, 'nozzle exit'); near(bounds([[s1]]).max.y, 26.8, .1, 'separation plane'); near(bounds([[s2]]).max.y, 37.76, .05, 'fairing tip');
  const w = weld(s2); assert.equal(w.idx.length, s2.p.length / 3); assert.ok(w.pos.length < s2.p.length * .7, 'shared vertices are merged');
  for (let i = 0; i < w.idx.length; i += 997) for (let k = 0; k < 3; k++) assert.ok(Math.abs(w.pos[w.idx[i] * 3 + k] - s2.p[i * 3 + k]) < 1e-4);
}

// 게임 관리자로 여객기 몰기
globalThis.fetch = async url => new Response(read(url.replace('fleet-core', 'fleet-pack')));
globalThis.document = { baseURI: 'file:///', getElementById: () => null, createElement: () => ({ getContext: () => new Proxy({ getTransform: () => ({ e: 0 }) }, { get: (o, k) => o[k] || (() => {}) }) }) };
const { createFleetManager, setFleetSpecs, loadFleetPack } = await import('../src/fleet/index.js');
setFleetSpecs(Object.values(spec)); await loadFleetPack('models/fleet-pack.fmb');
const car = { pos: new T.Vector3(), yaw: 0 };
const fleet = createFleetManager({ scene: new T.Scene(), st: { mode: 'drive', pos: new T.Vector3(), car }, coll: { push: () => null }, heightAt: () => 0, clampWorld: () => {} });
fleet.selectVehicle('airliner', true);
assert.ok(fleet.isAircraft && fleet.currentSpec.kind === 'plane');
const run = (s, ...keys) => { for (let i = 0; i < s * 60; i++) { fleet.update(1 / 60, new Set(keys), new T.Vector3()); assert.ok([car.speed, car.yaw, car.pitch, car.roll, ...car.pos].every(Number.isFinite)); } };
const part = n => fleet.root.getObjectByName(n);
assert.ok(part('gear') && part('fanL') && part('fanR') && part('glass'));
run(5, 'KeyW', 'Space'); assert.equal(car.pos.y, 0, 'no lift below flying speed'); assert.ok(part('gear').visible && part('fanL').rotation.z !== 0);
run(20, 'KeyW', 'Space'); assert.ok(car.pos.y > 100, 'climbs, y ' + car.pos.y); assert.equal(part('gear').visible, false, 'gear up'); assert.ok(car.speed <= 128.01, '250 kt limit');
{ const y = car.yaw; run(6, 'KeyW', 'KeyD'); assert.ok(car.yaw < y && car.yaw > y - .5, 'right turn at a bank limited rate'); run(6, 'KeyW'); assert.ok(Math.abs(car.roll) < .02, 'levels out'); }
run(150, 'KeyS', 'KeyC'); assert.equal(car.pos.y, 0, 'lands'); assert.ok(car.speed <= .01 && part('gear').visible, 'stops with the gear down');
for (const id of ['plane_4s', 'heli']) { fleet.selectVehicle(id, true); car.pos.set(0, 0, 0); run(5, 'KeyW', 'Space'); assert.ok(car.pos.y > 10, id + ' still flies'); }
assert.ok(fleet.model('heli', 'police').getObjectByName('mainRotor') && fleet.model('plane_4s').getObjectByName('propeller'));
console.log('aircraft shapes, sizes and airliner flight OK');
