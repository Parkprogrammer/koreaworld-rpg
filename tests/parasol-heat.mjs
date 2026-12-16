// 한여름 맑은 한낮 양산 (public/npc/npc-places.js parasolOn, data/npc/places.json k.psol, 추정)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { create, parasolOn } from '../public/npc/npc-places.js';

const K = JSON.parse(fs.readFileSync(new URL('../public/data/npc/places.json', import.meta.url), 'utf8')).k, ps = K.psol;
assert.ok(ps && ps.p > 0 && ps.p <= 30 && ps.t >= 28 && ps.c.length >= 3, 'psol table');
assert.match(ps.note, /추정/);
const W = (feelsC, x = {}) => ({ feelsC, liveData: { tempC: feelsC - 2 }, cloudO: 0, ...x });
assert.equal(parasolOn(ps, 'clear', W(34), 14), true, 'hot clear afternoon');
assert.equal(parasolOn(ps, 'haze', W(33), 11), true, 'hot hazy late morning');
assert.equal(parasolOn(ps, 'clear', W(29), 14), false, 'warm but not hot');
assert.equal(parasolOn(ps, 'clear', W(34), 8), false, 'early morning');
assert.equal(parasolOn(ps, 'clear', W(34), 18), false, 'evening');
assert.equal(parasolOn(ps, 'rain', W(34), 14), false, 'rain is umbrellas, not parasols');
assert.equal(parasolOn(ps, 'clear', W(34, { cloudO: .6 }), 14), false, 'overcast');
assert.equal(parasolOn(ps, 'clear', W(34, { foggy: true }), 14), false, 'fog');
assert.equal(parasolOn(ps, 'clear', { liveData: { tempC: 32 } }, 13), true, 'no feels value: air temperature');
assert.equal(parasolOn(ps, 'clear', W(NaN), 13), false);
assert.equal(parasolOn(null, 'clear', W(35), 13), false);
// 배선: 비 우산과 같은 메시, 앉은 시민은 안 씀, 양산 색
const src = fs.readFileSync(new URL('../public/npc/npc-places.js', import.meta.url), 'utf8');
assert.match(src, /ps = parasolOn\(K\.psol, w\)/);
assert.match(src, /const sun = !rain && ps && !a\.sit && \(q >>> 3\) % 100 < PS\.p;/);
assert.match(src, /col\.setHex\(sun \? PS\.c\[q % PS\.c\.length\] : K\.umb\[q % K\.umb\.length\]\)/);
// 몫이 대략 p%인지 (해시 고르기)
const hs = s => { let x = 2166136261; for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 16777619); return x >>> 0; };
let n = 0; for (let i = 0; i < 4000; i++) if ((hs("c" + i) >>> 3) % 100 < ps.p) n++;
assert.ok(Math.abs(n / 4000 - ps.p / 100) < .03, 'share ' + n / 4000);
console.log('parasol-heat OK');
// 이슬비에는 우산을 덜 쓴다 (umbShare)
{
  const { umbShare } = await import('../public/npc/npc-places.js');
  const R = mm => ({ liveOn: true, mode: 'rain', liveData: { precipMm: mm } });
  assert.equal(umbShare(R(.1)), 55); assert.equal(umbShare(R(.6)), 80); assert.equal(umbShare(R(4)), 100);
  assert.equal(umbShare({ liveOn: false, mode: 'rain', liveData: { precipMm: .1 } }), 100, 'chosen rain: everyone');
  assert.equal(umbShare(undefined), 100);
  // Check actual holders, including the first frame before a ground height is known.
  const actors = Array.from({length:64}, (_,i) => ({_cid:'c'+i, x:2*i, y:0, z:0, yaw:0, p:0, _gy:0}));
  const getJ = async file => JSON.parse(fs.readFileSync(new URL('../public/'+file, import.meta.url)));
  let mode = 'rain';
  const places = await create({getJ, THREE, scene:new THREE.Scene(), ar:{}, ok:()=>true, toX:x=>x, toZ:z=>z, wx:()=>mode});
  const slots = new Map();
  const held = rain => {
    places.props(actors,rain,0,slots);
    return actors.map(a=>!!a.soloCanopy);
  };
  try {
    for (const mm of [.1,.6,4]) {
      globalThis.__game = {hour:14, weather:R(mm)};
      const share = umbShare(R(mm));
      assert.deepEqual(held(true), actors.map(a=>(hs(a._cid) >>> 5) % 100 < share), 'rain '+mm);
    }
    actors[0]._gy = null;
    assert.equal(held(true)[0],false,'no floating umbrella');
    actors[0]._gy = 0;
    mode = 'clear';
    globalThis.__game.weather = W(34);
    const parasols = actors.map(a=>(hs(a._cid) >>> 3) % 100 < ps.p);
    assert.deepEqual(held(false), parasols, 'parasol share');
    const seated = parasols.indexOf(true);
    assert.ok(seated >= 0);
    actors[seated].sit = true;
    assert.equal(held(false)[seated],false,'put away the parasol when seated');
  } finally { places.dispose(); delete globalThis.__game; }
  // 눈사람 놀이: 눈 오는 중, 또는 실황으로 3 cm 넘게 쌓였을 때(눈 그친 맑은 날도)
{ const { snowPlay } = await import('../public/npc/npc-places.js');
  assert.equal(snowPlay('snow', null), true); assert.equal(snowPlay('clear', { snowCover: 1 }), true);
  assert.equal(snowPlay('clear', { snowCover: .5 }), false); assert.equal(snowPlay('clear', {}), false); assert.equal(snowPlay('rain', null), false);
  const { harshTemp, HARSH_T } = await import('../public/npc/npc-places.js');
  assert.deepEqual(HARSH_T, { hot: 33, cold: -12 });
  assert.equal(harshTemp({ feelsC: 34 }), true); assert.equal(harshTemp({ feelsC: 30, liveData: { tempC: 36 } }), false, 'feels first');
  assert.equal(harshTemp({ liveData: { tempC: -13 } }), true); assert.equal(harshTemp({ feelsC: 5 }), false); assert.equal(harshTemp(null), false);
  const npS = fs.readFileSync(new URL('../public/npc/npc-places.js', import.meta.url), 'utf8');
  assert.match(npS, /if \(snowPlay\(wx\(\)\) && h >= 7 && h < 18 && PG\)/);
  // 눈 오는 중엔 거리 공연, 벤치 모임 쉼; 눈 놀이 날엔 운동장 축구 대신 눈사람(같은 운동장에 겹치지 않게)
  assert.match(npS, /stayIn = wx\(\) === 'snow' \|\| harshTemp\(\) \|\| aG >= 3, sPlay = snowPlay\(wx\(\)\), hT = harshTemp\(\) \|\| aG >= 2/);
  assert.match(npS, /if \(!rain && !stayIn && inW\(h, we \? K\.buskWe : K\.busk\)\)/);
  assert.match(npS, /if \(!rain && !stayIn && inW\(h, \[K\.circle\]\)\)/);
  assert.match(npS, /if \(PG && !rain && !sPlay && !hT && inW\(h, \[we \|\| breakNow\(\) \? K\.fbWe : K\.fb]\)\)/); }
console.log('umbrella share OK');
}
