// Offline tests for the optional visual service. Check the exported runtime
// geometry as well as the drive curve, including the seam and both loops.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { trolleyRoute, suspension } from '../../public/app-ext/north-trolley.js';

export async function verifyTrolley(local,scene,collider,data,requests){
  assert.deepEqual(data.relations,[11304313,11375858]);
  assert.equal(data.stops.length,16);
  const r=trolleyRoute(data),spans=suspension(data,r);
  assert.ok(r.length>5900 && r.length<6000);
  assert.equal(spans.length*8,data.spans.length);
  assert.ok(spans.length>=90);
  for(const [a,b,h,hooks] of spans){
    assert.ok(hooks.length===2 || hooks.length===4);
    for(const p of hooks){
      assert.ok(h>=p[1]+.519 && h<p[1]+2);
      assert.ok(Math.abs((p[0]-a[0])*(b[2]-a[2])-(p[2]-a[2])*(b[0]-a[0]))<.0001);
    }
  }
  const epsilon=.0001;
  for(const stop of data.stops){
    const d=stop/10,t=r.timeAt(d);
    for(const wait of [0,1,5,9,13,14])
      assert.ok(Math.abs(r.distance(t-wait)-d)<epsilon,'Missed platform at '+d);
    assert.equal(r.opening(t-6),1);
    assert.equal(r.opening(t),0);
    assert.equal(r.opening(t-14),0);
  }
  const body=new THREE.Object3D(),pt=new THREE.Vector3();
  let rodError=0,lean=0,clearance=Infinity;
  const supports=spans.flatMap(([a,b])=>[a,b]);
  for(let d=0;d<r.length;d+=.5){
    const e=Math.abs(r.distance(r.timeAt(d))-d);
    assert.ok(Math.min(e,r.length-e)<epsilon);
    const p=r.pose(d);
    body.position.set(p.x,p.y,p.z);
    body.rotation.set(p.roll,p.yaw,p.pitch,'YZX');
    body.updateMatrix();
    for(const side of [-1,1]){
      pt.set(-.84,3.45,.36*side).applyMatrix4(body.matrix);
      const [x,y,z]=r.pickup(d,side,pt);
      rodError=Math.max(rodError,Math.abs(Math.hypot(pt.x-x,pt.y-y,pt.z-z)-6.12));
      for(const axle of [-1,1]){
        pt.set(axle*2.7,0,.94*side).applyMatrix4(body.matrix);
        lean=Math.max(lean,Math.abs(pt.y-p.tyres[axle+1+(side===1?1:0)]));
      }
    }
    const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    for(const [x,,z] of supports){
      const a=x-p.x,b=z-p.z;
      if(a*a+b*b>90)continue;
      const u=Math.max(0,Math.abs(c*a-s*b)-5.65);
      const v=Math.max(0,Math.abs(s*a+c*b)-1.32);
      clearance=Math.min(clearance,Math.hypot(u,v)-.13);
    }
  }
  assert.ok(rodError<.001 && lean<.025,'Vehicle motion '+[rodError,lean]);
  assert.ok(clearance>.12,'Trolley pole in vehicle path '+clearance);
  const speed=t=>(r.distance(t+.05)-r.distance(t)+r.length)%r.length*20;
  for(let t=0;t<r.duration;t+=.05){
    const v=speed(t),a=(speed(t+.05)-v)*20;
    assert.ok(v<8.151 && a>=-1.231 && a<.861);
    if(r.opening(t)>0)assert.ok(v<epsilon);
  }
  const [x,z]=r.xy(data.stops[1]/10),stop={x,z};
  const at=(x,z)=>local.prime(x,z,collider);
  const fleet=()=>scene.getObjectByName('KP trolleybus');
  await at(0,0);
  const before=requests.length;
  const pending=at(x,z);
  await at(0,0);
  await pending;
  assert.equal(fleet(),undefined);
  await at(x,z);
  local.vehicles.frame(0,stop);
  const group=fleet();
  assert.ok(group?.visible);
  for(const k of ['trolley','trolley-cars'])assert.ok(requests.slice(before).includes('north/'+k+'.bin'));
  const wires=group.getObjectByName('KP trolley contact wires');
  const doors=group.getObjectByName('KP trolley doors');
  const wheels=group.getObjectByName('KP trolley wheels');
  const bus=group.children.find(m=>m.visible && m.name.startsWith(data.city));
  assert.ok(wires.count>20 && wheels.count>=4 && doors.count>=6);
  for(const m of [doors,wheels,wires])assert.ok(m.instanceMatrix.array.every(Number.isFinite));
  const start=bus.position.clone(),open=doors.instanceMatrix.array.slice(0,16);
  for(let i=1;i<=99;i++)local.vehicles.frame(i*100,stop);
  assert.ok(start.distanceTo(bus.position)<.01);
  assert.notDeepEqual(doors.instanceMatrix.array.slice(0,16),open);
  for(let i=100;i<=161;i++)local.vehicles.frame(i*100,stop);
  assert.ok(start.distanceTo(bus.position)>10);
  const [u,v]=r.xy(data.stops[2]/10);
  await at(u,v);
  assert.equal(group.getObjectByName('KP trolley contact wires'),wires);
  let releases=0;
  for(const o of [bus.material,bus.material.map,wires.geometry,wheels.geometry,doors.geometry])
    o.addEventListener('dispose',()=>releases++);
  await at(0,0);
  assert.equal(fleet(),undefined);
  assert.equal(releases,5);
  console.log('Route',data.line,'stops',data.stops.length,'spans',spans.length,
    'max rod error mm',Math.ceil(rodError*1000),'min support offset m',clearance.toFixed(2));
}
