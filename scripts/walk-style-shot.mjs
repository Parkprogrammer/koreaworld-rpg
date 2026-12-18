// node scripts/walk-style-shot.mjs [out.png] [archetype] [phase]
// 군중 셰이더(npc.js와 같은 패치 순서)로 걸음걸이 스타일 16가지를 한 줄로 그린다. 서버 없이 public을 바로 읽는다.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

async function loadPw() {
  try { return await import('playwright'); } catch {}
  const req = createRequire(import.meta.url);
  for (const r of [process.env.NODE_PATH, path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules'), '/usr/lib/node_modules', '/usr/local/lib/node_modules'].filter(Boolean)) { try { return req(path.join(r, 'playwright')); } catch {} }
  throw Error('playwright not found');
}
const { chromium } = await loadPw();

const out = process.argv[2] || '/tmp/walk-style.png', arch = process.argv[3] || 'kr-office-m', phases = (process.argv[4] || '.1,.35,.6,.85').split(',').map(Number);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 260 * phases.length } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    const f = url.pathname;
    if (f === '/') return route.fulfill({ contentType: 'text/html', body: '<style>body{margin:0}</style><script type=importmap>{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>' });
    const file = path.join(f.startsWith('/three/') ? 'node_modules' : 'public', f);
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: '' });
  });
  await page.goto('http://localhost/');
  await page.evaluate(([m, b, gp, lkO, slv]) => { globalThis.WS_MODE = m; globalThis.WS_BLEND = b; globalThis.WS_GRIP = gp; globalThis.WS_LOOK = lkO; globalThis.WS_SLV = slv; }, [+(process.env.WS_MODE ?? 1), process.env.WS_BLEND ? process.env.WS_BLEND.split(",").map(Number) : [0, 0], process.env.WS_GRIP ? process.env.WS_GRIP.split(",").map(Number) : null, !!process.env.WS_LOOK, process.env.WS_SLV ?? null]);
  await page.evaluate(async ([arch, phases, yaw]) => {
    const T = await import('three'), { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
    const { blendPoses } = await import('/npc/gait.js'), geo = (await import('/npc/npc-geo.js')).create(T);
    const ws = await import('/npc/walk-style.js');
    const man = await (await fetch('/models/citizens/manifest.json')).json(), tpl = await (await fetch('/data/npc/templates.json')).json();
    const ba = man.boneAnimation, i16 = new Int16Array(await (await fetch('/' + ba.file)).arrayBuffer());
    const grip = tpl.grip?.length === 536 && ba.texHeight === 432;
    const f32 = new Float32Array(i16.length + (grip ? 720 : 0));
    for (let i = 0; i < i16.length; i++) f32[i] = i16[i] / ba.quantScale;
    if (grip) for (let i = 0; i < 536; i++) f32[i16.length + i] = tpl.grip[i] / ba.quantScale;
    const tex = new T.DataTexture(f32, 60, ba.texHeight + (grip ? 3 : 0), T.RGBAFormat, T.FloatType);
    tex.minFilter = tex.magFilter = T.NearestFilter; tex.needsUpdate = true;
    const ai = man.archetypes.findIndex(a => a.id === arch), A = man.archetypes[ai];
    const ids = man.archetypes.map(a => a.id), wd = ws.bakeArmStyles(f32, 60, ids, f32.subarray(i16.length));
    const wt = new T.DataTexture(wd, ws.BAKE_WIDTH, ws.ROWS * ids.length * 16, T.RGBAFormat, T.FloatType); wt.minFilter = wt.magFilter = T.NearestFilter; wt.needsUpdate = true;
    const glb = await new GLTFLoader().loadAsync('/' + A.file);
    let g = geo.eyes(glb.scene.getObjectByProperty('isMesh', true).geometry);
    const hp = geo.pivot(g);
    const uHP = { value: Array.from({ length: 16 }, () => new T.Vector3(...hp)) };
    const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .76 });
    mat.onBeforeCompile = sh => {
      sh.uniforms.uB = { value: tex }; sh.uniforms.uT = { value: 0 }; sh.uniforms.uN = { value: 0 };
      tpl.ui.gl.forEach((p, i) => { const k = i < 4 ? 'vertexShader' : 'fragmentShader'; sh[k] = sh[k].replace(...p); });
      blendPoses(sh, grip); geo.blink(sh); sh.uniforms.uHP = uHP; geo.look(sh); ws.walkStyleShader(sh, { value: wt }, ids.length);
    };
    if (globalThis.WS_SLV != null) ws.SLEEVE.value = +globalThis.WS_SLV;
    const mode = +(globalThis.WS_MODE ?? 1), blend = globalThis.WS_BLEND || [0, 0];
    const n = 16 * phases.length, m = new T.InstancedMesh(g, mat, n);
    const an = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3), fa = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4), lk = new T.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    g.setAttribute('aAnim', an); g.setAttribute('aFade', fa); g.setAttribute('aLk', lk);
    const o = new T.Object3D();
    phases.forEach((ph, r) => { for (let s = 0; s < 16; s++) {
      const k = r * 16 + s;
      o.position.set((s - 7.5) * .95, -r * 2.05, 0); o.rotation.y = yaw; o.updateMatrix(); m.setMatrixAt(k, o.matrix);
      m.setColorAt(k, new T.Color(.5, .56, .66));
      an.setXYZ(k, ph, mode + .38 * ws.styPose(.2, s, blend[0], blend[1]), ai);
      if (globalThis.WS_LOOK) lk.setXYZ(k, 0xc08a6e, 0x1a1410, 0x303b50); // WS_LOOK=1 실제 피부, 머리, 아래옷 칠하기 (WS_SLV=긴소매 몫)
      if (globalThis.WS_GRIP) { const [gx, gy, gz] = globalThis.WS_GRIP; fa.setW(k, Math.round(gx * 160 + 96) * 65536 + Math.round(gy * 128) * 256 + Math.round(gz * 160 + 96)); } // WS_GRIP=x,y,z 빈손 IK 목표 (모형 m) // WS_MODE 0 = 서 있기, WS_BLEND=p,w 직전 스타일과 섞기
    } });
    const scene = new T.Scene(); scene.add(m, new T.HemisphereLight(0xffffff, 0x8a8480, .9));
    const L = new T.DirectionalLight(0xffffff, 1.1); L.position.set(3, 6, 8); scene.add(L);
    const h = phases.length * 2.05, cam = new T.OrthographicCamera(-8, 8, 1.95, 1.95 - h, .1, 50); cam.position.set(0, 0, 10);
    const R = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(1600, 260 * phases.length); R.setClearColor(0xe7ebef);
    document.body.appendChild(R.domElement); R.render(scene, cam);
    const c = document.createElement('canvas'); c.width = 1600; c.height = 260 * phases.length; const x = c.getContext('2d');
    x.drawImage(R.domElement, 0, 0); x.font = '13px sans-serif'; x.fillStyle = '#333';
    ws.STYLES.forEach(([name], s) => x.fillText(name, 800 + (s - 7.5) * 95 - 22, 14));
    c.id = 'out'; document.body.replaceChildren(c);
  }, [arch, phases, +(process.env.WS_YAW ?? 0.9)]);
  if (errors.length) throw Error(errors.join('\n').slice(0, 3000));
  await page.locator('#out').screenshot({ path: out });
  console.log('wrote', out);
} finally { await browser.close(); }
