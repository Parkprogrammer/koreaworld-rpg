import assert from 'node:assert/strict';
import { match, tick, HZ, HALF, REST, END, interval, attack, PASS, SHOT, CHIP, TACKLE,
  KICKOFF, GOAL, THROW, SIX, CORNER, OFFSIDE, PENALTY } from '../public/sites/jamsil-football/match.js';
import { Session, frame, read, command } from '../public/sites/jamsil-football/session.js';

const still = {x:0,z:0,yaw:0,sprint:false,action:0};
const start = () => Object.assign(match(42),{tick:0});
const json = o => JSON.parse(JSON.stringify(o));
const step = (s,n,inputs) => { for (let i=0;i<n;i++) tick(s,inputs); };
const watch = start();
assert.equal(HALF,2700*HZ);
assert.equal(REST,900*HZ);
assert.equal(watch.players.length,22);
step(watch,HALF);
assert.ok(interval(watch));
const atRest = json(watch.players);
step(watch,REST-1);
assert.deepEqual(json(watch.players),atRest);
tick(watch);
assert.equal(watch.owner,20);
assert.equal(watch.restart,KICKOFF);
assert.equal(attack(watch,0),-1);
step(watch,HALF);
const result = json(watch);
assert.equal(result.tick,END);
step(watch,200);
assert.deepEqual(json(watch),result);
assert.ok(watch.players.every(p=>Number.isFinite(p.x+p.z)));
assert.ok(read(json(frame(watch,[]))));
console.log('Jamsil full match, 45 + 15 + 45 minutes',watch.score);

function cross(x,y,z,last=9) {
  const s = start();
  Object.assign(s,{owner:-1,restart:0,last});
  Object.assign(s.ball,{x,y,z,vz:9});
  tick(s);
  return s;
}
assert.deepEqual(cross(0,.11,52.6).score,[1,0]);
assert.equal(cross(0,.11,52.6).restart,GOAL);
assert.equal(cross(0,3,52.6).restart,SIX);
assert.equal(cross(8,.11,52.6,11).restart,CORNER);
assert.equal(cross(-34.12,.11,0).restart,THROW);
assert.equal(cross(3.66,.6,52.37).score[0],0);
const free = start();
tick(free,{9:{...still,action:SHOT}});
assert.equal(free.owner,-1);
assert.ok(free.ball.vz>22);
const lob = start();
tick(lob,{9:{...still,action:CHIP}});
assert.ok(lob.ball.vy>2);
const pass = start();
Object.assign(pass.players[8],{x:0,z:39});
tick(pass,{9:{...still,action:PASS}});
assert.ok(pass.off & 1<<8);
Object.assign(pass.ball,{x:0,z:38.8,y:.11});
tick(pass);
assert.equal(pass.restart,OFFSIDE);
const foul = start();
Object.assign(foul,{restart:0,seed:1972});
Object.assign(foul.players[9],{x:2,z:38,dz:1});
Object.assign(foul.players[16],{x:2,z:37});
tick(foul,{9:still,16:{...still,action:TACKLE}});
assert.equal(foul.restart,PENALTY);

// Exercise the same JSON contracts as a room. Each peer gets only the
// authoritative snapshot and its own inputs can affect only its one slot.
const sessions = new Map();
let time = 10000, host = 'a';
function add(id) {
  const g = new Session();
  g.room = 'test';
  const live = sessions.get(host);
  g.receive({t:'welcome',id,host,world:live && json(frame(live.s,live.owners))});
  sessions.set(id,g); g.step(time);
  return g;
}
function run(n) {
  for (let i=0;i<n;i++) {
    time+=100;
    const players = Array.from(sessions,([id,g])=>({...g.pose(),id}));
    for (const g of sessions.values()) {
      g.receive({t:'state',players,host});
      g.step(time);
    }
    const live = sessions.get(host), world = json(frame(live.s,live.owners));
    for (const g of sessions.values()) if (g!==live) g.receive({t:'world',world});
  }
}
const a = add('a'), b = add('b'), c = add('c');
assert.ok(a.choose(2));
assert.ok(!a.choose(9));
assert.ok(b.choose(9));
assert.ok(c.choose(9));
run(3);
assert.equal(a.slot,2);
assert.equal(b.slot,9);
assert.equal(c.slot,-1);
assert.equal(c.want,-1);
c.button(SHOT);
assert.equal(c.action,0);
b.button(PASS);
run(2);
assert.equal(a.s.owner,-1);
assert.equal(a.s.restart,0);
b.keys.z=1;
const z = b.s.players[9].z;
run(7);
assert.ok(b.s.players[9].z>z+1);
a.s.score = [2,1];
const late = add('late');
assert.deepEqual(late.s.score,[2,1]);
assert.equal(late.s.tick,a.s.tick);
assert.equal(late.s.ball.x,Number(a.s.ball.x.toFixed(3)));
const timeBefore = late.s.tick;
sessions.delete('a'); host = 'b';
run(4);
assert.equal(b.slot,9);
assert.equal(b.owners[2],'');
assert.equal(late.s.tick,timeBefore+10);
assert.ok(b.choose(-1));
run(3);
assert.equal(late.owners[9],'');
assert.ok(c.choose(9));
run(3);
assert.equal(c.slot,9);
assert.deepEqual(c.s.score,b.s.score);
assert.equal(command({id:'guest',y:23,x:0,z:0,speed:0,yaw:0}),undefined);
const bad = frame(a.s,a.owners);
bad.people[8][0]=Infinity;
assert.equal(read(bad),undefined);
console.log('Jamsil ball, restarts, slot arbitration, spectators, relay handoff OK');
