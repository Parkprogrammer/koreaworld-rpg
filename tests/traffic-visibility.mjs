// Reproduce a camera turn with all twelve detailed sedan slots occupied behind the camera.
// The next frame must show the foreground car once, with its own color and signal.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager, turnOf, viaductEdges } from '../src/traffic/index.js';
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
const traffic = createTrafficManager({ scene, manifest, heightAt: () => 0, coverAt: () => 0, coll, st, busLines: WORLD_STATIC.busLines });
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
  console.log('[PASS] one-way deck bends without a street junction');
  console.log('[PASS] passing sedan, distant traffic and blocked vehicle retained until out of view');
} finally {
  traffic.dispose();
  globalThis.fetch = fetch0;
  delete globalThis.__game;
}
