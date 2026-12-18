// node scripts/walk-style-near-shot.mjs [out.png] [styles,comma] [seconds]
// 근접 아바타(시민 더블)에 걸음걸이 스타일을 입혀 걷는 모습을 한 줄로 찍는다.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { streetLightCheck } from './lib/avatar-exposure.mjs';

const out = process.argv[2] || '/tmp/walk-style-near.png', styles = (process.argv[3] || '0,1,2,4,5,6,9,10,15').split(',').map(Number), time = +(process.argv[4] || 1.3);
async function loadPw() {
  try { return await import('playwright'); } catch {}
  const req = createRequire(import.meta.url);
  for (const r of [process.env.NODE_PATH, path.join(path.dirname(process.execPath), '..', 'lib', 'node_modules'), '/usr/lib/node_modules', '/usr/local/lib/node_modules'].filter(Boolean)) { try { return req(path.join(r, 'playwright')); } catch {} }
  console.error('[FAIL] motion critic: Node Playwright를 찾지 못함'); process.exit(1);
}
const { chromium } = await loadPw();
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage({ viewport: { width: 1600, height: 520 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (/^(phones|SLV)/.test(m.text())) console.log(m.text()); });
  // Shader compilation can leave a missing garment without throwing a JS exception.
  page.on('console', msg => {
    if (msg.type() === 'error' && /WebGLProgram|Shader Error|VALIDATE_STATUS/i.test(msg.text())) errors.push(msg.text());
  });
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== 'http://localhost') return route.abort();
    const f = url.pathname;
    if (f === '/src/glb-lite.js' || f === '/src/three-ns.js') return route.fulfill({ path:f.slice(1) });
    if (f === '/') return route.fulfill({ contentType: 'text/html', body:
      '<style>body{margin:0}</style><script type=importmap>{"imports":{"three":"/three/build/three.module.js"}}</script>' });
    const file = path.join(f.startsWith('/three/') ? 'node_modules' : 'public', f);
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404, body: '' });
  });

  await page.goto('http://localhost/');
  await page.evaluate(([s, g]) => { globalThis.STILL = s; globalThis.GEST = g; }, [!!process.env.WS_STILL, process.env.WS_GEST || ""]);
  await page.evaluate(async ([styles, time]) => {
    const T = await import('three'), { GLTFLoader } = await import('/three/examples/jsm/loaders/GLTFLoader.js');
    const data = async name => (await fetch('data/' + name + '.json')).json();
    const sh = await data('streamer-shaders');
    globalThis.__koopLib = {
      THREE: T, GLTFLoader, getSh: () => sh, lruG: (m, k) => m.get(k), ldJ: (key, fallback) => JSON.parse(localStorage.getItem(key)) ?? fallback,
      svJ(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
      mkEl(t, o, p) { const e = Object.assign(document.createElement(t), o); p?.appendChild(e); return e; },
      makeGeo(pk) {
        const g = new T.BufferGeometry();
        for (const [k, a, n] of sh.ui.stS.ga) if (pk[k]) g.setAttribute(a, new T.BufferAttribute(pk[k], n));
        if (pk.idx) g.setIndex(new T.BufferAttribute(pk.idx, 1));
        return g;
      },
    };
    const av = await import('/avatar/avatar.js'), look = await import('/avatar/look.js'), ws = await import('/npc/walk-style.js');
    await av.loadAvatarMeta();
    av.setAvatarUi((await data('world-static')).avatarUi);
    const mgr = av.createAvatarManager({ st: {}, skins: { casual: new T.Group() } });
    if (!await mgr.ensureReady()) throw Error('avatar load');
    const scene = new T.Scene(), renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setSize(1600, 520); renderer.setClearColor(0xe0e6ed);
    document.body.replaceChildren(renderer.domElement);
    const w = styles.length * .45, camera = new T.OrthographicCamera(-w, w, .98, -.98 + .25, .01, 15);
    camera.position.set(0, .98, 4); camera.rotation.y = 0;
    const light = new T.DirectionalLight(0xfff8e8, 1.85); light.position.set(4, 6, 6);
    scene.add(new T.HemisphereLight(0xffffff, 0xd7ced0, 1.8), light);
    const people = [];
    for (const [i, s] of styles.entries()) {
      const arch = ['kr-office-m', 'kr-youth-f', 'kr-senior-m', 'kr-youth-m', 'kr-office-f'][i % 5];
      const p = look.archAvatar({ uuid: 'ws' + i, age: s === 15 || s === 6 ? 72 : 30 }, arch);

      const CARRY = { 'kr-office-m': { w:.082, d:.35, h:.223, body:0x2a201b, trim:0x181310, brass:true, rigid:true }, 'kr-youth-f': { w:.088, d:.26, h:.29, body:0xebe3d2, trim:0xcfc4ae }, 'kr-office-f': { w:.082, d:.24, h:.23, body:0x5a3c2e, trim:0x3b261c, brass:true } }; const d = await mgr.makeDouble({ ...p, acc: {}, face: 1, brow: 1, mouth: 1, fs: 1, bd: 0 }, { carry: globalThis.GEST === 'wet' ? CARRY[arch] : undefined, sleeve: globalThis.GEST === 'sleeve' && i % 2 === 0, mask: globalThis.GEST === 'sleeve' && i % 3 === 0 ? '#eef0f1' : null, pad: globalThis.GEST === 'sleeve' && i % 2 === 0 ? { value: .022 } : null }); // WS_GEST=sleeve: 짝수 칸만 겨울 긴소매 if (globalThis.GEST === 'sleeve') { const L = []; d.obj.traverse(o => { if (o.isSkinnedMesh && /skin/i.test([].concat(o.material)[0]?.name || '')) L.push([o.name, d.profile.sleeve, o.geometry.groups.length, o.geometry.userData.slv, [].concat(o.material).length].join(':')); }); console.log('SLV', i, arch, L.join(' ')); }
      scene.add(d.obj);
      d.obj.position.x = (i - (styles.length - 1) / 2) * .9;
      d.obj.rotation.y = .75;
      // WS_GEST=sit, sitphone: 높이 45 cm 벤치에 앉힌다 (sitphone은 앉아서 휴대폰 보기, sitcross는 다리 꼬기)
      if (/^sit/.test(globalThis.GEST)) { const bench = new T.Mesh(new T.BoxGeometry(.5, .05, .42), new T.MeshLambertMaterial({ color: 0x8b6b4a })); bench.position.set(d.obj.position.x - Math.sin(.75) * .12, .425, -Math.cos(.75) * .12); bench.rotation.y = .75; scene.add(bench); }
      // WS_GEST=trolley: 끌개 손잡이(왼쪽 22 cm, 몸 뒤 20 cm, 높이 90 cm 막대 끝 80 cm)를 막대로 그린다
      if (globalThis.GEST === 'trolley') { const bar = new T.Mesh(new T.CylinderGeometry(.016, .016, .36, 8).rotateZ(Math.PI / 2), new T.MeshLambertMaterial({ color: 0x334155 })); const s = Math.sin(.75), c = Math.cos(.75); bar.position.set(d.obj.position.x + c * .22 - s * .2, .82, -s * .22 - c * .2); bar.rotation.y = .75; scene.add(bar); }
      // WS_GEST=stroller: 유모차 손잡이 자리(몸 앞 38 cm, 높이 98 cm, 폭 46 cm)에 막대를 그려 손이 닿는지 본다
      if (globalThis.GEST === 'stroller') { const bar = new T.Mesh(new T.CylinderGeometry(.016, .016, .46, 8).rotateZ(Math.PI / 2), new T.MeshLambertMaterial({ color: 0x334155 })); bar.position.set(d.obj.position.x + Math.sin(.75) * .38, .98, Math.cos(.75) * .38); bar.rotation.y = .75; scene.add(bar); }
      people.push({ d, a: { arch, gesture: /^(yawn|cough)$/.test(globalThis.GEST) ? globalThis.GEST : undefined, lauW: globalThis.GEST === 'laugh' ? 1 : 0, lauT: .05, carry: globalThis.GEST === 'wet' ? 1 : 0, yaw: .75, hdY: 0, gaitMode: STILL ? 0 : 1, pq: .3, strl: globalThis.GEST === 'stroller', trl: globalThis.GEST === 'trolley', ...(/^sit/.test(globalThis.GEST) ? { sit: 1, st: { seatHeight: .45, rest: 1, seatPhase: 1 }, sph: globalThis.GEST === 'sitphone' ? 1 : 0, xl: globalThis.GEST === 'sitcross' ? 1 + (i & 1) : 0 } : {}), gesture: globalThis.GEST === 'wet' ? 'none' : globalThis.GEST || 'none', wet: globalThis.GEST === 'wet', vis: globalThis.GEST === 'visor', talkT: globalThis.GEST === 'talk' ? 99 : 0, say: globalThis.GEST === 'talk' ? '네' : '', b5: [0, 0, 1, 0, 0], ws: s, p: 0, hs0: i, x: d.obj.position.x, z: 0, _gy: 0 } });
    }
    for (let f = 1; f <= Math.round(time * 60); f++) for (const [i, { d, a }] of people.entries()) { a.p = STILL ? a.p : (a.p + 1.35 / 60 / 1.34 / 2) % 1; d.step(1 / 60, STILL ? 0 : 1.35, undefined, a); }
    const report = people.map(({ d, a }) => {
      let ph = null; d.obj.traverseVisible(o => { if (o.name === 'handheld-phone') ph = o; });
      const head = d.obj.getObjectByName('Head'), v = new T.Vector3(), h = new T.Vector3();
      return [a.ws, ph ? +ph.getWorldPosition(v).distanceTo(head.getWorldPosition(h)).toFixed(3) : null];
    });
    console.log('phones', JSON.stringify(report));
    renderer.render(scene, camera);
    const c = document.createElement('canvas'); c.width = 1600; c.height = 520; const x = c.getContext('2d');
    x.drawImage(renderer.domElement, 0, 0); x.font = '15px sans-serif'; x.fillStyle = '#333';
    styles.forEach((s, i) => x.fillText(ws.STYLES[s][0], 800 + (i - (styles.length - 1) / 2) * .9 / (2 * w) * 1600 - 22, 18));
    c.id = 'out'; document.body.replaceChildren(c);
  }, [styles, time]);
  if (errors.length) throw Error(errors.join('\n').slice(0, 3000));
  await page.locator('#out').screenshot({ path: out });
  console.log('wrote', out);
} finally { await browser.close(); }
