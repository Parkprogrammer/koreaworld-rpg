// Migrate the old CC0 senior crowd mesh without re-exporting its bind pose.
// The close avatar uses m-suit-head bare and dyes m-worker-top as a single
// shirt. Keep its cane, hair, skin, weights and exact measured hand anchors.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Color } from 'three';
import { parseGlbBuffer, buildGlbBuffer, sha256Hex } from './lib/glb-watermark.mjs';

const dir=new URL('../public/models/citizens/',import.meta.url);
const file=new URL('kr-senior-m.glb',dir), manifest=new URL('manifest.json',dir);
const pack=JSON.parse(fs.readFileSync(manifest)), row=pack.archetypes.find(a=>a.id==='kr-senior-m');
const raw=fs.readFileSync(file);
assert.equal(sha256Hex(raw),row.sha256);
const {json,bin}=parseGlbBuffer(raw);
const {attributes,indices}=json.meshes[0].primitives[0];
const view=(a,Type,n)=>{
  const v=json.bufferViews[a.bufferView];
  assert.ok(!v.byteStride && !a.sparse && !a.byteOffset);
  assert.equal(v.byteLength,Type.BYTES_PER_ELEMENT*a.count*n);
  return new Type(bin.buffer,bin.byteOffset+v.byteOffset,a.count*n);
};
const color=view(json.accessors[attributes.COLOR_0],Uint16Array,4);
const index=view(json.accessors[indices],Uint16Array,1);
const hex=i=>new Color(color[4*i]/65535,color[4*i+1]/65535,color[4*i+2]/65535).getHex();
const swatch=Array.from({length:color.length/4},(_,i)=>hex(i));
const hat=swatch.map(c=>c===0x4b5a46 || c===0x394535);
const count=c=>swatch.filter(v=>c===v).length;
if(hat.some(Boolean)) {
  // Work only on the legacy bake. Every hat triangle must be isolated.
  assert.ok(process.argv.includes('--write'),'Legacy senior. Re-run with --write after review.');
  assert.deepEqual([count(0x4b5a46),count(0x394535),count(0x54654c),count(0x42503b)],[21,4,71,18]);
  assert.equal(json.bufferViews.length,5);
  const rgb=new Map([[0x54654c,0xe0dbd0],[0x42503b,0xe0dbd0],[0x3c342c,0x756440],[0x2a241f,0x5c4e32]]);
  let k=0;
  const map=swatch.map((c,i)=>{
    if(rgb.has(c)) color.set(new Color(rgb.get(c)).toArray().map(v=>Math.round(v*65535)),4*i);
    return hat[i] ? -1 : k++;
  });
  const faces=[];
  for(let i=0;i<index.length;i+=3) {
    const f=Array.from(index.subarray(i,i+3),j=>map[j]);
    if(f.every(v=>v===-1)) continue;
    assert.ok(f.every(v=>v>=0));
    faces.push(...f);
  }
  assert.equal(faces.length,index.length-32*3);
  const out=[], dims={COLOR_0:[Uint16Array,4],POSITION:[Float32Array,3],NORMAL:[Float32Array,3],TEXCOORD_0:[Float32Array,2]};
  let size=0;
  const put=(a,arr,n)=>{
    const v=json.bufferViews[a.bufferView];
    v.byteOffset=size; v.byteLength=arr.byteLength; size+=arr.byteLength;
    a.count=arr.length/n;out.push(Buffer.from(arr.buffer));
  };
  for(const [name,[Type,n]] of Object.entries(dims)){
    const a=json.accessors[attributes[name]],src=view(a,Type,n),dst=new Type(n*k);
    assert.equal(a.count,map.length);
    for (const [i,j] of map.entries()) if(j>=0)dst.set(src.subarray(i*n,i*n+n),j*n);
    if(name==='POSITION') for(let d=0;d<3;d++){
      const v=dst.filter((_,i)=>i%3===d);
      assert.equal(Math.min(...v),a.min[d]); assert.equal(Math.max(...v),a.max[d]);
    }
    put(a,dst,n);
  }
  put(json.accessors[indices],new Uint16Array(faces),1);
  json.buffers[0].byteLength=size;
  const glb=buildGlbBuffer(json,Buffer.concat(out));
  row.bytes=glb.length; row.tris=faces.length/3; row.sha256=sha256Hex(glb);
  fs.writeFileSync(file,glb);
  fs.writeFileSync(manifest,JSON.stringify(pack,null,2)+'\n');
} else {
  assert.ok(!count(0x54654c)&&!count(0x42503b)&&count(0xe0dbd0)>90);
  assert.ok(count(0x756440)&&count(0x5c4e32)&&count(0x593822));
  assert.equal(index.length,3*row.tris);
  assert.ok(index.every(i=>i<swatch.length));
}
console.log(row.id,row.tris,'triangles',row.bytes,'bytes');
