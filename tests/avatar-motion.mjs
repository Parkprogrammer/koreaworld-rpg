// 아바타 절차 모션 시험과 모션 크리틱 (브라우저 없이): 실제 아바타 GLB 뼈대에 Idle 클립을 깔고 덧입힌 자세를 잰다
import { beginTalk } from '../public/npc/npc-life.js';
import fs from 'node:fs';
import * as THREE from 'three';
import assert from 'node:assert/strict';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { createMotion, PB, bindAnkles, switchClip, CLIP_V, clipRateOf, stepCitizenMotion, restoreGrip } from '../public/avatar/avatar-motion.js';

let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const load = async f => { const b = fs.readFileSync(new URL('../public/avatar-assets/' + f, import.meta.url)); return new Promise((r, j) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', r, j)); };

for (const body of ['m', 'f']) {
  const g = await load(`anims-${body}.glb`), model = g.scene, byN = new Map();
  model.traverse(o => o.name && byN.set(o.name, o));
  // 몸이 아무 방향을 봐도 같은 결과여야 하므로 비스듬히 돌려 둔다
  const root = new THREE.Group(), w = new THREE.Group(); root.rotation.y = 2.3; root.add(w); w.add(model);
  const mx = new THREE.AnimationMixer(model), clip = n => mx.clipAction(g.animations.find(a => a.name === n));
  const ac = { idle: clip('Idle'), walk: clip('Walk'), run: clip('Run') };
  const ins = { ac, pb: PB.map(n => byN.get(n)), m: model, w, wy: 0 };
  assert.ok(ins.pb.every(Boolean), body + ': every motion bone exists');
  ins.ankles = bindAnkles(ins.pb);
  const mot = createMotion(THREE, { random: rnd });
  const pq = ins.pb.map(b => b.quaternion.clone());
  const st = { mode: 'walk', onGround: true, vy: 0, yaw: 2.3 };
  const frame = (dt, spd = 0, rate = 1) => {
    ins.pb.forEach((b, i) => b.quaternion.copy(pq[i]));
    restoreGrip(ins);
    const { hold } = mot.step(dt, st, null, spd, !!st.lifeChat);
    switchClip(ins, hold ? 'idle' : mot.mo.running ? 'run' : mot.mo.moving ? 'walk' : 'idle', rate);
    mx.update(dt); ins.pb.forEach((b, i) => pq[i].copy(b.quaternion)); mot.overlay(ins);
    for (const b of ins.pb) assert.ok(Number.isFinite(b.quaternion.x + b.quaternion.y + b.quaternion.z + b.quaternion.w), 'finite rotation ' + b.name);
  };
  const run = (force, s, n = 30, spd = 0) => { mot.force = force; Object.assign(st, s); for (let i = 0; i < n; i++) frame(1 / 60, spd); return mot.critique(ins); };
  const ok = (c, what) => assert.deepEqual(c.issues, [], `${body} ${what}: ${JSON.stringify(c)}`);

  const idle = run(null, { onGround: true, vy: 0 }, 20);
  ok(idle, 'idle'); const sh = idle.shoulder;
  // 1) 점프에서 두 손이 같은 높이, 같은 앞뒤, 서로 반대쪽 (예전에는 한 손만 바깥으로 가고 다른 손은 몸 안으로 들어갔다)
  for (const v of [0, 2]) for (const [ph, vy] of [['takeoff', 6.5], ['apex', .3]]) {
    const c = run('jump:' + v, { onGround: false, vy }, 25);
    assert.ok(c.state.sym, `${body} jump${v} ${ph} is a symmetric pose`); ok(c, `jump${v} ${ph}`);
    const { L, R } = c.hands;
    assert.ok(Math.sign(L[0]) !== Math.sign(R[0]), `${body} jump${v} ${ph}: hands on both sides ${L} ${R}`);
    assert.ok(Math.min(Math.abs(L[0]), Math.abs(R[0])) > sh * .4, `${body} jump${v} ${ph}: no hand tucked into the body ${L} ${R}`);
    assert.ok(Math.abs(L[1] - R[1]) < sh * .4, `${body} jump${v} ${ph}: hands at the same height ${L} ${R}`);
    if (v === 2) assert.ok(L[1] > sh * 1.2 && R[1] > sh * 1.2, `${body} jump2: both hands up`);
    if (v === 0 && ph === 'takeoff') assert.ok(L[2] > sh * .6 && R[2] > sh * .6, `${body} jump0: arms swing forward`);
  }
  // 2) 달리며 뛰기: 앞발이 번갈아 바뀌고, 팔은 다리와 엇갈린다
  run(null, { onGround: true, vy: 0 }, 10, 7);
  let c = run(null, { onGround: false, vy: 6 }, 10, 7); const l0 = mot.mo.lead; assert.equal(mot.mo.jv, 1, 'running jump is a stride jump'); ok(c, 'stride jump');
  const fwdArm = mot.mo.lead === 0 ? c.hands.R : c.hands.L, backArm = mot.mo.lead === 0 ? c.hands.L : c.hands.R;
  assert.ok(fwdArm[2] > backArm[2] + sh * .4, `${body} stride: arm opposite the lead leg swings forward`);
  run(null, { onGround: true, vy: -6 }, 30, 0); run(null, { onGround: false, vy: 6 }, 5, 7);
  assert.notEqual(mot.mo.lead, l0, 'lead leg alternates'); run(null, { onGround: true, vy: 0 }, 40);
  // 3) 낙하, 착지, 앉기: 손이 몸통,머리에 파고들지 않는다
  for (const [f, s] of [['fall', { onGround: false, vy: -8 }], ['land', { onGround: true, vy: 0 }], ['sit', { onGround: true, vy: 0 }]]) {
    for (let k = 0; k < 4; k++) ok(run(f, s, 9), f);
    run(null, { onGround: true, vy: 0 }, 40);
  }
  // 4) 잔동작마다 처음부터 끝까지 크리틱 통과, 그리고 동작이 뜻한 대로
  const near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const k of mot.fidgets) {
    run(null, { onGround: true, vy: 0 }, 60); mot.mo.fid = null;
    for (let i = 0; i < 10; i++) {
      c = run('fidget:' + k, { onGround: true, vy: 0 }, 12); ok(c, 'fidget ' + k + ' t' + i);
      if (i === 5) {
        const { L, R } = c.hands;
        if (k === 'stretch') assert.ok(L[1] > sh * 1.8 && R[1] > sh * 1.8, `${body} stretch: both hands high ${L} ${R}`);
        if (k === 'scratch') assert.ok(R[1] > sh * 1.1, `${body} scratch: right hand up at the head ${R}`);
        if (k === 'watch') assert.ok(L[2] > sh * .5 && L[1] > -sh * .3, `${body} watch: left wrist held up in front ${L}`);
        if (k === 'rub') assert.ok(near(L, R) < sh * .5 && L[2] > sh * .45, `${body} rub: hands together in front ${L} ${R}`);
      }
    }
  }
  // 5) 그냥 서 있으면 스스로 잔동작을 고르고, 같은 동작을 연달아 하지 않고, 걸으면 바로 멈춘다
  mot.force = null; mot.mo.fid = null; const seen = []; let last = null;
  for (let i = 0; i < 60 * 70; i++) { frame(1 / 60, 0); const k = mot.mo.fid?.k || null; if (k && k !== last) seen.push(k); last = k; }
  assert.ok(new Set(seen).size >= 4, `${body}: idle shows varied fidgets ${seen}`);
  for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1], 'no immediate repeat');
  for (let i = 0; i < 30; i++) frame(1 / 60, 1.4);
  assert.equal(mot.mo.fid, null, 'walking cancels a fidget');
  const before = ac.walk.time / ac.walk.getClip().duration;
  frame(0, 6);
  assert.ok(Math.abs(ac.run.time / ac.run.getClip().duration - (before + .4) % 1) < 1e-6);
  const foot = new THREE.Vector3(), ankle = new THREE.Vector3();
  for (const hz of [30, 60, 120]) for (let i = 0; i < hz * 4; i++) {
    frame(1 / hz, i < hz ? 6 : i < hz * 2 ? 2.7 : i < hz * 3 ? 1.4 : 0);
    if (i === hz + 1) assert.equal(ins.cl, 'run', 'no clip chatter near threshold');
    if (i === hz * 2 + 1) assert.equal(ins.cl, 'walk');
    for (let k = 0; k < 2; k++) {
      ins.pb[10 + k].getWorldPosition(foot);
      ins.pb[6 + k].localToWorld(ankle.copy(ins.ankles[k]));
      assert.ok(foot.distanceTo(ankle) < 1e-5, 'ankle stays connected through crossfade');
    }
  }
  // Same idle sample, before and during the player's acknowledgement.
  // Compare actual world angles so a lean lost at the head is visible.
  const headQ = () => ins.pb[9].getWorldQuaternion(new THREE.Quaternion());
  run('fidget:phone', {}, 65);
  assert.ok(ins.phone.visible);
  run(null, { lifeChat: { yaw: .5, nod: 0 } }, 25);
  assert.ok(!ins.phone.visible && mot.mo.listenYaw > .45, 'put the phone away before listening');
  run(null, { lifeChat: { yaw: 0, nod: 0 } }, 36);
  const listen = headQ();
  st.lifeChat.nod = 1;
  frame(0);
  const peakNod = headQ(), diff = peakNod.clone().multiply(listen.invert());
  const pitch = 2 * Math.asin(diff.x * Math.cos(st.yaw) - diff.z * Math.sin(st.yaw));
  assert.ok(pitch > .18 && pitch < .21, body + ' listener nods downward with torso and neck');
  st.lifeChat = false;
  frame(1/60, 1.4);
  assert.ok(peakNod.angleTo(headQ()) < .2, 'no head snap when the player takes over');
  run(null, {}, 42, 1.4);
  assert.ok(!mot.mo.listenYaw && !mot.mo.listenNod, 'no lingering nod while walking');
  run(null, {}, 42);
  // Same idle sample. A tall listener looks down, a short listener looks up.
  const tall = body === 'm', profile = { body, heightM: tall ? 1.9 : 1.5 };
  const partner = { npc: {}, x: 1.5, y: 0, z: 0, hM: tall ? 1.5 : 1.9 };
  const level = beginTalk(partner, {x:0,y:0,z:0}, 20, 'hi', null, null, profile);
  run(null, { lifeChat: level.focus }, 60);
  const aimed = headQ();
  mot.mo.listenPitch = 0;
  frame(0);
  const tilt = aimed.multiply(headQ().invert());
  const angleY = 2 * Math.asin(tilt.x * Math.cos(st.yaw) - tilt.z * Math.sin(st.yaw));
  assert.ok(tall ? angleY > .1 : angleY < -.21, 'head tilt follows the height difference');
  level.release();
  st.lifeChat = false;
  // Use the same timer as auto life. Follow both shoe centres through the
  // turn in world space, including an interruption halfway through a step.
  const shoe = i => ins.pb[10+i].localToWorld(new THREE.Vector3(0,.12,.022));
  for (const [hz, arc, cut] of [[30,3.13,0], [60,-3.13,.47], [120,-.88,0]]) {
    const start = st.yaw, angle = start + arc, dt = 1/hz;
    const peer = {npc:{}, x:Math.sin(angle), y:0, z:Math.cos(angle)};
    const talk = beginTalk(peer, {x:0,y:0,z:0}, 20, 'hi', null, 'reply');
    st.lifeChat = talk.focus;
    let prev = [shoe(0),shoe(1)], slip = 0, lifted = 0;
    const floor = prev.map(v => v.y);
    for (let f = 1; f <= 2*hz; f++) {
      if (cut && f/hz >= cut) { talk.release(); st.lifeChat = false; }
      talk.update(20-f/hz, st, dt);
      root.rotation.y = st.yaw;
      frame(dt);
      const feet = [shoe(0),shoe(1)];
      slip += Math.min(...feet.map((v,i) => Math.hypot(v.x-prev[i].x,v.z-prev[i].z)));
      assert.ok(feet[0].distanceTo(feet[1]) > .18, 'shoes keep separate');
      const heights = feet.map((v,i) => v.y-floor[i]);
      assert.ok(Math.abs(Math.min(...heights)) < .003, 'one shoe remains planted');
      for (let i = 0; i < 2; i++) if (heights[i] > .015) lifted |= 1 << i;
      prev = feet;
    }
    assert.ok(slip < .02 && lifted === 3, body + ' pivot keeps its support foot: ' + slip);
    assert.ok(!mot.mo.pivot && !w.position.x, 'no residual weight shift');
    talk.release(); st.lifeChat = false;
  }
  st.yaw = root.rotation.y = 2.3;
  run(null, {}, 42);
  // Stop on either side of the stride. The walk/idle crossfade used to
  // swap both feet at once before the actual turn even started.
  const priorSeed = seed; // Preserve the independent idle sample on the next rig.
  for (const [hz,speed,cut] of [[60,1.4,0],[15,2.1,0],[30,2.1,.17],[30,1.4,.28]]) {
    const dt = 1 / hz, start = st.yaw, aim = start + 1.2;
    const role = { npc: {}, x: Math.sin(aim), y: 0, z: Math.cos(aim), hM: 1.7 };
    for (let j=0; j<hz; j++) frame(dt,speed,clipRateOf(body,speed,0,1));
    const exchange = beginTalk(role,{x:0,y:0,z:0},20,'hi',null,'reply',profile);
    st.lifeChat = exchange.focus;
    let prev = [shoe(0),shoe(1)], slip = 0, restart = 0;
    for (let j=1; j<=2*hz; j++) {
      const resumed = cut && j/hz >= cut;
      if (resumed) { exchange.release(); st.lifeChat = false; }
      root.rotation.y = st.yaw;
      frame(dt,resumed ? speed : 0,resumed ? clipRateOf(body,speed,0,1) : 1);
      const soles = [shoe(0),shoe(1)];
      if (!resumed && j/hz <= .4) {
        slip += Math.min(...soles.map((v,i) => Math.hypot(v.x-prev[i].x,v.z-prev[i].z)));
        assert.ok(soles[0].distanceTo(soles[1]) > .11, 'keep the landing step clear');
      }
      if (resumed) {
        assert.equal(ins.cl,'walk','resume without waiting for the landing');
        // Include the player translation in the first steps after manual input.
        if (j/hz < cut+.2) restart += Math.min(...soles.map((v,i) =>
          Math.hypot(v.x-prev[i].x + Math.sin(start)*speed*dt, v.z-prev[i].z + Math.cos(start)*speed*dt)));
      }
      prev = soles;
      exchange.update(20-j/hz,st,dt);
    }
    assert.ok(restart < .24, body + ' take up the stride without swapping both feet: ' + restart);
    assert.ok(slip < .025, body + ' stop keeps a planted shoe: ' + slip);
    assert.ok(!mot.mo.arrive && Math.abs(st.yaw - (cut ? start : aim)) < .01);
    exchange.release(); st.lifeChat = false;
    run(null, {}, 42);
  }
  st.yaw = root.rotation.y = 2.3;
  // On a hard reversal both soles used to stay on the ground as the
  // entire wide rig spun around. Sample the player controller's first turn.
  if (body === 'm') {
    const dt = 1/120, width = 1.18 * 1.04, speed = 1.4, start = st.yaw;
    const rate = clipRateOf(body,speed,0,width);
    w.scale.set(width,1.04,width);
    for (let j=0; j<120; j++) frame(dt,speed,rate);
    const exchange = beginTalk(partner,{x:0,y:0,z:0},20,'hi',null,'reply',profile);
    st.lifeChat = exchange.focus;
    for (let j=1; j<=25; j++) { frame(dt); exchange.update(20-j*dt,st,dt); }
    exchange.release(); st.lifeChat = false;
    let prev = [shoe(0),shoe(1)], slide = 0, lift = 0;
    const floor = Math.min(...prev.map(v=>v.y));
    for (let j=0; j<24; j++) {
      st.yaw += (start + Math.PI - st.yaw) * 12 * dt;
      root.rotation.y = st.yaw;
      frame(dt,speed,rate);
      const feet = [shoe(0),shoe(1)];
      assert.equal(ins.cl,'walk');
      slide += Math.min(...feet.map((v,i) =>
        Math.hypot(v.x-prev[i].x - Math.sin(start)*speed*dt, v.z-prev[i].z - Math.cos(start)*speed*dt)));
      if (j<12) lift = Math.max(lift,...feet.map(v=>v.y-floor));
      prev = feet;
    }
    assert.ok(slide < .8 && lift > .06, 'a reversal clears one shoe: ' + [slide,lift]);
    w.scale.setScalar(1);
    st.yaw = root.rotation.y = start;
    run(null,{},42);
  }
  seed = priorSeed;
  // Exercise the real close-citizen path at street coordinates, including
  // the phone's alignment with the hand, screen movement, and interruption.
  Object.assign(ins, { mx, p: { body }, sh: [], sc0: 1 });
  w.position.set(2341, 28, -1081);
  const a = { gesture: 'phone', yaw: 2.3, gaitMode: 0 };
  const step = frames => {
    for (let j = 0; j < frames; j++) stepCitizenMotion(THREE, ins, 1 / 60, 0, undefined, a);
  };
  const thumb = ['Thumb1L', 'Thumb2L', 'Thumb3L'].map(name => byN.get(name));
  const thumbBase = thumb[0].quaternion.clone();
  step(75);
  const phone = ins.phone, v = new THREE.Vector3();
  assert.ok(phone.visible && phone.parent === w && phone.userData.scroll === 0);
  const local = bone => phone.worldToLocal(bone.getWorldPosition(v)).clone();
  const tip = byN.get('Index3R'), start = local(tip);
  // Re-solve the same frame at the narrowest and widest body settings.
  // The handset and the rig share the scale, so finger placement in screen
  // coordinates should not depend on the citizen's build.
  // The supporting thumb clears the side of the case, then turns inward.
  // Contact of the actual deformed skin is checked by critic:motion.
  const checkGrip = () => {
    const [base, joint, pad] = thumb.map(local);
    assert.ok(joint.x > .037 && pad.x < joint.x && pad.x > 0 && pad.y > 0 && pad.z < -.0045,
      body + ' thumb wraps over the upper right rim');
    assert.ok(joint.clone().sub(base).angleTo(pad.clone().sub(joint)) < Math.PI / 2,
      body + ' thumb bent back on itself');
    for (const name of ['Middle', 'Ring', 'Pinky']) {
      assert.ok(local(byN.get(name + '3R')).x < -.04, name + ' must clear the side of the phone');
    }
    const support = local(byN.get('Index3L'));
    assert.ok(Math.abs(support.x) < .037 && Math.abs(support.y) < .075 && support.z > .0045,
      body + ' left hand supports the back of the phone');
  };
  const scale = w.scale.clone();
  for (const width of [.88, 1.18, 1]) {
    w.scale.set(width * scale.x, scale.y, width * scale.z);
    const build = w.scale.clone();
    stepCitizenMotion(THREE, ins, 0, 0, undefined, a);
    checkGrip();
    assert.ok(w.scale.equals(build), 'preserve citizen dimensions');
    assert.ok(local(tip).distanceTo(start) < .001, body + ' finger misses the screen at width ' + width);
  }
  const head = local(ins.pb[9]);
  assert.ok(head.length() > .22 && head.length() < .5, 'screen at reading distance');
  assert.ok(head.z < 0 && local(ins.pb[12]).length() < .13, 'screen faces reader and sits in reach');
  const y0 = phone.geometry.attributes.position.getY(phone.userData.rows + 18);
  step(31);
  checkGrip();
  assert.ok(local(tip).y > start.y + .025, 'index scrolls up');
  step(9);
  assert.ok(local(tip).z < start.z - .007, 'finger lifts clear on its return stroke');
  step(106);
  checkGrip();
  assert.equal(phone.userData.scroll, 2);
  assert.ok(phone.geometry.attributes.position.getY(phone.userData.rows + 18) > y0 + .04, 'screen follows swipes');
  step(120);
  assert.equal(phone.visible, false, 'phone put away after one look');
  a.gesture = 'none'; step(3); a.gesture = 'phone';
  const holdingFinger = byN.get('Index3L');
  const lastFinger = holdingFinger.getWorldPosition(new THREE.Vector3());
  for (let frame=0; frame<50; frame++) {
    step(1);
    holdingFinger.getWorldPosition(v);
    assert.ok(lastFinger.distanceTo(v) < .075, body + ' grip snaps while taking out phone at ' + frame);
    lastFinger.copy(v);
  }
  assert.ok(phone === ins.phone && phone.visible, 'reuse the phone');
  a.gesture = 'none'; step(35);
  assert.ok(!phone.visible && !ins.citizenMotion.mo.fid, 'interrupt for conversation or crossing');
  Object.assign(a, partner);
  const exchange = beginTalk(a, {x:0,y:0,z:0}, 20, 'hi', null, null, profile);
  step(60);
  const peerPitch = ins.citizenMotion.mo.listenPitch;
  assert.ok(tall ? peerPitch < -.21 : peerPitch > .1, 'the other person looks back');
  exchange.release();
  step(65);
  assert.ok(!a.chatGaze && !ins.citizenMotion.mo.listenPitch, 'no inherited gaze on the cached rig');
  // The idle clip drives the other two joints. This unkeyed joint must return to rest.
  assert.ok(thumb[0].quaternion.equals(thumbBase), 'release supporting thumb after interruption');
  // 짝다리: 오래 가만히 서 있으면 한쪽 무릎이 굽었다가 몇 초 뒤 반대쪽으로 바뀐다
  {
    mot.force = null; Object.assign(st, { onGround: true, vy: 0 }); st.lifeChat = false;
    const kn = i => 2 * Math.acos(Math.min(1, Math.abs(ins.pb[6 + i].quaternion.w)));
    let pos = 0, neg = 0;
    for (let f = 0; f < 60 * 30; f++) { frame(1 / 60); if (f > 60 * 5 && f % 30 === 0) { const d = kn(0) - kn(1); if (d > .04) pos++; if (d < -.04) neg++; } }
    assert.ok(pos > 3 && neg > 3, body + ' weight shifts from leg to leg while standing ' + pos + '/' + neg);
  }
  console.log(`avatar-motion ${body}: ok (${new Set(seen).size} kinds of fidget in 70 s: ${[...new Set(seen)].join(", ")})`);
}

// 6) 발 미끄러짐 크리틱: 클립의 제 속도를 다시 재서 CLIP_V와 맞는지, 플레이어 걷기 1.4, 달리기 5 m/s에서 재생 속도를 곱한 발 속도가 실제 속도와 5% 안인지
for (const body of ['m', 'f']) {
  const g = await load(`anims-${body}.glb`), model = g.scene; model.updateMatrixWorld(true);
  const hv = new THREE.Vector3(); model.getObjectByName('Head').getWorldPosition(hv); const sc = (body === 'f' ? 1.61 : 1.74) * .87 / hv.y;
  ['Walk', 'Run'].forEach((name, run) => {
    const cl = g.animations.find(a => a.name === name), mx = new THREE.AnimationMixer(model); mx.clipAction(cl).play();
    const N = 240, dt = cl.duration / N, S = [];
    for (const fn of ['FootL', 'FootR']) {
      const f = model.getObjectByName(fn), P = [];
      for (let i = 0; i <= N; i++) { mx.setTime(i * dt); model.updateMatrixWorld(true); const v = new THREE.Vector3(); f.getWorldPosition(v); P.push(v.multiplyScalar(sc)); }
      const lo = Math.min(...P.map(p => p.y)); for (let i = 0; i < N; i++) if (P[i].y < lo + .015 && P[i + 1].y < lo + .015) S.push(-(P[i + 1].z - P[i].z) / dt);
    }
    S.sort((a, b) => a - b); const v = S[S.length >> 1];
    assert.ok(Math.abs(v / CLIP_V[body][run] - 1) < .05, `${body} ${name} natural speed ${v.toFixed(2)} vs CLIP_V ${CLIP_V[body][run]}`);
    const spd = run ? 5 : 1.4, foot = v * clipRateOf(body, spd, run);
    assert.ok(Math.abs(foot / spd - 1) < .05, `${body} ${name}: feet ${foot.toFixed(2)} m/s at body ${spd} m/s (sliding)`);
  });
}
console.log('avatar-motion foot slip: walk 1.4 and run 5 m/s within 5%');

// 7) 보행 → 왼손 인사 → 대기. 플레이어 타이머는 여성의 긴 클립보다 먼저 끝난다.
for (const body of ['m', 'f']) {
  const { scene, animations } = await load(`anims-${body}.glb`);
  const bone = name => scene.getObjectByName(name), point = name => bone(name).getWorldPosition(new THREE.Vector3());
  const sc = (body === 'f' ? 1.61 : 1.74) * .87 / point('Head').y;
  const mx = new THREE.AnimationMixer(scene), ac = Object.fromEntries(animations.map(c => [c.name.toLowerCase(), mx.clipAction(c)]));
  ac.wave.setLoop(THREE.LoopOnce, 1);
  for (const duration of [1.6, 2.2]) {
    const ins = { ac }, label = body + ' Wave ' + duration;
    let last, peak = 0, step = 0, changes = 0, sign = 0, extreme;
    for (let j = -60; j <= 144; j++) {
      const t = j / 60;
      switchClip(ins, t < 0 ? 'walk' : t < duration ? 'wave' : 'idle', 1, 1 / 60);
      mx.update(1 / 60);
      if (t < 0) continue;
      const hand = point('WristL').multiplyScalar(sc);
      if (last) step = Math.max(step, last.distanceTo(hand));
      last = hand;
      peak = Math.max(peak, hand.x);
      if (t > .24) assert.ok(-point('Middle3R').x * sc > .16, label + ' free hand pulled across hips');
      if (t < .50 || t > 1.12) continue;
      const palm = new THREE.Vector3(0, 0, -1).transformDirection(bone('WristL').matrixWorld);
      assert.ok(palm.z > .8 && (point('Middle3L').y - point('Head').y) * sc > .08, label + ' show palm to listener');
      // Ignore small wrist jitter when counting changes of direction.
      extreme ??= hand.x;
      if ((hand.x - extreme) * sign > 0) extreme = hand.x;
      if (Math.abs(hand.x - extreme) > .05) {
        sign = Math.sign(hand.x - extreme);
        changes++;
        extreme = hand.x;
      }
    }
    assert.ok(peak < .39 && step < .055, label + ' wide sweep or snap during fade ' + [peak, step]);
    assert.ok(changes >= 3, label + ' two distinct greetings');
    mx.stopAllAction();
  }
}
