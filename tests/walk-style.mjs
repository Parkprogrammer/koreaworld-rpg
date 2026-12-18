// 걸음걸이 개성(public/npc/walk-style.js): 스타일 번호 인코딩, 사람마다 고르는 비율, 군중 셰이더 팔 행렬의 수학을 브라우저 없이 확인한다.
// 셰이더 팔 계산은 같은 식을 JS로 따라 해서 walk-bones.bin 위에서 관절이 붙어 있는지, 팔 흔들기 폭이 스타일 순서대로인지 본다.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from 'three';
import { STYLES, STY, styPose, styOf, pickStyle, phoneShare, crowdPerson, walkStyleShader, nearPose, bakeArmStyles, ARM_BONES } from '../public/npc/walk-style.js';

// 1. 인코딩: 자세 경계(0.5)와 번호가 그대로 남는다
for (let s = 0; s < 16; s++) for (const q of [0, .2, .49, .4999, .5, .51, .8, .99]) for (const mode of [-1, 0, 1, 2]) {
  const y = mode + .38 * styPose(q, s), f = y - Math.floor(y + .5), back = f / .38;
  assert.equal(styOf(y), s, `style ${s} q ${q} mode ${mode}`);
  assert.equal(back >= .5, q >= .5, `posture side q ${q}`);
  assert.ok(Math.abs(back - q) < 1 / 32, `posture q ${q}`);
  assert.equal(Math.floor(y + .5), mode, 'gait mode intact');
}

// 2. 고르기: 서울 시민 표본에서 휴대폰 비율이 관찰값(건너는 중 16.4%, 기다리는 중 20.5%) 근처, 나이 기울기, 추위에 주머니
const citizens = JSON.parse(fs.readFileSync('public/data/npc/seoul-citizens.json')).citizens;
const count = (ctx, pick = () => true) => {
  const n = new Map(); let total = 0;
  for (const [i, c] of citizens.entries()) {
    if (!pick(c)) continue;
    for (let t = 0; t < 400; t += 40) {
      const s = pickStyle({ seed: i * 2654435761, age: c.age, male: c.sex === '남자', b5: [0, 0, 0, 0, 0], activity: 'commute_transit' }, { tempC: 12, hour: 15, t, ...ctx });
      n.set(s, (n.get(s) || 0) + 1); total++;
    }
  }
  return k => (n.get(k) || 0) / total;
};
const adults = count({}, c => c.age >= 13), phone = adults(STY.call) + adults(STY.screen);
assert.ok(phone > .13 && phone < .24, 'phone share ' + phone);
const young = count({}, c => c.age >= 20 && c.age < 30), old = count({}, c => c.age >= 60);
assert.ok(young(STY.screen) + young(STY.call) > 2 * (old(STY.screen) + old(STY.call)), 'young use phones more');
assert.ok(old(STY.call) > old(STY.screen), 'older people mostly call');
assert.ok(young(STY.screen) > young(STY.call), 'younger people mostly read');
const cold = count({ tempC: -6 }, c => c.age >= 13), warm = count({ tempC: 24 }, c => c.age >= 13);
assert.ok(cold(STY.pocket) > .15 && warm(STY.pocket) === 0, 'pockets in the cold ' + cold(STY.pocket));
assert.ok(count({ rain: true }, c => c.age >= 13)(STY.screen) < adults(STY.screen), 'fewer phones in the rain');
assert.ok(phoneShare(25) > phoneShare(65));
// 같은 사람, 같은 시각이면 같은 선택
const p = { seed: 77, age: 41, male: true, b5: [.2, .1, .5, 0, 0], activity: 'park_leisure' };
assert.equal(pickStyle(p, { t: 90, hour: 7 }), pickStyle(p, { t: 90, hour: 7 }));
assert.equal(pickStyle({ seed: 5, age: 8 }), STY.kid);
assert.notEqual(pickStyle({ seed: 5, age: 70, cane: true }, { tempC: -10 }), STY.pocket, 'cane hand stays on the cane');
// 원거리 군중 사람
const cp = crowdPerson('kr-senior-m', 123);
assert.ok(cp.age > 60 && cp.male && cp.cane);
assert.ok(nearPose(STY.power, .25).a && nearPose(STY.plain, .25) === null);

// 3. 팔 행렬 굽기(walk-bones.bin)와 셰이더 패치: 관절이 붙어 있는지, 팔 흔들기 폭이 스타일 순서대로인지
const tpl = JSON.parse(fs.readFileSync('public/data/npc/templates.json'));
const man = JSON.parse(fs.readFileSync('public/models/citizens/manifest.json')), ba = man.boneAnimation, ids = man.archetypes.map(a => a.id);
const raw = new Int16Array(Uint8Array.from(fs.readFileSync('public/' + ba.file)).buffer);
const f32 = new Float32Array(raw.length + 720);
for (let i = 0; i < raw.length; i++) f32[i] = raw[i] / ba.quantScale;
for (let i = 0; i < tpl.grip.length; i++) f32[raw.length + i] = tpl.grip[i] / ba.quantScale;
const t0 = performance.now(), baked = bakeArmStyles(f32, ba.texWidth, ids, f32.subarray(raw.length)), bakeMs = performance.now() - t0;
assert.equal(baked.length, 18 * 4 * 16 * ids.length * 16);
assert.ok(bakeMs < 400, 'bake time ' + bakeMs);
const M4 = (row, b) => { const o = (row * ba.texWidth + b * 3) * 4; return new T.Matrix4().set(...f32.subarray(o, o + 12), 0, 0, 0, 1); };
const W4 = (s, ar, c, b) => { const o = (((s * ids.length + ar) * 16 + c) * 18 + ARM_BONES.indexOf(b) * 3) * 4; return new T.Matrix4().set(...baked.subarray(o, o + 12), 0, 0, 0, 1); };
// plain에 가방도 지팡이도 없으면 원래 걷기 행과 같다
for (let c = 0; c < 16; c++) for (const b of ARM_BONES) assert.ok(W4(0, ids.indexOf('kr-youth-m'), c, b).equals(M4(ids.indexOf('kr-youth-m') * 48 + c, b)), 'plain is the raw walk');
for (let c = 0; c < 16; c++) for (const b of [11, 12, 13]) assert.ok(W4(STY.lively, ids.indexOf('kr-senior-m'), c, b).equals(M4(ids.indexOf('kr-senior-m') * 48 + c, b)), 'cane arm untouched');
// 관절 위치(바인드 공간)는 grip 행의 어깨, 팔꿈치, 손목
const jointAt = (ar, L, k) => { const n2 = 2 * ar + (L ? 0 : 1), o = raw.length + (Math.floor(n2 / 8) * ba.texWidth + n2 % 8 * 7 + k) * 4; return new T.Vector3(f32[o], f32[o + 1], f32[o + 2]); };
let worstGap = 0;
const swingOf = {};
for (const [ar, id] of ids.entries()) for (let s = 0; s < 16; s++) {
  let lo = Infinity, hi = -Infinity;
  for (let c = 0; c < 16; c++) {
    for (const L of [true, false]) {
      const sb = L ? 6 : 10, chain = [M4(ar * 48 + c, sb), ...[1, 2, 3].map(k => W4(s, ar, c, sb + k))];
      for (let k = 0; k < 3; k++) { const j = jointAt(ar, L, k); worstGap = Math.max(worstGap, j.clone().applyMatrix4(chain[k]).distanceTo(j.clone().applyMatrix4(chain[k + 1]))); }
    }
    const z = jointAt(ar, true, 2).applyMatrix4(W4(s, ar, c, 9)).z;
    lo = Math.min(lo, z); hi = Math.max(hi, z);
  }
  (swingOf[id] ||= {})[STYLES[s][0]] = +(hi - lo).toFixed(3);
}
assert.ok(worstGap < .006, 'arm joints stay attached, worst gap ' + worstGap);
for (const [id, w] of Object.entries(swingOf)) {
  assert.ok(w.lively > w.plain && w.plain > w.reserved && w.reserved > w.shuffle && w.shuffle > w.pocket, id + ' swing order ' + JSON.stringify(w));
  assert.ok(w.pocket < .3 * w.plain && w.behind < .3 * w.plain, id + ' still hands');
}
const sh = { vertexShader: T.ShaderLib.standard.vertexShader, uniforms: {} };
for (const q of tpl.ui.gl.slice(0, 4)) sh.vertexShader = sh.vertexShader.replace(...q);
const { blendPoses } = await import('../public/npc/gait.js');
const geo = (await import('../public/npc/npc-geo.js')).create(T);
blendPoses(sh, true); geo.blink(sh); geo.look(sh); walkStyleShader(sh, { value: null }, ids.length);
assert.match(sh.vertexShader, /void bM0\(int b,int y0,int y1,float f,out vec4 r0,out vec4 r1,out vec4 r2\)\{\nint x=b\*3;\nint upper=/, 'grip code stays in the raw fetch');
assert.match(sh.vertexShader, /int ya=\(_sty\(\)\*9\+y0\/48\)\*16/);
assert.ok(sh.uniforms.uSw.value.length === 16 && sh.uniforms.uW);
assert.ok((sh.vertexShader.match(/_h3\.z/g) || []).length >= 2, 'sway pivots at the waist');
console.log('[PASS] walk styles: encoding, phone share', phone.toFixed(3), 'cold pockets', cold(STY.pocket).toFixed(3), 'joint gap', worstGap.toFixed(4), 'm, bake', bakeMs.toFixed(0), 'ms');
console.log('  left wrist swing (m):', JSON.stringify(swingOf['kr-office-m']));
