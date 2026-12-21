import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {Raycaster,Scene,Vector3} from 'three';
import {ChunkCollider} from '../src/streamer.js';
import {localLandmarkFiles} from './helpers/landmark-meshes.mjs';
import {validateBytes} from 'gltf-validator';
import {PNG} from 'pngjs';
import {inspectGlb} from '../public/contribute/asset-checks.mjs';
import '../scripts/lib/world-static.mjs';
import {heroLandmarkExclusion,inHeroLandmarkExclusion} from '../src/districts.js';

const read=k=>JSON.parse(readFileSync('public/'+k+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta');
const id='songdo-twin-towers',heroes=world.heroLandmarks.filter(h=>h.id===id);
assert.equal(heroes.length,1);
const [hero]=heroes,meta=catalog.meta.find(m=>m.id===id);
assert.equal(read('i18n/en')[hero.name],'Songdo POSCO E&C Tower');
assert.equal(world.landmarkDemY[id],3);
assert.equal(hero.h,185);
assert.ok(meta.far&&meta.approxDims&&meta.approxFacade);
assert.deepEqual(meta.coll.map(c=>[c.pts.length,c.h]),[[15,26],[4,185],[4,185]]);
const {origin}=read('chunks/manifest');
const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
const x=X(hero.lon),z=Z(hero.lat);
assert.ok(Math.hypot(x+30332,z-19312)<.01);
const exclusion=heroLandmarkExclusion(hero,X,Z);
assert.ok(inHeroLandmarkExclusion(exclusion,x,z));
for(const [i,[lat,lon]] of hero.exclusionPoly.entries()){
  const [u,v]=meta.coll[0].pts[i];
  assert.ok(Math.hypot(X(lon)-x-u,Z(lat)-z-v)<.02);
}
for(const neighbor of ['songdo-tri-bowl','songdo-artwin-south','posco-tower-songdo']){
  const h=world.heroLandmarks.find(e=>e.id===neighbor);
  assert.ok(!inHeroLandmarkExclusion(exclusion,X(h.lon),Z(h.lat)));
}
assert.deepEqual(catalog.skyline.walls[id],[2,10,2,10]);
for(const i of [0,1]){
  const [wall,cap]=catalog.farShapes[id].slice(i*2,i*2+2);
  assert.equal(wall[2]+wall[8],cap[2]);
  assert.equal(cap[2]+cap[8],185);
  const pts=meta.coll[i+1].pts;
  for(const [axis,j] of [[0,1],[1,3]])assert.ok(Math.abs(pts.reduce((v,p)=>v+p[axis]/4,0)-cap[j])<.01);
}
const file=readFileSync('public/'+meta.glb),stats=inspectGlb(file);
assert.ok(stats.tris<6000&&stats.drawCalls===3&&file.length<540000);
assert.ok(Math.abs(stats.max[1]-185)<.05&&stats.min[1]<-6);
const {issues}=await validateBytes(file);
assert.equal(issues.numErrors+issues.numWarnings,0);
const doc=await new NodeIO().readBinary(file),root=doc.getRoot();
const glass=root.listMaterials().find(m=>m.getBaseColorTexture());
assert.equal(glass.getExtras().receiveShadow,true);
const night=glass.getEmissiveTexture();
assert.equal(root.listMaterials().filter(m=>m.getEmissiveTexture()===night).length,2);
const {data,width}=PNG.sync.read(Buffer.from(night.getImage()));
const rgb=(u,v)=>data.subarray((u+v*width)*4,(u+v*width)*4+3);
assert.ok(rgb(128,41)[2]>220&&rgb(384,41)[0]>200);
const count=(side,row)=>Array.from({length:64},(_,k)=>rgb(side*256+k*4+2,505-row*12)[2]).filter(v=>v>50).length;
assert.ok(count(0,23)>40&&count(1,23)<20);
assert.ok(count(1,16)>40&&count(0,16)<20);
// The north overhang extends into a paved recess. A test at the centre
// of the building alone misses the invisible wall below the office floors.
const restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'
  ? Response.json({...catalog,meta:[meta]}) : local(f);
let manager;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  const coll=new ChunkCollider(),ground=world.landmarkDemY[id];
  manager=createLandmarkManager({scene:new Scene(),coll,origin,heightAt:()=>ground,hasTerrainAt:()=>true});
  const [building]=manager.entries;
  const walk=()=>({x:x-32,z:z-37});
  assert.ok(!coll.push(walk(),.35,ground+.5));
  assert.ok(coll.push(walk(),.35,ground+27));
  assert.ok(coll.push({x:x-10,z:z-15},.35,ground+.5));
  await manager.ensureNear(building);
  manager.update(building);
  building.nearGroup.updateMatrixWorld(true);
  const ray=new Raycaster(new Vector3(x-32,ground+1,z-37),new Vector3(0,1,0));
  const [soffit]=ray.intersectObject(building.nearGroup,true);
  assert.ok(soffit&&Math.abs(soffit.point.y-ground-25.94)<.01);
  assert.ok(!coll.push(walk(),.35,ground+.5));
}finally{
  manager?.dispose();
  restore();
}
console.log('[PASS] Songdo office pair, podium, two distant crowns and independent floor lights');
