// One-time swatch migration for old suit bakes. Keep the original quantized
// walk bind, indices, positions and bounds, even across Blender versions.
// New bakes already carry the part override in build_korean_citizens.py.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { Color } from 'three';
import { parseGlbBuffer, sha256Hex } from './lib/glb-watermark.mjs';

const root = new URL('../public/models/citizens/', import.meta.url);
const mf = new URL('manifest.json', root), doc = JSON.parse(fs.readFileSync(mf));
const row = doc.archetypes.find(r => r.id === 'kr-office-m');
const file = new URL('kr-office-m.glb',root), buf = fs.readFileSync(file);
assert.equal(sha256Hex(buf),row.sha256);
const {json:j,bin} = parseGlbBuffer(buf), mesh=j.meshes[0].primitives[0];
const read = (i,type,fmt,Ctor,w) => {
  const a=j.accessors[i], v=j.bufferViews[a.bufferView];
  assert.deepEqual([a.type,a.componentType,v.byteStride],[type,fmt,undefined]);
  return new Ctor(bin.buffer,bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),w*a.count);
};
const col=read(mesh.attributes.COLOR_0,'VEC4',5123,Uint16Array,4);
const ix=read(mesh.indices,'SCALAR',5123,Uint16Array,1);
const uv=read(mesh.attributes.TEXCOORD_0,'VEC2',5126,Float32Array,2);
const source=0x232e42, cloth=0x292e3b;
const rgb=i=>new Color(col[i*4]/65535,col[i*4+1]/65535,col[i*4+2]/65535).getHex();
const dye=new Color(cloth).toArray().map(c=>Math.round(c*65535));
// A hem shares hip weights with the jacket. Start at the knees, then
// follow connected fabric all the way to the waistband, without a height cut.
const ids=new Set(), links=new Map(), visit=[];
for (let t=0;t<ix.length;t+=3) {
  const face=ix.subarray(t,t+3);
  if (!face.every(i=>rgb(i)===source || rgb(i)===cloth)) continue;
  for (const i of face) {
    if (!links.has(i)) links.set(i,new Set());
    face.forEach(k=>links.get(i).add(k));
    if ([15,18].includes(Math.round(uv[2*i])>>8)) visit.push(i);
  }
}
while (visit.length) {
  const i=visit.pop();
  if (ids.has(i)) continue;
  ids.add(i); visit.push(...links.get(i));
}
assert.ok(ids.size>45 && ids.size<links.size*.6);
const hues=new Set([...ids].map(rgb));
assert.equal(hues.size,1);
assert.ok([...ids].every(i=>[0,14,15,17,18].includes(Math.round(uv[i*2])>>8)));
assert.ok([...links.keys()].every(i=>ids.has(i) || rgb(i)===source));
if (hues.has(source)) {
  assert.equal(ids.size,80);
  assert.ok(process.argv.includes('--write'), 'Old suit. Run with --write.');
  for (const i of ids) col.set(dye,i*4);
  assert.ok([...ids].every(i=>rgb(i)===cloth));
  assert.equal(row.bytes, buf.length);
  const out=Buffer.from(buf);
  bin.copy(out,buf.readUInt32LE(12)+28);
  row.sha256=sha256Hex(out);
  fs.writeFileSync(file,out);
  fs.writeFileSync(mf,JSON.stringify(doc,null,2)+'\n');
}
console.log(row.id,ids.size,'trouser vertices', row.tris,'triangles',row.bytes,'bytes');
