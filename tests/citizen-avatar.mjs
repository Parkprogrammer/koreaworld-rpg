// Shared identity through instanced crowd, near avatar and possession. No browser or network.
import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { citizenAvatar, lookFor } from '../public/npc/citizen-avatar.js';
import { createNearAvatars } from '../public/npc/npc-avatars.js';
import { setNpcTemplates, pickCitizenArchetype, hashString, realHs } from '../public/npc/core.js';
import { ARCH, WIDTH, baseHeight, heightScale, packLin } from '../public/avatar/look.js';
const data = path => JSON.parse(fs.readFileSync(new URL('../public/data/' + path, import.meta.url)));
setNpcTemplates(data('npc/templates.json'));
const citizens = data('npc/seoul-citizens.json').citizens;
const ui = data('world-static.json').avatarUi, meta = data('avatar-meta.json').style;
const faces = new Set();
// The pack is part of the original crowd mesh. A saved local outfit wins.
const packs = { 'kr-youth-m':'#242830', 'kr-child-boy':'#f4c422', 'kr-child-girl':'#f4c422' };
const personal = { acc:{back:['cross','#876451']} };
assert.equal(citizenAvatar({local:true,profile:personal},'kr-youth-m'),personal);
for (const n of citizens) {
  const arch = pickCitizenArchetype(n), seed = hashString(n.uuid), h = realHs(n, seed, 1.68) * 1.68;
  const q = lookFor(n, arch, seed, h), p = q.avatar;
  assert.deepEqual(p, citizenAvatar(n));
  assert.equal(p.acc.back?.[1], packs[arch]);
  assert.deepEqual([p.body, p.head, p.top, p.legs, p.feet], ARCH[arch]);
  assert.equal(q.wf, WIDTH[p.bw + 2]);
  assert.ok(Math.abs(baseHeight(p.body) * heightScale(p) - h) < 1e-6);
  assert.equal(q.c, parseInt(p.colors.top.slice(1), 16));
  assert.deepEqual(q.lk, [packLin(p.colors.skin), packLin(p.colors.hair), (p.acc.glasses ? -1 : 1) * packLin(p.colors.bottom)]);
  for (const k of ['face', 'brow', 'cheek', 'mouth']) assert.ok(ui[k + 's'][p[k]]);
  assert.ok(meta.faceShape[p.fs] && meta.noseShape[p.ns] != null);
  faces.add([p.face, p.brow, p.cheek, p.mouth, p.fs, p.ns].join('.'));
}
assert.ok(faces.size > 100);
assert.equal(heightScale({ body: 'm', ht: -2 }), .92);
assert.equal(heightScale({ body: 'f', ht: 2, heightM: Infinity }), 1.08);

const scene = new THREE.Scene(), mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial(), 2);
const a = citizens.slice(0, 2).map((npc, i) => ({
  npc, avatar: citizenAvatar(npc), x: i + 1, z: 0, yaw: .7, _gy: 3, gaitSpeed: 1.3, arch: pickCitizenArchetype(npc), _idx: i,
}));
const queue = [];
let voice;
let disposed = 0;
globalThis.__game = { avatar: { makeDouble(profile) {
  const obj = new THREE.Group();
  obj.scale.set(1.2, 1, 1.2);
  obj.position.y = .03;
  return new Promise(resolve => queue.push(() => resolve({
    profile, obj, step(dt, v, clip, source, line) {
      assert.equal(profile, source.avatar); assert.equal(v, source.gaitSpeed);
      voice = line;
    },
    dispose() { disposed++; obj.removeFromParent(); },
  })));
} } };
const slots = new Map(a.map(person => [person.arch, { m: mesh }]));
const near = createNearAvatars({ scene, THREE, low: true, slots });
const tick = (selected, speaker) => {
  for (const item of a) mesh.setMatrixAt(item._idx, new THREE.Matrix4());
  near.step(.05, a, 0, 0, selected, true, speaker);
  for (const item of a) assert.equal(mesh.instanceMatrix.array[16 * item._idx], item._av ? 0 : 1, 'only the current avatar is hidden in the crowd');
  assert.equal(scene.children.filter(c => c.visible).length, near.count);
  assert.ok(near.count <= 1);
};
tick(); tick(); assert.equal(queue.length, 1); assert.equal(near.count, 0);
queue.shift()(); await Promise.resolve(); tick();
assert.equal(a[0]._av, 1);
assert.equal(scene.children[0].position.y, 3.03);
assert.equal(scene.children[0].scale.x, 1.2);
a[0]._bt = '좋은 아침이에요.';
tick(undefined,a[0]); assert.equal(voice,a[0]._bt,'only the citizen with the visible bubble speaks');
tick(undefined,a[1]); assert.equal(voice,'','the previous speaker stays silent');
tick(); assert.equal(voice,'','hidden bubbles do not replay cached words');
a[1].x = .8;
tick(); assert.equal(a[0]._av, 1, 'stable at distance ties');
tick(a[1].npc.uuid); assert.equal(near.count, 0);
queue.shift()(); await Promise.resolve(); tick(a[1].npc.uuid);
assert.equal(a[1]._av, 1);
a[1].sit = true; a[1].st = { seatHeight: .462 }; a[1].wt = 10;
tick(); assert.equal(a[1]._av, 1, 'the same detailed avatar rests on a known bench');
a[1].st = null; tick(); assert.equal(a[0]._av, 1); assert.equal(a[1]._av, 0);
a[0].ph = true; a[0].wt = 6; tick(); assert.equal(a[0]._av, 1, 'phone uses shared avatar');
a[0].ph = false; a[0].avatar = { ...a[0].avatar, face: 8 };
tick(); tick(); assert.equal(queue.length, 1);
near.dispose(); queue.shift()(); await Promise.resolve();
assert.equal(disposed, 3); assert.equal(scene.children.length, 0);
console.log('[PASS] shared avatar profiles', citizens.length, 'citizens,', faces.size, 'face combinations, same-frame swap and disposal');

// Move away before the module arrives. The next citizen should be ready
// to build immediately, without the network-error retry delay.
{
  const built = [], drawn = [];
  let ready;
  const mgr = { makeDouble(profile) {
    built.push(profile);
    return { obj:new THREE.Group(), step(dt,speed,clip,a) { drawn.push(a._idx); }, dispose() {} };
  } };
  globalThis.__game = { ensureAvatar: () => new Promise(resolve => { ready = resolve; }) };
  const fast = createNearAvatars({ scene, THREE, slots:new Map([['person',{m:{setMatrixAt(){}}}]]) });
  const actors = [7,6,5,4,3,2,2,1,19,20].map((x,i) => ({
    x,z:0,_gy:1,yaw:0,arch:'person',_idx:i,npc:citizens[i],avatar:citizenAvatar(citizens[i]),
  }));
  actors[7] = { ...actors[7], npc:actors[4].npc, avatar:actors[4].avatar };
  fast.step(.016,actors,0,0);
  fast.step(.016,actors,100,0);
  ready(mgr); await Promise.resolve();
  assert.equal(fast.built,0);
  assert.equal(built.length,0);
  let needed, failLoad;
  globalThis.__game.avatar = { makeDouble(profile, { stillNeeded }) {
    needed = stillNeeded;
    return new Promise((resolve, reject) => { failLoad = reject; });
  } };
  fast.step(.016,actors,0,0);
  fast.hideAll();
  assert.equal(needed(),false);
  failLoad(new Error('previous location')); await Promise.resolve();
  assert.equal(fast.built,0);
  globalThis.__game.avatar = mgr;
  const frame = async (selected,low) => {
    drawn.length = 0;
    fast.step(.016,actors,0,0,selected,low);
    await Promise.resolve();
  };
  for (let i = 0; i < 7; i++) await frame();
  assert.deepEqual(drawn,[7,5,6,3,2,1], 'stable ties, one detailed model per UUID');
  await frame(actors[8].npc.uuid);
  await frame(actors[8].npc.uuid);
  assert.deepEqual(drawn,[8,7,5,6,3,2]);
  await frame(null,true);
  assert.deepEqual(drawn,[7]);
  assert.equal(fast.count,1);
  assert.equal(built.length,7);
  fast.hideAll();
  assert.equal(fast.count,0);
  fast.dispose();
}

// Use the actual avatar manager and all nine sets of GLBs. Only DOM, file loading and GPU rendering are stubbed.
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';
const element = () => ({ style: {}, classList: { toggle() {} }, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async p => new Response(read(p));
let loads = 0;
class FileLoader extends GLTFLoader {
  async loadAsync(p) {
    loads++;
    const b = read(p);
    return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), '');
  }
}
globalThis.__koopLib = { THREE, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(ui);
const skins = { casual: new THREE.Group() }, mgr = AV.createAvatarManager({ st: {}, skins });
assert.ok(await mgr.ensureReady());
const defaultProfile = mgr.profile;
// A new body needs fresh GLBs. Lose the slot during that load, then
// return to the same citizen and reuse every downloaded part.
{
  const other = citizenAvatar(citizens[0],defaultProfile.body === 'm' ? 'kr-office-f' : 'kr-office-m');
  const before = loads;
  const cancelled = await mgr.makeDouble(other, { stillNeeded:() => loads === before });
  assert.ok(loads > before);
  assert.equal(cancelled,null);
  const cached = loads;
  const back = await mgr.makeDouble(other);
  assert.equal(loads,cached);
  back.dispose();
}
const boneScale = root => root.getObjectByName('Head').scale.toArray();
assert.deepEqual(boneScale(skins.casual.children.at(-1)), [1, 1, 1]);
for (const hs of [-2, 0, 2]) {
  const custom = { ...defaultProfile, hs };
  assert.ok(await mgr.apply(custom, false));
  const twin = await mgr.makeDouble(custom);
  assert.deepEqual(boneScale(twin.obj), Array(3).fill(1 + .07 * hs));
  assert.deepEqual(boneScale(twin.obj), boneScale(skins.casual.children.at(-1)));
  twin.dispose();
}
for (const face of [1, 2, 8, 9, 10, 11, 14, 15]) for (let brow = 0; brow < ui.brows.length; brow++) {
  assert.ok(await mgr.apply({ ...defaultProfile, face, brow }, false));
  const gap = mgr.critiqueFace();
  if (gap != null) assert.ok(gap >= .015, 'eye and brow clearance ' + [face, brow, gap]);
}
console.log('[PASS] shared head proportions, manual adjustments and eye clearance');
for (const [arch, [sex]] of Object.entries(ARCH)) {
  const n = { uuid: 'test-' + arch, age: arch.includes('child') ? 9 : 50, sex: sex === 'f' ? '여자' : '남자' };
  const p = citizenAvatar(n, arch), d = await mgr.makeDouble(p);
  const worn = root => root.getObjectByName('Chest').children.filter(o => o.name === 'avatar-acc');
  const bags = worn(d.obj);
  assert.equal(bags.length, +!!packs[arch], arch + ' keeps the pack in the near rig');
  if (bags.length) {
    const {position,color} = bags[0].geometry.attributes;
    assert.equal('#'+new THREE.Color().fromBufferAttribute(color,0).getHexString(),packs[arch]);
    assert.ok(position.count <= 48*3);
  }
  d.obj.position.x = 17; d.obj.position.z = 13;
  d.step(.02, 1.4, undefined, { yaw: 0, hdY: .1, gaitSpeed: 1.4, gaitMode: 1, pq: .3 });
  d.obj.updateMatrixWorld(true);
  const bb = new THREE.Box3().setFromObject(d.obj, true);
  assert.ok(Math.abs(bb.min.y) < .04 && Math.abs(bb.max.y - p.heightM) < .04, arch + ' height in first stride');
  assert.ok(Math.abs(d.obj.scale.x / d.obj.scale.y - WIDTH[p.bw + 2]) < 1e-6);
  assert.deepEqual([d.obj.position.x, d.obj.position.z], [17, 13]);
  assert.ok(await mgr.apply(p, false));
  assert.deepEqual(mgr.profile, d.profile, arch + ' identical normalized profile when possessed');
  assert.equal(worn(skins.casual.children.at(-1)).length, bags.length, arch + ' pack survives possession');
  assert.deepEqual(skins.casual.children.at(-1).scale.toArray(), d.obj.scale.toArray());
  const h = 37.25, seat = { sit: true, st: { seatHeight: .462 }, _gy: h, x: 17, z: 13, gaitMode: -2, yaw: .35 };
  const hip = () => d.obj.getObjectByName('UpperLegL').getWorldPosition(new THREE.Vector3()).y - h;
  d.obj.rotation.y = seat.yaw;
  d.step(1/60, 0, undefined, seat);
  const initial = hip();
  assert.ok(initial > .50 && initial < .60, arch + ' mid-rest arrival already seated');
  seat.chat = 1;
  seat.hdY = .85;
  for (let i = 0; i < 36; i++) d.step(1/60, 0, undefined, seat);
  const up = new THREE.Vector3(0,1,0), point = new THREE.Vector3(), anchor = new THREE.Vector3(seat.x,h,seat.z);
  d.obj.getObjectByName('Head').getWorldDirection(point).applyAxisAngle(up,-seat.yaw);
  assert.ok(point.x > .6 && point.y > -.04 && d.obj.rotation.y === seat.yaw, arch + ' looks up at a speaker without turning the seat');
  assert.ok(Math.abs(hip() - initial) < .01, arch + ' seat height does not drift');
  d.obj.updateMatrixWorld(true);
  let y = Infinity;
  d.obj.traverseVisible(m => {
    if (!m.isSkinnedMesh) return;
    for (let i = 0; i < m.geometry.attributes.position.count; i++) {
      m.getVertexPosition(i, point).applyMatrix4(m.matrixWorld).sub(anchor).applyAxisAngle(up,-seat.yaw);
      if (Math.abs(point.x) < .16 && Math.abs(point.z) < .16) y = Math.min(y, point.y);
    }
  });
  assert.ok(Math.abs(y - seat.st.seatHeight) < .03, arch + ' clear seat edge, supported hips ' + y);
  seat.sit = false;
  seat.chat = 0;
  seat.gaitMode = 1;
  for (let i = 0; i < 32; i++) d.step(1/60, 1.25, undefined, seat);
  assert.ok(hip() > .43 * p.heightM, arch + ' stands after leaving the bench');
  assert.deepEqual([d.obj.position.x, d.obj.position.z], [17, 13]);
  d.dispose();
}
console.log('[PASS] all nine GLB bodies, height, proportions, world position and possession');
