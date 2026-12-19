// Use the live road mesh and swim transition at both ends of each bridge.
// Test both directions at walking and running speeds.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createWalking } from '../../src/walking.js';
import { createSwim } from '../../public/swim/swim.js';
import { streetSampler } from './street-sampler.mjs';

export async function checkCrossings(w,manifest,land,site,world,boxes){
  const mansu=site.key==='mansuBridge';
  const axis=mansu?[[-76,0],[0,0],[76,0]]:[[59.264,42.343],[135.316,8.484],[186.381,-11.834],[205.482,-18.876],
    [341.329,-69.163],[348.16,-71.82]];
  const path=axis.map(([u,v])=>world(site,u,v));
  const samples=[];
  for(let i=1;i<path.length;i++){
    const [x,z]=path[i-1],[a,b]=path[i];
    for(let j=0;j<=16;j++)samples.push([x+(a-x)*j/16,z+(b-z)*j/16]);
  }
  const {collider,heightAt,surfaceAt,coverAt}=await streetSampler(w,manifest,samples,land);
  collider.addExtra(boxes);
  if(mansu)for(const side of [-1,1])for(let x=-65;x<=65;x++){
    const [a,b]=world(site,x,14.23*side),[u,v]=world(site,x,12.35*side);
    const y=surfaceAt(u,v);
    assert.ok(collider.push({x:a,z:b},.35,y+.5),'Missing railing '+[x,side]);
    const [cx,cz]=world(site,x,0);
    const delta=y-surfaceAt(cx,cz);
    // Only at the west joint can the worker extend the raised kerb
    // onto the first two metres of the deck. It must be one step up.
    if(x<=-64 && side<0){
      assert.ok(Math.abs(y-collider.sidewalkAt(u,v))<.005 && delta>=0 && delta<.235,
        'Disconnected west kerb '+[x,side,y,delta]);
    }else assert.ok(Math.abs(delta)<.04,'Split deck '+[x,side,y,delta]);
  }
  const offsets=mansu?[-13.08,-12.35,-11.62,11.62,12.35,13.08]:[-1.35,0,1.35];
  let frames=0;
  for(const offset of offsets)for(const sprint of [false,true])for(const reverse of [false,true]){
    const course=path.map(([x,z],i)=>{
      const [u,v]=path[Math.max(0,i-1)],[a,b]=path[Math.min(i+1,path.length-1)];
      const length=Math.hypot(a-u,b-v);
      return [x-offset*(b-v)/length,z+offset*(a-u)/length];
    });
    if(reverse)course.reverse();
    const [x,z]=course[0],pos=new THREE.Vector3(x,surfaceAt(x,z),z);
    const st={pos,yaw:0,mode:'walk',vy:0,walkPhase:0,onGround:true};
    const keys=new Set(sprint?['KeyW','ShiftLeft']:['KeyW']),velVec=new THREE.Vector3();
    const limbs=Object.fromEntries(['la','ll','ra','rl'].map(k=>[k,new THREE.Object3D()]));
    const person=new THREE.Object3D();
    person.userData=limbs;
    const swim=createSwim({G:{st,manifest,velVec,heightAt,surfaceAt,coverAt,streamer:{collider}},THREE,toast(){}});
    const {updateWalk}=createWalking([collider,st,{},{},keys,velVec],
      [heightAt,surfaceAt,()=>{},()=>person],{t:[],lsK:[]});
    const speed=sprint?5:1.4;
    for(const [tx,tz] of course.slice(1)){
      st.camYaw=Math.atan2(tx-pos.x,tz-pos.z)-Math.PI;
      let distance=Math.hypot(tx-pos.x,tz-pos.z);
      let budget=Math.ceil(30*distance/speed)+30;
      while(distance>.001){
        updateWalk(Math.min(1/30,distance/speed));
        frames++;
        assert.ok(!swim.on && st.onGround && Number.isFinite(pos.y),'Broken landing '+[offset,sprint,reverse,pos.x,pos.y,pos.z,tx,tz]);
        distance=Math.hypot(tx-pos.x,tz-pos.z);
        assert.ok(--budget>=0,'Blocked at bridge '+[offset,pos.x,pos.y,pos.z,tx,tz]);
      }
    }
    swim.dispose();
    assert.ok(Math.abs(pos.y-surfaceAt(pos.x,pos.z))<.03);
  }
  console.log(site.key,'bridge crossings',frames,'frames');
}
