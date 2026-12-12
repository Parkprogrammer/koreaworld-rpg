// npm run critic:motion -- [output directory]
// Render actual citizen doubles from the working tree without a running server.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';

const out = process.argv[2] || fs.mkdtempSync(path.join(tmpdir(), 'citizen-poses-'));
fs.mkdirSync(out, { recursive: true });
async function loadPw() {
  try { return await import('playwright'); } catch {}
  const req = createRequire(import.meta.url);
  for (const r of [process.env.NODE_PATH, path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules'), '/usr/lib/node_modules', '/usr/local/lib/node_modules'].filter(Boolean)) { try { return req(path.join(r, 'playwright')); } catch {} }
  console.error('[FAIL] motion critic: Node Playwright를 찾지 못함'); process.exit(1);
}
const { chromium } = await loadPw();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 430 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    const f = url.pathname;
    if (f === '/') return route.fulfill({ contentType: 'text/html', body:
      '<style>body{margin:0}</style><script type=importmap>{"imports":{"three":"/three/build/three.module.js"}}</script>' });
    const file = path.join(f.startsWith('/three/') ? 'node_modules' : 'public', f);
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: '' });
  });
  for (const [gesture, time, varied = false] of [
    ['phone', 1.25], ['phone', 1.8], ['phone', 5.4],
    // Include first contact on both swipes. The idle clip shifts the wrist
    // between swipes even when the peak pose still reaches the screen.
    ['phone', 1.25, true], ['phone', 1.55, true], ['phone', 1.8, true],
    ['phone', 3.05, true], ['phone', 3.3, true],
    ['shade', 1.5], ['sleeve', 1.3], ['breathe', 1.7],
  ]) {
    await page.goto('http://localhost/');
    const phones = await page.evaluate(async ([gesture, time, varied]) => {
      const T = await import('three'), { GLTFLoader } = await import('/three/examples/jsm/loaders/GLTFLoader.js');
      const data = async name => (await fetch('data/' + name + '.json')).json();
      const sh = await data('streamer-shaders');
      globalThis.__koopLib = {
        THREE: T, GLTFLoader, getSh: () => sh, lruG: (m, k) => m.get(k), ldJ: () => null,
        mkEl(t, o, p) { const e = Object.assign(document.createElement(t), o); p?.appendChild(e); return e; },
        makeGeo(pk) {
          const g = new T.BufferGeometry();
          for (const [k, a, n] of sh.ui.stS.ga) if (pk[k]) g.setAttribute(a, new T.BufferAttribute(pk[k], n));
          if (pk.idx) g.setIndex(new T.BufferAttribute(pk.idx, 1));
          return g;
        },
      };
      const av = await import('/avatar/avatar.js'), look = await import('/avatar/look.js');
      await av.loadAvatarMeta();
      av.setAvatarUi((await data('world-static')).avatarUi);
      const mgr = av.createAvatarManager({ st: {}, skins: { casual: new T.Group() } });
      if (!await mgr.ensureReady()) throw Error('avatar load');
      const scene = new T.Scene(), renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
      renderer.setSize(1200, 430);
      renderer.setClearColor(0xe0e6ed);
      document.body.replaceChildren(renderer.domElement);
      const camera = new T.OrthographicCamera(-1.62, 1.62, .58, -.58, .01, 15);
      camera.position.set(0, 1.27, 4);
      const light = new T.DirectionalLight(0xfff8e8, 1.85);
      light.position.set(4, 6, 6);
      scene.add(new T.HemisphereLight(0xffffff, 0xd7ced0, 1.8), light);
      let count = 0;
      for (const [i, arch] of ['kr-youth-m', 'kr-office-f', 'kr-office-m', 'kr-youth-f'].entries()) {
        const p = look.archAvatar({ uuid: 'preset' + i, age: 27 }, arch);
        const shape = varied ? { bw:[2, -2, -1, 1][i], ht:[1, 2, -2, -1][i] } : { bw:0 };
        const d = await mgr.makeDouble({ ...p, acc: {}, face: 1, brow: 1, mouth: 1, fs: 1, ...shape, bd: 0 });
        scene.add(d.obj);
        d.obj.position.x = (i - 1.5) * .81;
        d.obj.rotation.y = [.1, -1.35, 1.3, -.35][i];
        const a = { yaw: 0, hdY: 0, gaitMode: 0, pq: .3, gesture };
        for (let j = 0; j < Math.round(time * 60); j++) d.step(1 / 60, 0, undefined, a);
        let phone;
        d.obj.traverseVisible(o => {
          if (o.name === 'handheld-phone') { phone = o; count++; }
        });
        if (phone) {
          // Measure the deformed index finger over the lit screen rectangle
          // in local metres. The last finger joint alone misses air taps.
          d.obj.updateMatrixWorld(true);
          const proj = new T.Matrix4().copy(phone.matrixWorld).invert();
          const v = new T.Vector3();
          let nearest = -Infinity;
          d.obj.traverseVisible(o => {
            if (!o.isSkinnedMesh) return;
            const tip = o.skeleton.bones.findIndex(b => b.name === 'Index3R');
            if (tip < 0) return;
            const { skinIndex, skinWeight } = o.geometry.attributes;
            for (let j=0; j<skinIndex.count; j++) {
              for (let k=0; k<4; k++) {
                if (skinIndex.getComponent(j,k) !== tip || skinWeight.getComponent(j,k) <= .25) continue;
                o.getVertexPosition(j,v).applyMatrix4(o.matrixWorld).applyMatrix4(proj);
                if (Math.abs(v.x)<.033 && Math.abs(v.y)<.068) nearest = Math.max(nearest,v.z);
                break;
              }
            }
          });
          const gap = -.0046 - nearest;
          if (!Number.isFinite(gap) || gap < -.003 || gap > .005) throw Error(arch + ' finger/glass gap ' + gap + ' at ' + time);
        }
      }
      renderer.render(scene, camera);
      return count;
    }, [gesture, time, varied]);
    await page.screenshot({ path: path.join(out, gesture + '-' + time + (varied ? '-shapes' : '') + '.png') });
    assert.equal(phones, gesture === 'phone' && time < 5 ? 4 : 0, gesture + ' at ' + time);
    assert.deepEqual(errors, []);
  }
  console.log('[PASS] motion renders', out);
} finally { await browser.close(); }
