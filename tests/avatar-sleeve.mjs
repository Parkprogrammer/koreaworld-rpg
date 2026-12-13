// Inspect the actual last finger joints, including different widths and turns.
import fs from 'node:fs';
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { PB, stepCitizenMotion } from '../public/avatar/avatar-motion.js';

for (const [body, top, radius] of [['m', 'm-casualhoodie-top', .072], ['f', 'f-casual-top', .054], ['m', 'm-suit-top', .060], ['f', 'f-suit-top', .060]]) {
  const file = fs.readFileSync(new URL('../public/avatar-assets/anims-' + body + '.glb', import.meta.url));
  const { scene: m, animations } = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), '');
  const mx = new THREE.AnimationMixer(m), w = new THREE.Group();
  w.position.set(2341, 28, -1081);
  w.rotation.y = 2.3;
  w.add(m);
  const ins = { ac: { idle: mx.clipAction(animations.find(a => a.name === 'Idle')) }, w, m, mx,
    pb: PB.map(name => m.getObjectByName(name)), p: { body, top }, sh: [] };
  const pos = name => w.worldToLocal(m.getObjectByName(name).getWorldPosition(new THREE.Vector3()));
  let min = Infinity, max = 0, roll = 0, samples = 0;
  for (let frame = 1; frame <= 126; frame++) {
    const width = frame < 60 ? 1.18 : .88;
    w.scale.set(width, 1, width);
    stepCitizenMotion(THREE, ins, 1 / 60, 0, undefined, { gesture: 'sleeve', yaw: 2.3, gaitMode: 0 });
    assert.equal(w.scale.x, width);
    if (frame < 30) continue;
    const line = new THREE.Line3(pos('WristL'), pos('LowerArmL'));
    const finger = pos('Middle3R'), gap = line.closestPointToPoint(finger, true, new THREE.Vector3()).distanceTo(finger);
    min = Math.min(min, gap);
    max = Math.max(max, gap);
    roll = Math.max(roll, Math.abs(pos('Pinky3R').y - pos('Index3R').y));
    samples++;
  }
  console.log(top, samples, 'finger to forearm mm', Math.round(min * 1000), Math.round(max * 1000), 'finger height spread mm', Math.round(roll * 1000));
  assert.ok(min > radius - .01 && max < radius + .01, 'middle finger follows cuff');
  assert.ok(roll < .035, 'palm lays across the sleeve');
}
