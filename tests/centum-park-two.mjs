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
const {origin}=read('chunks/manifest');
const X=lon=>(lon-origin.lon)*origin.kx,Z=lat=>(origin.lat-lat)*origin.kz;
const sites=[
  ['centum-park-201',189303,264934,77.57,127,3,2],
  ['centum-park-202',189339,264916,78.01,158,5,4],
  ['centum-park-203',189256,264856,82.72,127,3,2],
  ['centum-park-204',189291,264836,83.32,158,5,4],
  ['centum-park-205',189209,264782,87.07,127,3,2],
  ['centum-park-206',189245,264760,88.4,158,5,4],
];
const meta=[];
for(const [id,x,z,dem,h] of sites){
  const heroes=world.heroLandmarks.filter(h=>h.id===id);
  assert.equal(heroes.length,1);
  const [hero]=heroes,m=catalog.meta.find(m=>m.id===id);
  meta.push(m);
  assert.equal(hero.h,h);
  assert.equal(world.landmarkDemY[id],dem);
  assert.ok(read('i18n/en')[hero.name]);
  assert.ok(Math.hypot(X(hero.lon)-x,Z(hero.lat)-z)<.01);
  const exclusion=heroLandmarkExclusion(hero,X,Z);
  for(const [k,a,c] of sites)assert.equal(inHeroLandmarkExclusion(exclusion,a,c),k===id);
  const [coll]=m.coll;
  assert.equal(coll.pts.length,9);
  for(const [j,[lat,lon]] of hero.exclusionPoly.entries()){
    const [a,c]=coll.pts[j];
    assert.ok(Math.hypot(X(lon)-x-a,Z(lat)-z-c)<.02);
    assert.ok(Math.hypot(a,c)<m.r);
  }
  const far=catalog.farShapes[id];
  assert.deepEqual(catalog.skyline.walls[id],[2,10]);
  let y=-7;
  for(const a of far){
    assert.equal(a[2],y);
    y+=a[8];
  }
  assert.equal(y,h);
  assert.equal(coll.h,h-6);
  const file=readFileSync('public/'+m.glb),stats=inspectGlb(file);
  assert.ok(stats.tris<4100&&stats.drawCalls===3&&file.length<400000);
  assert.ok(Math.abs(stats.max[1]-h)<.01&&stats.min[1]<=-7);
  const {issues}=await validateBytes(file);
  assert.equal(issues.numErrors+issues.numWarnings,0);
  const root=(await new NodeIO().readBinary(file)).getRoot();
  const glass=root.listMaterials().find(m=>m.getBaseColorTexture());
  const lights=glass.getEmissiveTexture();
  assert.equal(root.listMaterials().filter(m=>m.getEmissiveTexture()===lights).length,2);
  const {data,width}=PNG.sync.read(Buffer.from(lights.getImage()));
  const pixel=(u,v)=>[...data.slice((v*width+u)*4,(v*width+u)*4+3)];
  assert.deepEqual(pixel(128,61),[253,192,84]);
  assert.deepEqual(pixel(384,61),[115,104,87]);
  let lit=0;
  for(let i=0;i<(h===158?48:38);i++)for(let k=0;k<60;k++)if(pixel(k*4+2,504-i*9)[0]>100)lit++;
  assert.ok(lit>40&&lit<300);
}

const restore=localLandmarkFiles(),local=globalThis.fetch;
globalThis.fetch=async f=>(f.url??f)==='data/landmarks-meta.json'
  ? Response.json({...catalog,meta}) : local(f);
let manager;
try{
  const {createLandmarkManager}=await import('../src/landmarks/index.js');
  const coll=new ChunkCollider();
  manager=createLandmarkManager({scene:new Scene(),coll,origin,heightAt:()=>2.6,hasTerrainAt:()=>true});
  assert.equal(manager.entries.length,6);
  for(const [id,x,z,dem,h,i,j] of sites){
    const e=manager.get(id),pts=e.coll[0].pts;
    const [a,c]=pts[i],[u,v]=pts[j],len=Math.hypot(u-a,v-c);
    const approach=d=>({x:x+(a+u)/2+d*(v-c)/len,z:z+(c+v)/2-d*(u-a)/len});
    const probe=()=>{
      assert.ok(!coll.push(approach(2),.35,e.y+1),id);
      assert.ok(coll.push(approach(-1),.35,e.y+1),id);
      assert.equal(coll.roofAt(x,z,Infinity),-Infinity);
    };
    probe();
    await manager.ensureNear(e);
    manager.update(e);
    e.nearGroup.updateMatrixWorld(true);
    const ray=new Raycaster(new Vector3(x,e.y+h+10,z),new Vector3(0,-1,0));
    const [hit]=ray.intersectObject(e.nearGroup,true);
    assert.ok(hit&&Math.abs(hit.point.y-e.y-h)<.06,id);
    probe();
  }
}finally{
  manager?.dispose();
  restore();
}
console.log('[PASS] Centum Park II silhouettes, entrances, heights, lighting and mesh budgets');
