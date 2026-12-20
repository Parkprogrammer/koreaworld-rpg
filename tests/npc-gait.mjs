import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { idleCue, stepGait, stepPosture, writeFade, blendPoses } from '../public/npc/gait.js';
import { getArchetypeCadence } from '../public/npc/core.js';
import { faceGuest, seeGuest } from '../public/npc/citizen-ties.js';
import { PB, bindAnkles, stepCitizenMotion, restoreGrip } from '../public/avatar/avatar-motion.js';
import { create } from '../public/npc/npc-geo.js';
import { create as places } from '../public/npc/npc-places.js';
import { rainWalk } from '../public/npc/walking.js';

const tpl = JSON.parse(fs.readFileSync('public/data/npc/templates.json'));
const previous = new THREE.InstancedBufferAttribute(new Float32Array(4), 4);
for (const [index, arch] of tpl.ar.entries()) for (const hz of [30, 60, 120]) {
  const a = { p: .25, arch, hs: 1.07, wf: .95 }, dt = 1 / hz;
  const stride = getArchetypeCadence(arch).strideLen * a.hs * a.wf;
  for (let i = 0; i < hz; i++) stepGait(a, stride * dt, dt, true);
  assert.ok(Math.abs(a.p - .25) < 1e-6);
  assert.equal(a.gaitMode, 1);
  stepGait(a, 3 * dt, dt, true);
  assert.equal(a.gaitMode, 2);
  stepGait(a, 2.4 * dt, dt, true);
  assert.equal(a.gaitMode, 2, 'no chatter around the walk/run threshold');
  for (let i=0; i<hz; i++) stepGait(a, 3 * dt, dt, true);
  stepGait(a, 0, dt, false);
  stepGait(a, 3 * dt, dt, true);
  writeFade(a, previous, 0, index);
  assert.ok(previous.getZ(0) < .15, 'an interrupted stop keeps the running pose');
  stepGait(a, 0, dt, false);
  stepGait(a, stride * dt, dt, true);
  assert.equal(a.fadeMode, 2, 'decelerating through a pivot keeps the dominant running pose');
  for (let i = 0; i < hz; i++) stepGait(a, stride * dt, dt, true);
  const foot = a.p;
  for (const mode of [-3, -2, -1, 0]) {
    let last = 1;
    for (let i = 0; i < hz; i++) {
      stepGait(a, 0, dt, false, mode);
      assert.equal(a.p, foot, 'idle poses keep support leg phase');
      assert.equal(a.gaitSpeed, 0);
      writeFade(a, previous, 0, index);
      const weight = previous.getZ(0);
      assert.ok(weight <= last && weight >= 0);
      if (!i) assert.ok(weight > .8 && weight < 1);
      if (weight) for (const row of [previous.getX(0), previous.getY(0)]) {
        assert.ok(row >= index * 48 && row < (index + 1) * 48, 'never sample another skeleton');
      }
      last = weight;
    }
    assert.equal(last, 0);
  }
}
const sh = { vertexShader: THREE.ShaderLib.standard.vertexShader };
for (const [key, value] of tpl.ui.gl.slice(0, 4)) sh.vertexShader = sh.vertexShader.replace(key, value);
const geo = create(THREE);
blendPoses(sh); geo.blink(sh); geo.look(sh);
const shader = sh.vertexShader;
assert.match(shader, /attribute vec4 aFade;/);
assert.ok(shader.indexOf('if(aFade.z>0.') > shader.indexOf('bM(_b0,_y0'));
assert.ok(shader.indexOf('if(aFade.z>0.') < shader.indexOf('float _hq='));
assert.ok(shader.includes('float _pq=') && shader.includes('if(uv.y>5.)'));

const greeter = {x:0,y:0,z:0,yaw:0}, guest = {x:0,y:0,z:5};
assert.equal(seeGuest(greeter,guest,{hits:p=>p.z===1.5}),false);
assert.equal(seeGuest(greeter,{...guest,x:1},{hits:()=>false,kindAt:(x,z)=>z>3 && z<4 ? 1 : 2}),false);
assert.equal(seeGuest(greeter,{...guest,y:5},{}),false);
faceGuest(greeter,guest,8,.033,true,false);
assert.equal(greeter.nodAt,8);
faceGuest(greeter,guest,9,.033,false,false);
assert.ok(!greeter.wv,'a nod counts, no second greeting as the rain stops');

const scene = new THREE.Scene();
const props = await places({ getJ: async p => JSON.parse(fs.readFileSync('public/'+p)), scene, THREE,
  toX:x=>x, toZ:z=>z, wx:()=> 'rain', ok:()=>true, ar:{} });
props.props([],true);
const umbrella = scene.children[0], matrix = new THREE.Matrix4();
for (const body of ['m', 'f']) {
  const buf = fs.readFileSync('public/avatar-assets/anims-' + body + '.glb');
  const gltf = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.length), '');
  const w = new THREE.Group(), m = gltf.scene, mx = new THREE.AnimationMixer(m);
  w.add(m); w.position.set(1320, 15, -211); w.rotation.y = 1.7;
  const pos = w.position.clone(), rot = w.quaternion.clone();
  const ac = Object.fromEntries(gltf.animations.map(c => [c.name.toLowerCase(), mx.clipAction(c)]));
  const pb = PB.map(name => m.getObjectByName(name));
  const ins = { m, w, mx, ac, pb, ankles: bindAnkles(pb), p: { body }, sh: [], sc0: 1 };
  const foot = new THREE.Vector3(), ankle = new THREE.Vector3();
  const sc = (body === 'f' ? 1.61 : 1.74) * .87 / (pb[9].getWorldPosition(foot).y - pos.y);
  // Actual street rig, including its world origin and non-uniform scale.
  const shoe = i => pb[10+i].localToWorld(new THREE.Vector3(0,.12,.022));
  for (const [hz,angle,cut,width] of [[30,3.04,0,1], [60,-3.1,0,1.14], [30,-1.52,.43,.84],[120,.97,0,1],[16,-1.78,0,1.21]]) {
    const a = { x:pos.x, y:pos.y, z:pos.z, _gy:pos.y, yaw:1.7, gaitMode:0, gesture:'none' };
    const p = {x:pos.x+5.5*Math.sin(1.7+angle), z:pos.z+5.5*Math.cos(1.7+angle)};
    const tick=()=>{
      w.scale.set(width,1,width); w.rotation.y=a.yaw; w.position.copy(pos);
      stepCitizenMotion(THREE,ins,1/hz,0,a.wv>0 ? 'wave' : undefined,a);
    };
    for(let i=0;i<hz*.5;i++) tick();
    let prev=[shoe(0),shoe(1)], slip=0, worst=0, floor=prev.map(v=>v.y), lift=0, gap=10;
    for(let f=1;f<=hz*2;f++){
      if (cut && f/hz >= cut) a.meetTurn=null;
      else faceGuest(a,p,f/hz,1/hz,false,false);
      tick();
      const feet=[shoe(0),shoe(1)];
      slip+=Math.min(...feet.map((v,i)=>Math.hypot(v.x-prev[i].x,v.z-prev[i].z)));
      gap=Math.min(gap,feet[0].distanceTo(feet[1]));
      const dy=feet.map((v,i)=>v.y-floor[i]);
      worst=Math.max(worst,Math.abs(Math.min(...dy)));
      for(let i=0;i<2;i++) if(dy[i]>.015) lift|=1<<i;
      prev=feet;
    }
    console.log(body,hz,angle,'planted slip, floor, gap (mm)',...[slip,worst,gap].map(v=>Math.round(v*1000)),lift);
    assert.ok(slip<.02 && lift===3 && worst<.003 && gap>.18, 'the waiting citizen steps, never spins on both soles');
    assert.ok(!ins.citizenMotion.mo.pivot);
    w.scale.setScalar(1);w.position.copy(pos);w.rotation.y=1.7;
  }
  // A single frame at rest while yielding must not restart the walking clip.
  const step = gaitMode => stepCitizenMotion(THREE, ins, 1/60, 1.35 * gaitMode, undefined,
    { yaw: 1.7, gaitMode, gesture: 'none' });
  for (let i = 0; i < 39; i++) step(1);
  step(0);
  const contacts = [pb[10],pb[11],pb[12],pb[13]];
  const last = contacts.map(b => b.getWorldPosition(new THREE.Vector3()));
  const previousTime = ac.walk.time;
  step(1);
  const jumps = contacts.map((b,i) => b.getWorldPosition(foot).distanceTo(last[i]));
  console.log(body, 'one-frame restart, feet and hands (m)', jumps.map(n => n.toFixed(3)));
  assert.ok(Math.max(...jumps) < .1 && ac.walk.time > previousTime);
  for (const mode of [0, 1, 0, 2, 1, 0, 1]) {
    step(mode);
    const sum = [ac.idle, ac.walk, ac.run].reduce((n, c) =>
      n + (c.isScheduled() ? c.getEffectiveWeight() : 0), 0);
    assert.ok(Math.abs(sum - 1) < .0001, 'poses stay normalized through interrupted transitions');
  }
  for (const [key, gaitMode, speed] of [['idle', 0, 0], ['walk', 1, 1.35], ['run', 2, 3.4], ['wave', -3, 0]]) {
    const agent = { hdY: .62, pq: .82, yaw: 1.7, gaitMode };
    for (let i = 0; i < 45; i++) {
      stepCitizenMotion(THREE, ins, 1 / 60, speed, key === 'wave' ? key : undefined, agent);
      assert.equal(ins.cl, key);
      assert.ok(w.position.equals(pos) && w.quaternion.equals(rot), 'preserve street transform');
      for (let k = 0; k < 2; k++) {
        pb[10 + k].getWorldPosition(foot);
        pb[6 + k].localToWorld(ankle.copy(ins.ankles[k]));
        assert.ok(foot.distanceTo(ankle) < 1e-5, 'feet stay connected through a fade');
      }
    }
  }
  for (const side of [-1,1]) for (const offset of [.28,.44,.635]) {
    const top = new THREE.Vector3(offset * side,2.16,0).applyQuaternion(rot).add(pos);
    const citizen = {gaitMode:1,yaw:1.7,sharedCanopy:{...top,weight:1}};
    const grip = top.clone(); grip.y -= .77;
    const wrist = pb[side > 0 ? 12 : 13], suffix = side > 0 ? 'L' : 'R';
    const joints = ['Thumb','Index','Middle','Ring','Pinky'].map(name => wrist.getObjectByName(name+'3'+suffix));
    const palm = new THREE.Vector3(), target = new THREE.Vector3();
    let worst = 0, fingerGap = 0;
    for (let i = 0; i < 60; i++) {
      stepCitizenMotion(THREE, ins, 1/60, 1.4, undefined, citizen);
      // The shaft is held 24 to 29 mm behind the middle knuckle along
      // the hand, not through the wrist joint. Keep the same wrist tolerance.
      wrist.getWorldPosition(foot);
      wrist.localToWorld(palm.set(0,.123,-.029));
      target.subVectors(grip,palm).add(foot);
      worst = Math.max(worst,foot.distanceTo(target));
      for (const joint of joints) {
        joint.getWorldPosition(foot);
        fingerGap = Math.max(fingerGap,Math.hypot(foot.x-grip.x,foot.z-grip.z));
        assert.ok(foot.y < top.y && foot.y > top.y-.83, 'finger at shaft height');
      }
    }
    assert.ok(worst < .035, 'the nearer wrist follows the shaft through a walk cycle');
    assert.ok(fingerGap < .03, 'the thumb and fingers close around the shaft');
    const held = ins.rainArm.active;
    assert.ok(held.some(([b,q]) => b.quaternion.angleTo(q) > .3));
    restoreGrip(ins);
    for (const [b,q] of held) assert.ok(b.quaternion.equals(q), 'release hand before next clip');
  }
  const beats = JSON.parse(fs.readFileSync('public/data/npc/places.json')).k.umbrellaStride;
  assert.equal(beats.length,48);
  for (const width of [.82,1.2]) for (const side of [-1,1]) {
    const scale = w.scale.set(width,1,width).clone();
    const middle = m.getObjectByName('Middle3' + (side > 0 ? 'L' : 'R'));
    for (const [x,y,z] of beats) {
      const top = new THREE.Vector3(.21*side+x,2.09+y,.34+z).applyQuaternion(rot).add(pos);
      const soloCanopy = {...top,weight:1,solo:true};
      stepCitizenMotion(THREE,ins,1/48,1.4,undefined,{gaitMode:1,yaw:1.7,soloCanopy});
      assert.ok(w.scale.equals(scale), 'restore body proportions');
      middle.getWorldPosition(foot);
      assert.ok(foot.distanceTo(top.setY(top.y-.77)) < .03, 'grip follows the full solo stride');
    }
    stepCitizenMotion(THREE,ins,1/48,1.4,undefined,{gaitMode:1,yaw:1.7});
    assert.equal(ins.rainArm.active,null);
  }
  // Neither endpoint alone detects the old shaft through the face, the
  // half-strength grasp or the jump back across the head after stopping.
  const priorScale = w.scale.clone();
  // The trailing companion originally made the departing wrist whip
  // backwards while the supporting elbow folded onto the shoulder.
  for (const side of [-1,1]) for (const lag of [false,true]) {
    const width = body==='m' ? 1.2 : .82;
    w.scale.set(width,1,width);
    const pair = rainWalk(()=>true), dt = lag ? 1/30 : 1/60;
    const a = {...pos, yaw:1.7, hM:body==='m' ? 1.74 : 1.61, _walk:{}, npc:{uuid:'rain0', age:26}, p:.15};
    const peer = new THREE.Vector3(side*(lag?1.05:.9),0,lag?-.71:0).applyQuaternion(rot).add(pos);
    const move = new THREE.Vector3(0,0,1.4*dt).applyQuaternion(rot);
    const hands = [pb[12],pb[13]], prev = hands.map(()=>new THREE.Vector3());
    const fingers = ['Middle3L','Middle3R'].map(n=>m.getObjectByName(n));
    const top = new THREE.Vector3(), last = new THREE.Vector3();
    const upper = new THREE.Vector3(), lower = new THREE.Vector3(), elbow = new THREE.Vector3();
    const prevElbow = hands.map(()=>new THREE.Vector3()), axis = new THREE.Vector3();
    const poles = [.35,-.35].map(x=>new THREE.Vector3(x,-1,-.6).applyQuaternion(rot));
    let shared = false, returned = false;
    for (let i=0; i*dt<2.65; i++) {
      a._walk.x=a.x; a._walk.z=a.z;
      const walking = (a.gaitMode = i*dt<1.15 ? 1 : 0);
      if (walking) {
        a.x+=move.x; a.z+=move.z; a.p=(a.p+dt)%1;
        w.position.add(move); peer.add(move);
      }
      if (i) pair.step(a,peer,walking*move.x,walking*move.z,i*dt,dt);
      pair.place(peer);
      props.props([a],true,i*dt);
      stepCitizenMotion(THREE,ins,dt,walking*1.4,undefined,a);
      assert.equal(umbrella.count,1);
      umbrella.getMatrixAt(0,matrix);
      top.setFromMatrixPosition(matrix);
      if (i) assert.ok(top.distanceTo(last)<.10, 'no sudden jump on offering or taking back');
      last.copy(top);
      assert.ok(Math.hypot(top.x-a.x,top.z-a.z)>.25, 'carry the shaft clear of the face');
      assert.ok(fingers.some(b=>{
        b.getWorldPosition(foot);
        const down = top.y-foot.y;
        return down>.68 && down<.85 && Math.hypot(top.x-foot.x,top.z-foot.z)<.035;
      }), 'one hand stays on the actual handle throughout the pass');
      for (let j=0; j<2; j++) {
        hands[j].getWorldPosition(foot);
        if (ins.rainArm.other) assert.ok(Math.hypot(foot.x-a.x,foot.z-a.z)>.14, 'raise hand outside the torso');
        pb[2+j].getWorldPosition(elbow);
        pb[j].getWorldPosition(upper).sub(elbow);
        lower.subVectors(foot,elbow);
        assert.ok(upper.angleTo(lower)>.24, 'no collapsed elbow');
        axis.subVectors(lower,upper).normalize();
        upper.addScaledVector(axis,-upper.dot(axis));
        assert.ok(upper.dot(poles[j])<0, 'elbow stays on the outside of the shoulder to wrist line');
        if (i) {
          assert.ok(prev[j].distanceTo(foot)<5.25*dt, 'no instant arm switch');
          assert.ok(prevElbow[j].distanceTo(elbow)<4.25*dt, 'no elbow flip');
        }
        prevElbow[j].copy(elbow);
        prev[j].copy(foot);
      }
      const {active,other} = ins.rainArm;
      if (other) {
        restoreGrip(ins);
        for (const [b,q] of [...active,...other]) assert.ok(b.quaternion.equals(q), 'release both hands');
      }
      if (pair.cover===1 && a.passGrip?.t===1) {
        assert.ok(Math.hypot(top.x-peer.x,top.z-peer.z)<.831, 'keep the companion under the canopy');
        shared = true;
      }
      if (shared && !pair.cover && a.soloCanopy && !a.passGrip) returned = true;
    }
    assert.ok(shared && returned);
    props.props([a],false,2.65);
    assert.ok(!a.passGrip && a.soloCanopy && umbrella.count===1,'after the exchange close the solo canopy');
    props.props([a],false,4.65);
    assert.equal(umbrella.count,0,'fully closed umbrella returned to pool');
    assert.ok(!a.passGrip && !a.soloCanopy);
    restoreGrip(ins);
    w.position.copy(pos);
  }
  w.scale.copy(priorScale);
  // Compare a quiet acknowledgement to the exact same frame of the walk.
  // Checking nodAt alone misses both an invisible gesture and a sudden bow.
  const pitch = b => -Math.asin(b.getWorldDirection(foot).y);
  const lean = q => q < .5 ? -q * .14 : (q - .5) * .44;
  for (const [stoop,lift] of [[0,0],[.95,0],[0,.6],[0,.98]]) {
    const a = { yaw:1.7, hdY:1.05, gaitMode:1, gesture:'none', nodAt:7 };
    const base = stepPosture(a, 6.9, stoop, lift);
    let last = 0, crowd = lean(base), peak = 0;
    for (let f = 0; f <= 40; f++) {
      const q = stepPosture(a, 7 + f/60, stoop, lift);
      assert.equal(a.pq, base, 'keep the underlying mood');
      assert.ok(q >= 0 && q < 1 && Math.abs(lean(q)-crowd) < .015, 'continuous crowd lean');
      crowd = lean(q);
      stepCitizenMotion(THREE,ins,1/60,1.4,undefined,{ ...a, nodWeight:0 });
      const h = pitch(pb[9]), t = pitch(pb[8]);
      pb[10].getWorldPosition(ankle);
      stepCitizenMotion(THREE,ins,0,1.4,undefined,a);
      const angle = pitch(pb[9]) - h;
      peak = Math.max(peak,angle);
      assert.ok(Math.abs(angle-last) < .025 && Math.abs(pitch(pb[8])-t) < .05, 'small smooth nod, stable torso');
      assert.ok(pb[10].getWorldPosition(foot).distanceTo(ankle) < 1e-5, 'nod does not move the support foot');
      last = angle;
    }
    assert.ok(peak > .14 && peak < .25 && Math.abs(last) < 1e-5, body + ' nod settles back to the walk');
    assert.equal(a.nodWeight,0);
  }
  // A hidden double is promoted mid-step, including repeated cache hits.
  for (const hz of [30, 60]) {
    const dt = 1 / hz;
    const point = b => w.worldToLocal(pb[b].getWorldPosition(new THREE.Vector3()));
    const a = { yaw:1.7, gesture:'none', arch:body === 'm' ? 'kr-office-m' : 'kr-office-f', hs:1 };
    for (const mode of [1, 2]) for (const phase of [.06, .56]) {
      w.visible = false;
      a._av = 0; a.p = phase; a.gaitMode = mode;
      const speed = mode === 1 ? 1.35 : 3.4;
      stepCitizenMotion(THREE, ins, dt, speed, undefined, a);
      const gap = point(10).z - point(11).z;
      assert.ok((phase < .5 ? gap : -gap) > .25, body + ' keep the leading foot ' + mode + ' ' + gap);
      w.visible = true;
      a._av = 1;
      for (let j = 0; j < hz; j++) {
        stepGait(a, speed * dt, dt, true);
        stepCitizenMotion(THREE, ins, dt, speed, undefined, a);
      }
      const action = mode === 1 ? ac.walk : ac.run;
      const phaseOut = (action.time / action.getClip().duration + (mode === 2 ? .6 : 0)) % 1;
      assert.ok(Math.abs(phaseOut - a.p) < 1e-6, 'keep the crowd in step when leaving');
    }
    for (let j = 1; j <= hz * 1.8; j++) {
      const phase = stepGait(a, 0, dt, false, -3);
      if (a.gaitMode === -3) assert.ok(phase >= 0 && phase <= .75);
      if (j === Math.round(.7 * hz) || j === Math.round(1.8 * hz)) {
        w.visible = false;
        stepCitizenMotion(THREE, ins, dt, 0, 'wave', a);
        const gap = point(12).y - point(9).y;
        assert.ok(j < hz ? gap > -.07 : gap < -.35, 'inherit wave time ' + j + ' ' + gap);
        w.visible = true;
      }
    }
  }
  // Move the actual rig in world space. A raw clip at average height misses
  // both forward skating on short strides and backward sliding on long ones.
  const forward = w.getWorldDirection(new THREE.Vector3());
  const walker = { yaw:1.7, gaitMode:1, gesture:'none' };
  ins.sc0 = sc;
  for (const [height,width,speed] of [[1.08,1.18,.7],[.92,.88,1.8]]) {
    w.scale.set(sc * height * width, sc * height, sc * height * width);
    const rows = [[],[]];
    for (let frame=0; frame<160; frame++) {
      w.position.addScaledVector(forward,speed / 30);
      stepCitizenMotion(THREE,ins,1/30,speed,undefined,walker);
      if (frame>10) rows.forEach((row,k) => row.push(pb[10+k].getWorldPosition(new THREE.Vector3())));
    }
    for (const row of rows) {
      const planted = Math.min(...row.map(p => p.y)) + .015;
      let start = 0, count = 0;
      for (let j=0; j<row.length; j++) {
        if (row[j].y < planted) continue;
        if (start && j-start > 4) {
          const drift = row[j-1].dot(forward) - row[start].dot(forward);
          assert.ok(Math.abs(drift) < .035, body+' planted foot slid '+drift+' m at '+speed+' m/s');
          count++;
        }
        start = j+1;
      }
      assert.ok(count, 'sample at least one complete stance on each side');
    }
  }
}
console.log('npc-gait ok: 9 crowd rigs at 30/60/120 Hz, both close avatar rigs');

for (const hz of [30, 60, 120]) {
  const a = { hs0: 413, wt: 8, ph: true, npc: { age: 35 } };
  const cue = (busy = false) => a.gesture = idleCue(a, 1 / hz, busy, false, 13);
  for (let i = 0; i < hz * 5; i++) assert.equal(cue(), 'phone');
  for (let i = 0; i < hz; i++) cue();
  assert.equal(a.gesture, 'none');
  assert.equal(a.wt, 8);
  cue(true);
  assert.notEqual(cue(), 'phone');
  a.xg = 1;
  assert.equal(cue(), 'none');
}
const rest = (data, wet = false) => idleCue({ wt: 7, hs0: 1, ...data }, .02, false, wet, 13);
assert.equal(rest({ ph: true, wt: 1 }), 'none');
assert.equal(rest({ activity: 'park_leisure' }), 'shade');
assert.equal(rest({ activity: 'commute_transit' }), 'watch');
assert.notEqual(rest({ ph: true }, true), 'phone');
assert.notEqual(rest({ ph: true, npc: { age: 8 } }), 'phone');
assert.equal(rest({ sit: true }), 'none');
const arrivals = new Set();
for (let i = 0; i < 32; i++) {
  const a = { hs0: i, wt: 1e9, ph: true };
  assert.equal(idleCue(a, .01, false, false, 13), 'none');
  arrivals.add(a.restIn);
}
assert.ok(arrivals.size > 15);
console.log('[PASS] staggered rest cues, interruptions, weather, daylight and age');

// A listener's laugh tips the head and shoulders back and bounces, then
// returns to the same posture. It never crosses into the stooped range.
{
  const a = { lauAt: 10 }, base = stepPosture(a, 9, 0, .2), qs = [];
  for (let t = 10; t < 11.3; t += 1 / 60) qs.push(stepPosture(a, t, 0, .2));
  assert.ok(Math.max(...qs) < .5 && Math.max(...qs) > base + .1, 'leans back while laughing');
  let turns = 0; for (let i = 2; i < qs.length; i++) if ((qs[i] - qs[i - 1]) * (qs[i - 1] - qs[i - 2]) < 0) turns++;
  assert.ok(turns >= 6, 'shoulders bounce with the laugh');
  assert.equal(stepPosture(a, 11.4, 0, .2), base);
  assert.ok(a.lauW === 0);
}

await import('./crowd-grip.mjs');
