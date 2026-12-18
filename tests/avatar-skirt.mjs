// Run the real female locomotion clips against the CC0 skirt. A rounded hem
// alone can hide an even worse problem when the knee passes through the front.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { AnimationMixer } from 'three';
import { meshPanel as panel, crosses } from './helpers/skirt-contact.mjs';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

async function part(name) {
  const data = fs.readFileSync(new URL('../public/avatar-assets/' + name + '.glb', import.meta.url));
  return new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), '');
}

const { scene } = await part('parts/f-formal-legs');
const { animations } = await part('anims-f');
const mixer = new AnimationMixer(scene), pieces = [];
scene.traverse(o => { if (o.isSkinnedMesh) pieces.push(o); });
assert.equal(pieces.length, 2);
const cloth = panel(pieces.find(p => p.material.name === 'LimeGreen'));
const skin = panel(pieces.find(p => p.material.name === 'Skin'));
assert.ok(skin.faces.length + cloth.faces.length <= 482);
for (const name of ['Idle', 'Walk', 'Run']) {
  const clip = animations.find(c => c.name === name);
  mixer.stopAllAction();
  mixer.clipAction(clip).reset().play();
  let collisions = 0;
  for (let i = 0; i < 32; i++) {
    mixer.setTime(clip.duration * i / 32);
    scene.updateMatrixWorld(true);
    cloth.update();
    skin.update();
    if (crosses(skin, cloth) || crosses(cloth, skin)) collisions++;
  }
  console.log(name, collisions, 'intersections in 32 poses');
  assert.equal(collisions, 0, 'knees stay clear of hem on ' + name);
}
