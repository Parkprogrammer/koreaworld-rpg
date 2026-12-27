// A single painted box at the foot of a stair used to stop the player.
// Exercise the actual movement controller relative to the station datum.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Group, Matrix4, Ray, Scene, Vector3 } from 'three';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { createWalking } from '../src/walking.js';

const id = 'busan-station-ktx';
const catalog = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
catalog.meta = catalog.meta.filter(e => e.id === id);
const [site] = catalog.meta;
const base = JSON.parse(readFileSync('public/data/world-static.json')).landmarkDemY[id];
const heightAt = () => base;
globalThis.fetch = async () => Response.json(catalog);
globalThis.document = {createElement:()=>({getContext:()=>({
  fillRect(){}, createLinearGradient:()=>({addColorStop(){}})
})})};
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
const lm = createLandmarkManager({scene:new Scene(),heightAt,coll});
const e = lm.get(id), c = Math.cos(site.ry), s = Math.sin(site.ry);
const point = (x,z) => new Vector3(e.x+c*x+s*z, e.y, e.z-s*x+c*z);
const localX = p => (p.x-e.x)*c-(p.z-e.z)*s;
const floor = (x,z,y,step) => Math.max(heightAt(x,z),lm.platformAt(x,z,y,step));
const noop = () => {};
let walks = 0, peak = 0;
for (const [z,heel,top] of [[-20,-89.6,-80.35],[48,-89.3,-81.1]]) {
  for (const offset of [-2.8,0,2.8]) for (const running of [false,true]) {
    const pos=point(heel-2,z+offset), person=new Group();
    for (const joint of ['la','ra','ll','rl']) person.userData[joint]=new Group();
    const yaw=site.ry-Math.PI/2;
    const st={pos,vy:0,yaw,walkPhase:0,onGround:true,mode:'walk',camYaw:yaw};
    const keys=new Set(['KeyW']);
    if(running) keys.add('ShiftLeft');
    const {updateWalk}=createWalking([coll,st,{},{},keys,new Vector3()],
      [heightAt,floor,noop,()=>person,noop,noop,noop], {t:[],lsK:[]});
    for(const back of [false,true]) {
      st.camYaw=yaw+(back?Math.PI:0);
      for(let i=0;i<310;i++) {
        const y=pos.y;
        updateWalk(1/30);
        peak=Math.max(peak,Math.abs(pos.y-y));
        assert.ok(st.onGround && Math.abs(pos.y-y)<.20,'stair jump '+[z,offset,localX(pos),y,pos.y]);
        if(back ? localX(pos)<heel-1 : localX(pos)>top+.12) break;
      }
      const x=localX(pos);
      if (back) assert.ok(x<heel-1 && Math.abs(pos.y-e.y)<.02,'blocked return '+x);
      else assert.ok(x>top && x<top+1.5 && Math.abs(pos.y-e.y-7.12)<.02,'landing '+[z,x,pos.y-e.y]);
      walks++;
    }
  }
}
console.log('Busan stair traversals',walks,'peak step',peak);

// Test the shipped triangles, including the simplified list the mobile
// renderer displays from a distance. Measurements are in local metres.

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({'meshopt.decoder': MeshoptDecoder});
async function surfaces(file, distance) {
  const doc = await io.read(file), root = doc.getRoot();
  const node = root.listNodes().find(n => n.getMesh());
  const p = node.getMesh().listPrimitives()[0], pos = p.getAttribute('POSITION');
  const matrix = new Matrix4().fromArray(node.getWorldMatrix());
  const xyz = Array.from({length:pos.getCount()}, (_,i) =>
    new Vector3().fromArray(pos.getElement(i,[])).applyMatrix4(matrix));
  const lists = [p.getIndices()];
  if (distance) {
    assert.equal(node.getExtras().detailRange,distance,file);
    const far = root.listAccessors().find(a=>a.getName()==='far');
    assert.ok(far && far.getCount() > 0 && far.getCount() < lists[0].getCount(),file+' far list');
    lists.push(far);
  }
  return lists.map(list => {
    const tri=list.getArray(), hit=new Vector3();
    return (x,y,z,dx,dy,dz) => {
      const ray=new Ray(new Vector3(x,y,z),new Vector3(dx,dy,dz));
      let first=Infinity;
      for(let i=0;i<tri.length;i+=3){
        if(ray.intersectTriangle(xyz[tri[i]],xyz[tri[i+1]],xyz[tri[i+2]],false,hit))
          first=Math.min(first,hit.distanceTo(ray.origin));
      }
      return first;
    };
  });
}
const [tread] = await surfaces('public/models/heroes/busan-station-ktx.glb');
for (const [z,heel,top] of [[-20,-89.6,-80.35],[48,-89.3,-81.1]]) {
  const run = (top-heel-.45)/32;
  for(let i=0;i<32;i++) {
    const x=heel+(i+.5)*run+(i<16?0:.45);
    const q=point(x,z), deckY=lm.platformAt(q.x,q.z)-e.y;
    const stairY=9-tread(x,9,z,0,-1,0);
    assert.ok(Math.abs(deckY-stairY)<.025,'Busan riser '+[z,i,deckY,stairY]);
  }
}
// The centre of the curved overhang used to come down to 1.30 m.
// Keep the pedestrian strip clear of the granite name wall as well.
const library = JSON.parse(readFileSync('scripts/regional-landmarks/bespoke/lib-national-sejong.json')).meta;
for(const cast of await surfaces('public/models/heroes/lib-national-sejong.glb',357)) {
  for(const [start,end] of [[-6,6],[-27,-22]]) for(let x=start;x<=end;x+=.5) {
    for(let z=22.5;z<=30;z+=1) {
      const y=.4+cast(x,.4,z,0,1,0);
      assert.ok(y>2.3 && y<22,'Library overhang '+[x,z,y]);
    }
  }
}
const collides = (x,z) => library.coll.some(([l,r,a,b]) => x>=l && x<=r && z>=a && z<=b);
assert.ok(collides(-11,33.5) && !collides(-24,33.5) && !collides(-11,28),'Library marker and entry');

const school = JSON.parse(readFileSync('scripts/regional-landmarks/bespoke/gwangju-chosun-university-hall.json')).meta;
for(const cast of await surfaces('public/models/heroes/gwangju-chosun-university-hall.glb',493)) {
  for (const i of [1,9,17]) {
    const {pts,h}=school.coll[i], [x,z]=pts[3], [u,v]=pts[2];
    const len=Math.hypot(u-x,v-z), nx=(z-v)/len,nz=(u-x)/len;
    const y=h-(i===9?21:24.5)+1;
    const walk=cast((x+u)/2+nx*7,y,(z+v)/2+nz*7,-nx,0,-nz);
    assert.ok(walk>6.6 && walk<7.25,'Chosun entrance '+[i,walk]);
  }
}
lm.dispose();
