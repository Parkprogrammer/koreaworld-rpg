// 사고를 본 시민(public/life/witness.js, onlookers.js): 달아나기, 구경과 촬영, 신고, 신고하던 사람이 없어질 때, 아무도 없을 때
// Run: node tests/witness.mjs
import assert from 'node:assert/strict';
import { createCasualties } from '../public/life/casualties.js';
import { createWitness, TALK } from '../public/life/witness.js';
import { createOnlookers, roleOf } from '../public/life/onlookers.js';
import { createAmbientSim, ambRand } from '../public/npc/ambient-crowd.js';

const DT = 1 / 20;
function street({ wall = Infinity, people = 0, open = () => true, spread = 1.7 } = {}) {
  const C = createCasualties(), fires = [], W = createWitness({ casualties: () => C, wear: () => null, fires: () => fires }), P = { x: 0, y: 0, z: -4 };
  let t = 0; const all = [];
  // 동서로 뻗은 보도 하나를 걷는 사람들. npc.js의 걷기 대신: 가던 쪽으로 가고, wt가 남으면 선다
  for (let i = 0; i < people; i++) all.push({ hs0: Math.imul(i + 1, 2654435761) >>> 0, npc: { uuid: 'n' + i, age: 20 + i % 45, displayName: '시민' + i }, x: (i - people / 2) * spread, y: 0, z: i % 3 * .5, d: i & 1 ? 1 : -1, spd: 1.3, wt: 0, yaw: 0 });
  const O = createOnlookers({ witness: W, open, player: () => P, turnBack: a => { a.d = -a.d; return true; } });
  const run = (sec, until) => { for (let i = 0; i < sec / DT && !until?.(); i++) {
    t += DT; C.step(DT); W.step(DT); O.frame(t, all);
    for (const a of all) { if (a.wt > 0) a.wt -= DT; a._tx = a.x + a.d * 5; a._tz = a.z; if (a.sc) O.step(a); a.v = a.wt > 0 || a.kdT > 0 ? 0 : a.sc?.v || a.spd; a.x += a.d * a.v * DT; if (Math.abs(a.x) > wall) { a.x = Math.sign(a.x) * wall; a.d = -a.d; } }
  } return t; };
  return { C, W, O, all, fires, run, P, get t() { return t; } };
}
const acts = (S, k) => S.all.filter(a => a.sc?.act === k), gap = (a, p) => Math.hypot(a.x - p.x, a.z - p.z);

{ // 불: 가까운 사람은 뛰어 물러나고, 떨어진 사람은 서서 보거나 찍고, 나머지는 지나간다
  const S = street({ people: 60 }), f = { id: 'a', x: 0, y: 0, z: -3, strength: 1, length: 4.6 }; S.run(1); S.fires.push(f);
  S.run(2); assert.ok(acts(S, 'run').length > 3, 'people beside it run'); assert.ok(acts(S, 'run').every(a => a.v === 0 || a.v > 1.6));
  S.run(9); const near = S.all.filter(a => gap(a, f) < 10); assert.equal(near.length, 0, 'nobody stays beside the fire');
  const film = acts(S, 'film'), still = S.all.filter(a => a.sc?.still); assert.ok(film.length > 3 && still.length > film.length, `${film.length} film, ${still.length} stand`); assert.ok(still.length < 40, 'others walk on');
  for (const a of still) { assert.ok(gap(a, f) > 12, 'at a distance ' + gap(a, f).toFixed(1)); assert.ok(Math.abs(Math.atan2(f.x - a.x, f.z - a.z) - a.restYaw) < 1e-6, 'they face it'); }
  f.strength = 0; S.run(12); assert.equal(S.all.filter(a => a.sc).length, 0, 'when it is out they walk on'); assert.equal(S.W.scenes.size, 0); assert.equal(S.O.on, false);
}
{ // 막다른 길: 갈 수 있는 데까지 물러나 서고, 왔다 갔다 뛰지 않는다
  const S = street({ people: 8, wall: 9, spread: 1 }), f = { id: 'a', x: 0, y: 0, z: -3, strength: 1, length: 4.6 }; S.run(1); S.fires.push(f); S.run(10);
  const run = acts(S, 'run').length; assert.ok(run <= 1, run + ' still run'); assert.ok(S.all.filter(a => a.v === 0 && Math.abs(a.x) > 6).length >= 5);
}
{ // 폭발: 벽 너머에서도 듣고 달아난다. 목록에 남아 있던 지난 폭발에는 놀라지 않는다
  const S = street({ people: 30, open: () => false }); S.C.blast(0, 0, 0); S.run(2); assert.equal(acts(S, 'run').length, 0); S.C.blast(0, 0, 0); S.run(1.5); assert.ok(acts(S, 'run').length > 15);
}
{ // 쓰러진 사람: 몇몇만 다가와 본다. 쓰러진 사람 자신은 아니다
  const S = street({ people: 60 }), me = S.all[30]; me.kdT = 9; S.C.collapse({ who: 'citizen', key: me.npc.uuid, pos: me }); S.run(14);
  const still = S.all.filter(a => a.sc?.still); assert.ok(still.length >= 2 && still.length <= 14, still.length + ' stand around'); assert.ok(!me.sc); assert.ok(still.some(a => gap(a, me) < 9.5)); assert.equal(acts(S, 'run').length, 0);
}
{ // 신고: 본 사람 하나가 전화기를 들고 말을 마쳐야 접수된다
  const S = street({ people: 20 }), got = []; S.run(1); const at = S.t;
  const o = { id: 'h1', kind: 'hitrun', to: 112, x: 0, y: 0, z: -3, done: (ok, c) => got.push([ok, c.by?.name, S.t - at]) }, c = S.W.call(o);
  assert.equal(c.state, 'phone'); assert.equal(got.length, 0); assert.equal(S.W.call(o), c, 'one call for one id'); S.run(2); assert.equal(acts(S, 'call').length, 1); assert.ok(acts(S, 'call')[0].gl.includes('112'));
  S.run(12, () => got.length); assert.ok(got[0][0] && got[0][1]); assert.ok(got[0][2] > TALK && got[0][2] < 10, got[0][2].toFixed(1)); S.run(5); assert.equal(got.length, 1, 'told once'); assert.equal(acts(S, 'call').length, 0, 'the phone goes down');
}
{ // 전화하던 사람이 치이면 다른 사람이 잇는다
  const S = street({ people: 20 }), got = []; S.run(1); const c = S.W.call({ kind: 'hitrun', x: 0, y: 0, z: -3, done: ok => got.push(ok) }); S.run(3); const first = c.who.a; first.kdT = 5; S.run(1.5); assert.ok(c.who && c.who.a !== first); S.run(12); assert.deepEqual(got, [true]); assert.notEqual(c.by.key, first.npc.uuid);
}
{ // 아무도 없거나 벽 너머면: 뺑소니는 바로 false, 119는 조금 뒤에 안 보이는 사람이 신고한다
  for (const S of [street(), street({ people: 20, open: () => false }), street({ people: 3, spread: 200 })]) {
    const got = []; S.run(1); S.W.call({ kind: 'hitrun', x: 40, y: 0, z: -30, done: ok => got.push(ok) }); assert.deepEqual(got, [false]);
    const c = S.W.call({ id: 'f', kind: 'fire', to: 119, x: 40, y: 0, z: -30, alone: 14, done: ok => got.push(ok) }); S.run(13); assert.equal(got.length, 1); S.run(2); assert.deepEqual(got, [false, true]); assert.equal(c.by, null); assert.equal(c.state, 'done');
  }
}
{ // 화면에 시민이 없을 때(실내, 하늘): 마지막으로 본 사람들을 쓰지 않는다
  const S = street({ people: 20 }); S.run(1); for (let i = 0; i < 40; i++) S.W.step(DT); let said; S.W.call({ kind: 'hitrun', x: 0, y: 0, z: 0, done: ok => (said = ok) }); assert.equal(said, false);
}
{ // 옆의 불은 같은 신고로 친다. 취소하면 부르지 않는다
  const S = street({ people: 20 }), got = []; S.run(1); const o = { kind: 'fire', to: 119, y: 0, z: -3, near: 32, alone: 14 };
  const a = S.W.call({ ...o, id: 'a', x: 0, done: () => got.push('a') }), b = S.W.call({ ...o, id: 'b', x: 9, done: () => got.push('b') }); assert.equal(a, b); S.run(14); assert.deepEqual(got.sort(), ['a', 'b']);
  S.W.call({ id: 'x', kind: 'hitrun', x: 0, y: 0, z: 0, done: () => got.push('x') }); S.W.drop('x'); S.run(12); assert.equal(got.length, 2); assert.equal(acts(S, 'call').length, 0);
}
{ // 먼 군중(ambient-crowd.js): 물러나고, 떨어져 서서 보거나 찍고, 불이 꺼지면 다시 걷는다
  const p = [-90, 0, 90, 0], line = { p, u: [0, 180], l: 180, c: 2, v: 1, zn: 'commercial', tx: 0, tz: 0, x: 0, z: 0, n0: [], n1: [] }, sim = createAmbientSim(60, ambRand(5));
  const f = { n: 1, kind: 'fire', x: 0, y: 0, z: -2, flee: 12.3, ring: [16, 33], look: 75 }, env = { nets: [{ chs: [line] }], px: 0, pz: 0, ok: () => true, density: () => .3, pairs: .2, walk: () => true, seen: () => true, ground: () => 0 };
  const run = sec => { for (let i = 0; i < sec * 30; i++) sim.frame(1 / 30, env); }, near = r => [...sim.x.keys()].filter(i => sim.ch[i] && Math.hypot(sim.x[i] - f.x, sim.z[i] - f.z) < r).length;
  run(20); assert.ok(near(12) > 2, 'people walk there'); env.scenes = [f]; run(9); assert.equal(near(9), 0, 'nobody beside the fire');
  run(6); const film = [...sim.gait].filter(g => g === -4).length, stand = [...sim.st].filter(v => v === sim.STATES.STOP).length; assert.ok(film > 1 && stand > film, `${film} film, ${stand} stand`);
  for (let i = 0; i < sim.N; i++) if (sim.gait[i] === -4) assert.ok(Math.abs(Math.sin(Math.atan2(f.x - sim.x[i], f.z - sim.z[i]) - sim.yaw[i])) < .35, 'the phone points at it');
  env.scenes = null; run(9); assert.equal([...sim.gait].filter(g => g === -4).length, 0, 'the phones go down');
}
{ // 몫: 불 앞에서는 셋에 하나쯤 찍고, 쓰러진 사람 앞에서는 훨씬 적다
  const n = k => { let f = 0; for (let i = 0; i < 1000; i++) f += roleOf(k, i / 1000) === 'film'; return f / 1000; }; assert.ok(n('fire') > .25 && n('fire') < .45 && n('fallen') < .15);
}
console.log('[PASS] witness: running, watching, filming, one caller, a second caller, nobody near, merged and cancelled calls, the far crowd');
