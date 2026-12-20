// Preserve the fluorescent panels of the close CC0 vest when the crowd
// decimator has left isolated triangles instead of the two shoulder strips.
// Fit the three narrow bands to the actual, sloping bind-pose shirt offline.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Color,Vector3,Triangle} from 'three';
import {parseGlbBuffer,buildGlbBuffer,sha256Hex} from './lib/glb-watermark.mjs';
const dir=new URL('../public/models/citizens/',import.meta.url);
const mf=new URL('manifest.json',dir), file=new URL('kr-worker.glb',dir);
const pack=JSON.parse(fs.readFileSync(mf)), row=pack.archetypes.find(x=>x.id==='kr-worker');
const raw=fs.readFileSync(file);
assert.equal(row.sha256,sha256Hex(raw));
const {json:j,bin:b}=parseGlbBuffer(raw);
const {attributes:a,indices}=j.meshes[0].primitives[0];
const get=(k,T,n)=>{
  const A=j.accessors[k], V=j.bufferViews[A.bufferView];
  assert.ok(!A.byteOffset&&!V.byteStride&&!A.sparse&&V.byteLength===n*A.count*T.BYTES_PER_ELEMENT);
  return new T(b.buffer,b.byteOffset+V.byteOffset,A.count*n);
};
const C=get(a.COLOR_0,Uint16Array,4),P=get(a.POSITION,Float32Array,3),N=get(a.NORMAL,Float32Array,3);
const U=get(a.TEXCOORD_0,Float32Array,2),I=get(indices,Uint16Array,1);
const body=Array.from({length:P.length/3},(_,i)=>new Vector3().fromArray(P,i*3));
const flat=body.map(v=>v.clone().setZ(0));
const colour=body.map((_,i)=>new Color(C[4*i]/65535,C[4*i+1]/65535,C[4*i+2]/65535).getHex());
const rgb=h=>new Color(h).toArray().map(v=>Math.round(v*65535));
const stripe=0xd8e63a, side=0xdf6d1d;
const by=h=>colour.filter(c=>c===h).length;
const tris=[];
for(let i=0;i<I.length;i+=3) {
  const t=Array.from(I.subarray(i,i+3));
  if([0xe06d1d,0x2a3e5a,stripe].includes(colour[t[0]]))tris.push(t);
}
function project(x,y) {
  let front;
  for (const tri of tris) {
    const w=Triangle.getBarycoord(new Vector3(x,y,0),...tri.map(i=>flat[i]),new Vector3())?.toArray();
    if(!w||w.some(t=>t<-.0001))continue;
    const z=w.reduce((a,v,k)=>a+v*body[tri[k]].z,0);
    if(!front||front.z<z)front={z,tri,w};
  }
  assert.ok(front&&front.z>-.08,'must be on the chest');
  const {tri,w,z}=front, n=new Vector3(), bones=new Map();
  const add=(b,v)=>bones.set(b,(bones.get(b)||0)+v);
  for(const [k,i] of tri.entries()){
    n.addScaledVector(new Vector3().fromArray(N,i*3),w[k]);
    const key=Math.round(U[2*i]),f=U[2*i+1];
    add(key>>8,w[k]*f); add(key&255,w[k]*(1-f));
  }
  const [[b0,q],[b1,r]=[b0,0]]=[...bones].sort((a,b)=>b[1]-a[1]);
  return {z,n:n.normalize(),uv:[b0*256+b1,q/(q+r)]};
}
if(!by(side)) {
  assert.deepEqual([by(0x2a3e5a),by(0xe06d1d),by(stripe)],[68,68,19]);
  assert.ok(process.argv.includes('--write'),'Review the original crowd bake, then run with --write');
  // A second orange swatch keeps the shirt the most common torso dye.
  for(const [i,c] of colour.entries())if(c===stripe)C.set(rgb(side),i*4);
  const p=[],n=[],c=[],u=[],ix=[];
  function band(rows,horizontal=false) {
    const start=body.length+p.length/3;
    for(const [j,t] of rows.entries()){
      for(const d of [-1,1]){
        const y=horizontal?1.042-d*.014:t[1];
        const x=horizontal?t[0]:t[0]+d*.014;
        const {z,n:normal,uv}=project(x,y);
        p.push(x,y,z+(horizontal?.011:.0085));
        n.push(...normal.toArray()); c.push(...rgb(stripe),65535);u.push(...uv);
      }
      if(j){
        const k=start+(j-1)*2;
        ix.push(k,k+1,k+2,k+1,k+3,k+2);
      }
    }
  }
  for(const d of [-1,1])band([[1.208,.071],[1.245,.073],[1.313,.075],[1.372,.077]].map(([y,x])=>[-.027+x*d,y]));
  band([-.099,-.071,.008,.041].map(x=>[x]),true);
  const out=[];let size=0;
  function append(k,old,more,w){
    const A=j.accessors[k],V=j.bufferViews[A.bufferView];
    const bytes=Buffer.concat([Buffer.from(old.buffer,old.byteOffset,old.byteLength),Buffer.from(new old.constructor(more).buffer)]);
    A.count+=more.length/w;V.byteOffset=size;V.byteLength=bytes.length;
    out.push(bytes);size+=bytes.length;
  }
  append(a.COLOR_0,C,c,4);append(a.POSITION,P,p,3);append(a.NORMAL,N,n,3);
  append(a.TEXCOORD_0,U,u,2);append(indices,I,ix,1);
  j.buffers[0].byteLength=size;
  const glb=buildGlbBuffer(j,Buffer.concat(out));
  console.log('added',p.length/3,'positions',ix.length/3,'faces',glb.length-raw.length,'bytes');
  row.sha256=sha256Hex(glb);row.bytes=glb.length;row.tris+=ix.length/3;
  fs.writeFileSync(file,glb);fs.writeFileSync(mf,JSON.stringify(pack,null,2)+'\n');
} else {
  assert.deepEqual([by(0x2a3e5a),by(0xe06d1d),by(side),by(stripe)],[68,68,19,24]);
  assert.equal(I.length,3*row.tris);
  assert.ok(I.every(i=>i<body.length));
}
