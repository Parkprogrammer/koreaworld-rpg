// Sample the real chunk worker's road triangles along the sightline from
// the default third-person car and bus cameras to their target.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Mesh,MeshBasicMaterial,DoubleSide,BufferGeometry,BufferAttribute,Raycaster,Vector3} from 'three';
import {createTunnels} from '../public/structs/tunnels.js';
import {heightAt} from '../scripts/bake-props.mjs';
import {decodeTerrainOverview, ROOF_PALETTE} from '../src/chunk-format.js';
import {WORKER_TABLES} from '../src/worker-tables.js';
const read=name=>new Uint8Array(fs.readFileSync('public/'+name)).buffer;
globalThis.fetch=async path=>new Response(read(path));
const st={mode:'drive',car:{pos:new Vector3()}}, streamer={holes:new Float32Array(128)};
let ready;
const loaded=new Promise(ok=>{ready=ok;});
streamer.setHeightHook=()=>ready();
const api=createTunnels({assetUrl:p=>p,st,streamer});
// Search travel must cut the new terrain on the first frame even between 0.4 s updates.
{
  const p=st.car.pos, a=streamer.holes, x=1872.3, z=6387.4; // south Jamsu Bridge approach
  const open=(px=x,pz=z)=>{
    for(let i=0;i<a.length;i+=8){
      const dx=px-a[i], dz=pz-a[i+1], ux=a[i+2], uz=a[i+3];
      if(Math.abs(dx*ux+dz*uz)<a[i+4] && Math.abs(dx*uz-dz*ux)<a[i+5])return true;
    }
    return false;
  };
  st.mode='walk';
  api.update(1/60,p.set(x,15.86,z));
  assert.ok(!open());
  await loaded;
  api.update(1/60,p);
  assert.ok(open(),'ground still covers ramp after road data loaded');
  api.update(.5,p.set(0,0,0));
  assert.ok(!open());
  st.tpFrom=[p.x,p.z,1];
  api.update(1/60,p.set(x,15.86,z));
  assert.ok(open(),'ground still covers Jamsu on arrival');
  st.tpFrom=[x,z,2];
  api.update(1/60,p.set(0,0,0));
  assert.ok(!open(),'stale opening after return');
  // Seoul Arts Center plaza must cover both buried tubes, not their open approaches.
  st.tpFrom=[0,0,3];
  api.update(1/60,p.set(3103,58.3,9574));
  for (const [px,pz] of [[3102.98,9573.77],[3097.5,9577.1],[3080.35,9577.25]]) {
    assert.ok(!open(px,pz),'buried tunnel visible at '+px+','+pz);
  }
  for (const [px,pz] of [[3091,9508.1],[3082.3,9510.6],[3096,9530],[3083,9530]]) {
    assert.ok(open(px,pz),'tunnel approach filled at '+px+','+pz);
  }
  st.mode='drive';
}
let res;
globalThis.self={postMessage:r=>{res=r;}};
globalThis.postMessage=self.postMessage;
await import('../src/chunk-worker.js');
const {terrain,grid}=JSON.parse(fs.readFileSync('public/chunks/manifest.json'));
await self.onmessage({data:{type:'init',grid,overview:decodeTerrainOverview(read(terrain.overview)),hanBridges:[],
  roofPalette:ROOF_PALETTE,tables:WORKER_TABLES,structs:read('data/road-structures.bin'),
  sm:new URL('../public/structs/road-structs.js',import.meta.url).href}});
const ray=new Raycaster(), target=new Vector3(),eye=new Vector3(),dir=new Vector3();
const sample=a=>{a[0]=heightAt(a[0],a[1]);a[1]=heightAt(a[2],a[3]);};
for(const [x,z] of [[914.5,2405.7],[2040.1,2605.7],[451.6,10742.4]]) {
  const a=api.portals.find(p=>p.x===x && p.z===z);
  const tx=Math.floor(x/500), tz=Math.floor(z/500);
  self.onmessage({data:{type:'build',key:tx+','+tz,id:1,lod:'near',buffer:read('chunks/c_'+tx+'_'+tz+'.bin'),
    demBuf:read('chunks/height_'+Math.floor(tx/2)+'_'+Math.floor(tz/2)+'.bin')}});
  assert.equal(res.type,'built');
  const geo=new BufferGeometry();
  geo.setAttribute('position',new BufferAttribute(res.road.pos,3));
  geo.setIndex(new BufferAttribute(res.road.idx,1));
  const mesh=new Mesh(geo,new MeshBasicMaterial({side:DoubleSide}));
  const Q=st.car.pos;
  for(const d of [11,16]) {
    st.mode='fly';api.update(.02,Q);st.mode='drive';
    let before=0,after=0;
    const blocked=()=>{
      ray.set(eye,dir.subVectors(target,eye).normalize());
      ray.far=target.distanceTo(eye);
      return ray.intersectObject(mesh,false).length>0;
    };
    // The chase view should already be lowering before the portal.
    Q.set(a.x-a.ux,a.y,a.z-a.uz);
    api.update(.02,Q);
    target.copy(Q);target.y+=1.8;
    eye.set(target.x-d*Math.cos(.22)*a.ux,target.y+d*Math.sin(.22),target.z-d*Math.cos(.22)*a.uz);
    const normal=eye.y;
    api.fitCamera(eye,target,sample);
    assert.ok(eye.y<normal && eye.y>=target.y, 'no advance clearance at '+x);
    for (let i=1;i<=45;i++) {
      Q.set(a.x+i*a.ux,a.y,a.z+i*a.uz);
      api.update(.02,Q);
      assert.equal(api.inside,a.tu);
      Q.y=api.hook(Q.x,Q.z,Infinity);
      target.copy(Q);target.y+=1.8;
      eye.set(target.x-d*Math.cos(.22)*a.ux,target.y+d*Math.sin(.22),target.z-d*Math.cos(.22)*a.uz);
      eye.y=Math.max(eye.y,api.hook(eye.x,eye.z,heightAt(eye.x,eye.z))+.8);
      if(blocked()) before++;
      api.fitCamera(eye,target,sample);
      assert.ok(Number.isFinite(eye.y) && eye.y>=target.y, 'chase camera below target');
      if(blocked()) after++;
    }
    const label='tunnel '+x+','+z+' '+(d===11?'car':'bus');
    console.log(label,before,'→',after,'/ 45 blocked sightlines');
    assert.ok(before>0,label+' baseline has no obstructions');
    assert.equal(after,0,label+' clipped through portal');
    st.mode='fly';api.update(.02,Q);st.mode='drive';
    eye.set(-500,123,-500);
    api.fitCamera(eye,target,sample);
    assert.equal(eye.y,123,label+' retained camera cap outside');
  }
  geo.dispose();mesh.material.dispose();
}
