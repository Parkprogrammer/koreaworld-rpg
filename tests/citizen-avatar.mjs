// Shared identity through instanced crowd, near avatar and possession. No browser or network.
import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { citizenAvatar, lookFor } from '../public/npc/citizen-avatar.js';
import { stepGuest } from '../public/npc/guest-actor.js';
import { compactDouble } from '../public/avatar/compact-double.js';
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
  npc, ...lookFor(npc,pickCitizenArchetype(npc),hashString(npc.uuid)), x: i + 1, z: 0, yaw: .7, _gy: 3, gaitSpeed: 1.3, arch: pickCitizenArchetype(npc), _idx: i,
}));
const queue = [];
let voice;
let disposed = 0;
globalThis.__game = { avatar: { makeDouble(profile,{carry}) {
  const obj = new THREE.Group();
  obj.scale.set(1.2, 1, 1.2);
  obj.position.y = .03;
  return new Promise(resolve => queue.push(() => resolve({
    profile, obj, step(dt, v, clip, source, line) {
      assert.equal(profile, source.avatar); assert.equal(carry, source.carry); assert.equal(v, source.gaitSpeed);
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

// A filled room on a phone still dresses every guest, on the correct
// camera layer, even when the street manager was not initialized first.
{
  const room = new THREE.Scene(), world = new THREE.Scene(), all = [];
  const book = new Map(Object.keys(ARCH).map(k => [k,{h:1.68}]));
  const loaded = [];
  globalThis.__game = {avatar:{async makeDouble(profile) {
    loaded.push(profile);
    return {obj:new THREE.Group(),step(){},dispose(){}};
  }}};
  const pool = createNearAvatars({scene:world, THREE, low:true, slots:book});
  for (const [i, n] of citizens.slice(0,11).entries()) {
    const q = { citizen:n, host:room, layer:5, mode:'sit', p:i/11,
      seatHeight:i % 2 ? .455 : .47, x:i, y:35, z:1, yaw:1 };
    const a = stepGuest(q, book, .05);
    assert.deepEqual(a.avatar, citizenAvatar(n));
    assert.equal(a.carry, undefined);
    const phase = a.phase;
    for (let k = 0; k < 100; k++) {
      q.bite = Math.max(0,Math.sin(k * .15));
      assert.equal(stepGuest(q, book, .1).phase, phase);
    }
    assert.equal(a.st.seatHeight, q.seatHeight);
    all.push(a);
  }
  for (let i = 0; i <= all.length; i++) {
    pool.step(.016, all, 0, 0);
    await Promise.resolve();
  }
  assert.equal(pool.count,all.length);
  assert.equal(loaded.length,all.length);
  assert.equal(room.children.length,all.length);
  assert.ok(room.children.every(o => o.visible && o.layers.mask === 32));
  pool.step(.016,[],0,0);
  assert.equal(room.children.length,0);
  assert.ok(all.every(a => !a._av));
  pool.dispose();
  assert.equal(world.children.length,0);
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
  // The four seated texture rows represent heights, never points in time.
  // Run two bites at a nonzero world origin. Check both render paths.
  const compact = compactDouble(THREE, d.obj);
  const body = d.obj.getObjectByName('avatar-compact');
  const rigHip = side => d.obj.getObjectByName('UpperLeg' + side).getWorldPosition(point).y;
  const wrists = [], hips = [];
  seat.chat = 0; seat.hdY = 0; seat.st.seatHeight = .47;
  for (let i = 0; i < 128; i++) {
    seat.bite = Math.pow(Math.max(0, Math.sin(i * Math.PI / 32)), 2.2);
    seat.pq = .5 + (.035 + .052 * seat.bite) / .44;
    compact.set(i >= 64);
    d.step(1/16, 0, undefined, seat);
    d.obj.updateMatrixWorld(true);
    hips.push((rigHip('L') + rigHip('R')) / 2 - h);
    wrists.push(d.obj.getObjectByName('WristR').getWorldPosition(point).y - h);
    assert.ok(seat.grip.distanceTo(point) < .16, arch + ' spoon follows the hand');
    if (i === 16) {
      const sample = new THREE.Vector3();
      let first = 0;
      d.obj.traverseVisible(m => {
        if (!m.isMesh || !m.material.visible || m.name === 'avatar-face') return;
        for (let j = 0; j < m.geometry.attributes.position.count; j += 79) {
          m.getVertexPosition(j, point).applyMatrix4(m.matrixWorld);
          body.getVertexPosition(first+j, sample).applyMatrix4(body.matrixWorld);
          assert.ok(point.distanceTo(sample) < .0001, arch + ' shared pose ' + m.name);
        }
        first += m.geometry.attributes.position.count;
      });
      assert.equal(first, body.geometry.attributes.position.count);
    }
  }
  assert.ok(Math.max(...hips) - Math.min(...hips) < .001, arch + ' hips fixed during bites');
  assert.ok(Math.max(...wrists) - Math.min(...wrists) > .05, arch + ' hand lifts');
  assert.ok(body.visible);
  compact.set(false);
  compact.dispose();
  delete seat.bite;
  seat.pq = 0;
  seat.sit = false;
  seat.chat = 0;
  seat.gaitMode = 1;
  for (let i = 0; i < 32; i++) d.step(1/60, 1.25, undefined, seat);
  assert.ok(hip() > .43 * p.heightM, arch + ' stands after leaving the bench');
  assert.deepEqual([d.obj.position.x, d.obj.position.z], [17, 13]);
  d.dispose();
}
console.log('[PASS] all nine GLB bodies, height, proportions, world position and possession');

// Original crowd props are part of the GLB, not the person's inventory.
// Verify actual hand and prop positions after the near rig takes over.
import { create as places } from '../public/npc/npc-places.js';
import { rainWalk } from '../public/npc/walking.js';
import { stepGait } from '../public/npc/gait.js';
const rain = await places({getJ:async p=>JSON.parse(read(p)),scene,THREE,toX:x=>x,toZ:z=>z,wx:()=> 'rain',ok:()=>true,ar:{}});
rain.props([],true);
const canopy = scene.children[0], mat = new THREE.Matrix4(), dt = 1/30;
for (const [arch,color] of Object.entries({
  'kr-office-m':0x2a201b,'kr-office-f':0x5a3c2e,'kr-youth-f':0xebe3d2,'kr-senior-f':0x6d4862,'kr-senior-m':0x593822,
})) {
  const npc = citizens.find(n=>pickCitizenArchetype(n)===arch);
  const seed = hashString(npc.uuid), hM = 1.68*realHs(npc,seed,1.68);
  const pos = new THREE.Vector3(113,14,-270);
  const a = {arch,npc,hM,...pos,_gy:pos.y,yaw:1.7,_walk:{},p:.35,gesture:'none',...lookFor(npc,arch,seed,hM)};
  assert.ok(a.carry && !a.avatar.carry && !lookFor({...npc,local:true,profile:a.avatar},arch,seed,hM).carry,arch+' needs an ambient hand prop only');
  const d = await mgr.makeDouble(a.avatar,{carry:a.carry}), root = d.obj;
  const item = root.getObjectByName('citizen-carry'), dy = root.position.y;
  assert.ok(item && !item.castShadow && item.geometry.attributes.position.count<=180*3);
  assert.equal(new THREE.Color().fromBufferAttribute(item.geometry.attributes.color,0).getHex(),color);
  root.rotation.y = a.yaw;
  root.visible = false;
  const bone = name => root.getObjectByName(name);
  const palm = side => bone('Wrist'+side).localToWorld(new THREE.Vector3(0,.123,-.029));
  const tick = (speed, wet, time) => {
    stepGait(a,speed*dt,dt,speed>0,a.sit?-2:a.gesture==='phone'?-1:0);
    root.position.copy(pos); root.position.y += dy;
    rain.props([a],wet,time);
    d.step(dt,speed,undefined,a); root.visible = true; a._av = 1;
    root.updateMatrixWorld(true);
    assert.ok(item.getWorldPosition(new THREE.Vector3()).distanceTo(palm('R'))<.001,arch+' lost the handle');
    const tip = item.worldToLocal(bone('Middle3R').getWorldPosition(new THREE.Vector3()));
    assert.ok(Math.hypot(tip.x,tip.y)<.036,arch+' grip open');
    if (wet) {
      assert.equal(canopy.count,1);
      canopy.getMatrixAt(0,mat);
      const grip = new THREE.Vector3(0,-.77,0).applyMatrix4(mat);
      assert.ok(grip.distanceTo(palm('L'))<.025,arch+' free hand missed the shaft');
    }
  };
  for (const side of [-1,1]) {
    const pair = rainWalk(()=>true), step = new THREE.Vector3(0,0,1.4*dt).applyQuaternion(root.quaternion);
    const peer = new THREE.Vector3(side*1.05,0,-.71).applyQuaternion(root.quaternion).add(pos);
    let offered = false;
    for (let j=0; j<80; j++) {
      a._walk.x = a.x; a._walk.z = a.z;
      const walking = j<36;
      if (walking) { pos.add(step); peer.add(step); a.x=pos.x; a.z=pos.z; }
      if (j) pair.step(a,peer,walking*step.x,walking*step.z,j*dt,dt);
      pair.place(peer);
      tick(walking?1.4:0,true,j*dt);
      if (a.passGrip?.t===1) {
        offered = true;
        const rim = new THREE.Vector3(0,-.21,0).applyMatrix4(mat);
        for (const p of [pos,peer]) assert.ok(Math.hypot(rim.x-p.x,rim.z-p.z)<.831);
      }
    }
    assert.ok(offered && !a.passGrip);
  }
  if (arch === 'kr-senior-m') {
    item.geometry.computeBoundingBox();
    const end = item.geometry.boundingBox.min.y;
    const forward = new THREE.Vector3(0,0,1).applyQuaternion(root.quaternion);
    // The cache can last longer than an idle. On the first visible frame
    // the cane must already be in the moving crowd's recovery phase.
    root.visible = false;
    d.step(dt,1.1,undefined,{...a,_av:0,p:.75,gaitMode:1,fadeMode:null});
    const lifted = item.localToWorld(new THREE.Vector3(0,end,0));
    assert.ok(lifted.y - pos.y > .055, 'moving handoff reset the cane to idle');
    root.visible = true;
    for (const speed of [1.1,3.2]) {
      let support, held = 0, swung = false;
      for (let j=0; j<96; j++) {
        pos.addScaledVector(forward,speed*dt);
        a.x=pos.x; a.z=pos.z;
        tick(speed,false,3+j*dt);
        const tip = item.localToWorld(new THREE.Vector3(0,end,0));
        const h = tip.y - pos.y;
        assert.ok(h>0 && h<.12, 'cane tip clear of the ground');
        if (j<30) continue;
        if (h>.009) {
          support = null;
          if (h>.05) swung = true;
        } else if (support) {
          assert.ok(tip.distanceTo(support)<.01, 'planted cane slides');
          held++;
        } else support = tip;
      }
      assert.ok(held>4 && swung, 'plant, support and recover the cane each stride');
    }
  }
  a.sit = true;
  a.st = {seatHeight:.462};
  for (let j=0; j<21; j++) tick(0,true,3+j*dt);
  const floor = new THREE.Box3().setFromObject(item,true).min.y - pos.y;
  const gap = floor - (arch==='kr-senior-m'?0:a.st.seatHeight);
  assert.ok(gap>=0 && gap<.025,arch+' prop above the seat or through the ground');
  a.sit=false; a.st=null;
  for (let j=0; j<21; j++) tick(0,false,4+j*dt);
  a.gesture='phone';
  const thumb = () => bone('handheld-phone').worldToLocal(bone('Thumb3L').getWorldPosition(new THREE.Vector3()));
  for (let j=0; j<42; j++) tick(0,false,5+j*dt);
  const begin = thumb();
  for (let j=42; j<53; j++) tick(0,false,5+j*dt);
  const end = thumb();
  assert.ok(end.x<.037 && end.y>begin.y+.014 && end.z<-.0045, 'scroll one-handed');
  let freed = false;
  item.geometry.addEventListener('dispose',()=>{ freed=true; });
  d.dispose();
  assert.ok(freed);
}
rain.dispose();
console.log('[PASS] five carried props, shared umbrella, seated grip, one-handed scroll and disposal');
