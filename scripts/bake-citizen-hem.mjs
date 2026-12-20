// Run after build_korean_citizens.py. The Quaternius CC0 crowd has a single
// front-sided material. Stitch only the open end of the school uniform so
// knees stay connected to the garment at any seat height. No new vertices.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { Color, ShapeUtils, Vector2 } from 'three';
import { parseGlbBuffer, buildGlbBuffer, sha256Hex } from './lib/glb-watermark.mjs';

const base = new URL('../public/models/citizens/', import.meta.url);
const manifest = new URL('manifest.json', base), pack = JSON.parse(fs.readFileSync(manifest));
const row = pack.archetypes.find(a => a.id === 'kr-child-girl');
const file = new URL('kr-child-girl.glb', base);
const raw = fs.readFileSync(file);
assert.equal(row.sha256, sha256Hex(raw));
const { json, bin } = parseGlbBuffer(raw);
const { attributes, indices } = json.meshes[0].primitives[0];
const acc = i => json.accessors[i], view = i => json.bufferViews[acc(i).bufferView];
const idx = view(indices);
assert.equal(acc(indices).componentType, 5123);
assert.equal(acc(attributes.COLOR_0).componentType, 5123);
assert.equal(acc(attributes.POSITION).componentType, 5126);
assert.equal(acc(indices).count * 2, idx.byteLength);
const end = idx.byteOffset + idx.byteLength;
assert.ok(bin.length - end < 4 && end <= bin.length);
const verts = acc(attributes.POSITION).count;
const pos = new Float32Array(bin.buffer, bin.byteOffset + view(attributes.POSITION).byteOffset, verts*3);
const col = new Uint16Array(bin.buffer, bin.byteOffset + view(attributes.COLOR_0).byteOffset, verts*4);
// Material from the Blender recipe. Do not depend on vertex numbers.
const cloth = Array.from({length: verts}, (_,i) =>
  new Color(col[4*i]/65535, col[4*i+1]/65535, col[4*i+2]/65535).getHex() === 0x2e3d59);
const edges = new Map();
for (let k=idx.byteOffset; k<end; k+=6) {
  const tri = [0,2,4].map(d => bin.readUInt16LE(k+d));
  if (tri.every(i => cloth[i])) tri.forEach((a,j) => {
    const b = tri[(j+1)%3];
    if (!edges.delete(b*verts+a)) edges.set(a*verts+b,[a,b]);
  });
}
assert.ok(cloth.some(Boolean), 'Uniform not found');
if (edges.size) {
  const ring = new Map(edges.values());
  let i = ring.keys().next().value;
  const ids = [];
  while (ring.has(i)) {
    ids.push(i);
    const next = ring.get(i);
    ring.delete(i);
    i = next;
  }
  assert.equal(ids.length, edges.size);
  assert.equal(i, ids[0]);
  assert.ok(ids.every(i => pos[3*i+1] > .33*row.heightM && pos[3*i+1] < .41*row.heightM));
  const outline = ids.map(i => new Vector2(pos[3*i],pos[3*i+2]));
  assert.ok(ShapeUtils.isClockWise(outline));
  const faces = ShapeUtils.triangulateShape(outline, []);
  assert.equal(faces.length, ids.length-2);
  const extra = Buffer.alloc(faces.length*6);
  faces.flat().forEach((k,j) => extra.writeUInt16LE(ids[k], j*2));
  idx.byteLength += extra.length;
  acc(indices).count += faces.length*3;
  json.buffers[0].byteLength = end + extra.length;
  const out = buildGlbBuffer(json, Buffer.concat([bin.subarray(0,end), extra]));
  row.tris = acc(indices).count/3;
  row.bytes = out.length;
  row.sha256 = sha256Hex(out);
  assert.ok(process.argv.includes('--write'), 'Open hem. Use --write to update the model and manifest');
  fs.writeFileSync(file,out);
  fs.writeFileSync(manifest,JSON.stringify(pack,null,2)+'\n');
}
console.log(row.id,row.tris,row.bytes,row.sha256);
