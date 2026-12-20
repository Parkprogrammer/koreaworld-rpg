// Clearances refer to T7 in interiors.js, not measurements of a particular shop.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Mesh, MeshBasicMaterial, Raycaster, Triangle, Vector3 } from 'three';
import { parseGlbGeometries } from '../src/glb-lite.js';

const url = new URL('../public/zones/interior-dining.glb', import.meta.url);
const bytes = readFileSync(url);
assert(bytes.length <= 240000);
const doc = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
const kits = parseGlbGeometries(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
assert.deepEqual(Object.keys(kits).sort(), ['bap', 'chicken', 'grill', 'pub']);
for (const m of doc.meshes) {
  assert.equal(m.primitives.length, 1);
  const c = doc.accessors[m.primitives[0].attributes.COLOR_0];
  assert(c.normalized && c.componentType === 5121 && c.type === 'VEC4');
}
const tri = new Triangle(), n = new Vector3();
const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
for (const [name, g] of Object.entries(kits)) {
  const p = g.attributes.position, ix = g.index.array;
  assert(ix instanceof Uint16Array && ix.length * 7 / 3 <= 15000);
  assert.equal(p.count, g.attributes.normal.count);
  assert.equal(p.count, g.attributes.color.count);
  for (let i = 0; i < p.count; i++) assert(Math.abs(n.fromBufferAttribute(g.attributes.normal, i).length() - 1) < .001);
  g.computeBoundingBox();
  const extent = new Box3(new Vector3(-.651, -.001, -.862), new Vector3(.651, name === 'grill' ? 3.201 : 1.01, .862));
  assert(extent.containsBox(g.boundingBox), name + ' extends into the aisle');
  const mesh = new Mesh(g, new MeshBasicMaterial());
  const surface = (x, z, y = 1.1) => {
    ray.ray.origin.set(x, y, z);
    return ray.intersectObject(mesh)[0]?.point.y;
  };
  const free = [];
  for (const side of [-1, 1]) for (const x of [-.35, .35]) {
    const chair = side * .65, dish = chair - .43 * side, height = name === 'bap' ? .47 : .455;
    assert(Math.abs(surface(x, chair) - height) < .001, name + ' seat misses the sit anchor');
    free.push(new Box3(new Vector3(x - .17, height + .01, chair - .145), new Vector3(x + .17, 1.42, chair + .145)));
    free.push(new Box3(new Vector3(x - .147, .751, dish - .14), new Vector3(x + .147, .98, dish + .14)));
    for (const dx of [-.147, 0, .147]) for (const dz of [-.14, 0, .14]) {
      assert(Math.abs(surface(x + dx, dish + dz) - .75) < .001, name + ' table misses the meal');
    }
    if (name === 'bap') {
      assert(surface(x, chair + side * .192) > .93, 'Backrest missing');
      const grip = new Raycaster(new Vector3(x, .862, side), new Vector3(0, 0, -side), 0, .4);
      assert.equal(grip.intersectObject(mesh).length, 0, 'Handhold blocked');
    }
  }
  for (let i = 0; i < ix.length; i += 3) {
    tri.setFromAttributeAndIndices(p, ix[i], ix[i + 1], ix[i + 2]);
    assert(tri.getArea() > 1e-9);
    for (const box of free) assert(!box.intersectsTriangle(tri), name + ' intersects diner or tray');
  }
  if (name !== 'bap') {
    assert(surface(.27, 0) > .985 && surface(-.27, 0) > .985);
    assert(surface(.35, 0) > .78 && surface(.35, 0) < .812);
  }
  for (const z of [-.2, .2]) assert(surface(-.57, z) > .80 && surface(-.57, z) < .83);
  if (name === 'grill') {
    assert(surface(0, 0) > .79 && surface(.013, 0) < .784, 'Embers hidden');
    assert(surface(.18, 0, 3.3) > 1.25, 'Extractor missing');
  }
}
console.log('[PASS] Seven dining tables, seat and tray placement, open grip and grill');
