import assert from 'node:assert/strict';
import fs from 'node:fs';
import {checkCivic} from './helpers/civic-landmark.mjs';

const data=k=>JSON.parse(fs.readFileSync('public/'+k+'.json','utf8'));
const site='geoje-arts-center';
const entry=.34,garden=13.94,quay=24.82;
const base=(tx,u,v)=>105*(51+v/10)+(tx===153?102:2)+u/10;
const pads=data('data/korea-atlas').cfg.pads;
function points(tx,u,v){
  const k=base(tx,u,v);
  const matches=pads.filter(([a,d,p])=>a===tx&&d===299&&k===p);
  assert.equal(matches.length,1);
  const [,,,cells]=matches[0];
  const map=new Map(cells.map(([n,y])=>[n+k,y]));
  assert.equal(map.size,cells.length);
  assert.ok(!map.has(k));
  for(const [j,y] of map)assert.ok(j>=0&&j<105**2&&Number.isInteger(y));
  return map;
}
const west=points(153,0,80),east=points(154,0,80);
assert.ok(west.size>70&&east.size>65);
for(let v=-80;v<=70;v+=10)for(let u=-20;u<=20;u+=10)
  assert.equal(west.get(base(153,u,v)),east.get(base(154,u,v)),'split hillside at '+[u,v]);
const street=points(154,90,20),terrace=points(154,80,20);
assert.equal(street.get(base(154,80,20)),-2);
for(const k of terrace.keys())assert.ok(!street.has(k));

// At its western corner the garden starts 5.32 m into a ten metre
// terrain cell. Check the slope under the slab, including the offset
// of the terrace datum from the harbour entrance.
const datum=street.get(base(154,80,20));
for(let v=-30;v<=20;v+=10){
  const height=u=>(datum+terrace.get(base(154,u,v)))/10;
  const corner=height(40)*.468+height(50)*.532;
  assert.ok(Math.max(corner,height(50))<garden-.82,'hillside cuts the garden at '+v);
}

function stair(x,v,y,count,run,rest){
  const line=[[x,v,y]];
  for(let i=0;i<count;i++){
    v+=run;
    y+=2.72;
    line.push([x,v,y]);
    if(i<count-1)line.push([x,v+=rest,y]);
  }
  return line;
}
await checkCivic({
  id:site,x:154000,z:299490,ry:0,h:46.12,dem:8.3,
  excludeYards:true,entry:[90,20],fallback:3.5,hidden:[15,15,15],
  clearance:4.3,pathClearance:4.3,meshClearance:4.3,
  check({wall,walk,roof,floor,sight}){
    for(const offset of [-1.81,0,1.81]){
      const x=86.17+offset,k=45.11+offset;
      walk([[94.91,17.05+offset,-.64078],[89.59,17.05+offset,entry],[74.71,17.05+offset,entry]]);
      walk([[x,17.05,entry],...stair(x,29.26,entry,5,6.96,1.45),
        [x,72.83,garden],[70,72.83,garden],[60,61.3,garden],[k,61.3,garden],
        ...stair(k,56.82,garden,4,-7.04,-5.02/3),
        [k,20.59,quay],[35.51,20.59,quay],[35.51,9.14+offset,quay],[30.52,9.14+offset,quay]]);
      walk([[36.64,9.14,quay],[36.64,-1.12,quay],[27.9,-16.66+offset,quay],[17.12,-16.66+offset,quay]]);
    }
    for(const [x,z,y] of [[73.95,17.05,entry],[29.72,9.14,quay],[16.38,-16.66,quay]]){
      wall(x-.03,z,y+1.46,true);
      // A fresh arrival has no previous floor. The roof garden must
      // not capture someone spawning outside the annex.
      floor?.(x+.76,z,y,Infinity);
      sight?.(x+2.1,z+.42,y+1.193,x+.067,z+.42);
      for(const edge of [-1.386,-1.134,1.134,1.386])
        sight?.(x+2.1,z+edge,y+1.193,x+.195,z+edge);
      roof?.(x+1.3,z,y,.04,y+2);
      roof?.(x+1.3,z,y+2.862,.06,y+3.31);
    }
    // The approach descends into the ground, with no exposed lip.
    // The east forecourt stands half a metre above the quay. Its
    // returns and the shoulders under the long stair need stone faces.
    for(const x of [82.04,89.59]){
      const out=x<86?-1:1;
      sight?.(x+out,25.634,.041,x,25.634);
    }
    sight?.(82.54,30.372,.066,82.54,29.26);
    sight?.(91.12,9.39,-.091,91.12,10.66);
    roof?.(94.78,17.1,-.617,.021);
    roof?.(86.17,36.94,3.06,.045);
    roof?.(60.2,61.4,garden,.06);
    roof?.(45.11,49.18,16.66,.045);
  }
});
