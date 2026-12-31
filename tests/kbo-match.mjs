import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import * as T from '../src/three-ns.js';
import { planPark, matchLayout } from '../src/landmarks/ballpark-plan.js';
import { buildDome } from '../public/places/gocheok-hall.js';
import { teams, positions, hitter, fielder, orderOf, slot } from '../public/grounds/kbo/teams.js';
import { initial, settle, play, autoPitch, autoBat, runner, pitchCode, swingCode } from '../public/grounds/kbo/rules.js';
import { trace, defense, distance, wallCrossing, BAGS } from '../public/grounds/kbo/diamond.js';
import { picture, troupe } from '../public/grounds/kbo/scene.js';
import { Match } from '../public/grounds/kbo/session.js';
import { encode, decode } from '../public/grounds/kbo/wire.js';

const parks = new Map(), dir = new URL('../src/landmarks/parks/',import.meta.url);
for(const name of readdirSync(dir).filter(s=>s.endsWith('.js'))){
  const {default:site}=await import(new URL(name,dir));
  const layout=matchLayout(site,planPark(site));
  parks.set(site.id,{...layout,id:site.id,turn:0,seats:[]});
}
const doc=globalThis.document;
globalThis.document={createElement:()=>({getContext:()=>null})};
const dome=buildDome(T,{low:true},()=>null,{});
const park=dome.diamond();
globalThis.document=doc;
parks.set(park.id,park);
assert.equal(parks.size,9);
assert.equal(teams.length,10);
assert.equal(new Set(teams.map(t=>t.code)).size,10);
const jamsil=parks.get('jamsil-baseball');
for(const site of parks.values()){
  assert.ok(site.seat.every(Number.isFinite)&&site.seat[0]<0,site.id);
  assert.ok(site.walls.length>5);
  for(const [a,b,h] of site.walls){
    const q=a.map((x,i)=>x+b[i]),end=[q[0],q[1],2*h];
    const point=wallCrossing([0,0,0],end,site.walls);
    assert.equal(point.height,h);
    assert.ok(Math.abs(point.point[2]-h)<1e-5);
  }
  assert.equal(trace(site,[55,0,24]).kind,'homer',site.id);
  assert.equal(trace(site,[20,22,4]).kind,'foul');
}
const out=trace(jamsil,[20,0,-4]);
assert.equal(out.kind,'ground');
assert.ok(out.arrival<3.95);
assert.equal(trace(jamsil,[20,0,4]).kind,'fly');
assert.equal(trace(jamsil,[20,0,8]).kind,'single');
const wall=trace(jamsil,[28,8,18]);
assert.equal(wall.wall,true);
assert.equal(wall.kind,'double');
for(const field of [out,wall]){
  assert.ok(distance(field.ball(field.pickup),defense(field.glove,{field},field.pickup))<.001);
  assert.ok(distance(field.ball(field.arrival),defense(field.receiver,{field},field.arrival))<.001);
}

const start=initial(1,0);
let s=start;
for(let i=0;i<4;i++)s=settle(s,'foul').s;
assert.equal(s.strikes,2);
s=settle(s,'miss').s;
assert.equal(s.outs,1);
assert.equal(s.next[0],1);
assert.equal(s.strikes,0);
for(let i=0;i<16;i++)s=settle(s,'ball').s;
assert.deepEqual(s.score,[1,0]);
assert.deepEqual(s.on,[6,5,4]);
assert.equal(hitter(s),7);
const slam=settle(s,'homer');
assert.equal(slam.runs,4);
assert.deepEqual(slam.s.on,[0,0,0]);
assert.deepEqual(s.score,[1,0]);
assert.deepEqual(settle(s,'triple').s.on,[0,0,7]);
assert.deepEqual(settle(s,'double').s.on,[0,7,6]);
assert.deepEqual(settle({...s,on:[0,0,4]},'walk').s.on,[7,0,4]);
assert.deepEqual(runner({...slam,running:4},0,8),BAGS[2]);
assert.equal(runner({...slam,running:4},0,16),null);
const ninth={...s,outs:2,half:16,score:[1,2]};
assert.ok(settle(ninth,'ground').s.over);
const bottom=settle({...ninth,score:[1,1]},'fly').s;
assert.equal(bottom.half,17);
assert.equal(bottom.outs,0);
assert.deepEqual(bottom.on,[0,0,0]);
assert.ok(!bottom.over);
assert.equal(settle({...bottom,on:[13,12,20]},'double').runs,1);
assert.equal(settle({...bottom,on:[13,12,20]},'homer').runs,4);
assert.ok(settle({...bottom,on:[0,0,12]},'single').s.over);
assert.equal(settle({...bottom,outs:2},'strikeout').s.half,18);
assert.ok(settle({...bottom,half:21,outs:2},'fly').s.over);
const fast=pitchCode(0,2,2);
assert.equal(play(start,jamsil,fast,1,3).kind,'strike');
assert.equal(play(start,jamsil,pitchCode(2,4,4),1,3).kind,'ball');
assert.equal(play(start,jamsil,pitchCode(1,1,1),swingCode(8,0),3).kind,'miss');

let total=0;
const calls=new Set();
for(const [home,team] of teams.entries()){
  const site=parks.get(team.park),away=(home+1)%10;
  assert.deepEqual([...team.order].sort(),positions.slice(1).map((_,i)=>i+1));
  assert.equal(team.names.length,10);
  assert.equal(team.english.length,10);
  const match=new Match(site,0,33);
  assert.ok(match.start(away,home,0));
  assert.ok(!match.start(home,home,0));
  const job=troupe(T,[away,home],site,true);
  let part;
  do part=job.next();while(!part.done);
  const cast=part.value;
  for(const role of [0,11,2,12]){
    match.choose(role);
    match.tick(1500);
    const view=picture(match,role);
    assert.ok([...view.eye,...view.look].every(Number.isFinite));
    if(!role)assert.deepEqual(view.eye,site.seat);
    if(role===11)assert.equal(view.eye[0],18.44);
    if(role===2)assert.equal(view.eye[1],-.87);
    cast.draw(match,view,.016,0);
  }
  cast.dispose();
  let state=initial(away,home),pitches=0;
  const halves=new Set();
  while(!state.over){
    assert.ok(++pitches<750);
    const seed=Math.imul(173*home+pitches,0x9e3779b1);
    const code=autoPitch(seed), bat=autoBat(state,code,seed);
    const t=1798800000000+total*5150;
    const snapshot=encode(state,t,slot(1,9),true,code,bat);
    assert.equal(snapshot.length,16);
    assert.deepEqual(decode(snapshot,t+1400,site.id).state,state);
    assert.equal(new Set(Array.from({length:9},(_,j)=>fielder(state,j))).size,9);
    assert.equal(orderOf(hitter(state)),state.next[state.half%2]+1);
    halves.add(state.half);
    const p=play(state,site,code,bat,seed);
    calls.add(p.kind);
    assert.ok(p.duration>p.call&&p.ball(p.duration).every(Number.isFinite));
    state=p.s;total++;
  }
  assert.ok(halves.size>=17&&halves.size<=22);
  if(halves.size===17)assert.ok(state.score[1]>state.score[0]);
  console.log('[PASS]',team.code,site.id,pitches,'pitches',halves.size,'halves',state.score);
}
for(const k of ['strike','miss','strikeout','ball','walk','foul','single','double','ground','fly','homer'])assert.ok(calls.has(k),k);
console.log('[PASS] 10 clubs, 9 parks,',total,'pitches and',calls.size,'calls');
dome.dispose();
