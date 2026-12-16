// node tests/station-kyobo.mjs
// Sample the actual GLB before the game's 0.365-radian placement rotation.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb, summary } from '../public/contribute/asset-checks.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta, farShapes } = JSON.parse(read('data/landmarks-meta.json'));
const tower = meta.find(m => m.id === 'kyobo-tower');
assert.ok(tower.far && farShapes[tower.id].length === 3);
assert.equal(tower.ry, .365);
assert.deepEqual(tower.coll, [[-24.4,24.4,-31.2,31.2,118]]);
const bytes = read(tower.glb);
const stats = inspectGlb(bytes);
assert.deepEqual(checkGlbStats(stats,'landmark',tower.glb).errors, []);
assert.ok(stats.drawCalls <= 4 && stats.tris < 20000 && stats.bytes < 800 * 1024);
assert.equal(stats.textures.length, 1);
assert.ok(stats.min[1] <= -3.9 && Math.abs(stats.max[1]-118) < .2);
assert.ok(stats.min[0] >= -24.42 && stats.max[0] <= 24.42);
assert.ok(stats.min[2] >= -31.22 && stats.max[2] <= 31.22);

// Ignore PNG decoding only. Use the shipped geometry, transforms and UVs.
const loader = new GLTFLoader().register(() => ({ name:'SkipImage', loadTexture:async () => new Texture() }));
const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
scene.updateMatrixWorld(true);
const east = (y,z) => new Raycaster(new Vector3(35,y,z), new Vector3(-1,0,0)).intersectObject(scene,true)[0];
const north = y => new Raycaster(new Vector3(16,y,-40), new Vector3(0,0,1)).intersectObject(scene,true)[0];
function lit(hit) {
  assert.ok(hit?.object.material.emissiveMap?.channel === 1 && hit.object.geometry.hasAttribute('uv1'));
  return hit.point;
}
for (const s of [-1,1]) {
  assert.ok(lit(east(50,15*s)).x > 24, 'missing masonry wing');
  assert.ok(lit(east(4,1.55*s)).x > 22, 'missing pilotis column');
  assert.ok(Math.abs(lit(east(4,19.45*s)).x-17.7) < .1, 'open seam at the end of the lobby');
}
assert.ok(Math.abs(lit(east(98,1.45)).x-10.36) < .1, 'skybridge must be set back');
assert.ok(lit(east(50,2)).x < 8, 'central slot must remain deeper than the bridge');
assert.ok(!east(111,0), 'clear skyline above the bridge');
const glass = lit(north(30.57)), masonry = lit(north(31.22));
assert.ok(glass.z-masonry.z > .3 && glass.z < -30.5, 'ribbon windows should sit behind the brick lintels');
console.log('Sinnonhyeon Kyobo Tower', summary(stats));
