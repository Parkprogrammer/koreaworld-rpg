// Reproduce a camera turn with all twelve detailed sedan slots occupied behind the camera.
// The next frame must show the foreground car once, with its own color and signal.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager, turnOf, viaductEdges } from '../src/traffic/index.js';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const read = name => fs.readFileSync(new URL('../public/' + name, import.meta.url));
const json = name => JSON.parse(read(name));
const fetch0 = globalThis.fetch;
globalThis.fetch = async url => {
  try { return new Response(read(String(url).replace(/^\.?\//, ''))); }
  catch { return new Response('', { status: 404 }); }
};
setTrafficMeta(json('data/traffic-meta.json'));
await loadTrafficPack('models/traffic-pack.fmb');
const manifest = json('chunks/manifest.json');
const x = -2213, z = 9467;
const coll = { hasRoad: () => false, roadAt: () => 0, sidewalkAt: () => -Infinity, kindAt: () => 1, push: () => null };
const camera = new THREE.PerspectiveCamera(60, 16 / 9, .5, 4000);
camera.position.set(x, 2, z);
globalThis.__game = { env: { tod: 'noon' }, hour: 12, camera };
const st = { pos: new THREE.Vector3(x, 0, z), mode: 'walk', yaw: 0, vy: 0, onGround: true };
const scene = new THREE.Scene();
const stream = { ways:[], committedCount:0, roadWaysAround(){ return this.ways; } };
const traffic = createTrafficManager({ scene, manifest, streamer:stream, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: WORLD_STATIC.busLines });
try {
  await traffic.readySignals;
  traffic.onTeleport(st.pos);
  await new Promise(setImmediate);
  for (let i = 0; i < 40; i++) traffic.update(1 / 30, st.pos);
  // The chase camera is behind the player. A passing sedan is inside the
  // image even when the old player-centred cone classifies it as unseen.
  // Reproduce a live vehicle crossing the player's shoulder, not a static mesh.
  const moving = traffic.agents.find(b => b.active && !b.off && !b.isBus && !b.police && b.motion[1] > 3 && b.motion[2] <= 0 && b.edge.L - b.motion[0] > 8);
  const v = moving.motion, origin = [v[4], v[6]], birth = moving.spawnN;
  st.pos.set(v[4] - 3, v[5], v[6]);
  st.camYaw = 0;
  camera.position.set(st.pos.x, v[5] + 2, v[6] + 7);
  camera.lookAt(st.pos);
  camera.updateMatrixWorld();
  scene.onBeforeRender(null, scene, camera);
  moving.blockRecycle = 1;
  traffic.update(1/30, st.pos);
  assert.equal(moving.spawnN, birth);
  assert.equal(moving.blockRecycle, 0, 'released queue clears stale retirement request');
  assert.ok(Math.hypot(v[4] - origin[0], v[6] - origin[1]) < 2, 'no sideways teleport');
  st.pos.set(x, 0, z);
  const a = traffic.agents.find(a => a.kind === 'sedan' && a.active && !a.off);
  const m = a.motion, start = a.spawnN;

  camera.position.set(x, 2, z + 7);
  const point = sign => {
    camera.lookAt(x, 1, z + 7 - sign * 10);
    camera.updateMatrixWorld();
    scene.onBeforeRender(null, scene, camera);
  };
  point(1);
  for (const [dx, dz, reason] of [[4,-1,1],[0,-330,1],[0,-555,0],[0,-45,2]]) {
    m[4] = x + dx; m[5] = 0; m[6] = z + dz; m[2] = 1;
    a.respawn = reason === 1 ? 1 : 0; a.blockRecycle = reason === 2 ? 2 : 0;
    const ndc = new THREE.Vector3(m[4],1,m[6]).project(camera);
    assert.ok(Math.abs(ndc.x) < 1 && Math.abs(ndc.y) < 1 && Math.abs(ndc.z) < 1);
    traffic.update(1/30, st.pos);
    assert.ok(a.active && a.spawnN === start, 'visible vehicle recycled at ' + [dx,dz]);
  }
  point(-1);
  traffic.update(1/30, st.pos);
  assert.ok(!a.active || a.spawnN !== start, 'retire after camera turns away');
  // View from the southeast corner at Samseong. Two long carriageways
  // reach the 60 to 420 m spawn ring, but both midpoints are outside it.
  globalThis.__game.env.tod = 'sunset';
  globalThis.__game.hour = 18;
  const misses = [];
  const regular = a => !a.isBus && !a.hw && !a.fz && !a.ic && !a.pursuit && !a.police && !a.emg;
  const arrive = (px,pz) => {
    st.pos.set(px,0,pz);
    traffic.onTeleport(st.pos);
    const rows = [];
    for (const a of traffic.agents) if (a.active && regular(a)) {
      const { motion:m, edge:e } = a;
      const d = Math.hypot(m[4]-px,m[6]-pz);
      if (!(d >= 60 && d <= 420)) misses.push([e.id,d]);
      rows.push([e.id,m[4],m[6],a.lane]);
    }
    assert.ok(rows.length > 0);
    return rows;
  };
  const sam = () => arrive(7583.729312,6461.020034);
  const first = sam();
  const through = traffic.agents.filter(a => a.active && regular(a) && a.edge.L > 300 &&
    Math.hypot(a.edge.mx - 7375, a.edge.mz - 6064) < 45 &&
    Math.hypot(a.edge.mx - st.pos.x, a.edge.mz - st.pos.z) > 420);
  assert.ok(through.some(a=>a.motion[8]<-.8) && through.some(a=>a.motion[8]>.8),
    'both directions of Yeongdong-daero can start in range');
  arrive(4377,7606);
  for (const name of ['왕십리','서울대입구','광화문','고속터미널','여의도','잠실']) {
    const p = manifest.places.find(v=>v.kind==='station' && v.name===name);
    assert.ok(p, name);
    arrive(p.x,p.z);
  }
  assert.deepEqual(sam(),first,'a visit elsewhere must not advance the local spawn seed');
  assert.deepEqual(misses,[], 'spawn outside ring after applying lane and stop-line offsets');
  // Retire only off-screen cars and verify their replacements stay off
  // screen too, including the part of the image beyond the player cone.
  st.camYaw = 54.38*Math.PI/180;
  camera.position.set(st.pos.x,99.46,st.pos.z);
  camera.lookAt(st.pos.x-Math.sin(st.camYaw),99.46-.107,st.pos.z-Math.cos(st.camYaw));
  camera.updateMatrixWorld();
  scene.onBeforeRender(null,scene,camera);
  const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  const ball = new THREE.Sphere();
  const visible = a => {
    const m = a.motion;
    ball.center.set(m[4],m[5]+1,m[6]); ball.radius = a.len*.5+2;
    return frustum.intersectsSphere(ball);
  };
  let count = 0;
  for (let i=0;i<12;i++) {
    const batch = traffic.agents.filter(a=>a.active && regular(a) && !visible(a)).slice(-3);
    const old = batch.map(a=>a.spawnN);
    for (const a of batch) a.respawn=2;
    traffic.update(1/30,st.pos);
    batch.forEach((a,j)=>{
      if (a.active && old[j]!==a.spawnN) {
        count++;
        assert.ok(!visible(a), 'vehicle recycled into the current shot on edge '+a.edge.id);
      }
    });
  }
  assert.ok(count>0,'did not exercise any off-screen replacement');
  console.log('[PASS] Samseong spawn radius, return and camera-safe recycling');
  // Two real chunks east of Samseong include ramps and the expressway.
  // Their closest decks are ~350 m away. They must not take half the
  // ordinary fleet from the surface streets at the centre of the shot.
  const readChunk = await createRealChunkReader();
  const east = [12,13].flatMap(tz => readChunk(15,tz).roads.filter(e => e.ys && e.c<=4 && e.w>=4.5));
  assert.ok(east.length>0, 'missing Samseong deck roads');
  const signs = cars => cars.map(a=>[a.kind,a.slot,!!a.edge.ys,a.motion[4],a.motion[6],a.lane]);
  const liveCars = () => traffic.agents.filter(a=>a.active && regular(a));
  stream.ways = east; stream.committedCount++;
  sam();
  const cars = liveCars(), elevated = cars.filter(a=>a.edge.ys), snapshot = signs(cars);
  // Radius-weighted lane metres give ~12%. Allow a factor of two for finite slots.
  assert.ok(elevated.length>0 && elevated.length<cars.length*.25, 'disproportionate traffic on the distant decks');
  for(const s of [-1,1]) {
    assert.ok(elevated.some(a=>a.motion[8]*s>.6),'both directions on the expressway');
    assert.ok(cars.some(a=>!a.edge.ys && a.edge.L>300 && a.motion[8]*s>.8 &&
      Math.hypot(a.edge.mx-7375,a.edge.mz-6064)<45),'both directions on Yeongdong-daero');
  }
  // First arrival can stream the decks in after the first frame. No
  // visible car may be relocated to fill them and none may pop in.
  stream.ways = []; stream.committedCount++;
  sam();
  traffic.update(1/30,st.pos);
  scene.onBeforeRender(null,scene,camera);
  const seen = new Map(liveCars().map(a=>[a,[a.spawnN,visible(a)]]));
  // The first tile has decks but none within 420 m. Do not consume
  // the chance to seed the closer links arriving in the next tile.
  stream.ways = readChunk(15,11).roads.filter(e=>e.ys);
  assert.ok(stream.ways.length>0,'missing distant deck tile');
  stream.committedCount++;
  traffic.update(1/30,st.pos);
  assert.ok(!liveCars().some(a=>a.edge.ys),'out-of-range decks are not eligible');
  stream.ways = east.map(e=>({...e})); stream.committedCount++;
  traffic.update(1/30,st.pos);
  for(const [a,[n,on]] of seen) if(on) assert.ok(a.active && a.spawnN===n,'visible street car displaced by late tiles');
  for(const a of liveCars()) if(visible(a)) assert.equal(a.spawnN,seen.get(a)?.[0],'car inserted into the shot');
  assert.ok(liveCars().some(a=>a.edge.ys),'decks are reachable after late streaming');
  sam();
  assert.deepEqual(signs(liveCars()),snapshot,'new chunk objects must not reseed cars on the same route');
  assert.deepEqual(misses,[], 'deck or lane offset outside the spawn ring');
  stream.ways = []; stream.committedCount++;
  console.log('[PASS] Samseong deck traffic on cold start, staged loading and return');
  // Streamed one-way decks can be as wide as city carriageways, but
  // they carry heights and no junction node. Exercise both bend checks
  // with controlled bends at the actual lane widths used by the planner.
  st.pos.set(5050,0,1740);
  traffic.onTeleport(st.pos);
  for (const car of traffic.agents) { car.active=false; car.spT=Infinity; }
  for (const [w, dz] of [[12.5,60],[16,-60]]) {
    const deck = (id,p,q) => viaductEdges({pts:[p,q],ys:[9,9],c:1,w,o:1},id)[0];
    const from = deck(-1,[4950,1740],[5050,1740]);
    const to = deck(-2,[5050,1740],[5060,1740+dz]);
    const turn = turnOf(from,to);
    assert.equal(turn,dz>0 ? 2 : 1);
    Object.assign(a,{active:true,edge:from,nf:from,nx:to,turn,lane:1,lo:0,
      respawn:0,blockRecycle:0,n2:null,n2e:null,cv:null,hl:null,sr:false});
    a.motion.set([65,8,0,3,5015,9,1740,1,0,Math.PI/2]);
    for(let t=0;t<6;t++) traffic.update(1/30,st.pos);
    assert.ok(a.active && a.edge===from && a.motion[0]>66 && Number.isFinite(a.motion[5]));
  }
  // Join a real street from a synthetic elevated ramp. The winning road
  // must be checked for height, but roads beyond the join radius never can win.
  const street = traffic.graph.edges.find(e => !e.cf && !e.bridge && !e.ys && e.L > 35 && e.L < 150 &&
    Math.hypot(e.pts[0]-5050,e.pts[1]-1740) < 150);
  const [ex,ez] = street.pts, dx = street.dx0, dz = street.dz0;
  const ramp = viaductEdges({pts:[[ex-80*dx,ez-80*dz],[ex,ez]],ys:[9,1],c:1,w:9,o:1},-7)[0];
  const probes = [];
  stream.deckHeightAt = (x,z,ref) => {
    if (ref===1) probes.push(Math.hypot(x-ex,z-ez));
    return -Infinity;
  };
  Object.assign(a,{active:true,edge:ramp,nf:null,nx:null,turn:0,lane:0,lo:0,respawn:0,
    blockRecycle:0,n2:null,n2e:null,cv:null,hl:null,sr:false});
  a.motion.set([48,8,0,3,ex-32*dx,4,ez-32*dz,dx,dz,Math.atan2(dx,dz)]);
  traffic.update(1/30,st.pos);
  assert.ok(a.nx && a.nx.pts[0]===ex && a.nx.pts[1]===ez,'handoff to the street');
  assert.ok(probes.includes(0) && probes.every(d=>d<15),'height probes limited to eligible links');
  console.log('[PASS] one-way deck bends without a street junction');
  console.log('[PASS] passing sedan, distant traffic and blocked vehicle retained until out of view');
} finally {
  traffic.dispose();
  globalThis.fetch = fetch0;
  delete globalThis.__game;
}
