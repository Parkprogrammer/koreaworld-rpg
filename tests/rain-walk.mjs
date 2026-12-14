import assert from 'node:assert/strict';
import { rainWalk, recentRain, rainGreetingBit, walkGreeting, OTHER_STREET, SHARED_STREET, FRIEND_STREET, canJoinWalk, isWalkOffer } from '../public/npc/walking.js';

function street(hz = 60, pavement = () => true, remembers, dry) {
  const pair = rainWalk(pavement, remembers, dry), dt = 1 / hz;
  const a = {x:0, y:4, z:0, yaw:Math.PI/2, npc:{age:35,uuid:'rain-a'}, _walk:{}};
  const p = {x:0, y:4, z:.9};
  let time = 0;
  function walk(seconds, speed = 1.4, walker = a) {
    const events = [];
    for (let i = 0; i < Math.round(seconds * hz); i++) {
      const v = pair.pace(walker, 1.65, speed);
      walker._walk.x = walker.x;
      walker._walk.z = walker.z;
      walker.x += v * dt;
      p.x += speed * dt;
      const event = pair.step(walker, p, speed * dt, 0, time += dt, dt);
      pair.place(p);
      if (event) events.push(event);
    }
    return events;
  }
  return {a,p,pair,walk};
}

for (const hz of [15,30,60,120]) {
  const {a,p,pair,walk} = street(hz);
  assert.deepEqual(walk(2.7), ['invite']);
  assert.equal(pair.cover, 1);
  assert.ok(a.sharedCanopy.y > a.y+2 && a.sharedCanopy.weight===1);
  assert.ok(Math.abs(a.sharedCanopy.x-(a.x+p.x)/2)<1e-8);
  assert.ok(Math.abs(a.sharedCanopy.z-(a.z+p.z)/2)<1e-8);
  assert.equal(pair.pace(a,1.65,1.4), 1.4);
  assert.deepEqual(walk(.4), ['together']);
  assert.deepEqual(walk(5), []);
  assert.ok(Math.abs(p.x-a.x)<.2);
  p.z = 1.8;
  walk(.1);
  assert.equal(pair.cover, 0);
  assert.equal(a.sharedCanopy,null);
  assert.equal(pair.pace(a,1.65,1.4), 1.65);
}

for (const flag of [{xg:1}, {_crossWalk:true}, {kdT:2}, {sit:1}, {y:7}, {ab:1}, {hl:1},
  {talkT:1}, {grT:1}, {bkT:0}, {_escort:true}, {npc:{uuid:'child',age:12}}]) {
  const {a,pair,walk} = street();
  Object.assign(a,flag);
  assert.deepEqual(walk(4), []);
  assert.equal(pair.cover,0);
}
for (const speed of [-1.4,0,5,100]) assert.deepEqual(street().walk(4,speed), []);
assert.deepEqual(street(30,()=>false).walk(4), []);
{
  const {p,walk,pair} = street();
  p.z = 0; p.x = -1;
  assert.ok(!walk(4).includes('together'));
  assert.equal(pair.cover,0);
}
// A partial walk is local to one pair. Changing body, rain ending, a new
// person or even a newly streamed instance of the same citizen starts over.
for (const change of ['reset','other','reload','pause']) {
  const {a,pair,p,walk} = street();
  walk(2);
  if (change==='reset') pair.reset();
  if (change==='pause') walk(.4,0);
  const b = change==='other' ? {...a,npc:{uuid:'rain-b',age:29}} : change==='reload' ? {...a} : a;
  p.x = b.x;
  assert.ok(!walk(1.5,1.4,b).includes('together'));
}
{
  const {a,pair,walk} = street();
  walk(1);
  Object.assign(a,{gm:3, rainHeard:3, rainUntil:3, courtesyUntil:3, gw:90, gl:'rain'});
  const other = {gm:5, rainUntil:2, gl:'newer greeting'};
  pair.changeBody([a,other]);
  assert.equal(a.sharedCanopy,null);
  assert.equal(a.gl,'');
  assert.equal(a.gw,0);
  assert.equal(a.rainHeard,0);
  assert.equal(other.gl,'newer greeting');
  assert.deepEqual(walk(2.2),['invite']);
}

// Same walking speeds on both visits. Only a previous companion waits for us.
for (const hz of [15,30,60,120]) {
  let known = false, lookups = 0;
  const remembers = id => { lookups++; return known && id === 'rain-a'; };
  const first = street(hz,undefined,remembers);
  first.p.x = -.9;
  assert.deepEqual(first.walk(5),['invite']);
  const side = street(hz,undefined,remembers);
  known = side.walk(4).includes('together');
  const again = street(hz,undefined,remembers);
  again.p.x = -.9;
  lookups = 0;
  assert.deepEqual(again.walk(4),['invite','together']);
  assert.equal(lookups,1);
  const passer = {};
  assert.equal(again.pair.partner(passer,[passer,again.a]),again.a);
  assert.equal(again.pair.partner(passer,[passer]),passer);
}
{
  const {walk,pair} = street(30,x => x < 2);
  assert.deepEqual(walk(4),['invite']);
  assert.equal(pair.cover,0);
}

// At a reunion the player can choose to wait. The pause earns no distance.
for (const hz of [15,30,60,120]) {
  for (const pause of [false,true]) {
    const {a,p,pair,walk} = street(hz,undefined,() => true);
    p.x = .9;
    a.gm = a.rainUntil = 3;
    assert.deepEqual(walk(.4,1.65),['wait']);
    if (!pause) {
      assert.deepEqual(walk(4,1.65),[]);
      assert.equal(pair.cover,0);
      continue;
    }
    assert.deepEqual(walk(.4,0),[]);
    assert.equal(pair.cover,0);
    assert.deepEqual(walk(2,1.65),[]);
    assert.deepEqual(walk(.6,1.65),['together']);
    assert.equal(pair.waited,true);
    pair.reset();
    assert.equal(pair.waited,false);
  }
}
// A place is a short stretch of pavement. The same memory on another
// street still gives a greeting but never invites an invisible umbrella.
{
  const now = 100000000;
  const record = ['rain',now-1000,.85,35.1565,129.059,['p','umbrella']];
  const memory = recentRain(JSON.parse(JSON.stringify([record,['chat',now,.8,null,null,['p']]])),now);
  const x = lon => (lon-129)*90000, z = lat => (36-lat)*111000;
  const greet = (d,rain=false,clear=true,m=memory) =>
    rainGreetingBit(m,rain,clear,{x:x(record[4])+d,z:z(record[3])},x,z);
  assert.equal(greet(30),4);
  assert.equal(greet(31),2);
  assert.equal(greet(1,true,false),1);
  assert.equal(greet(1,false,false),2);
  assert.equal(greet(1,false,true,[0,0,0,null,null]),2);
  assert.equal(recentRain([record],record[1]+864e5),undefined);
  assert.equal(recentRain([record],record[1]-1),undefined);
  assert.equal(recentRain([],now),undefined);
}
for (const hz of [15,30,60,120]) {
  const {a,p,pair,walk} = street(hz,undefined,()=>true,true);
  assert.deepEqual(walk(.5,1.65),[]); // no visible offer
  a.strollUntil = 6;
  p.z = 1.8;
  assert.deepEqual(walk(1,1.65),[]); // ignore it
  p.z = .9;
  assert.deepEqual(walk(2),[]);
  assert.equal(pair.pace(a,1.65,1.4),1.4);
  assert.deepEqual(walk(3),['stroll']);
  assert.ok(!a.sharedCanopy);
  assert.equal(a.strollUntil,0);
  pair.reset();
  assert.deepEqual(walk(4),[]);
  a.strollUntil = 30;
  pair.changeBody([a]);
  assert.equal(a.strollUntil,0);
}
// Only the completed dry walk unlocks a second street. A reminder seen
// once stays spent after a reload, even if the player just walks past.
{
  const t = 1e9, x = lon => lon * 90000, z = lat => -lat * 111000;
  const rain = ['umbrella',t-60000,.85,35,129,['p','umbrella']];
  const walk = ['walk',t,.8,35,129,['p','stroll']];
  const record = {m:[rain]};
  const bit = (d,when=t+1,r=false,c=true) => walkGreeting(
    JSON.parse(JSON.stringify(record)),when,r,c,{x:x(129)+d,z:z(35)},x,z);
  assert.equal(bit(200),2);
  record.m.push(walk);
  assert.equal(bit(149),0);
  assert.equal(bit(150),OTHER_STREET);
  assert.equal(bit(200,t+1,true,false),1);
  assert.equal(bit(200,t+1,false,false),2);
  assert.equal(bit(200,t+864e5),OTHER_STREET);
  assert.equal(bit(200,t+7*864e5),0);
  assert.equal(bit(200,t-10),2);
  record.strollSeen=t+1;
  assert.equal(bit(200,t+2),0);
  // Reading the invitation alone leaves no next-day greeting. Finishing
  // the walk leaves one, on the second street only, even after a reload.
  const nextDay = t + 864e5;
  assert.equal(bit(270,nextDay),0);
  const shared = ['together',t+5,.8,35,129.003,['p','sharedStreet']];
  record.m.push(shared);
  assert.equal(bit(270,t+36e5),0);
  assert.equal(bit(270,t+36e5+5),SHARED_STREET);
  assert.equal(bit(241,nextDay),SHARED_STREET);
  assert.equal(bit(301,nextDay),0);
  assert.equal(bit(0,nextDay),0);
  assert.equal(bit(270,nextDay,true,false),0);
  assert.equal(bit(270,nextDay,false,false),0);
  assert.equal(bit(270,t+7*864e5+5),0);
  record.m = [shared];
  assert.ok(isWalkOffer(bit(270,nextDay)));
  record.sharedSeen = nextDay;
  assert.equal(bit(270,nextDay+1),0);
  record.m.push([...rain.slice(0,1),t+2,...rain.slice(2)]);
  assert.equal(bit(10,t+3),4);
}
{
  const {a,p} = street();
  assert.ok(canJoinWalk(a,p,1,()=>true));
  assert.ok(!canJoinWalk(a,p,1,()=>false));
  for (const key of ['_crossWalk','sit','st','wt','cmp','hl','talkT','grT','wv','kdT'])
    assert.ok(!canJoinWalk({...a,[key]:1},p,1,()=>true));
}
for (const bit of [OTHER_STREET,SHARED_STREET,FRIEND_STREET]) for (const hz of [15,30,60,120]) {
  const {a,p,pair,walk} = street(hz,undefined,()=>true,true);
  p.x = .9;
  a.rainBit = bit;
  const passer = {x:p.x, z:p.z+.77}, people = [passer,a];
  const dt = 1/hz;
  let now = -1;
  for (let i = 0; i < Math.floor(.3*hz); i++)
    assert.equal(pair.readOffer(a,now+=dt,dt),false);
  assert.equal(pair.partner(passer,people,now),null);
  assert.ok(!a.rainHeard);
  now += .1;
  let reads = 0;
  for (let i = 0; i < Math.ceil(.6*hz); i++) {
    if (pair.readOffer(a,now+=dt,dt)) reads++;
    if (i < .35*hz) assert.ok(!a.rainHeard);
  }
  assert.equal(reads,1);
  assert.equal(pair.partner(passer,people,now),a);
  assert.deepEqual(walk(4,1.65),['stroll']);
  assert.ok(Math.abs(p.x-a.x)<.72 && !a.sharedCanopy);
  assert.deepEqual(walk(3,1.65),[]);
  pair.reset();
  assert.deepEqual(walk(4,1.65),[]);
}
for (const reason of ['despawn','switch','timeout']) {
  const {a,pair} = street(30,undefined,()=>true,true);
  a.rainBit = 4;
  for (let i=1;i<=16;i++) pair.readOffer(a,i/30,1/30);
  assert.equal(pair.partner(null,[a],1),a);
  if (reason === 'switch') pair.changeBody([a]);
  assert.equal(pair.partner(null,reason === 'despawn' ? [] : [a],reason === 'timeout' ? 7 : 1),null);
}
console.log('[PASS] Shared umbrella and dry return walk, 15/30/60/120 Hz');
