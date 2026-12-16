import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { stepGait } from '../public/npc/gait.js';
import { joint } from '../scripts/lib/citizen-footstep.mjs';
import { getArchetypeCadence } from '../public/npc/core.js';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'npc-feet-'));
const dir = 'models/citizens/';
const read = (base, file) => fs.readFileSync(path.join(base, dir, file));
const rig = JSON.parse(read('public', 'manifest.json')), ba = rig.boneAnimation;
const raw = new Int16Array(new Uint8Array(read('public', 'walk-bones.bin')).buffer);
const data = new Int16Array(raw.length);
try {
  fs.mkdirSync(path.join(tmp, 'chunks'));
  fs.writeFileSync(path.join(tmp, 'chunks/manifest.json'), '{}');
  fs.mkdirSync(path.join(tmp, dir), { recursive: true });
  for (const file of ['walk-bones.bin', 'manifest.json']) fs.writeFileSync(path.join(tmp, dir, file), read('public', file));
  execFileSync(process.execPath, ['scripts/pack-chunks-v2.mjs', tmp]);
  const meta = JSON.parse(read(tmp, 'manifest.json')).boneAnimation;
  const bin = read(tmp, 'walk-bones.bin');
  assert.equal(meta.enc, 'd240z');
  assert.equal(bin.length, raw.byteLength);
  for (let i = 0; i < data.length; i++) {
    const z = bin[i] | bin[data.length + i] << 8;
    data[i] = (z & 1 ? -(z + 1) / 2 : z / 2) + (i >= 240 ? data[i - 240] : 0);
  }
  assert.equal(createHash('sha256').update(data).digest('hex'), meta.sha256);
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

function skin(bytes, i, f, verts) {
  const bones = Array.from({ length: 20 }, (_, b) => {
    const k = ((i * 48 + f) * 20 + b) * 12;
    return new Matrix4().set(...Array.from(bytes.subarray(k, k+12), n => n / ba.quantScale), 0, 0, 0, 1);
  });
  return verts.map(({ p, main, other, w }) =>
    p.clone().applyMatrix4(bones[other]).lerp(p.clone().applyMatrix4(bones[main]), w));
}

// Use the actual crowd phase and deployed rows for different citizen/bench
// heights. A stationary pose must not cycle from one seat height to another.
function seated(i, arch, verts) {
  const rows = Array.from({ length: 4 }, (_, j) => skin(data, i, 24+j, verts));
  for (const [hs, scale] of [[1.1, .95], [1, 1], [.9, 1.125]]) {
    const seatHeight = .462 * scale, a = { p: .35, hs, st: { seatHeight } };
    const f = stepGait(a, 0, 1/60, false, -2) * 4, j = Math.floor(f);
    assert.equal(stepGait(a, 0, 1/30, false, -2) * 4, f, 'steady seat');
    let seat = Infinity, sole = Infinity, tip = new Vector3(0, Infinity, 0);
    rows[j].forEach((p, k) => {
      const v = p.clone().lerp(rows[(j+1)%4][k], f-j).multiplyScalar(hs), b = verts[k].main;
      if ((b === 0 || b === 14 || b === 17) && Math.abs(v.x) < .155 && Math.abs(v.z) < .223*scale)
        seat = Math.min(seat, v.y);
      if (b === 16 || b === 19) sole = Math.min(sole, v.y);
      if (b === 13 && v.y < tip.y) tip = v;
    });
    assert.ok(Math.abs(seat-seatHeight) < .03, arch.id + ' pelvis at seat');
    assert.ok(sole > -.005 && (arch.heightM < 1.4 || sole < .08), arch.id + ' shoes above ground');
    if (arch.id === 'kr-senior-m')
      assert.ok(tip.y >= 0 && tip.y < .015 && tip.z > .27 * scale, 'cane in front, tip at ground');
    if (['kr-office-m', 'kr-office-f', 'kr-youth-f', 'kr-senior-f'].includes(arch.id))
      assert.ok(tip.y >= seatHeight && tip.y < seatHeight+.026 && tip.x < -.26, arch.id + ' bag on seat');
  }
}

// Reproduce shader skinning on vertices, including interpolated rows. At each
// substep follow the lowest vertex of the stance shoe for that substep and
// measure absolute longitudinal travel in world space. Perfect contact is 0.
function measure(bytes, arch, i, verts) {
  const stride = getArchetypeCadence(arch.id).strideLen;
  const frames = Array.from({ length: 16 }, (_, f) => skin(bytes, i, f, verts));
  let drift = 0, clear = 0;
  for (let f = 0; f < 16; f++) {
    const p = frames[f], q = frames[(f+1) % 16], support = f >= 1 && f <= 8 ? 16 : 19;
    const swing = support === 16 ? 19 : 16;
    if (Math.min(...p.map((v, j) => verts[j].main === swing ? v.y : Infinity)) > .018) clear++;
    for (let t = .0625; t < 1; t += .125) {
      let y = Infinity, lowest = Infinity, slip = 0;
      for (let j = 0; j < p.length; j++) {
        const h = p[j].y * (1-t) + q[j].y * t;
        lowest = Math.min(lowest, h);
        if (verts[j].main === support && h < y) {
          y = h;
          slip = Math.abs(q[j].z - p[j].z + stride / 16);
        }
      }
      assert.ok(lowest >= -.001 && lowest <= .012, 'grounded throughout the cycle');
      drift += slip / 8;
    }
  }
  return { drift, clear };
}

// The crowd uses four samples of the near rig's wave. Check the
// actual packed texture. Only the left arm should differ from Idle.
function greeting(start, arch) {
  const offset = (f, b) => start + f * 240 + b * 12;
  const matrix = (f, b) => {
    const k = offset(f, b);
    return new Matrix4().set(...Array.from(data.subarray(k, k+12), n => n / ba.quantScale), 0, 0, 0, 1);
  };
  const poses = Array.from({ length: 20 }, (_, f) => [6,7,8,9].map(b => matrix(f, b)));
  const arm = [0,1,2].map(j => joint(poses, j, j+1)), reach = [];
  const rest = arm[2].clone().sub(arm[1]);
  let previous = rest;
  for (let f = 28; f < 32; f++) {
    const [s,e,w] = arm.map((p, j) => p.clone().applyMatrix4(matrix(f, 7+j)));
    const bend = e.clone().sub(s).angleTo(w.clone().sub(e));
    const forearm = w.clone().sub(e);
    assert.ok(forearm.clone().lerp(previous, .5).length() > .75 * rest.length(), arch.id + ' arm folds during lift');
    previous = forearm;
    if (f >= 30) {
      assert.ok(bend > 1.4 && bend < 2.55 && w.y > s.y && e.y < s.y, arch.id + ' greet with a bent elbow');
      reach.push(w.x);
    }
    for (const [a,b] of [[0,7],[10,20]]) {
      assert.deepEqual(data.subarray(offset(f,a), offset(f,b)), data.subarray(offset(f-12,a), offset(f-12,b)),
        arch.id + ' preserve idle feet and free hand');
    }
  }
  assert.ok(Math.max(...reach) - Math.min(...reach) > .04 * arch.heightM, arch.id + ' visible hand swing');
}

// Track the cane's physical tip in world space on the deployed 16-row
// texture. Both horizontal axes use the same scale as stepWalkPhase.
function plantedCane(i, arch, body) {
  const hand = body.filter(v => v.main === 13);
  const low = Math.min(...hand.map(v => v.p.y));
  const tip = hand.filter(v => v.p.y < low + .025);
  assert.ok(low < .15 && tip.length >= 3, 'missing wrist-bound cane');
  for (const run of [false, true]) {
    const stride = getArchetypeCadence(arch.id).strideLen / (run ? .6 : 1);
    const rows = Array.from({ length: 16 }, (_, f) => skin(data, i, (run ? 32 : 0) + f, tip));
    let at = null, lift = 0;
    for (let k = 0; k < 128; k++) {
      const f = k >> 3, next = rows[(f+1)%16];
      const pts = rows[f].map((p, j) => p.clone().lerp(next[j], (k%8)/8));
      const y = Math.min(...pts.map(p => p.y));
      assert.ok(y >= 0 && y < .12, 'cane should clear the street throughout the stride');
      lift = Math.max(lift, y);
      if (k < 24 || k > (run ? 40 : 48)) continue;
      const center = pts.reduce((v, p) => v.add(p), new Vector3()).divideScalar(pts.length);
      center.z += k*stride/128;
      at ||= center;
      assert.ok(y < .015 && center.distanceTo(at) < .005, 'cane should plant with the opposite foot');
    }
    assert.ok(lift > .04, 'cane should lift between steps');
  }
}

// Replay all 16 deployed Run rows and the interpolated shoe vertices.
// Follow the same contact point through one substep, including heel roll.
function running(i, arch, feet) {
  const stride = getArchetypeCadence(arch.id).strideLen / .6;
  const frames = Array.from({ length: 16 }, (_, f) => skin(data, i, 32+f, feet));
  let drift = 0, air = 0, left = 0, right = 0;
  for (let f=0; f<16; f++) {
    const p = frames[f], q = frames[(f+1)%16];
    for (let t=0; t<1; t+=.125) {
      let index = 0, floor = Infinity;
      for (let j=0; j<p.length; j++) {
        const y = p[j].y*(1-t) + q[j].y*t;
        if (y < floor) { index = j; floor = y; }
      }
      assert.ok(floor >= -.001 && floor < .04*arch.heightM, arch.id + ' run floor clearance');
      if (floor > .012) { air++; continue; }
      if (feet[index].main < 17) left++;
      else right++;
      const a = p[index], b = q[index];
      drift += Math.hypot(b.x-a.x, b.z-a.z+stride/16)/8;
    }
  }
  assert.ok(left > 24 && right > 24 && air > 20, arch.id + ' two supports with flight');
  assert.ok(drift < .02, arch.id + ' running slip ' + drift);
  return drift;
}

let old = 0, now = 0, run = 0;
for (const [i, arch] of rig.archetypes.entries()) {
  const start = i * 48 * 240, next = start + 48 * 240;
  assert.deepEqual(data.subarray(start + 16 * 240, next), raw.subarray(start + 16 * 240, next), 'other clips unchanged');
  greeting(start, arch);
  const glb = new Uint8Array(fs.readFileSync('public/' + arch.file));
  const { scene } = await new GLTFLoader().parseAsync(glb.buffer, '');
  const body = [];
  scene.traverse(o => {
    if (!o.isMesh) return;
    const { position, uv } = o.geometry.attributes;
    for (let j = 0; j < position.count; j++) {
      const tag = Math.round(uv.getX(j));
      body.push({ p: new Vector3().fromBufferAttribute(position, j), main: tag >> 8, other: tag & 255, w: uv.getY(j) });
    }
  });
  seated(i, arch, body);
  if (arch.id === 'kr-senior-m') plantedCane(i, arch, body);
  if (['kr-office-m','kr-office-f','kr-youth-f','kr-senior-f'].includes(arch.id)) {
    // The rigid bag bottom must stay beside the thigh through both gaits.
    const hand = body.filter(v => v.main === 13), low = Math.min(...hand.map(v => v.p.y));
    const base = hand.filter(v => v.p.y < low + .025);
    assert.ok(base.length >= 3);
    for (const start of [0,32]) for (let f=0; f<16; f++) {
      const pts = skin(data, i, start+f, base), y = pts.map(p => p.y);
      assert.ok(pts.every(p => p.x < -.19) && Math.max(...y)-Math.min(...y) < .045, arch.id + ' bag swing');
    }
  }
  const verts = body.filter(v => v.main >= 14);
  run += running(i, arch, verts);
  const before = measure(raw, arch, i, verts), after = measure(data, arch, i, verts);
  assert.ok(after.drift < .02 && after.drift < before.drift * .1, arch.id);
  assert.ok(after.clear >= 12 && after.clear > before.clear, arch.id);
  old += before.drift;
  now += after.drift;
}
const cm = metres => (metres * 100 / rig.archetypes.length).toFixed(2);
console.log('[PASS] 9 walking clips, mean planted foot drift per cycle (cm):', cm(old), '->', cm(now));
console.log('[PASS] 9 running clips, mean horizontal foot drift per cycle (cm):', cm(run));
