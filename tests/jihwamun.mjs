import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {validateBytes} from 'gltf-validator';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import {NodeIO} from '@gltf-transform/core';
import {ALL_EXTENSIONS} from '@gltf-transform/extensions';
import {Matrix4,Ray,Vector3} from 'three';
import {Group,Scene} from 'three';
import {ChunkCollider} from '../src/streamer.js';
import {createWalking} from '../src/walking.js';
import {setLandmarkDemY} from '../src/districts.js';
import '../scripts/lib/world-static.mjs';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';

const id='gwangju-jihwamun';
const read=key=>JSON.parse(readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),hero=world.heroLandmarks.find(e=>e.id===id);
const meta=read('data/landmarks-meta').meta.find(e=>e.id===id);
const file=readFileSync('public/'+meta.glb);
const {issues}=await validateBytes(file);
assert.equal(issues.numErrors+issues.numWarnings,0,JSON.stringify(issues.messages.slice(0,2)));
const stats=inspectGlb(file);
assert.equal(stats.drawCalls,3);
assert.ok(stats.tris<26000&&file.length<1536*1024);
assert.ok(Math.abs(stats.max[1]-hero.h)<.06);
const doc=await new NodeIO().registerExtensions(ALL_EXTENSIONS).readBinary(file);
assert.equal(doc.getRoot().listTextures().length,4);
assert.equal(doc.getRoot().listMaterials().filter(m=>m.getEmissiveTexture()).length,3);
assert.ok(meta.emissiveNight>0);
const tris=[];
for(const node of doc.getRoot().listNodes()){
  const matrix=new Matrix4().fromArray(node.getWorldMatrix());
  for(const p of node.getMesh()?.listPrimitives()||[]){
    const idx=p.getIndices(),pos=p.getAttribute('POSITION');
    const vertex=i=>new Vector3().fromArray(pos.getElement(idx.getScalar(i),[])).applyMatrix4(matrix);
    for(let i=0;i<idx.getCount();i+=3)tris.push([vertex(i),vertex(i+1),vertex(i+2)]);
  }
}
function cast(from,to){
  const ray=new Ray(from,to.clone().sub(from).normalize()),hit=new Vector3();
  let distance=Infinity;
  for(const [a,b,c] of tris)if(ray.intersectTriangle(a,b,c,false,hit))distance=Math.min(distance,from.distanceTo(hit));
  return distance;
}
// Measure stone clearances at the outer arch, then trace the open passage.
const V=(...p)=>new Vector3(...p);
for(const side of [-1,1]){
  assert.ok(Math.abs(cast(V(0,3,4.37),V(side,3,4.37))-1.675)<.01);
  assert.ok(cast(V(side*1.27,3,5),V(side*1.27,3,-5))>10);
}
// The middle of the 17 stone arc is a chord, about 7 mm below the apex.
assert.ok(Math.abs(cast(V(0,1.95,4.36),V(0,9,4.36))-4.74)<.014);
const a=meta.ry,c=Math.cos(a),s=Math.sin(a);
const dem=world.landmarkDemY[id];
// Centreline DEM readings at 2 m intervals. The north approach drops to the road.
const samples=[-4.62,-3.91,-3.19,-2.43,-1.62,-.81,0,.82,1.67,2.52];
const ground=(u,v)=>{
  const t=Math.max(0,Math.min(samples.length-1.001,6+((u-x)*s+(v-z)*c)/2)),i=Math.floor(t);
  return dem+samples[i]+(samples[i+1]-samples[i])*(t-i);
};
setLandmarkDemY(world.landmarkDemY);
const restore=localLandmarkFiles();
globalThis.fetch=async()=>Response.json({...read('data/landmarks-meta'),meta:[meta]});
const {createLandmarkManager}=await import('../src/landmarks/index.js');
const coll=new ChunkCollider(),lm=createLandmarkManager({scene:new Scene(),coll,heightAt:ground,origin:read('chunks/manifest').origin});
restore();
const {x,y,z}=lm.get(id),noop=()=>{};
const floor=(u,v,h,step)=>Math.max(ground(u,v),lm.platformAt(u,v,h,step,true));
for(let i=0;i<=32;i++){
  const v=i===0?3.5:2.8-(i-.5)*.42;
  for(const u of [-1.2,0,1.2]){
    const h=lm.platformAt(x+u*c+v*s,z+v*c-u*s,Infinity,.6,true)-y;
    assert.ok(Math.abs(h-(1.94-.19*i))<.001);
    assert.ok(Math.abs(cast(V(u,h+.2,v),V(u,h-1,v))-.2)<.005);
  }
}
for(const sign of [-1,1])for(const run of [false,true]){
  const v0=sign>0?-11.2:5.2,person=new Group();
  const pos=V(x+v0*s,0,z+v0*c);
  pos.y=ground(pos.x,pos.z);
  for(const part of ['la','ra','ll','rl'])person.userData[part]=new Group();
  const yaw=a+(sign>0?Math.PI:0);
  const st={pos,vy:0,yaw,camYaw:yaw,walkPhase:0,onGround:true,mode:'walk'};
  const keys=new Set(['KeyW']);if(run)keys.add('ShiftLeft');
  const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
    [ground,floor,noop,()=>person,noop,noop,noop],{t:[],lsK:[]});
  const progress=()=>sign*((pos.x-x)*s+(pos.z-z)*c-v0);
  for(let j=0;j<800&&progress()<16.3;j++){
    updateWalk(1/60);
    assert.ok(Math.abs((pos.x-x)*c-(pos.z-z)*s)<.2,pos.toArray());
    assert.ok(pos.y-y<3,pos.toArray());
  }
  assert.ok(progress()>=16.3,pos.toArray());
}
console.log('PASS Jihwamun arch, 32 treads, day and night materials, walking and running both ways');
