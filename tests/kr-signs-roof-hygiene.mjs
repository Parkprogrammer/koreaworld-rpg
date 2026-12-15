import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { getSignAtlas, getSignMaterial, disposeSignAtlas } from '../src/sign-glyphs.js';
import { drawChannelSignCell, planChunkSigns, bakeGlyphSign, countSignVerts, createSignChunkTask, createChannelSign } from '../src/signs.js';
import makeRooftops from '../public/app-ext/rooftops.js';

let passed = 0;
async function test(name, fn) {
  await fn();
  passed++;
}

// 1. sign-glyphs.js control-char/non-string safety and disposeSignAtlas()
await test('sign-glyphs guards empty, non-string, and control-char inputs and disposes cleanly', () => {
  disposeSignAtlas();
  const a1 = getSignAtlas();
  const c0 = a1.count;
  assert.equal(a1.glyph(null), 0);
  assert.equal(a1.glyph(undefined), 0);
  assert.equal(a1.glyph(''), 0);
  assert.equal(a1.glyph('\n'), 0);
  assert.equal(a1.glyph('\u0007'), 0);
  assert.equal(a1.glyph(123), 0);
  assert.equal(a1.count, c0, 'invalid glyphs must not allocate atlas slots');

  const s1 = a1.glyph('카');
  const s2 = a1.glyph('페');
  assert.ok(s1 > 0 && s2 > s1);
  const mat1 = getSignMaterial();
  assert.ok(mat1);

  disposeSignAtlas();
  disposeSignAtlas(); // idempotent
  const a2 = getSignAtlas();
  assert.notEqual(a2, a1, 'disposeSignAtlas must reset singleton');
  disposeSignAtlas();
});

// 2. signs.js text sanitization, zero-length/empty guards, and createChannelSign NaN guards
await test('signs.js sanitizes control chars and guards empty names, zero edges, and NaN dims', () => {
  const filled = [];
  const fakeCtx = {
    clearRect() {},
    fillRect() {},
    fillText(txt) { filled.push(txt); },
    measureText: t => ({ width: t.length * 24 }),
    save() {},
    translate() {},
    scale() {},
    restore() {},
  };
  drawChannelSignCell(fakeCtx, 0, 0, { text: '  서울\n\t카페\u0007 ', aspect: NaN, style: 'bar' });
  assert.equal(filled[0], '서울카페');

  // planChunkSigns ignores control-only names and NaN shop coords
  const pip = (x, z, pts) => x >= pts[0] && x <= pts[2] && z >= pts[1] && z <= pts[5];
  const bld = { pts: [0, 0, 12, 0, 12, 12, 0, 12], x0: 0, x1: 12, z0: 0, z1: 12, top: 15, k: 3 };
  const items = planChunkSigns(
    [
      [NaN, 5, 0, 0, '깨진상가'],
      [6, 13, 0, 0, '  \n\t  '],
      [6, 13, 0, 0, '부산\n국밥'],
    ],
    { blds: [bld], pip, heightAt: () => 0 },
  );
  assert.ok(items.every(it => it[8] === '부산국밥'));

  // bakeGlyphSign handles empty string without NaN/Infinity vertices
  const atlas = getSignAtlas();
  const face = [0, 0, 0, 4, 3.8, 12, 0, 1, 1, 0, 10, bld, 1, null, null, null];
  const fakeBuf = {
    v: 0, i: 0,
    pos: new Float32Array(300), norm: new Float32Array(300),
    uv: new Float32Array(200), col: new Float32Array(300),
    em: new Float32Array(100), idx: new Uint16Array(300),
  };
  bakeGlyphSign(fakeBuf, [face, 5, 1.5, 0.76, 3.0, 3.76, 1, 0, '', 1], atlas);
  bakeGlyphSign(fakeBuf, [face, 5, 0.3, 1.2, 4.5, 5.7, 5, 0, '', 1], atlas);
  for (let k = 0; k < fakeBuf.v * 3; k++) {
    assert.ok(Number.isFinite(fakeBuf.pos[k]), `pos[${k}] must stay finite`);
  }

  // createChannelSign with NaN dims does not produce NaN vertices
  const origDoc = globalThis.document;
  globalThis.document = {
    createElement: () => ({ width: 0, height: 0, getContext: () => fakeCtx }),
  };
  try {
    const m = createChannelSign({ text: '제주\t감귤', width: NaN, height: NaN, depth: NaN, em: NaN });
    const pos = m.geometry.attributes.position.array;
    for (let k = 0; k < pos.length; k++) assert.ok(Number.isFinite(pos[k]));
    assert.ok(Number.isFinite(m.material.emissiveIntensity));
    m.geometry.dispose();
    m.material.map?.dispose();
    m.material.dispose();
  } finally {
    globalThis.document = origDoc;
  }

  // createSignChunkTask dispose is idempotent
  const task = createSignChunkTask([[6, 13, 0, 0, '강릉커피']], () => 0, 0.08, { blds: [bld], pip });
  assert.ok(task);
  task.dispose();
  task.dispose();
  assert.equal(task.done, true);
  disposeSignAtlas();
});

// 3. public/app-ext/rooftops.js NaN dt/pos guards and idempotent dispose
await test('rooftops.js guards NaN dt/pos and disposes idempotently without GPU leaks', async () => {
  let subDisposed = 0;
  const noopSub = () => ({ update() {}, dispose() { subDisposed++; } });
  const { createRooftopProps } = makeRooftops({
    THREE,
    assetUrl: p => p,
    pointInPoly: () => true,
    loadGlbGeometries: async () => ({ prop: new THREE.BoxGeometry() }),
    createGuideSigns: noopSub,
    createRoofBillboards: noopSub,
    createAptNumbers: noopSub,
    createBridgeNames: noopSub,
    createTowerNames: noopSub,
    SEOUL_HERO_LANDMARKS: [],
    heroLandmarkExclusion: l => l,
    inHeroLandmarkExclusion: () => false,
    J: {
      'chunks/bake-tiles.json': async () => ({ ok: false }),
      'data/rooftop-props-meta.json': async () => ({ ok: true, json: async () => ({ files: ['prop'], obstacles: {}, cr: [] }) }),
      'data/seoul-streams.json': async () => ({ ok: false }),
      'data/seoul-markets.json': async () => ({ ok: false }),
      'data/seoul-community-props.json': async () => ({ ok: false }),
    },
  });
  const scene = new THREE.Scene();
  const coll = { byChunk: new Map(), propObstacles: null };
  const rt = createRooftopProps({
    scene,
    manifest: { origin: { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 }, zones: [] },
    heightAt: () => 0,
    streamer: { root: { children: [] }, committedCount: 0, roadSegsAround: () => [] },
    coll,
    isLowSpec: () => false,
  });
  await rt.readyPromise;
  // Two objects can straddle the camera without either being in view.
  const mesh = scene.getObjectByName('prop'), cam = new THREE.PerspectiveCamera(60, 1, .1, 100);
  mesh.count = 2;
  for (const i of [0, 1]) mesh.setMatrixAt(i, new THREE.Matrix4().makeTranslation(i ? 20 : -20, 0, -5));
  mesh.computeBoundingSphere();
  const view = new THREE.Frustum().setFromProjectionMatrix(cam.projectionMatrix);
  assert.ok(view.intersectsObject(mesh));
  for (const [offset, expected] of [[0, 0], [20, 2], [0, 0]]) {
    mesh.position.x = offset;
    mesh.updateMatrixWorld();
    mesh.onBeforeRender(null, scene, cam);
    assert.equal(mesh.count, expected, 'only cull wholly hidden groups');
    mesh.onAfterRender();
    assert.equal(mesh.count, 2, 'restore the group before the next camera');
  }
  mesh.count = 0;
  // Non-finite position and dt must not throw or poison timers
  rt.update(NaN, { x: NaN, z: 0 }, 'noon');
  rt.update(-1, { x: 0, z: 0 }, 'night');
  rt.update(0.8, { x: 0, z: 0 }, 'sunset');

  rt.dispose();
  rt.dispose(); // idempotent
  assert.equal(subDisposed, 5, 'all 5 rooftop sub-modules must dispose exactly once');
  assert.equal(coll.propObstacles, null);
});

// 4. Banned punctuation check
await test('modified sign and rooftop files contain no banned punctuation', () => {
  for (const file of [
    'src/sign-glyphs.js',
    'src/signs.js',
    'public/app-ext/rooftops.js',
    'tests/kr-signs-roof-hygiene.mjs',
  ]) {
    const txt = fs.readFileSync(file, 'utf8');
    assert.ok(!/[\u2014\u2013\u00b7]/.test(txt), `${file} contains banned punctuation`);
  }
});

console.log(`kr-signs-roof-hygiene: ${passed} tests passed`);
