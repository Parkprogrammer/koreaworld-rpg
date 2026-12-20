// Reproduce a camera turn with twelve sedans behind the camera.
// The next frame must show the foreground car once, with its own color and signal, near and far.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { paintLight } from '../public/traffic-ext/headlamps.js';
import { setTrafficMeta } from '../src/props/streetlights.js';
import { loadTrafficPack } from '../src/fleet/models.js';
import { createTrafficManager } from '../src/traffic/index.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';

const read = name => fs.readFileSync(new URL('../public/' + name, import.meta.url));
const json = name => JSON.parse(read(name));
const fetch0 = globalThis.fetch;
// Street cars use the traffic pack (the drivable fleet design) at every distance since 2026-12-19: no near GLB is requested.
const asked = [];
globalThis.fetch = async url => {
  asked.push(String(url));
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
  const im = traffic.agents.find(a => a.kind === 'sedan').im;
  const lo = im.rIM;
  assert.ok(!asked.some(u => /seoul-traffic/.test(u)), 'no near street car GLB');
  assert.ok(traffic.agents.every(a => a.isBus || !a.im?.hiIM), 'one car design at every distance (buses keep their near GLB)');
  assert.ok(im.count > 12, 'overflow slot required');
  const point = direction => {
    camera.lookAt(x, 2, z - direction);
    camera.updateMatrixWorld();
    scene.onBeforeRender(null, scene, camera);
  };
  const checkUpload = mesh => {
    for (const attr of [mesh.instanceMatrix,mesh.geometry.attributes.aSig,mesh.instanceColor]) {
      const words = mesh.count * attr.itemSize;
      assert.deepEqual(attr.updateRanges,words===attr.array.length ? [] : [{start:0,count:words}]);
    }
  };
  const matrix = new THREE.Matrix4(), color = new THREE.Color(0x37aeca);
  const put = (i, d) => im.setMatrixAt(i, matrix.makeTranslation(x, 0, z - d));
  im.instanceMatrix.array.fill(0);
  for (let i = 0; i < 12; i++) put(i, -30 - 7 * i);
  im.sigA[12] = 3.25;
  im.setColorAt(12, color);
  put(12, 20);
  point(-1);
  assert.equal(lo.count, 12);
  const paint = paintLight({value:1}), street = {glow:1, lamps:[{hx:x+3,hz:z-19,y:0}]};
  point(1);
  assert.equal(lo.count, 1);
  checkUpload(lo);
  const pool = lo.geometry.attributes.aPool;
  assert.ok(pool.array instanceof Int16Array && pool.itemSize === 4 && pool.count >= lo.count);
  paint(lo,lo.count,()=>{},street);
  assert.deepEqual([...pool.array.subarray(0,3)], [3*512,Math.round(9.91*512),512]);
  assert.ok(pool.array[3]>0);
  for (const distance of [20, 139, 141, 200, 30]) {
    put(12, distance);
    point(1);
    assert.equal(lo.count, 1, 'visible sedan at ' + distance);
    checkUpload(lo);
    assert.equal(lo.instanceMatrix.array[14], z - distance);
    assert.equal(lo.sigA[0], 12 * 32 + 3.25);
    assert.deepEqual(lo.instanceColor.array.slice(0, 3), im.instanceColor.array.slice(36, 39));
  }
  point(-1);
  assert.equal(lo.count, 12);
  checkUpload(lo);
  console.log('[PASS] camera turn, one street car design at every distance, signal and color continuity, triangles per sedan', lo.geometry.index.count / 3);
} finally {
  traffic.dispose();
  globalThis.fetch = fetch0;
  delete globalThis.__game;
}
