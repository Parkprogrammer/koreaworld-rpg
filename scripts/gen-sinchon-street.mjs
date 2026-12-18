// East side of Yeonsero. Source for the three horizontal rails, gutter,
// rectangular pavers, strip glazing and shopfronts under fascia boards:
// https://mediahub.seoul.go.kr/archives/2013301 (January 2025, second photo).
// OSM/Overture building edges and road width from c_-8_2. Individual bays,
// colors, fixture positions and sizes are estimated. No tenant identities.
// The original street generator is shared by many streets. Preserve the
// existing local furniture and append to its two quantized draw batches.
import {execFileSync} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import assert from 'node:assert/strict';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {MeshoptDecoder} from 'meshoptimizer';
import {heightAt} from './bake-props.mjs';
import {decodeChunk} from '../src/chunk-format.js';
import {watermarkGlbBuffer} from './lib/glb-watermark.mjs';

const file='public/models/heroes/sinchon-street.glb';
const baseline='d75a3df41872bc48954be18dc6927e9f9ccf479b';
const base=execFileSync('git',['show',baseline+':'+file]);
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder':MeshoptDecoder});
const doc=await io.readBinary(base);
const root=doc.getRoot();
for(const ext of root.listExtensionsUsed()) {
  if(ext.extensionName==='EXT_meshopt_compression') ext.dispose();
}
const chunk=decodeChunk(readFileSync('public/chunks/c_-8_2.bin'));
const [X,Z]=[-3627,1096];
const ground=(x,z)=>heightAt(X+x,Z+z,resolve('public/chunks'))-28.83;
const road=chunk.roads[86];
assert.equal(road.w,12.9);
function curb(z) {
  for(let i=2;i<road.pts.length;i+=2) {
    const [x0,z0,x1,z1]=road.pts.slice(i-2,i+2);
    if(z0>=Z+z && z1<=Z+z) return x0-X+(x1-x0)*(Z+z-z0)/(z1-z0)+road.w/2;
  }
  throw Error('Outside Yeonsero road 86');
}

function batch(mesh){
  const node=root.listNodes().find(n=>n.getMesh()===mesh);
  const primitive=mesh.listPrimitives()[0], pos=primitive.getAttribute('POSITION');
  const translation=node.getTranslation(), scale=node.getScale();
  const xyz=[], normals=[], colors=[], indices=[];
  function quad(points,color) {
    const start=pos.getCount()+xyz.length/3;
    const [a,b,c]=points;
    const [x,y,z]=b.map((v,i)=>v-a[i]), [u,v,w]=c.map((n,i)=>n-a[i]);
    const n=[y*w-z*v,z*u-x*w,x*v-y*u], len=Math.hypot(...n);
    assert.ok(len>0);
    const rgb=[16,8,0].map(shift=>Math.round(255*((((color>>shift)&255)/255+.055)/1.055)**2.4));
    for(const p of points) {
      assert.ok(p[0]>curb(p[2])+.10,'Road intrusion');
      xyz.push(...p.map((val,i)=>Math.round((val-translation[i])*32767/scale[i])));
      normals.push(...n.map(f=>Math.round(127*f/len)));
      colors.push(...rgb,255);
    }
    indices.push(start,start+1,start+2,start,start+2,start+3);
  }
  function finish(){
    assert.ok(pos.getCount()+xyz.length/3<65536);
    for(const [name,values] of [['POSITION',xyz],['NORMAL',normals],['COLOR_0',colors],['',indices]]){
      const a=name?primitive.getAttribute(name):primitive.getIndices(), before=a.getArray();
      const joined=new before.constructor(before.length+values.length);
      joined.set(before);
      joined.set(values,before.length);
      a.setArray(joined);
    }
    console.log(mesh.getName(),xyz.length/3,'new vertices',indices.length/3,'new triangles');
  }
  return {quad,finish};
}
const [stone,light]=root.listMeshes().map(batch);

// Follow each delivered footprint, including its small change of bearing.
// The first metre inside the property stays untouched.
for(const [id,a,b,bays,floors] of [[19,2,1,4,2],[21,0,5,2,2],[25,0,5,3,4],[26,4,3,2,4]]){
  const wall=chunk.buildings[id];
  const x=i=>wall.pts[2*i]-X,z=i=>wall.pts[2*i+1]-Z;
  const span=z(b)-z(a);
  assert.ok(span>7 && wall.h>=3.5*floors);
  const edge=t=>x(a)+(x(b)-x(a))*t/span;
  const y=ground(edge(span/2),z(a)+span/2);
  const point=(t,h,d)=>[edge(t)-d,y+h,z(a)+t];
  function panel(l,r,lo,hi,d,color,material=stone) {
    material.quad([point(l,lo,d),point(r,lo,d),point(r,hi,d),point(l,hi,d)],color);
  }
  const frame=id===19?0x844839:id===25?0x4e5759:0xbdb9ad;
  panel(.03,span-.03,-.38,3.5*floors-.42,.09,frame);
  for(let i=0;i<bays;i++){
    const l=.19+i*span/bays,r=(i+1)*span/bays-.19,m=(l+r)/2;
    panel(l,r,.16,2.73,.14,0x324650);
    panel(l,r,.19,.41,.17,0x707678);
    panel(l,r,2.14,2.23,.19,0xb6b6aa);
    for(const t of [l,m-.47,m+.47,r]){
      panel(t-.042,t+.042,.17,2.73,.2,0x252e32);
    }
    panel(m-.46,m+.46,.18,2.12,.162,0x57717a);
    panel(m+.29,m+.33,.83,1.37,.22,0xe5ceb0);
    panel(l-.08,r+.08,2.72,3.33,.41,[0x7d3538,0xe5e4d6,0x243b3f][(id+i)%3]);
    stone.quad([point(l-.08,2.72,.41),point(l-.08,2.72,.07),
                point(r+.08,2.72,.07),point(r+.08,2.72,.41)],0x383537);
    panel(l,r,2.65,2.715,.32,0xe2c99c,light);
    for(let floor=1;floor<floors;floor++){
      const low=floor*3.5+.43;
      panel(l,r,low,low+1.93,.145,0x384451);
      for(let k=1;k<3;k++){
        const t=l+(r-l)*k/3;
        panel(t-.04,t+.04,low,low+1.93,.182,0x202328);
      }
      panel(l,r,low-.10,low,.2,0x88867c);
      panel(l,r,low+1.36,low+1.42,.17,0x798185);
    }
  }
}

// Pavement and rail stay on the building side of the road edge. Avoid the
// side-street mouths and keep at least 2 m clear between rail and fascia.
for(const [begin,end] of [[-36,-12],[22,34],[43,49]]) {
  const p=(z,offset,h)=>[curb(z)+offset,ground(curb(z)+offset,z)+h,z];
  for(let z=begin;z<end;z++){
    for(let row=0;row<4;row++){
      const a=.24+.47*row,b=a+.455;
      const palette=[0xaaa69b,0xbab6ae,0xb0aca5,0xc0bdb5];
      stone.quad([p(z,a,.235),p(z+.98,a,.235),p(z+.98,b,.235),p(z,b,.235)],palette[(row+z+40)%4]);
    }
    stone.quad([p(z,.125,.24),p(z+1,.125,.24),p(z+1,.22,.24),p(z,.22,.24)],0x4b4a48);
    for(let j=0;j<4;j++){
      const t=z+.25*j;
      stone.quad([p(t,.13,.255),p(t+.04,.13,.255),p(t+.04,.22,.255),p(t,.22,.255)],0x86857e);
    }
  }
  for(let z=begin;z<=end;z+=2){
    const rail=(u,v,h,d,rise)=>{
      const a=p(u,.34-d,h),b=p(v,.34-d,h),c=p(v,.34+d,h),e=p(u,.34+d,h);
      const up=q=>[q[0],q[1]+rise,q[2]];
      const loop=[a,b,c,e];
      for(let i=0;i<4;i++){
        const q=loop[i],r=loop[(i+1)%4];
        stone.quad([q,r,up(r),up(q)],0x384043);
      }
      stone.quad(loop.map(up),0x727a7c);
    };
    rail(z,z+.08,.13,.04,1);
    if(z<end) for(const level of [.35,.69,1.08])rail(z+.08,z+2,level,.027,.052);
  }
}
stone.finish();
light.finish();
root.listMeshes()[0].setExtras({approxFacade:true,approxDims:true});
const raw=Buffer.from(await io.writeBinary(doc));
writeFileSync(file,watermarkGlbBuffer(raw,file.slice(7)).buffer);
