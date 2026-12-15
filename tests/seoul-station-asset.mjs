// Inspect the packed mesh itself. The game-level test covers LOD, terrain and pedestrian collisions.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { Box3, Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { inspectGlb, checkGlbStats, summary } from '../public/contribute/asset-checks.mjs';

const read = f => readFileSync(new URL('../public/' + f, import.meta.url));
const station = JSON.parse(read('data/landmarks-meta.json')).meta.find(m => m.id === 'seoul-station');
assert.equal(station.glb, 'models/heroes/seoul-station.glb');
assert.ok(station.emissiveNight > 0 && station.approxDims && station.approxFacade);
const bytes = read(station.glb);
const stats = inspectGlb(bytes);
const { issues } = await validateBytes(bytes);
assert.equal(issues.numErrors + issues.numWarnings, 0);
assert.deepEqual(checkGlbStats(stats, 'landmark', station.glb).errors, []);
assert.ok(stats.drawCalls <= 5 && stats.tris < 9000);
assert.equal(stats.animations + stats.lights + stats.missingUv, 0);
assert.ok(stats.textures.length === 2 && stats.textures.every(t => !t.uri && t.w === 512 && t.h === 512));

// Decode the same static vertex and index buffers as the game. Node has no image decoder.
const loader = new GLTFLoader().register(() => ({ name: 'SkipDecode', loadTexture: async () => new Texture() }));
const { scene } = await loader.parseAsync(Uint8Array.from(bytes).buffer, '');
scene.updateMatrixWorld(true);
const ray = (x, y, z, dx, dy) => new Raycaster(new Vector3(x, y, z), new Vector3(dx, dy, 0))
  .intersectObject(scene, true)[0];
const east = (y, z) => ray(52, y, z, -1, 0);
assert.ok(east(9.3, .31).point.x > 38.5, 'clock dial');
for (const side of [-1, 1]) {
  const gable = east(16.55, side*22.21);
  assert.equal(gable.object.material.name, 'StationGlass', 'paired arched gables');
  assert.ok(gable.object.material.emissiveMap);
  // Looking obliquely along the roof used to show sky through both gable returns.
  for (const flank of [-1, 1]) {
    const edge = side*22.7 + flank*4.48;
    for (const x of [13.46, 34.54]) for (const y of [15.07, 16.57]) {
      const hit = new Raycaster(new Vector3(x,y,edge+flank*1.6),new Vector3(0,0,-flank))
        .intersectObject(scene,true)[0];
      assert.ok(hit && Math.abs(hit.point.z-edge) < .02, 'open gable at ' + [x,y,edge]);
    }
  }
}
for (let z = 81; z < 160; z += 3) {
  const top = ray(-61, 40, z, 0, -1);
  const h = 23.9 + 13*Math.sin(Math.PI*(z-80)/80);
  assert.ok(Math.abs(top.point.y - h) < .21, 'rolled roof near ' + z);
}
for (const z of [101, 110, 120, 130, 139]) {
  const canopy = ray(1, 2, z, 0, 1);
  assert.ok(canopy.point.y >= 6.85 && canopy.point.y <= 7.05, 'clear east exit under canopy');
}
for (let z = 37; z < 210; z += 4) for (const x of [-104, -80, -61, -38, -17]) {
  const soffit = ray(x, -6.1, z, 0, 1);
  assert.ok(soffit.point.y > 8 && soffit.point.y <= 9.1, 'clearance over tracks at ' + [x,z]);
}
assert.ok(Math.abs(ray(-61, 0, 223, 0, 1).point.y - 9.1) < .03, 'elevated south link');

// Verify that all three sets of lettering survive packing as emissive geometry.
const labels = [
  [41.99, 7.02, .64, 5.32],  // 문화역서울284
  [-3.49, 25.56, 5.14, 15.84],  // 서울역
  [-3.49, 20.98, 2.04, 15.43],  // Seoul Station
];
for (const [x, y, height, width] of labels) {
  const box = new Box3(), p = new Vector3();
  let count = 0;
  scene.traverse(mesh => {
    if (mesh.material?.name !== 'Wayfinding') return;
    assert.ok(mesh.material.emissiveMap);
    const position = mesh.geometry.attributes.position;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      if (Math.abs(p.x-x) < .013 && Math.abs(p.y-y) <= height/2+.01) {
        box.expandByPoint(p);
        count++;
      }
    }
  });
  const extent = box.getSize(new Vector3());
  assert.ok(count > 70 && Math.abs(extent.z - width) < .03 && Math.abs(extent.y - height) < .03,
    'east-facing sign at ' + [x,y]);
}
console.log('[PASS] Seoul Station roof, clearance and signage', summary(stats));
