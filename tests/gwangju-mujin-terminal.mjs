import assert from 'node:assert/strict';
import {checkHighrise} from './helpers/regional-highrise.mjs';
import {make,mid,bayPts,BAY_L,AISLE} from '../public/props/terminal-bays.js';
import {TERMINAL_BAYS} from '../public/props/terminal-bays-data.js';

// Keep the entire mapped departure ring available, even without any
// of the normal road and building exclusions. No coaches baked in.
const station=TERMINAL_BAYS.find(r=>r[0]==='gwangju-terminal');
const [cx,cz]=mid(station[1]);
const deck=make({}).bays({tx:Math.floor(cx/500),tz:Math.floor(cz/500),
  bAt:()=>[],rd:()=>false,H:()=>0,X:[station]});
const coaches=deck.bays[station[0]];
assert.equal(coaches.length,67);
const clear=[];
for(const b of coaches){
  clear.push(...bayPts(b.x,b.z,b.ex,b.ez,b.nx,b.nz));
  for(const t of [.25,.5,.75,1]){
    const d=BAY_L/2+AISLE*t;
    clear.push([b.x+b.nx*d,b.z+b.nz*d]);
  }
}

await checkHighrise({
  id:'gwangju-mujin-terminal',x:-8706,z:266936,dem:36.6,top:19.82,
  neighbours:['gwangju-mujin-store'],
  replaced:[[-8705,266944]],
  inspect(m){
    assert.ok(m.walkSlope);
    assert.equal(m.plat.length,3);
    assert.equal(m.plat[0].pts.length,45);
    assert.equal(m.coll[1].pts.length,39);
  },
  walk(blocked){
    for(const [x,z] of clear){
      assert.ok(!blocked(x+8706,z-266936,.7)&&!blocked(x+8706,z-266936,4.7),'coach or aisle');
    }
    assert.ok(!blocked(1,-5,1)&&blocked(1,-3,1),'court gallery');
    assert.ok(!blocked(-66,-50,1)&&blocked(-66,-43,1),'northern walk');
    assert.ok(!blocked(0,62,1)&&blocked(0,58,1),'departure canopy');
    assert.ok(blocked(1,7,8)&&!blocked(1,0,8),'upper shops');
    assert.ok(blocked(1,-58,0)&&!blocked(1,-58,2),'stage');
    assert.ok(blocked(3,-42.6,.5)&&blocked(-2.84,-42.6,.5),'theatre seats');
    for(let z=-52;z<-21;z+=.25)assert.ok(!blocked(.09,z,.58),'theatre aisle '+z);
    for(let x=-97;x<=97;x++)assert.ok(!blocked(x,-68,.72),'street '+x);
  },
  visit({blocked,raycast,platformAt}){
    const roof=(a,d)=>41-raycast(a,d,41);
    assert.ok(Math.abs(roof(1,7)-19.67)<.02,'north nameplate');
    assert.ok(Math.abs(roof(1,14)-13.86)<.02,'horseshoe');
    assert.ok(Math.abs(roof(0,-58)-5.86)<.02,'stage roof');
    assert.ok(Math.abs(roof(5,24)-19.82)<.02,'central ventilator');
    assert.ok(Math.abs(roof(0,62)-6.48)<.02,'south eave');
    const surface=(a,d)=>10-raycast(a,d,10);
    for(const a of [-2,2]){
      let h=0;
      for(let j=-3;j<=160;j++){
        const z=-19.89+(j+.5)*.33/4;
        const y=platformAt(a,z,h);
        assert.ok(Math.abs(h-y)<.24,'step or landing '+j);
        assert.ok(!blocked(a,z,y+.62),'clear stair '+j);
        assert.ok(Math.abs(surface(a,z)-y)<.03,'step meets feet '+j);
        h=y;
      }
      assert.ok(Math.abs(h-6.48)<.01,'reached the terrace');
    }
    assert.equal(platformAt(1,-5,0),-Infinity,'terrain under the upper terrace');
    assert.ok(Math.abs(platformAt(1,-5,6.48)-6.48)<.01,'terrace over the passage');
  },
});
console.log('[PASS] Gwangju terminal concourse, open theatre aisles, steps and terrace');
