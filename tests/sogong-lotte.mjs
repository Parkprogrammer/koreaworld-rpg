// Compare the actual three mesh batches to the two streamed buildings and
// to walkable landings. A single tall box over the full parcel must fail.
import assert from 'node:assert/strict';
import { readFileSync as read } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Box3, BufferGeometry, Float32BufferAttribute, BufferAttribute, Matrix4, Mesh, Raycaster, Vector3 } from 'three';
import { pointInPoly } from '../src/streamer.js';
import { decodeChunk } from '../src/chunk-decode.js';

const id='sogong-lotte';
const json=p=>JSON.parse(read(p+'.json'));
const asset=json('contributions/assets/'+id), registry=json('public/data/landmarks-meta');
const [m,...duplicates]=registry.meta.filter(m=>m.id===id);
assert.ok(m?.walkableRoof && m.approxDims && m.approxFacade && !duplicates.length);
assert.equal(asset.name,json('public/i18n/en')[m.name]+' ('+m.name+')');
assert.deepEqual(asset.files,[m.glb]);
assert.deepEqual(asset.origin,[m.lon,m.lat]);
const {origin}=json('public/chunks/manifest');
const x=(m.lon-origin.lon)*origin.kx,z=(origin.lat-m.lat)*origin.kz;
assert.ok(Math.abs(x-267)<.01 && Math.abs(z-128)<.01 && !m.ry && !m.yOff);

const buildings=decodeChunk(read('public/chunks/c_0_0.bin')).buildings;
const hotel=buildings.find(b=>b.pts.length===134&&Math.abs(b.pts[0]-364.8)<.02);
const store=buildings.find(b=>b.pts.length===12&&Math.abs(b.pts[0]-357.1)<.02);
assert.equal(hotel.h,19);
assert.equal(store.h,56.5);
const bytes=read('public/'+m.glb);
const doc=await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(bytes);
const root=doc.getRoot();
assert.equal(root.listTextures().length,0);
assert.equal(root.listMaterials().filter(m=>m.getEmissiveFactor()[0]>0).length,1);
const objects=[], skirt=[];
let faces=0;
for(const node of root.listNodes()) for(const primitive of node.getMesh().listPrimitives()){
  const g=new BufferGeometry();
  g.setAttribute('position',new Float32BufferAttribute(primitive.getAttribute('POSITION').getArray(),3));
  g.setIndex(new BufferAttribute(primitive.getIndices().getArray(),1));
  g.applyMatrix4(new Matrix4().fromArray(node.getWorldMatrix()));
  g.translate(x,0,z);
  const mesh=new Mesh(g);
  objects.push(mesh);
  const bounds=new Box3().setFromObject(mesh);
  assert.ok(bounds.min.y>=4.79 && bounds.max.y<=m.h+.01, 'ground-floor shops remain clear');
  const a=g.attributes.position;
  for(let j=0;j<a.count;j++) if(Math.abs(a.getY(j)-4.8)<.01) skirt.push([a.getX(j),a.getZ(j)]);
  faces+=g.index.count/3;
}
for(const b of [hotel,store]) for(let j=0;j<b.pts.length;j+=2)
  assert.ok(skirt.some(([u,v])=>Math.hypot(u-b.pts[j],v-b.pts[j+1])<.69), 'missing skin at '+j/2);
const down=(u,v)=>new Raycaster(new Vector3(u,170,v),new Vector3(0,-1,0)).intersectObjects(objects)[0]?.point.y;
const contains=(b,u,v)=>b.pts?pointInPoly(u-x,v-z,b.pts.flat()):
  b[0]<u-x&&u-x<b[1]&&b[2]<v-z&&v-z<b[3];
const heightAt=(u,v)=>Math.max(...m.coll.filter(b=>contains(b,u,v)).map(b=>b.h??b[4]));
for(const [u,v,h] of [[196,137,132.3],[217,134,138],[309,120,130],[287,119,135],[352,146,56.5]]){
  assert.ok(Math.abs(down(u,v)-h)<.01,'missing landing at '+[u,v]);
  assert.equal(heightAt(u,v),h,'roof collision mismatch at '+[u,v]);
  assert.ok(pointInPoly(u,v,hotel.pts),'landing extends outside the chunk');
}
for(const [u,v] of [[183,99],[248,117],[332,190],[376,130]]){
  assert.equal(heightAt(u,v),-Infinity,'no overhead collider at '+[u,v]);
  assert.equal(down(u,v),undefined,'keep low wing, southern chunk roof and street open');
}
assert.ok(faces<13500 && objects.length===3 && bytes.length<510*1024 && gzipSync(bytes).length<145*1024);
console.log('Sogong-dong',faces,'triangles,',objects.length,'draws,',bytes.length,'bytes, gzip',gzipSync(bytes).length);
