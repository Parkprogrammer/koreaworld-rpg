// node tests/station-coex.mjs
// Exercise the actual near mesh, including the curved screen's single UV span.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { checkGlbStats, inspectGlb, summary } from '../public/contribute/asset-checks.mjs';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { meta, fpRects, farShapes } = JSON.parse(read('data/landmarks-meta.json'));
const coex = meta.find(m => m.id === 'coex');
assert.equal(coex.glb, 'models/heroes/coex.glb');
assert.ok(coex.far && farShapes.coex.length);
assert.deepEqual(fpRects.coex, [[-18,-20,44,34,28],[72,84,22,22,228]]);
const bytes = read(coex.glb);
const stats = inspectGlb(bytes);
assert.deepEqual(checkGlbStats(stats, 'landmark', coex.glb).errors, []);
assert.equal(stats.textures.length, 1);
assert.ok(stats.drawCalls <= 4 && stats.tris < 20000 && stats.bytes <= 768 * 1024);
assert.ok(Math.abs(stats.max[1] - 228) < .06 && stats.min[1] <= -5.95);

// Keep the game's loader, bypassing PNG decoding only.
const loader = new GLTFLoader().register(() => ({ name:'SkipImage', loadTexture:async () => new Texture() }));
const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
scene.updateMatrixWorld(true);
function hit(point, dir, length) {
  return new Raycaster(point, dir.normalize(), 0, length).intersectObject(scene, true)[0];
}
for (const [x,z,w,d] of fpRects.coex) {
  for (const [dx,dz,r] of [[1,0,w],[-1,0,w],[0,1,d],[0,-1,d]]) {
    const p = new Vector3(x+dx*(r+4), 2.18, z+dz*(r+4));
    const h = hit(p,new Vector3(-dx,0,-dz),6);
    assert.ok(h && h.distance > 3.1 && h.distance < 4.2, 'podium must stay at the collision edge');
  }
}
// Walk along the plaza between the two buildings at head height.
assert.ok(!hit(new Vector3(-69,1.7,27),new Vector3(1,0,0),175));
let last = -1;
for (let i=0; i<=12; i++) {
  const a = (.04 + .92*i/12) * Math.PI/2;
  const d = new Vector3(Math.sin(a),0,Math.cos(a));
  const p = new Vector3(14.9,13,3).addScaledVector(d,20);
  const h = hit(p,d.negate(),12);
  assert.ok(h?.object.material.emissiveMap && h.uv.x > last, 'screen wrap missing or mirrored');
  last = h.uv.x;
}
// East return of the tower recedes four times. The far anchor stays put.
const [far] = farShapes.coex;
const outward = new Vector3(Math.cos(far[10]),0,-Math.sin(far[10]));
let previous = 0;
for (const y of [21,72,125,172,206]) {
  const p = new Vector3(far[1],y,far[3]).addScaledVector(outward,45);
  const h = hit(p,outward.clone().negate(),55);
  assert.ok(h?.object.material.emissiveMap?.channel === 1 && h.object.geometry.hasAttribute('uv1'));
  assert.ok(h.distance > previous+4, 'missing tower setback');
  previous = h.distance;
}
console.log('COEX and Trade Tower', summary(stats));
