import assert from 'node:assert/strict';
import { pedestrianFlow, pedestrianLink, pedestrianRoute } from '../public/npc/walking.js';
import { cellOf } from '../public/nav/nav.js';

// 강남역 주변 실제 보도 끝점 3곳의 거리와 Near 청크 1/4, 1/2, 3/4 지점 표면.
// 1은 차도, 2는 보도, 3은 횡단보도, 0은 지면이다.
function link(d, samples, checkRoad = true, roofAt = () => -Infinity, coverAt = () => 0) {
  const surface = x => samples[Math.round(4 * x / d) - 1];
  const coll = {
    kindAt: x => surface(x) === 3 ? 1 : surface(x),
    sidewalkAt: (x, z, detail) => surface(x) === 2 || detail === 2 && surface(x) === 3 ? .16 : -Infinity,
  };
  return pedestrianLink(coll, roofAt, coverAt, 0, 0, d, 0, d, checkRoad);
}
assert.equal(link(4.147, [1, 2, 2]), 2);
assert.equal(link(4.350, [1, 1, 1]), 2);
assert.equal(link(3.762, [1, 1, 1]), 2);
assert.equal(link(3.762, [2, 2, 2]), 1);
assert.equal(link(10, [2, 2, 2]), 1);
assert.equal(link(10, [2, 3, 2]), 2);
assert.equal(link(10, [1, 1, 1]), 0);
assert.equal(link(4, [1, 1, 1], false), 1);
assert.equal(link(4, [2, 2, 2], true, () => 4), 0);
assert.equal(link(4, [2, 2, 2], true, undefined, () => 3), 0);

const grid = { x0: 0, z0: 0, C: 1, nx: 30, nz: 1, kind: new Uint8Array(30).fill(2), cost: new Uint8Array(30).fill(20) };
// One pulled A* segment over two roads, a narrow lane and a mapped crossing on the second road.
grid.kind.fill(3, 4, 10); grid.kind.fill(1, 14, 22);
grid.cost.fill(27, 14, 16); grid.cost.fill(21, 16, 22);
const route = xs => pedestrianRoute(xs.map(x => [x, 0]), grid, cellOf);
const { path, gates } = route([0, 29]);
assert.deepEqual(path, [0, 0, 3, 0, 15, 0, 29, 0]);
assert.deepEqual(gates[2], [6.25, 0, 6.5, 0]);
assert.deepEqual(gates[3], [18.25, 0, 6.5, 0]);
assert.equal(route([0, 4, 7, 10, 12]).gates.filter(Boolean).length, 1);
assert.equal(route([6, 11]).gates.filter(Boolean).length, 0);
assert.equal(route([3, 4, 7, 10]).gates[1][0], 6.25);
assert.equal(route([12, 15]).gates.filter(Boolean).length, 0);
assert.equal(route([29, 2]).gates.filter(Boolean).length, 2);

function pass(fps, mode, reverse = false) {
  const dt = 1 / fps, a = { x: -3, y: 0, z: 0 }, b = { x: mode === 'head' ? 3 : 0, y: mode === 'bridge' ? 5 : 0, z: 0 };
  const flow = pedestrianFlow((x, z) => mode !== 'blocked' && Math.abs(z) < 1.15);
  const crowd = reverse ? [b, a] : [a, b];
  let gap = Infinity, drift = 0;
  for (let i = 0; i < fps * 5; i++) {
    flow.frame(crowd, dt);
    for (const p of crowd) {
      if (p === b && mode !== 'head') continue;
      const dx = (p === a ? 6 : -6) - p.x, dz = -p.z, len = Math.hypot(dx, dz);
      const s = flow.steer(p, dx / len, dz / len, 1.4, dt);
      p.x += s.fx * s.scale * dt * 1.4; p.z += s.fz * s.scale * dt * 1.4;
      drift = Math.max(drift, Math.abs(p.z));
    }
    gap = Math.min(gap, Math.hypot(a.x - b.x, a.z - b.z));
  }
  return { gap, drift, end: a.x };
}
for (const fps of [15, 30, 60]) {
  for (const mode of ['head', 'idle', 'blocked', 'bridge']) {
    const result = pass(fps, mode), { gap, drift, end } = result;

    assert.deepEqual(result, pass(fps, mode, true));
    if (mode === 'bridge') assert.equal(drift, 0);
    else assert.ok(gap >= .56, 'pedestrian separation');
    if (mode === 'blocked') assert.ok(end <= -.61 && drift === 0);
    else assert.ok(end > 2 && drift < 1.15);
  }
}
for (const width of [.4, .28]) {
  const flow = pedestrianFlow((x, z) => Math.abs(z) < width);
  const pair = [{ x: -3, z: 0, dir: 1 }, { x: 3, z: 0, dir: -1 }];
  for (let t = 0; t < 300; t++) {
    flow.frame(pair, 1 / 30);
    for (const p of pair) {
      const x = p.dir * 60 - p.x, z = -p.z, len = Math.hypot(x, z);
      const s = flow.steer(p, x / len, z / len, 1.4, 1 / 30);
      if (s.yielding) p.dir *= -1;
      p.x += s.fx * s.scale * 1.4 / 30; p.z += s.fz * s.scale * 1.4 / 30;
    }
    const [a, b] = pair;
    assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > .6);
  }
  assert.ok(pair[0].x > 3 && Math.abs(pair[1].x) > 3);
  assert.equal(pair[1].dir, width === .4 ? -1 : 1);
}
console.log('[PASS] NPC pedestrian avoidance and signal gates');

// A pedestrian waiting near a kerb can leave only 20 cm on the preferred
// side. Probe both edges of a two-metre pavement, with room on the inside.
function kerbPass(fps, edge, offset, reverse) {
  const walker = { x:-3, z:edge*.8 }, waiting = { x:0, z:edge*(.8-offset) };
  const people = reverse ? [waiting,walker] : [walker,waiting];
  const flow = pedestrianFlow((x,z)=>Math.abs(z)<1);
  const dt = 1/fps;
  let nearest = Infinity;
  for (let t=0; t<5*fps; t++) {
    flow.frame(people,dt);
    const dx = 8-walker.x, dz = edge*.8-walker.z, len = Math.hypot(dx,dz);
    const s = flow.steer(walker,dx/len,dz/len,1.4,dt);
    walker.x += s.fx*s.scale*dt*1.4;
    walker.z += s.fz*s.scale*dt*1.4;
    assert.ok(Math.abs(walker.z)<1,'left pavement during pass');
    nearest = Math.min(nearest,Math.hypot(walker.x,walker.z-waiting.z));
  }
  assert.ok(walker.x>2.5,'stuck behind waiting citizen at '+[fps,edge,offset,walker.x]);
  assert.ok(nearest>.75,'cut through waiting citizen');
  return [walker.x,walker.z,nearest];
}
for (const fps of [15,30,60]) for (const edge of [-1,1]) for (const offset of [0,.2,.5]) {
  assert.deepEqual(kerbPass(fps,edge,offset,false),kerbPass(fps,edge,offset,true));
}
console.log('[PASS] NPC passing a stationary pedestrian by either kerb');

// A 4 m grid cell repeats at 256 m. A nearby person across the seam must
// still slow the walker down, even with a distant person in the same bucket.
for (const origin of [-256, 0, 256]) {
  const flow = pedestrianFlow(() => false);
  const walker = { x: origin - .5, z: -1 }, near = { x: origin + .5, z: -1 };
  const far = { x: near.x + 256, z: -1 };
  flow.frame([walker, near, far], 1 / 30);
  assert.ok(flow.steer(walker, 1, 0, 1.4, 1 / 30).scale < 1);
  flow.frame([walker, far], 1 / 30);
  assert.equal(flow.steer(walker, 1, 0, 1.4, 1 / 30).scale, 1);
}
