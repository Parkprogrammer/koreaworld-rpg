// Exercise the real avatar mixer and player scooter pose, in the same order as stepWorld.
import * as THREE from 'three';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';
import { archAvatar } from '../public/avatar/look.js';
import { createCarjack } from '../public/carjack/carjack.js';

const element = () => ({ style: {}, classList: { toggle() {}, contains() { return false; } },
  append() {}, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element, baseURI: 'http://x/' };
const read = p => fs.readFileSync('public/' + p);
globalThis.fetch = async p => new Response(read(p));
class FileLoader extends GLTFLoader {
  async loadAsync(p) { const b = read(p); return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); }
}
globalThis.__koopLib = { THREE, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(JSON.parse(read('data/world-static.json')).avatarUi);
const car = { pos: new THREE.Vector3(2341, 28, -1081), yaw: 1.2, speed: 0 };
const st = { mode: 'drive', pos: car.pos.clone(), car, onGround: true, yaw: 0, camPitch: .3, camYaw: 0, vy: 0 };
const root = new THREE.Group(), p = new THREE.Group(), velVec = new THREE.Vector3();
const fleet = { currentSpec: { kind: 'moto' }, currentId: 'scooter_125', specs: {}, root };
const mgr = AV.createAvatarManager({ st, skins: { casual: p }, getPerson: () => p });
assert.ok(await mgr.ensureReady());
globalThis.addEventListener = () => {};
globalThis.window = { __game: { fleet, scene: new THREE.Scene() } };
const cj = createCarjack({ THREE, st, keys: new Set(), camera: new THREE.PerspectiveCamera(),
  velVec, toast() {}, getPerson: () => p, surfaceAt: () => 0, coll: { push: () => null } });
root.position.copy(car.pos);
const bike = new THREE.Group();
bike.rotation.y = Math.PI;
root.add(bike);
const frame = () => { mgr.update(1 / 60, st, fleet, velVec); cj.update(1 / 60); p.updateMatrixWorld(true); };
const joint = name => bike.worldToLocal(p.getObjectByName(name).getWorldPosition(new THREE.Vector3()));
const v = new THREE.Vector3();
for (const [arch, ht, bw] of [['kr-youth-m', 0, 0], ['kr-youth-m', 2, 2], ['kr-office-f', -2, -2], ['kr-office-f', 2, 1]]) {
  const profile = archAvatar({ uuid: 'preset', age: 27 }, arch);
  assert.ok(await mgr.apply({ ...profile, acc: {}, ht, bw }, false));
  for (let i = 0; i < 90; i++) {
    root.rotation.set(.1, car.yaw, Math.sin(i / 12) * .43, 'YXZ');
    velVec.z = i < 20 ? 0 : 9;
    frame();
    for (const side of ['L', 'R']) {
      const s = side === 'L' ? 1 : -1;
      const knee = joint('LowerLeg' + side), hip = joint('UpperLeg' + side);
      assert.ok(s * knee.x > .16 && knee.z > .16, 'knees stay on their own side of the fairing');
      assert.ok(Math.abs(hip.z + .12) < .01 && Math.abs(hip.y - .85) < .025, 'hips over saddle');
      const foot = joint('Foot' + side);
      assert.ok(Math.abs(foot.x - s * .19) < .006 && Math.abs(foot.y - .393) < .006 &&
        foot.z > .015 && foot.z < .15, 'ankle on footboard');
      assert.ok(joint('Middle2' + side).distanceTo(v.set(s * .275, 1.066, .38)) < .008, 'knuckles over grip');
    }
  }
  // Measure the deformed skin too. A correct ankle target can still leave a floating shoe.
  const soles = [Infinity, Infinity], grips = [Infinity, Infinity], toes = [0, 0];
  bike.updateWorldMatrix(true, false);
  const inverse = bike.matrixWorld.clone().invert();
  p.traverseVisible(m => {
    if (!m.isSkinnedMesh) return;
    const local = inverse.clone().multiply(m.matrixWorld);
    for (let j = 0; j < m.geometry.attributes.position.count; j++) {
      const { x, y, z } = m.getVertexPosition(j, v).applyMatrix4(local), side = +(x > 0);
      if (Math.abs(x) > .12 && Math.abs(x) < .26 && z > 0 && z < .23) soles[side] = Math.min(soles[side], y);
      if (y < .48) toes[side] = Math.max(toes[side], z);
      if (Math.abs(Math.abs(x) - .275) < .05) grips[side] = Math.min(grips[side], Math.hypot(z - .35, y - 1.02));
    }
  });
  assert.ok(soles.every(y => Math.abs(y - .37) < .01), 'soles on deck ' + soles);
  assert.ok(toes.every(z => z > .23 && z < .314), 'toes clear leg shield ' + toes);
  assert.ok(grips.every(r => r > .006 && r < .025), 'fingers around grips ' + grips);
  console.log(arch, ht, bw, 'sole height, grip radius (mm)', [...soles, ...grips].map(x => Math.round(x * 1000)));
}
cj.setFp(true); frame(); assert.ok(!p.visible);
cj.setFp(false); frame(); assert.ok(p.visible && joint('LowerLegR').x < -.16);
st.mode = 'walk'; velVec.setScalar(0);
for (let i = 0; i < 45; i++) frame();
assert.ok(p.worldToLocal(p.getObjectByName('FootL').getWorldPosition(v)).y < .06, 'returns to standing');
console.log('[PASS] scooter rider contacts through avatar changes, turns and dismount');
