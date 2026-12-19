import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Box3, Ray, Vector3 } from 'three';
import { ChunkCollider } from '../src/streamer.js';
import { createWalkCamera } from '../public/structs/walk-camera.js';

const v = (x, y, z) => new Vector3(x, y, z);
const c = new ChunkCollider(), fit = createWalkCamera(c);
const target = v(498, 1.6, 0);
const eye = (d = 7) => {
  const e = target.clone().add(v(d, 1, 0));
  fit(e, target, 1 / 60);
  return e.x - target.x;
};
assert.equal(eye(), 7);
assert.equal(eye(12), 12, 'user zoom stays responsive on open ground');
const wall = { pts: [501,-4,501.03,-4,501.03,4,501,4], x0:501, x1:501.03, z0:-4, z1:4, top:12 };
// The elevated vestibule crosses the view near the player. An eye above
// its bottom edge can still look underneath from ground level.
{
  const portal = new ChunkCollider();
  portal.viewWalls = [{ ...wall, low: 4, z0:-.3, z1:.3,
    pts:[501,-.3,501.03,-.3,501.03,.3,501,.3] }];
  for (const [base, end] of [[1.6,5.6], [4.5,1.2]]) {
    const e = v(505,end,0);
    createWalkCamera(portal)(e,v(498,base,0),1/60);
    assert.equal(e.x,505, 'line of sight below the station entrance');
  }
  const e = v(505,5.6,0);
  createWalkCamera(portal)(e,v(498,4.5,0),1/60);
  assert.ok(e.x > 500 && e.x < 501, 'eye pulled ahead of upper glass');
}
// A still player can acquire a wall when nearby scenery finishes
// loading. A bridge over a footpath must leave the path's view open.
{
  const a = new ChunkCollider(), adjust = createWalkCamera(a);
  const test = () => {
    const e = v(505,2.6,0);
    adjust(e,target,1/60);
    return e.x;
  };
  const index = list => new Map([[7*65536-1,list],[7*65536,list]]);
  assert.equal(test(),505);
  const first = index([{ ...wall, low: 4 }]);
  a.siteWalls = [first];
  assert.equal(test(),505);
  a.siteWalls = [first,index([wall])];
  assert.ok(test() < 501);
  a.siteWalls = [first];
  for (let i = 0; i < 60; i++) test();
  assert.equal(test(),505);
  a.siteWalls = [index([wall])];
  assert.ok(test() < 501);
  delete a.siteWalls;
  for (let i = 0; i < 60; i++) test();
  assert.equal(test(),505);
}
c.setChunk('1,0', [wall]);
const tight = eye();
assert.ok(tight > 2.5 && tight < 3, 'narrow wall in adjacent streamed chunk');
c.setChunk('1,0', [{ ...wall, top: 1 }]);
const ease = eye();
assert.ok(tight < ease && ease < tight + .6, 'release smoothly on replacement');
for (let i = 0; i < 60; i++) eye();
assert.equal(eye(), 7);
c.setChunk('1,0', [wall]);
assert.equal(eye(), tight);
c.setChunk('1,0', null);
target.set(-501, 1.6, 0);
assert.equal(eye(), 7, 'no retained compression after teleport');
assert.equal(c.byChunk.size, 0);
assert.equal(target.x, -501);

// Check the actual large opaque panels, not just the roof or a point
// at the shelter centre. Orbit on the pavement at several orientations.
const { shelterSpecs } = JSON.parse(readFileSync(new URL('../public/data/traffic-meta.json', import.meta.url)));
const boxes = shelterSpecs.filter(([w,h,d]) => h > .5 && Math.max(w,d) >= 1).map(([w,h,d,x,y,z]) =>
  new Box3().setFromCenterAndSize(v(x,y,z), v(w,h,d)));
const roof = new Box3(v(-3.95,-.06,-.975), v(3.95,.06,.975));
const up = v(0,1,0), axis = v(1,0,0), base = v(35100,58,134800);
const ray = new Ray(), hit = new Vector3();
let blocked = 0;
function occluded(from, to) {
  const d = from.distanceTo(to);
  ray.set(from.clone(), to.clone().sub(from).normalize());
  for (const box of boxes) if (ray.intersectBox(box,hit) && hit.distanceTo(from) <= d) return true;
  ray.origin.sub(v(0,2.67,-.1)).applyAxisAngle(axis,.05);
  ray.direction.applyAxisAngle(axis,.05);
  return !!ray.intersectBox(roof,hit) && hit.distanceTo(ray.origin) <= d;
}
for (const yaw of [0,.75,-1.57]) {
  const s = [{ x:base.x, y:base.y, z:base.z, yaw }];
  const from = v(-3,1.48,-.85), p = from.clone().applyAxisAngle(up,yaw).add(base);
  const before = p.clone(), adjust = createWalkCamera(c);
  let prev = 0;
  for (let i=0; i<360; i++) {
    const a = i*Math.PI/180, dir = v(Math.sin(a), Math.tan(.28), Math.cos(a)).normalize();
    const to = from.clone().addScaledVector(dir,7);
    if (occluded(from,to)) blocked++;
    const e = to.applyAxisAngle(up,yaw).add(base);
    adjust(e,p,1/60,s);
    const local = e.sub(base).applyAxisAngle(up,-yaw);
    assert.ok(!occluded(from,local), 'clear view at '+i);
    const d = local.distanceTo(from);
    assert.ok(d >= .3999 && d <= 7.001 && prev - d < .5, 'no one-frame pull-in at '+i);
    assert.ok(dir.dot(local.sub(from).normalize()) > .999999, 'keep pitch and yaw');
    prev = d;
  }
  assert.deepEqual(p,before);
}
assert.ok(blocked > 100);
console.log('[PASS] clear walking camera across streamed walls and 1080 shelter angles, previously blocked',blocked);
