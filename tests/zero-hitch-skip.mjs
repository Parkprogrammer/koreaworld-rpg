// 첫 입장 멈춤 방지(src/zero-hitch.js renderFrame): 컴파일이 덜 끝난 셰이더를 쓰는 물체만 그 프레임에 건너뛰고,
// 한 번만 그리는 그림, 다른 장면, 4초 초과, 예상 밖 오류, 컨텍스트 복구에서는 원래 방식으로 그린다. 브라우저 없이 돈다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createZeroHitch } from '../src/zero-hitch.js';

const realNow = performance.now.bind(performance);
let skew = 0;
performance.now = () => realNow() + skew;

// three의 순서를 흉내 낸다: 프로그램을 info.programs에 넣고, 그릴 때 getUniforms로 처음 쓴다(준비 전이면 여기서 막힌다)
function rig({ ext = true } = {}) {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), log = { drawn: [], blocked: 0 };
  const renderer = {
    shadowMap: { enabled: true }, info: { programs: [] }, properties: { get: () => ({}) }, extensions: { has: () => ext }, compile: () => [],
    renderBufferDirect(cam, sc, geo, mat, obj) {
      if (mat.boom) throw new Error('boom');
      if (!mat.p) this.info.programs.push(mat.p = program(mat));
      mat.p.getUniforms(); log.drawn.push(mat.name);
    },
    render(sc, cam) { for (const [s, m] of this.list) this.renderBufferDirect(cam, s === 'scene' ? scene : s, null, m, m.obj ||= {}); },
    list: [],
  };
  const program = mat => ({ isReady: () => !!mat.ready, getUniforms() {
    assert.equal(this, mat.p, 'the deferred call keeps its WebGL program');
    if (!mat.ready) log.blocked++;
    return {};
  } });
  const draw0 = renderer.renderBufferDirect, zh = createZeroHitch({ renderer, scene, camera });
  return { scene, camera, renderer, log, zh, draw0 };
}
let n = 0;
const test = async (name, fn) => { skew = 0; await fn(); n++; console.log('[PASS]', name); };

await test('준비된 물체는 그리고 덜 된 물체만 건너뛴 뒤, 끝나면 그린다', () => {
  const { renderer, log, zh } = rig(), a = { name: 'a', ready: 1 }, b = { name: 'b' };
  renderer.list = [['scene', a], ['scene', b], [null, b]]; // null: 그림자
  zh.renderFrame();
  assert.deepEqual(log.drawn, ['a']); assert.equal(log.blocked, 0); assert.equal(zh.info.skips, 2);
  b.ready = 1; log.drawn.length = 0; zh.renderFrame();
  assert.deepEqual(log.drawn, ['a', 'b', 'b']); assert.equal(zh.info.skips, 0); zh.dispose();
});
await test('한 번만 그리는 그림은 건너뛰지 않는다', () => {
  const { renderer, scene, camera, log, zh } = rig();
  renderer.list = [['scene', { name: 'photo' }]]; renderer.render(scene, camera);
  assert.deepEqual(log.drawn, ['photo']); assert.equal(log.blocked, 1); zh.dispose();
});
await test('본 화면 도중에 끼어든 다른 장면도 건너뛰지 않는다', () => {
  const { renderer, log, zh } = rig();
  renderer.list = [[new THREE.Scene(), { name: 'other' }]]; zh.renderFrame();
  assert.deepEqual(log.drawn, ['other']); zh.dispose();
});
await test('4초가 지나도 안 끝나면 원래처럼 기다려서 그린다', () => {
  const { renderer, log, zh } = rig();
  renderer.list = [['scene', { name: 'slow' }]]; zh.renderFrame(); assert.equal(log.drawn.length, 0);
  skew = 4100; zh.renderFrame(); assert.deepEqual(log.drawn, ['slow']); zh.dispose();
});
await test('진짜 오류는 감추지 않고, 그 뒤로는 원래 방식으로 돌아간다', () => {
  const { renderer, log, zh, draw0 } = rig(), bad = { name: 'bad', boom: 1 };
  renderer.list = [['scene', bad]]; assert.throws(() => zh.renderFrame(), /boom/);
  assert.equal(zh.info.skipping, false); assert.equal(renderer.renderBufferDirect, draw0);
  renderer.list = [['scene', { name: 'next' }]]; zh.renderFrame(); assert.deepEqual(log.drawn, ['next']); zh.dispose();
});
await test('한 번 보인 물체는 셰이더를 다시 만들 때도 사라지지 않는다', () => {
  const { renderer, log, zh } = rig(), a = { name: 'a', ready: 1 }, late = { name: 'late' };
  renderer.list = [['scene', a]]; zh.renderFrame();
  a.ready = 0; a.p = null; renderer.list.push(['scene', late]); log.drawn.length = 0; zh.renderFrame(); // 조명이 늘어 새 프로그램이 필요해짐
  assert.deepEqual(log.drawn, ['a']); assert.equal(log.blocked, 1); assert.equal(zh.info.skips, 1, '처음 나오는 물체만 건너뛴다'); zh.dispose();
});
await test('컨텍스트가 복구되어 프로그램 목록이 새로 생겨도 이어서 동작한다', () => {
  const { renderer, log, zh } = rig(), a = { name: 'a' };
  renderer.list = [['scene', a]]; zh.renderFrame(); renderer.info.programs = []; a.p = null;
  zh.renderFrame(); assert.equal(zh.info.skips, 1); assert.equal(log.blocked, 0); zh.dispose();
});
await test('병렬 컴파일을 모르는 브라우저에서는 아무것도 바꾸지 않는다', () => {
  const { renderer, log, zh, draw0 } = rig({ ext: false });
  assert.equal(renderer.renderBufferDirect, draw0);
  renderer.list = [['scene', { name: 'a' }]]; zh.renderFrame(); assert.deepEqual(log.drawn, ['a']); zh.dispose();
});
await test('로딩 화면은 빠진 물체가 없을 때 걷히고, 끝내 안 끝나도 제한 시간에 걷힌다', async () => {
  const { renderer, zh } = rig(), a = { name: 'a' }; renderer.list = [['scene', a]];
  let open = 0; const t = setInterval(() => zh.renderFrame(), 5), w = zh.whenWhole(3000).then(() => { open = 1; });
  await new Promise(r => setTimeout(r, 120)); assert.equal(open, 0, '덜 된 동안에는 열지 않는다');
  a.ready = 1; await w; assert.equal(open, 1); clearInterval(t);
  const t0 = realNow(); await zh.whenWhole(80); assert.ok(realNow() - t0 < 1000, '프레임이 없어도 제한 시간에 열린다'); zh.dispose();
});
await test('dispose는 렌더러를 원래대로 돌려놓는다', () => {
  const { renderer, zh, draw0 } = rig(); zh.dispose();
  assert.equal(renderer.renderBufferDirect, draw0); assert.ok(!Object.hasOwn(renderer.info.programs, 'push'));
});

// 본 루프가 이 경로로 그리고, three가 이 방식이 기대는 구조를 그대로 갖고 있는지
const root = new URL('../', import.meta.url), read = f => readFileSync(new URL(f, root), 'utf8');
assert.match(read('src/main.js'), /zeroHitch\.renderFrame\(\)/); assert.match(read('src/main.js'), /await zeroHitch\.whenWhole\(\)/);
assert.match(read('node_modules/three/src/renderers/webgl/WebGLPrograms.js'), /programs\.push\(\s*program\s*\)/);
assert.match(read('node_modules/three/src/renderers/WebGLRenderer.js'), /_this\.renderBufferDirect\(/);
assert.match(read('node_modules/three/src/renderers/webgl/WebGLShadowMap.js'), /renderer\.renderBufferDirect\(/);
for (const f of ['src/zero-hitch.js', 'tests/zero-hitch-skip.mjs']) assert.ok(!/[\u00b7\u2013\u2014]/.test(read(f)), f);
console.log(`zero-hitch-skip: ${n} passed`);
