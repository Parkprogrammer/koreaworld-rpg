// Asset-only guard for interiors.js, measured in the restaurant's local metres.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Mesh, MeshBasicMaterial, Raycaster, Triangle, Vector3 } from 'three';
import { parseGlbGeometries } from '../src/glb-lite.js';

const url = new URL('../public/zones/interior-kitchen.glb', import.meta.url);
const bytes = readFileSync(url);
assert(bytes.length <= 360000);
const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
assert.equal(doc.meshes.length, 1);
assert.equal(doc.meshes[0].primitives.length, 1);
const attr = doc.meshes[0].primitives[0].attributes;
const color = doc.accessors[attr.COLOR_0];
assert(color.normalized && color.componentType === 5121 && color.type === 'VEC4');
const { kitchen } = parseGlbGeometries(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
const index = kitchen.index.array, p = kitchen.attributes.position, normal = kitchen.attributes.normal;
assert(index instanceof Uint16Array && index.length <= 12000 * 3 && index.length % 3 === 0);
assert.equal(p.count, normal.count);
assert.equal(p.count, kitchen.attributes.color.count);

// These are clearance probes, not physical dimensions of any actual restaurant.
// Staff member at (-2.4, -3.98), a menu board, shop sign and existing passage.
const keepClear = [
  ['cook', -2.66, 0.001, -4.24, -2.14, 1.95, -3.72],
  ['menu', 0.5, 1.045, -3.243, 2.4, 2.195, -3.218],
  ['sign', -2.55, 2.43, -3.26, 0.35, 2.81, -3.21],
  ['under curtain', 2.5, 0.003, -3.605, 3.5, 1.507, -3.021],
].map(([name, x, y, z, a, b, c]) => [name, new Box3(new Vector3(x, y, z), new Vector3(a, b, c))]);
kitchen.computeBoundingBox();
assert(new Box3(new Vector3(-4.45, 0, -4.95), new Vector3(4.45, 3.2, -3.024)).containsBox(kitchen.boundingBox));
const tri = new Triangle(), n = new Vector3();
for (let i = 0; i < index.length; i += 3) {
  tri.setFromAttributeAndIndices(p, index[i], index[i + 1], index[i + 2]);
  assert(tri.getArea() > 1e-9);
  for (const [name, box] of keepClear) assert(!box.intersectsTriangle(tri), 'Kitchen obstructs ' + name);
}
for (let i = 0; i < p.count; i++) assert(Math.abs(n.fromBufferAttribute(normal, i).length() - 1) < 0.001);

// Keep the hatch open and the sink hollow, with its interior facing the camera.
const model = new Mesh(kitchen, new MeshBasicMaterial());
const ray = new Raycaster(new Vector3(-1.11, 1.52, -2.95), new Vector3(0, 0, -1));
assert(ray.intersectObject(model)[0]?.distance > 1.6);
ray.ray.origin.set(0.18, 1.4, -4.595);
ray.ray.direction.set(0, -1, 0);
const floor = ray.intersectObject(model)[0]?.point.y;
assert(floor > 0.82 && floor < 0.86);
console.log('[PASS] Restaurant kitchen, one primitive, open hatch and working clearances');
