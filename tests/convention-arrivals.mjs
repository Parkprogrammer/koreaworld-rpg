// Arrival on foot must lead under the roof, even when the large HICO
// outline arrives after the GLB. Try the same view again after a tile swap.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { setImmediate } from 'node:timers/promises';
import { Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { ChunkCollider } from '../src/streamer.js';
import { arrivalLevels, canLeave } from '../src/arrival.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';

const hico = 'gyeongju-hwabaek-convention', icc = 'civic-jeju-icc';
const pack = JSON.parse(readFileSync('public/data/landmarks-meta.json'));
pack.meta = pack.meta.filter(e => e.id === hico || e.id === icc);
const hall = pack.meta.find(e => e.id === hico), boxes = hall.coll;
// Use the shipping split: ICC is inline, HICO is fetched separately.
delete hall.coll;
hall.collF = 1;
let release, requests = 0;
const gate = new Promise(done => { release = done; });
globalThis.fetch = async url => {
  if (url === 'data/landmarks-meta.json') return Response.json(pack);
  assert.equal(url, 'data/lm-coll/' + hico + '.json');
  requests++;
  await gate;
  return Response.json(boxes);
};
globalThis.document = { createElement: () => ({getContext: () => ({
  fillRect() {}, createLinearGradient: () => ({addColorStop() {}})
})}) };
const { createLandmarkManager } = await import('../src/landmarks/index.js');
const coll = new ChunkCollider();
let ground;
const heightAt = () => ground;
const sites = createLandmarkManager({scene:new Scene(), heightAt, coll});
const a = sites.get(hico), b = sites.get(icc);
const from = (e,x,y,z) => new Vector3(e.x+x,e.y+y,e.z+z);
// No mesh download. Only the delayed collision data should still be pending.
for (const e of [a,b]) e.nearPromise = Promise.resolve();
// Keep the cache for the in-place stream. Start independent camera angles
// at rest, so the outward spring from the previous view cannot shorten them.
const cached = createWalkCamera(coll);
function boom(e,x,y,z,yaw,pitch,fit=createWalkCamera(coll)) {
  const head=from(e,x,y+1.6,z);
  const eye=new Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
    .multiplyScalar(7).add(head);
  fit(eye,head,1/30);
  return eye.distanceTo(head);
}
// With the camera stationary the delayed walls must invalidate its cache.
assert.ok(boom(a,-4.4,0,-35,1.03,.28,cached)>6.99);
let ready=false;
const pending = sites.ensureNear(a, true).then(()=>{ready=true;});
// Non-arrival callers can still fit terrain and stream meshes while the
// same individual outline is in flight. Only the arrival waits for it.
await sites.ensureNear(a);
await setImmediate();
assert.ok(!ready && requests===1,'arrival preceded the outline');
release();
await pending;
assert.ok(ready && a.collF===3);
assert.ok(boom(a,-4.4,0,-35,1.03,.28,cached)<2.32,'glass after streaming');
const survey = [];
for (const shift of [0,9]) {
  ground=a.demY+shift;
  for(let i=0;i<31;i++) sites.update(a);
  assert.ok(Math.abs(a.y-ground-.06)<.001);
  for (const [x,z] of [[-5,-37],[-53,10]]) {
    const p=from(a,x,0,z);
    assert.ok(coll.roofAt(p.x,p.z,Infinity)>ground+4,'keep a roof for descent from above');
    const [floor,roof]=arrivalLevels(coll,p,heightAt);
    p.y=floor;
    assert.ok(roof<=floor+.5 && canLeave(coll,p,heightAt),'street arrival beneath the arcade');
  }
  const roofPoint=from(a,8,0,4);
  assert.ok(arrivalLevels(coll,roofPoint,heightAt)[1]>ground+26,'solid hall still redirects');
  // Each limit is the distance to the actual shell, measured in both mesh ranges.
  const probes=[
    [a,-4.4,-.01,-35,1.03,.28,2.31],
    [a,-6,.02,-35,-1.28,.80,3.72],
    [a,-53,0,10,.35,.28,3.82],
    [b,55.4,3.75,-47.5,-Math.PI/2,.28,.71],
    [b,60,3.75,-47.5,Math.PI/2,.70,4.27],
  ];
  for(const [e,x,y,z,yaw,pitch,wall] of probes) {
    const d=boom(e,x,y,z,yaw,pitch);
    assert.ok(d<=wall && d>=Math.max(.39,wall-.65),'camera at '+[e.id,x,z,d,wall]);
    survey.push(+d.toFixed(2));
  }
  // Looking out along the ramp and across the plaza keeps the full view.
  assert.ok(boom(a,-10,0,-39,-2,.1)>6.99);
  assert.ok(boom(b,57,3.75,-47.5,Math.PI/2,.12)>6.99);
}
sites.dispose();
assert.ok(!coll.viewWalls);
console.log('Convention centres, first and return views in metres',survey);
