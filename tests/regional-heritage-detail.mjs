import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Scene, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../src/streamer.js';

const oldFetch = globalThis.fetch;
globalThis.fetch = async url => new Response(fs.readFileSync('public/' + url));
const { createLandmarkManager } = await import('../src/landmarks/index.js');
globalThis.fetch = oldFetch;
const doc = globalThis.document;
globalThis.document = { createElement: () => ({ getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({ addColorStop() {} })
}) }) };
const scene = new Scene();
let quality = 1;
const lm = createLandmarkManager({ scene, nearScale: () => quality });
globalThis.document = doc;
const get = id => lm.entries.find(e => e.id === id);

// The previous models set the upper limits. Extra detail must fit the old budgets.
for (const [id, calls, tris, bytes, height] of [
  ['gyeongju-cheomseongdae', 1, 4776, 334584, 9.17],
  ['busan-tower', 5, 2420, 123412, 120],
  ['jeonju-pungnammun', 1, 25102, 1104220, 17.2]
]) {
  const bin = fs.readFileSync('public/' + get(id).glb);
  const glb = JSON.parse(bin.subarray(20, 20 + bin.readUInt32LE(12)));
  const parts = glb.meshes.flatMap(m => m.primitives);
  const count = parts.reduce((n,p) => n + glb.accessors[p.indices].count / 3, 0);
  assert.ok(parts.length <= calls && count <= tris && bin.length <= bytes, id);
  assert.equal(glb.textures?.length ?? 0, 0);
  assert.ok(Math.abs(Math.max(...parts.map(p=>glb.accessors[p.attributes.POSITION].max[1])) - height) < .01);
  console.log(id, count, 'triangles', bin.length, 'bytes');
  if (id === 'gyeongju-cheomseongdae') {
    const {scene: mesh} = await new GLTFLoader().parseAsync(Uint8Array.from(bin).buffer, '');
    mesh.updateMatrixWorld();
    const front = y => new Raycaster(new Vector3(.1,y,6),new Vector3(0,0,-1)).intersectObject(mesh)[0]?.point.z;
    // A shaded recess, with intact stone immediately above and below it.
    assert.ok(front(4.5) > .5 && front(4.5) < 1.1);
    assert.ok(front(3.8) > 1.5 && front(5.1) > 1.4);
  }
}

// The gate has a closed door, but the side entrance to the barbican is open.
const gate = get('jeonju-pungnammun'), coll = new ChunkCollider();
coll.addExtra(gate.footprints);
const c = Math.cos(gate.ry), s = Math.sin(gate.ry);
const blocked = (x,z) => coll.hits({x:gate.x+x*c+z*s, z:gate.z-x*s+z*c},.36);
for (let x=-15; x<=0; x+=.25) assert.ok(!blocked(x,12.5), 'barbican approach '+x);
for (let z=12.5; z>=1; z-=.25) assert.ok(!blocked(0,z), 'recessed arch '+z);
for (const [x,z] of [[0,.25],[0,19],[8.5,13],[-8.3,8],[-8.3,15.8],[5,2]]) assert.ok(blocked(x,z), 'solid masonry or gate');

const tower=get('busan-tower');
const batch=scene.getObjectByName('lm-far-batch');
for (quality of [1,.6]) {
  lm.update({x:tower.x+quality*tower.nearRadius+350,z:tower.z});
  assert.ok(tower.farMesh?.visible && !tower.nearGroup.visible && !tower.nearPromise);
  batch.onBeforeRender();
  assert.ok(batch._indirectTexture.image.data.slice(0,batch._multiDrawCount)
    .includes(lm.entries.filter(e=>e.farMesh).indexOf(tower)));
}
tower.farMesh.geometry.computeBoundingBox();
assert.equal(tower.farMesh.geometry.boundingBox.max.y,120);
assert.ok(tower.farMesh.geometry.attributes.position.count <= 180*3);
lm.dispose();
console.log('[PASS] Regional detail, arch access and batched Busan skyline');
