import assert from 'node:assert/strict';
import * as T from 'three';
import {createYeouido} from '../public/hanriver/yeouido.js';

const scene=new T.Scene(),park=createYeouido(T,scene),ride=park.ride;
const st={mode:'walk',pos:new T.Vector3(-3516.3,12,4628.65),camYaw:2.39,camPitch:.1,yaw:0,walkPhase:0};
const vel=new T.Vector3(),wallet={won:0,addWon(n){if(this.won+n<0)return false;this.won+=n;return true;}};
const use=()=>ride.use(st,()=>wallet,()=>{});
const settle=()=>new Promise(resolve=>setTimeout(resolve,0));
function step(n,f=0,s=0){
  for(let i=0;i<n;i++){
    park.update(.05,st.pos);
    ride.walk(st,.05,f,s,false,vel);
    assert(st.pos.toArray().every(Number.isFinite));
  }
}
assert.equal(ride.action(st.pos),'buy');
use();await settle();
assert.equal(ride.ticket,false);
wallet.won=6000;
use();use();await settle();
assert.equal(wallet.won,3000);
assert.equal(ride.action(st.pos),'transfer');
use();assert.equal(ride.action(st.pos),'pier');
use();step(440,1);
assert.equal(ride.action(st.pos),'board');
use();step(1);
assert.equal(ride.area,'cabin');
assert(!ride.ticket);
step(70,1);
assert.equal(ride.area,'stairs');
step(40,1);
assert.equal(ride.area,'deck');
const boat=scene.getObjectByName('yeouido-cruise-sailing');
const local=()=>boat.worldToLocal(st.pos.clone());
const p=local();
step(3000);
assert(p.distanceTo(local())<.001,'passenger drift');
step(130,-1);
assert.equal(ride.area,'cabin');
step(20,0,1);
assert(Math.abs(local().z)<3.16);
step(3100);
assert.equal(ride.action(st.pos),'exit');
use();assert(!ride.area);
assert.equal(ride.action(st.pos),'missing');
assert.equal(wallet.won,3000);
park.dispose();
assert.equal(scene.children.length,0);
console.log('PASS purchase, boarding, two floors, turn, docking, disembarkation');
