// Local-space checks on the two compressed Yongsan hero models.
// The broader station test covers the actual map exits, traffic and railway.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, DoubleSide, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from '../public/lib/meshopt_decoder.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);

async function model(id, budget, height) {
  const bytes = readFileSync('public/models/heroes/' + id + '.glb');
  const data = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const { scene, parser, animations } = await loader.parseAsync(data, '');
  scene.updateMatrixWorld(true);
  let calls = 0, triangles = 0;
  scene.traverse(obj => {
    if (!obj.isMesh) return;
    obj.material.side = DoubleSide;
    triangles += obj.geometry.index.count / 3;
    calls++;
  });
  assert.ok(calls <= budget && triangles <= 20000, id + ' geometry budget');
  assert.ok(!animations.length && !parser.json.textures?.length, id + ' static vertex colors');
  const bounds = new Box3().setFromObject(scene);
  assert.ok(Math.abs(bounds.max.y - height) < .03, id + ' roof silhouette');
  console.log(id, { calls, triangles, bytes: bytes.length });
  return (origin, direction, distance) =>
    new Raycaster(new Vector3(...origin), new Vector3(...direction), 0, distance)
      .intersectObject(scene, true);
}

const station = await model('yongsan-station', 6, 39.93);
for (const x of [-71, -70, -69, -68, -67]) {
  const path = station([x, 1.6, 99], [0, 0, -1], 40);
  assert.equal(path.length, 0, 'clear approach alongside steps at ' + x);
}
const heights = new Set();
for (let z = 95.25; z > 62.5; z -= .5) {
  const tread = station([-58, 10, z], [0, -1, 0], 10)[0];
  assert.ok(tread, 'missing stair tread at ' + z);
  heights.add(tread.point.y.toFixed(2));
}
assert.equal(heights.size, 54, 'three flights of 18 risers');
// Sample the visible surface over each of the three station name characters.
for (const u of [-5.5, 0, 5.5]) {
  let letters = 0;
  for (let dx = -1.8; dx < 1.8; dx += .3) {
    for (let y = 31.9; y < 35.5; y += .3) {
      const hit = station([-22 + u + dx, y, 116], [0, 0, -1], 8)[0];
      if (hit?.object.material.name === 'Night_Glow_KTX_Arch_LED') letters++;
    }
  }
  assert.ok(letters > 10, 'visible curved lettering at ' + u);
}

// Sample just off the centre mullion of each recessed bay. Above a pair of
// doors the glass is dark, while the six displays show the lit interior.
let doors = 0, windows = 0;
for (let i = 0; i < 9; i++) {
  const x = 3.5 + (i + .5) * 47 / 9 + .68;
  const surface = y => station([x, y, 110], [0, 0, -1], 8)[0]?.object.material.name;
  assert.equal(surface(6.83), 'Night_Glow_Bronze_Wash', 'indirect cove lighting ' + i);
  const pane = surface(3.24);
  if (pane === 'Cyan_Concourse_Glass') doors++;
  if (pane === 'Night_Glow_Concourse_Warm') windows++;
}
assert.deepEqual([doors, windows], [3, 6], 'distinct entrance and display glazing');

const tower = await model('amorepacific-hq', 5, 112.45);
// A recessed dark panel is insufficient. Each aperture must open into
// the same central courtyard and terminate at the opposite inner wall.
for (const [nx, nz, height] of [[-1, 0, 63], [0, 1, 37], [0, -1, 90]]) {
  for (const u of [-10, 0, 10]) {
    const hit = tower([nx*50+nz*u, height, nz*50-nx*u], [-nx, 0, -nz], 75)[0];
    assert.ok(hit?.distance > 65 && hit.distance < 68, 'open garden ' + [nx, nz, u]);
  }
}
const pond = tower([0, 120, 0], [0, -1, 0], 120)[0];
assert.ok(Math.abs(pond.point.y - 23.13) < .03, 'open atrium down to reflecting pool');
console.log('[PASS] Yongsan architecture');
