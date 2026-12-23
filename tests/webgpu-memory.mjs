// node tests/webgpu-memory.mjs
// 1. Buffers of instanced meshes hold what is drawn (src/webgpu/memory.js), and the picture is the same as with whole ones.
// 2. Pictures are packed into blocks on the graphics card (src/webgpu/pack.js): they look the same, poor fits stay whole, and
//    a canvas that is drawn again shows its new picture at once.
// 3. Pictures of the palace halls have only the levels the screen can show (src/webgpu/streamed.js), and look like whole ones.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';

const root = process.cwd();
const server = http.createServer((q, r) => {
  const rel = q.url.split('?')[0].replace(/^\/three\//, '/node_modules/three/build/'), file = path.join(root, rel);
  if (rel === '/') { r.setHeader('content-type', 'text/html'); return void r.end('<!doctype html><script type="importmap">{"imports":{"three":"/three/three.webgpu.js","three/webgpu":"/three/three.webgpu.js","three/tsl":"/three/three.tsl.js"}}</script>'); }
  if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return void r.writeHead(404).end();
  r.setHeader('content-type', 'text/javascript'); fs.createReadStream(file).pipe(r);
});
await new Promise(ok => server.listen(0, '127.0.0.1', ok));
const browser = await launch();
try {
  const page = await browser.newPage();
  page.on('pageerror', e => console.log('PE', e.message));
  page.on('console', m => ['error', 'warning'].includes(m.type()) && console.log('  ', m.text().slice(0, 600)));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const rooms = await page.evaluate(async () => {
    const T = await import('three/webgpu'), { snugInstances } = await import('/src/webgpu/memory.js'), W = 128, errors = [];
    const make = async snug => {
      const r = new T.WebGPURenderer({ canvas: document.createElement('canvas') }); await r.init(); if (!r.backend.isWebGPUBackend) return null;
      r.backend.device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 300)));
      const stats = snug && snugInstances(r), g = new T.PlaneGeometry(.06, .06), far = new T.Vector3(), scene = new T.Scene(), camera = new T.OrthographicCamera(-1, 1, 1, -1, 0, 5), target = new T.RenderTarget(W, W); camera.position.z = 2;
      const mark = new Uint8Array(4000 * 4).fill(3); g.setAttribute('mark', new T.InstancedBufferAttribute(mark, 4));
      const material = new T.MeshBasicNodeMaterial(), { attribute, vec4 } = await import('three/tsl'); material.colorNode = vec4(attribute('mark', 'uvec4')).div(9);
      const mesh = new T.InstancedMesh(g, material, 4000), twin = new T.InstancedMesh(g, material, 4000), m = new T.Matrix4(); mesh.frustumCulled = twin.frustumCulled = false; scene.add(mesh, twin);
      const unset = n => { if (snug) mesh.instanceMatrix.array.fill(0, 0, n * 16); else for (let i = 0; i < n; i++) mesh.setMatrixAt(i, m.identity()); }; unset(1); // a slot nobody has set stands for the identity
      for (let i = 1; i < 4000; i++) mesh.setMatrixAt(i, m.makeTranslation(i % 32 / 16 - 1, (i >> 5) % 32 / 16 - 1, 0));
      for (let i = 0; i < 4000; i++) twin.setMatrixAt(i, m.makeTranslation(i % 7 / 9, .9, .1));
      mesh.count = 5; twin.count = 2;
      const shot = async () => { r.setRenderTarget(target); r.render(scene, camera); r.setRenderTarget(null); return [...await r.readRenderTargetPixelsAsync(target, 0, 0, W, W)]; };
      const put = (i, x, y) => { mesh.setMatrixAt(i, m.makeTranslation(x, y, 0)); mesh.instanceMatrix.addUpdateRange(i * 16, 16); mesh.instanceMatrix.needsUpdate = true; };
      const steps = [() => {}, () => { mesh.count = 700; }, () => { put(3, .5, .55); put(3000, .7, .7); }, () => { mesh.count = 3500; twin.count = 900; }, () => { mark.fill(8); g.attributes.mark.array.fill(8); g.attributes.mark.needsUpdate = true; mesh.count = 90; },
        () => { unset(2); mesh.instanceMatrix.needsUpdate = true; }, () => { twin.count = 4000; }];
      const shots = []; for (const f of steps) { f(); shots.push(await shot()); }
      return { shots, stats, room: snug && mesh.instanceMatrix.koopRoom };
    };
    const a = await make(false), b = await make(true); if (!a || !b) return null;
    await new Promise(ok => setTimeout(ok, 1200)); // the replaced buffers are gone
    return { same: a.shots.map((s, i) => s.filter((v, k) => v !== b.shots[i][k]).length), lit: a.shots.map(s => s.filter((v, k) => k % 4 < 3 && v).length), stats: b.stats, room: b.room, errors };
  });
  if (!rooms) console.log('[SKIP] no WebGPU');
  else {
    console.log(JSON.stringify(rooms));
    assert.deepEqual(rooms.errors, []);
    assert.ok(rooms.same.every(n => n === 0), 'a snug buffer changes the picture: ' + rooms.same);
    assert.ok(new Set(rooms.lit).size > 3 && rooms.stats.grown >= 3 && rooms.room === 4000);
    console.log('webgpu instance rooms: ok');
  }
  const out = await page.evaluate(async () => {
    const T = await import('three/webgpu'), { sharePictures } = await import('/src/webgpu/pictures.js'), { packPictures } = await import('/src/webgpu/pack.js');
    const r = new T.WebGPURenderer({ canvas: document.createElement('canvas') }); await r.init();
    if (!r.backend.isWebGPUBackend || !r.hasFeature('texture-compression-astc')) return null;
    const errors = []; r.backend.device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 300)));
    const S = 256, shares = sharePictures(r.backend), scene = new T.Scene(), camera = new T.OrthographicCamera(-2.5, 2.5, .5, -.5, 0, 2), target = new T.RenderTarget(S * 5, S); camera.position.z = 1;
    const cv = Object.assign(document.createElement('canvas'), { width: S, height: S }), pen = cv.getContext('2d', { willReadFrequently: true });
    const canvas = f => { const d = pen.createImageData(S, S); for (let i = 0; i < S * S; i++) d.data.set(f(i % S, i / S | 0), i * 4); pen.putImageData(d, 0, 0); };
    const data = (f, srgb) => { const a = new Uint8Array(S * S * 4); for (let i = 0; i < S * S; i++) a.set(f(i % S, i / S | 0), i * 4); return Object.assign(new T.DataTexture(a, S, S), { magFilter: T.LinearFilter, minFilter: T.LinearMipmapLinearFilter, generateMipmaps: true, colorSpace: srgb ? T.SRGBColorSpace : '', needsUpdate: true }); };
    let seed = 1; const rnd = () => (seed = Math.imul(seed, 48271) >>> 0) >>> 24;
    canvas((x, y) => [x, y, 128 + 60 * Math.sin(x / 9), 255]);
    const list = { drawn: new T.CanvasTexture(cv), holes: data((x, y) => [200, x, 40, Math.hypot(x - 128, y - 128) < 80 ? 255 : 0]), three: data((x, y) => [128 + 90 * Math.sin(x / 5), 128 + 90 * Math.cos(y / 6), (x * y >> 5) & 127, 255]), noise: data(() => [rnd(), rnd(), rnd(), 255]) };
    list.drawn.colorSpace = T.SRGBColorSpace; list.clone = list.drawn.clone(); for (const k in list) list[k].name = k;
    Object.values(list).forEach((map, i) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false })); m.position.x = i - 2; scene.add(m); });
    const shot = async () => { r.setRenderTarget(target); r.render(scene, camera); r.setRenderTarget(null); return r.readRenderTargetPixelsAsync(target, 0, 0, S * 5, S); };
    const off = (a, b, i) => { let e = 0, n = 0; for (let y = 0; y < S; y++) for (let x = i * S; x < (i + 1) * S; x++) for (let c = 0; c < 3; c++) { e += (a[(y * S * 5 + x) * 4 + c] - b[(y * S * 5 + x) * 4 + c]) ** 2; n++; } return Math.sqrt(e / n); };
    const pack = packPictures(r, shares, { rest: 0, tick: 5 }), idle = async () => { const t = performance.now(); do await new Promise(ok => setTimeout(ok, 30)); while (pack.waiting() && performance.now() - t < 60000); };
    const formats = () => Object.fromEntries(Object.entries(list).map(([k, t]) => [k, r.backend.get(t).texture.format]));
    const before = await shot(); await idle();
    const packed = formats(), after = await shot(), misses = Object.keys(list).map((k, i) => +off(before, after, i).toFixed(2));
    canvas(() => [250, 0, 0, 255]); list.drawn.needsUpdate = true;
    const again = await shot(), whole = formats(); await idle();
    const last = await shot(), end = formats();
    // Given back while others are still in use, then all of it.
    list.clone.dispose(); scene.remove(scene.children[4]); await shot();
    canvas(() => [0, 0, 250, 255]); list.drawn.needsUpdate = true; await shot(); const mid = [S >> 1, S >> 1];
    for (const k in list) list[k].dispose(); await idle(); await shot(); await r.backend.device.queue.onSubmittedWorkDone(); await new Promise(ok => setTimeout(ok, 1200)); await shot(); pack.stop();
    const px = (a, i) => [...a.slice((mid[1] * S * 5 + i * S + mid[0]) * 4).slice(0, 3)];
    return { packed, misses, again: [px(again, 0), px(again, 4)], whole, last: px(last, 4), end, list: pack.list, errors };
  });
  if (!out) console.log('[SKIP] no ASTC on this adapter');
  else {
    console.log(JSON.stringify(out));
    assert.deepEqual(out.errors, []);
    const s = 'astc-4x4-unorm-srgb', l = 'astc-4x4-unorm';
    assert.deepEqual(out.packed, { drawn: s, holes: l, three: l, noise: 'rgba8unorm', clone: s });
    assert.ok(out.misses.every(m => m < 4) && out.misses[3] === 0, 'packed pictures differ by ' + out.misses);
    for (const p of [...out.again, out.last]) assert.ok(p[0] > 235 && p[1] < 5 && p[2] < 5, 'a canvas drawn again shows ' + p);
    assert.equal(out.whole.drawn, 'rgba8unorm-srgb'); assert.equal(out.whole.clone, 'rgba8unorm-srgb');
    assert.equal(out.end.drawn, s); assert.equal(out.end.clone, s);
    console.log('webgpu picture packing: ok');
  }
  const streamed = await page.evaluate(async () => {
    const T = await import('three/webgpu'), { sharePictures } = await import('/src/webgpu/pictures.js'), { packPictures } = await import('/src/webgpu/pack.js'), { streamPictures } = await import('/src/webgpu/streamed.js');
    const r = new T.WebGPURenderer({ canvas: document.createElement('canvas') }); await r.init(); if (!r.backend.isWebGPUBackend) return null;
    const errors = [], warned = [], { warn } = console; console.warn = (...a) => { warned.push(a.join(' ').slice(0, 200)); };
    r.backend.device.addEventListener('uncapturederror', e => errors.push(e.error.message.slice(0, 300)));
    const S = 64, shares = sharePictures(r.backend), camera = new T.OrthographicCamera(-2, 2, .5, -.5, 0, 2), target = new T.RenderTarget(S * 4, S); camera.position.z = 1;
    const cv = Object.assign(document.createElement('canvas'), { width: 256, height: 256 }), pen = cv.getContext('2d'), d = pen.createImageData(256, 256);
    for (let i = 0; i < 65536; i++) d.data.set([i % 256, i >> 8, 128 + 90 * Math.sin(i % 256 / 11), 255], i * 4); pen.putImageData(d, 0, 0);
    // The colour picture and a plain one from the same source, each beside its whole twin.
    const color = new T.Texture(null), plain = color.clone(); color.colorSpace = T.SRGBColorSpace; color.source.streamed = true; Object.defineProperty(color.source, 'data', { get: () => ({ width: 256, height: 256, complete: false }), set() {} });
    const twin = new T.CanvasTexture(cv); twin.flipY = false; const twinPlain = twin.clone(); twin.colorSpace = T.SRGBColorSpace;
    const scene = new T.Scene(), meshes = [color, twin, plain, twinPlain].map((map, i) => { const m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map, toneMapped: false })); m.position.x = i - 1.5; scene.add(m); return m; });
    const shot = async () => { r.setRenderTarget(target); r.render(scene, camera); r.setRenderTarget(null); return r.readRenderTargetPixelsAsync(target, 0, 0, S * 4, S); };
    const off = (a, i) => { let e = 0; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) for (let c = 0; c < 3; c++) e += (a[(y * S * 4 + x + i * S) * 4 + c] - a[(y * S * 4 + x + (i + 1) * S) * 4 + c]) ** 2; return Math.sqrt(e / S / S / 3); };
    const runs = [];
    for (const packs of [false, true]) {
      const pack = packs && r.hasFeature('texture-compression-astc') ? packPictures(r, shares) : null; if (packs && !pack) continue;
      globalThis.pack = pack; const stream = globalThis.stream ||= streamPictures(r, shares, { get encode() { return globalThis.pack?.encode; } }); if (!packs) await shot();
      for (const skip of [2, 0, 1]) {
        const bitmap = await createImageBitmap(cv, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), bytes = await stream.send(new Set([color, plain]), bitmap, skip, () => true); bitmap.close();
        const a = await shot(); runs.push({ packs, skip, bytes, size: r.backend.get(color).texture.width, format: r.backend.get(plain).texture.format, off: [off(a, 0), off(a, 2)].map(v => +v.toFixed(2)) });
      }
    }
    const stream = globalThis.stream, late = color.clone(); meshes[0].material.map = late; meshes[0].material.needsUpdate = true;
    const same = off(await shot(), 0), gone = await stream.send(new Set([color]), await createImageBitmap(cv), 0, () => false), before = stream.count;
    meshes[0].visible = meshes[2].visible = false; for (const t of [color, plain]) t.dispose(); const between = stream.count; late.dispose();
    await shot(); await new Promise(ok => setTimeout(ok, 1200)); await shot(); console.warn = warn;
    return { runs, same, gone, before, between, left: [stream.count, stream.bytes], errors, warned };
  });
  if (streamed) {
    console.log(JSON.stringify(streamed));
    assert.deepEqual(streamed.errors, []); assert.deepEqual(streamed.warned.filter(w => /[Ii]mage|\[webgpu\]/.test(w)), []);
    for (const q of streamed.runs) { assert.equal(q.size, 256 >> q.skip); assert.ok(q.off.every(v => v < (q.packs ? 4 : 1.5)), 'streamed pictures differ: ' + JSON.stringify(q)); assert.equal(q.format.startsWith('astc'), q.packs); }
    assert.ok(streamed.same < 4 && streamed.gone === 0);
    assert.deepEqual([streamed.before, streamed.between, ...streamed.left], [2, 1, 0, 0]);
    console.log('webgpu streamed pictures: ok');
  }
} finally { await browser.close(); server.close(); }
