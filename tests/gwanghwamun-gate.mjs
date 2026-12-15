// node tests/gwanghwamun-gate.mjs
// Exercise the placed GLB against the existing collision gaps, not a generator proxy.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb, summary } from '../public/contribute/asset-checks.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta, fpRects } = JSON.parse(read('data/landmarks-meta.json'));
const gate = meta.find(m => m.id === 'gwanghwamun');
assert.equal(gate.glb, 'models/heroes/gwanghwamun-gate.glb');
const bytes = read(gate.glb);
const stats = inspectGlb(bytes);
assert.deepEqual(checkGlbStats(stats, 'landmark', gate.glb).errors, []);
assert.equal(stats.textures.length, 1);
assert.ok(stats.drawCalls <= 4 && stats.tris <= 30000, 'near-gate draw cost');
assert.ok(stats.max[1] >= 21 && stats.max[1] < 23, 'roof ridge elevation');

// Only skip PNG decoding in Node. Three still applies the GLB transforms,
// indices and face culling used for the actual gate.
const loader = new GLTFLoader().register(() => ({
  name: 'SkipImageDecode', loadTexture: async () => new Texture(),
}));
const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
scene.updateMatrixWorld(true);
function hit(x, y, side = 1) {
  const ray = new Raycaster(new Vector3(x, y, side * 9), new Vector3(0, 0, -side), 0, 18);
  return ray.intersectObject(scene, true)[0];
}

const piers = fpRects.gwanghwamun;
assert.equal(piers.length, 4);
for (const [i, width, crown] of [[0, 4, 6], [1, 5.6, 7.1], [2, 4, 6]]) {
  const a = piers[i][0] + piers[i][2];
  const b = piers[i + 1][0] - piers[i + 1][2];
  const centre = (a + b) / 2;
  assert.ok(Math.abs(b - a - width) < .001);
  for (const side of [-1, 1]) {
    for (const x of [a + .04, centre, b - .04]) {
      for (const y of [.2, 1.8, 3.95]) assert.ok(!hit(x, y, side), `blocked portal at ${x}, ${y}`);
    }
    assert.ok(!hit(centre, crown - .08, side));
    assert.ok(hit(centre, crown + .08, side));
    assert.ok(hit(a - .08, 2, side) && hit(b + .08, 2, side), 'pier face missing');
  }
}
const plaque = hit(0, 16.4);
assert.ok(plaque.point.z > 5 && plaque.object.material.emissiveMap, 'plaque faces the square');
const wall = hit(4.3, 2).object;
assert.ok(wall.geometry.hasAttribute('uv1') && wall.material.emissiveMap.channel === 1, 'stone light map');

// From pedestrian height on the square, both tiers must have a continuous
// underside behind the projecting corner rafters. The gap is invisible above.
const eye = new Vector3(0, 2.9, 44);
for (const side of [-1, 1]) {
  for (const [x, y] of [[14.2, 12.3], [13, 17.27]]) {
    const toward = new Vector3(x * side, y, 5).sub(eye).normalize();
    const [eave] = new Raycaster(eye, toward).intersectObject(scene, true);
    assert.ok(eave?.face.normal.y < 0, `open eave at ${x * side}, ${y}`);
  }
}
console.log('Gwanghwamun: 3 clear portals, lit stone and south plaque', summary(stats));
