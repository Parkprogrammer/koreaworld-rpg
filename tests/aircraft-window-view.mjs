import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from '../src/three-ns.js';
import {decode} from '../public/app-ext/craft-pack.js';
import {outerParts} from '../public/airports/window-view.js';

function body(suffix){
  const bytes=readFileSync(new URL('../public/craft/airliner'+suffix+'.bin',import.meta.url));
  return decode(new Uint8Array(gunzipSync(bytes))).body;
}
function check(parts,start,count){
  const geometry=new T.BufferGeometry();
  const names={position:'pos',normal:'norm',color:'col'};
  for(const [key,attr] of Object.entries(names)){
    const values=Float32Array.from(parts.flatMap(m=>Array.from(m[attr])));
    geometry.setAttribute(key,new T.BufferAttribute(values,3));
  }
  let offset=0;
  const ids=parts.flatMap(m=>{
    const indices=Array.from(m.idx,i=>i+offset);
    offset+=m.pos.length/3;
    return indices;
  });
  geometry.setIndex(ids);
  geometry.setDrawRange(start,count);
  const cut=outerParts(T,{geometry});
  // Compare expanded triangles so accidental reuse of a vertex with a
  // different normal, colour or winding is visible even on a window seam.
  const seen=new Map();
  let cursor=0;
  for(let i=start;i<Math.min(start+count,ids.length);i+=3){
    const face=ids.slice(i,i+3);
    if(face.every(v=>Math.abs(geometry.attributes.position.getX(v))<1.99))continue;
    for(const v of face){
      if(!seen.has(v))seen.set(v,seen.size);
      const actual=cut.index.getX(cursor++);
      assert.equal(actual,seen.get(v),'preserve first-use vertex order');
      for(const key of Object.keys(names)){
        const src=geometry.attributes[key],dst=cut.attributes[key];
        for(let k=0;k<3;k++)assert.equal(dst.array[actual*3+k],src.array[v*3+k]);
      }
    }
  }
  assert.equal(cut.index.count,cursor);
  assert.equal(cut.attributes.position.count,seen.size);
  assert.ok(cursor>0);
  return cursor/3;
}

// Include the last bit of a word and the first bit of the next. The
// hidden face between the crossings uses only already retained vertices.
{
  const geometry=new T.BufferGeometry();
  const xyz=new Float64Array([0,0,0, 0,1,0, 0,0,1, 1.99,0,0, -1.99,0,0]);
  for(const key of ['position','normal','color'])geometry.setAttribute(key,new T.BufferAttribute(xyz,3));
  const ids=new Uint16Array(36*3);
  ids.set([3,1,2]);
  ids.set([0,1,3, 4,1,2, 0,1,2, 3,2,0],32*3);
  geometry.setIndex(new T.BufferAttribute(ids,1));
  geometry.setDrawRange(3,34*3);
  assert.deepEqual(outerParts(T,{geometry}).index.array,new Uint16Array([0,1,2,3,1,4]));
  for(const [start,count] of [[3,0],[3,31*3],[ids.length+3,Infinity]]){
    geometry.setDrawRange(start,count);
    const cut=outerParts(T,{geometry});
    assert.equal(cut.index.count,0);
    for(const attr of Object.values(cut.attributes))assert.equal(attr.count,0);
  }
}

// ID 65535 is reserved for primitive restart in a 16-bit draw. A short
// draw can still reference high source IDs without 32-bit output.
{
  const geometry=new T.BufferGeometry();
  const xyz=new Float32Array(65536*3).fill(2);
  for(const key of ['position','normal','color'])geometry.setAttribute(key,new T.BufferAttribute(xyz,3));
  const ids=Uint32Array.from({length:65538},(_,i)=>i%65536);
  geometry.setIndex(new T.BufferAttribute(ids,1));
  for(const [start,count,Type] of [[65535,3,Uint16Array],[0,65535,Uint16Array],[0,65538,Uint32Array]]){
    geometry.setDrawRange(start,count);
    const cut=outerParts(T,{geometry});
    assert.equal(cut.attributes.position.count,Math.min(count,65536));
    assert.deepEqual(cut.index.array,Type.from({length:count},(_,i)=>i%65536));
  }
}
const coarse=body(''), fine=body('-fine');
console.log('[PASS] Window exterior triangles for normal, distant and joined detail',
  check([coarse],0,coarse.near*3),
  check([coarse],coarse.near*3,Infinity),
  check([coarse,fine],coarse.idx.length,Infinity));
