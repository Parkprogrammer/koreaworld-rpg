import assert from 'node:assert/strict';
import {rescue} from '../public/winter/snow-rescue.js';
import {stopsNear} from '../public/traffic-ext/dispatch.js';
import {pedal} from '../public/traffic-ext/driving.js';

function scene(){
  const a={active:true,kind:'sedan',spawnN:1,edge:{c:4},motion:[0,0,0,0,20,0,0,0,1,0,-.10]};
  const driver={};
  const run={state:'drive',release(){this.state='end';}};
  let call;
  const g={traffic:{dispatch:{call(q){call=q;return run;}}}};
  const c={g,time:16,p:{x:0,y:0,z:0},cover:1,fall:0,at:()=>({snow:1,ice:true}),fx:{add(){}}};
  const e=rescue(c);
  // Test the same pedal and limit order as the traffic loop.
  function tick(demand=4,n=1,dt=.05){
    const m=a.motion;
    for(let i=0;i<n;i++){
      const target=c.stranded(a)?0:demand;
      const limit=c.climb(a,target,dt);
      m[1]=Math.min(limit,pedal(driver,m[1],target,dt,2.5));
      m[6]+=dt*m[1]; c.time+=dt; e.update();
    }
  }
  return {a,c,e,tick,run,get request(){return call;},arrive(){run.state='there';call.onStop(run);}};
}

// Waiting for traffic, even through a long red light, isn't wheelspin.
{
  const {a,c,tick}=scene();
  tick(0,1200);assert.equal(c.rescueStats().sent,0);
  tick(4,26);tick(0);tick(4,26);assert.ok(!c.stranded(a));
  a.motion[10]=0;tick(4,20);assert.ok(a.motion[1]>1);
}
for(const surface of [{snow:0},{snow:.3},{snow:1,clean:true},{snow:1,roof:true}]){
  const {a,c,tick}=scene();c.at=()=>surface;tick(4,100);
  assert.ok(a.motion[1]>3);assert.equal(c.rescueStats().sent,0);
}
for(const props of [{way:[]},{yard:{}},{pursuit:true},{fr:1},{towed:true},{em:{}},{condition:0},{kind:'blueBus'},{edge:{tun:true}}]){
  const {a,c,tick}=scene();Object.assign(a,props);tick(4,100);assert.equal(c.rescueStats().sent,0);
}
{
  const {a,c,tick}=scene();a.motion[1]=3;tick(6,10);
  assert.ok(a.motion[1]>2 && a.motion[1]<3);
  a.motion[10]=.12;tick(6,60);assert.ok(a.motion[1]>5);
  assert.equal(c.rescueStats().sent,0);
}
{
  const {a,c,tick}=scene();c.g.traffic.dispatch.call=()=>null;
  tick(4,100);assert.ok(a.motion[1]>1);assert.ok(!c.stranded(a));
}
// The road was cleared before the wheels could spin long enough.
{
  const {a,c,tick}=scene();
  tick(4,35); c.at=()=>({snow:0,clean:true}); tick(4,80);
  assert.equal(c.rescueStats().sent,0); assert.ok(a.motion[1]>3);
}
// A cancelled dispatch or a recycled slot must never leave a held car,
// start work on a replacement or count a success.
for(const cancel of [({a})=>{a.spawnN++;},({run})=>{run.state='end';},({c})=>{c.p.x=220;},({c})=>{c.time+=101;}]){
  const s=scene();s.tick(4,50);assert.ok(s.c.stranded(s.a));
  cancel(s);s.e.update();s.arrive();s.tick(4,75);
  assert.ok(!s.c.stranded(s.a));assert.ok(s.a.motion[1]>1);
  assert.equal(s.c.rescueStats().serviced,0);
}
// Use dispatch's actual kerb sampler. Both directions in an alley can
// share the same centre line. Only a following truck can depart safely.
for(const width of [3.2,9]){
  const s=scene(),road={L:80,w:width,c:4},opposite={...road,reverse:true};
  s.a.edge=road; s.tick(4,50);
  const sample=(edge,p,out)=>{
    const t=edge.reverse?-1:1,z=(p[0]-40)*t;
    out[0]=20+(width/2-1.4);out[1]=z;out[2]=0;out[3]=t;
  };
  const stops=stopsNear(s.request,[opposite,road],sample,s.request);
  const behind=stops.find(([edge])=>edge===road);
  assert.ok(behind && behind[1]<=33);
  assert.equal(stops.some(([edge])=>edge===opposite),width===9);
  assert.ok(!s.request.ok(road,0,20,10,0,1),'no stop in front of the stranded car');
  assert.ok(!s.request.ok(road,0,20,-40,0,1),'no remote service');
}
for(const dt of [.02,.05,.1]){
  const {a,c,e,tick,arrive,run}=scene();
  a.motion[1]=2;tick(4,Math.round(6/dt),dt);assert.ok(c.stranded(a));
  const z=a.motion[6];assert.ok(z>0);tick(4,25);assert.equal(a.motion[6],z);
  arrive();tick(4,Math.ceil(7/dt)+1,dt);
  assert.equal(run.state,'end');assert.ok(!c.stranded(a));
  assert.deepEqual(c.rescueStats(),{sent:1,serviced:1,droveOff:0,lost:0,waiting:0,tracking:true});
  const road={snow:1};e.sample(road,20,0,z);assert.equal(road.snow,0);
  const adjacent={snow:1};e.sample(adjacent,23,0,z);assert.equal(adjacent.snow,1);
  tick(4,20);assert.equal(c.rescueStats().droveOff,0);
  tick(4,80);assert.ok(a.motion[6]-z>=8);assert.equal(c.rescueStats().droveOff,1);
  assert.equal(c.rescueStats().tracking,false);
  c.time+=120;e.update();const expired={snow:1};e.sample(expired,20,0,z);assert.equal(expired.snow,1);
}
{
  const {a,c,tick,arrive}=scene();tick(4,50);arrive();tick(0,150);
  a.spawnN++;a.motion[4]=60;a.motion[1]=7;tick();
  assert.equal(c.rescueStats().lost,1);assert.equal(c.rescueStats().droveOff,0);
}
{
  const {c,tick,arrive}=scene();tick(4,50);arrive();tick(0,1400);
  assert.equal(c.rescueStats().waiting,1);assert.equal(c.rescueStats().droveOff,0);
}
console.log('PASS winter-snow-rescue');
