import assert from 'node:assert/strict';
import { Matrix4, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { treeInstances } from '../src/tree-shadows.js';
import { midTreeGeometry } from '../src/tree-distance.js';

// Keep the old two open five-sided cones' budget. The stem and both
// layers of needles share one draw and one transform in the forest pool.
const geometry = midTreeGeometry();
const { position, normal, color, uv } = geometry.attributes;
assert.equal(geometry.groups.length, 0);
assert.equal(geometry.index.count, 30);
assert.equal(color.count, position.count);
assert.equal(normal.count, position.count);
assert.equal(uv.count, position.count);
assert.ok(color.normalized && uv.normalized);
const rim = new Map();
let joins = 0;
const bytes = Object.values(geometry.attributes).reduce((sum, a) => sum + a.array.byteLength,
  geometry.index.array.byteLength);
assert.ok(bytes <= 512, bytes);

const p = new Vector3();
for (let i = 0; i < position.count; i++) {
  p.fromBufferAttribute(position, i);
  // Road clearance uses the smaller conifer crown radius. Keep the
  // existing 15% below-ground culling allowance even on the tallest trees.
  assert.ok(p.y >= -.15 && p.y <= 1 && Math.hypot(p.x, p.z) <= .28);
  const n = new Vector3().fromBufferAttribute(normal, i);
  assert.ok(Math.abs(n.length() - 1) < 1e-5);
  if (color.getX(i) > color.getY(i)) assert.ok(n.y < .4, 'Snow on the stem');
  const key = p.toArray().join(',');
  const prev = rim.get(key);
  if (prev !== undefined) {
    assert.notEqual(uv.getX(prev), uv.getX(i));
    assert.deepEqual(n, p.fromBufferAttribute(normal, prev), 'Visible lighting seam');
    joins++;
  } else rim.set(key, i);
}
assert.ok(joins > 0);
const a = new Vector3(), b = new Vector3(), c = new Vector3();
for (let i = 0; i < geometry.index.count; i += 3) {
  [a, b, c].forEach((v, j) => v.fromBufferAttribute(position, geometry.index.getX(i + j)));
  const n = b.sub(a).cross(c.sub(a));
  assert.ok(n.length() > 1e-5 && n.y > 0, 'Missing or reversed face');
}

const material = new MeshBasicMaterial({ vertexColors: true });
const pool = treeInstances(geometry, material, 1);
pool.count = 1;
const ray = new Raycaster(), world = new Matrix4();
let samples = 0;
for (const height of [6.5, 18]) {
  world.makeScale(height, height, height).setPosition(2355, 109, -4136);
  pool.setMatrixAt(0, world);
  pool.computeBoundingSphere();
  for (let i = 0; i < 36; i++) {
    const angle = Math.PI * i / 18;
    const dir = new Vector3(Math.cos(angle), 0, Math.sin(angle));
    for (const y of [0, .1, .25, .35, .5, .65, .8, .9]) {
      const at = new Vector3(0, y, 0).applyMatrix4(world);
      ray.set(at.addScaledVector(dir, -height), dir);
      const hit = ray.intersectObject(pool, false)[0];
      assert.ok(hit && hit.instanceId === 0, `Gap at height ${y} from direction ${i}`);
      samples++;
    }
  }
}
pool.dispose();
material.dispose();
geometry.dispose();
console.log('Mid-distance trees', { bytes, samples });
