// node tests/convenience-front.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { validateBytes } from 'gltf-validator';
import { parseGlbGeometries } from '../src/glb-lite.js';

const name = 'seoul-convenience-front';
const read = file => fs.readFileSync(new URL('../public/' + file, import.meta.url));
const catalog = JSON.parse(read('data/rooftop-props-meta.json'));
const slot = catalog.files.indexOf(name);
assert.equal(slot, JSON.parse(read('chunks/bake-meta.json')).names.indexOf(name));
assert.ok(JSON.parse(read('chunks/bake_4_7.json')).some(row => row[0] === slot), 'Gangnam storefront placement');
assert.ok(JSON.parse(read('data/city-interact.json')).slots.some(([key, action]) => key === name && action === 'conv'));

const bytes = read('models/' + name + '.glb');
const { issues } = await validateBytes(bytes);
assert.equal(issues.numErrors, 0, JSON.stringify(issues.messages));
const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
assert.equal(gltf.meshes.length, 1);
assert.equal(gltf.meshes[0].primitives.length, 1, 'glb-lite consumes only one primitive per mesh');
assert.equal(gltf.textures?.length || 0, 0);
const { Asset: geo } = parseGlbGeometries(Uint8Array.from(bytes).buffer);
const { position, color, normal } = geo.attributes;
assert.equal(position.count, normal.count);
assert.equal(position.count, color.count);
assert.ok(position.count <= 948 && geo.index.count <= 520 * 3 && bytes.length <= 34960,
  'exceeds the previous single-instance cost or file size');
const [, , depth, halfWidth] = catalog.fac.find(row => row[0] === slot);
geo.computeBoundingBox();
const { min, max } = geo.boundingBox;
assert.ok(min.x >= -halfWidth && max.x <= halfWidth && max.z <= Math.min(depth, 1.211), 'sidewalk envelope');
assert.ok(min.y <= -.39 && max.y <= 3.44, 'graded floor or upper storey clearance');

// Check the light channels in linear vertex colours, as consumed by the
// shared instancer material. Verify that all three glyphs face the street.
const glyphs = [0, 0, 0], coolers = [new Set(), new Set()];
for (let i = 0; i < position.count; i++) {
  const x = position.getX(i), y = position.getY(i), z = position.getZ(i);
  const r = color.getX(i), g = color.getY(i), b = color.getZ(i);
  assert.ok(Number.isFinite(x+y+z+r+g+b));
  assert.ok(y < .8 || r-Math.max(g, b) < .6, 'red obstruction light on storefront');
  assert.ok(g-Math.max(r, b) < .5, 'signal light on storefront');
  if (Math.abs(x) < .93 && y > 2.8 && y < 3.33 && z > .58 && b >= .94 && r >= .8) {
    assert.ok(normal.getZ(i) > .99, 'reversed fascia lettering');
    glyphs[Math.sign(Math.round(x/.62))+1]++;
  }
  if (Math.abs(x) > .8 && y > .45 && y < 1.7 && z > .18 && r >= .86 &&
      g >= .74 && g <= .86 && b >= .52 && b <= .68) {
    coolers[Number(x > 0)].add(Math.round(y*10));
  }
}
assert.ok(glyphs.every(n => n >= 12), 'missing backlit Korean lettering');
assert.ok(coolers.every(rows => rows.size >= 3), 'shelf lighting lost');
console.log({ bytes: bytes.length, vertices: position.count, triangles: geo.index.count / 3, glyphs });
geo.dispose();
