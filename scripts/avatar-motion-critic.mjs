// npm run critic:motion -- [output directory]
// Render actual citizen doubles from the working tree without a running server.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { streetLightCheck } from './lib/avatar-exposure.mjs';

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
  for (const [gesture, time, varied = false] of [
    // Same commuter just before a one-frame stop and on the first step back.
    ['resume', .65, true], ['resume', 41/60, true],
    ['nod', .85, true],
    ['bench', .1, true], ['bench', 1.5, true], ['bench-rain', 1.5, true], ['bench-short', 1.5, true],
    ['bench-skirt', 1.5, true],
    ['umbrella', .55, true], ['umbrella', .95, true],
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
      const wet = gesture === 'umbrella' || gesture === 'bench-rain';
      const nod = gesture === 'nod' && (await import('/npc/gait.js')).stepPosture;
      if (nod) camera.position.y = 1.4;
      const benches = gesture.startsWith('bench') && (await data('npc/places')).bn;
      const people = [];
      if (gesture === 'resume') {
        camera.left = -3; camera.right = 3;
        camera.top = 1.075; camera.bottom = -1.075; camera.position.y = .95;
        camera.updateProjectionMatrix();
      }
      if (wet) {
        camera.left = -2.48; camera.right = 2.48;
        camera.top = .89; camera.bottom = -.89; camera.position.y = 1.45;
        camera.updateProjectionMatrix();
      }
      if (benches) {
        camera.left = -3.5; camera.right = 3.5;
        camera.top = 1.255; camera.bottom = -1.255; camera.position.y = .88;
        camera.updateProjectionMatrix();
        const floor = new T.Mesh(new T.BoxGeometry(9,.3,3), new T.MeshStandardMaterial({ color:0x918a81 }));
        floor.position.y = -.15;
        scene.add(floor);
      }
      let count = 0;
      const short = gesture === 'bench-short', skirt = gesture === 'bench-skirt';
      if (skirt) {
        camera.position.y = 2.9;
        camera.lookAt(0, .65, .24);
      }
      const archetypes = skirt ? ['kr-office-f', 'kr-youth-f', 'kr-office-f', 'kr-youth-f']
        : short ? ['kr-child-boy', 'kr-child-girl', 'kr-office-m', 'kr-youth-f']
        : ['kr-youth-m', 'kr-office-f', 'kr-office-m', 'kr-youth-f'];
      for (const i of archetypes.keys()) {
        const sample = nod ? i >> 1 : i, arch = archetypes[sample];
        const p = look.archAvatar({ uuid: 'preset' + sample, age: short && i < 2 ? 9 : 27 }, arch);
        const shape = varied ? { bw:[2, -2, -1, 1][sample], ht:[1, 2, -2, -1][sample] } : { bw:0 };
        if (skirt) {
          shape.heightM = [1.32,1.49,1.76,1.87][i];
          shape.legs = 'f-formal-legs';
        } else if (benches && i === 2) shape.feet = 'm-worker-feet';
        if (short) {
          shape.heightM = [1.32,1.33,1.6,1.48][i];
          if (i === 3) shape.legs = 'f-formal-legs';
        }
        const profile = { ...p, acc: {}, face: 1, brow: 1, mouth: 1, fs: 1, ...shape, bd: 0 };
        const d = await mgr.makeDouble(profile);
        scene.add(d.obj);
        d.obj.position.x = (i - 1.5) * (wet ? 1.21 : .81);
        d.obj.rotation.y = [.1, -1.35, 1.3, -.35][i];
        const a = { yaw: 0, hdY: 0, gaitMode: 0, pq: .3, gesture };
        if (nod) {
          // Each pair shares one gait phase and gaze. The second person
          // nods at peak lift or stoop, both of which used to mask the cue.
          a.gaitMode = 1;
          a.hdY = sample ? 1.05 : -1.05;
          d.obj.rotation.y = a.yaw = sample ? .37 : -.37;
          if (i % 2) a.nodAt = time - .32;
          for (let f = 1; f <= Math.round(time * 60); f++) {
            nod(a, f/60, sample ? .95 : 0, sample ? 0 : .98);
            d.step(1/60, 1.4, undefined, a);
          }
          continue;
        }
        if (benches) {
          const [name, dx, dz] = benches[[1, 0, 2, 1][i]];
          const seat = (await new GLTFLoader().loadAsync('models/' + name + '.glb')).scene;
          const x = (i - 1.5) * 1.7, yaw = [-1.34, -.48, 1.42, .23][i];
          seat.position.x = d.obj.position.x = x;
          seat.rotation.y = d.obj.rotation.y = yaw;
          seat.translateX(-dx).translateZ(-dz);
          scene.add(seat);
          seat.updateMatrixWorld(true);
          // Cast onto a slat beside the centre seam.
          const top = seat.localToWorld(new T.Vector3(dx, .8, dz + .05));
          const height = new T.Raycaster(top, new T.Vector3(0,-1,0)).intersectObject(seat)[0]?.point.y;
          if (!(Math.abs(height - .462) < .01)) throw Error(name + ' bench height ' + height);
          Object.assign(a, { x, y:0, z:0, yaw, _gy:0, hs0:i, sit:true, st:{ seatHeight:.462 }, wt:9, gesture:'none', gaitMode:-2 });
          if (wet) {
            const hM = look.baseHeight(profile.body) * look.heightScale(profile);
            people.push({ d, a:{ ...a, p:.2, hM, npc:{ uuid:'rain'+i, age:27 } } });
            continue;
          }
          for (let f = 1; f <= Math.round(time * 60); f++) {
            a.fadeTime = f/60;
            a.fadeMode = a.fadeTime < .38 ? 0 : null;
            if (i === 3 && f > 50) { a.chat = 1; a.hdY = Math.min(.95, (f - 50) * .035); }
            d.step(1/60, 0, undefined, a);
          }
          continue;
        }
        if (gesture === 'resume') {
          d.obj.position.x = (i - 1.5) * 1.46;
          d.obj.rotation.y = i < 2 ? -1.4 : .65;
          for (let f = 1; f <= Math.round(time * 60); f++) {
            a.gaitMode = f === 40 ? 0 : 1;
            d.step(1/60, a.gaitMode * 1.35, undefined, a);
          }
          continue;
        }
        if (wet) {
          const height = new T.Box3().setFromObject(d.obj, true).getSize(new T.Vector3()).y;
          people.push({ d, a: { ...a, gesture:'none', gaitMode:1, x:d.obj.position.x, y:0, z:0,
            yaw:d.obj.rotation.y, p:time%1, hM:height, npc:{uuid:'rain'+i,age:27} } });
          continue;
        }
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
          let nearest = -Infinity, thumb = -Infinity, hold = Infinity, clear = Infinity;
          d.obj.traverseVisible(o => {
            if (!o.isSkinnedMesh) return;
            const tip = o.skeleton.bones.findIndex(b => b.name === 'Index3R');
            const support = o.skeleton.bones.findIndex(b => b.name === 'Thumb3L');
            if (tip < 0 && support < 0) return;
            const fingers = o.skeleton.bones.map(b => /^(Index|Middle|Ring|Pinky)3L$/.test(b.name) ? 1 :
              /^(Middle|Ring|Pinky)[23]R$/.test(b.name) ? 2 : 0);
            const { skinIndex, skinWeight } = o.geometry.attributes;
            for (let j=0; j<skinIndex.count; j++) {
              for (let k=0; k<4; k++) {
                const bone = skinIndex.getComponent(j,k);
                if ((bone !== tip && bone !== support && !fingers[bone]) || skinWeight.getComponent(j,k) <= .25) continue;
                o.getVertexPosition(j,v).applyMatrix4(o.matrixWorld).applyMatrix4(proj);
                if (bone === tip && Math.abs(v.x)<.033 && Math.abs(v.y)<.068) nearest = Math.max(nearest,v.z);
                // The holding thumb rests on the upper right of the phone.
                if (bone === support && v.x>0 && v.x<.037 && v.y>0 && v.y<.075) thumb = Math.max(thumb,v.z);
                // A perfect index tap can still hide other fingers passing
                // through the case, or a hovering left hand.
                if (fingers[bone]) {
                  const gap = Math.max(Math.abs(v.x)-.037, Math.abs(v.y)-.075, Math.abs(v.z)-.0045);
                  if (fingers[bone] === 1) hold = Math.min(hold,gap);
                  else clear = Math.min(clear,gap);
                }
                break;
              }
            }
          });
          const holdGap = -.0046 - thumb;
          if (hold < -.003 || hold > .005) throw Error(arch + ' supporting fingers to case ' + hold + ' at ' + time);
          if (!(clear > 0 && clear < .05)) throw Error(arch + ' curled fingers to case ' + clear + ' at ' + time);
          if (!Number.isFinite(holdGap) || Math.abs(holdGap) > .003) throw Error(arch + ' thumb/glass gap ' + holdGap + ' at ' + time);
          const gap = -.0046 - nearest;
          if (!Number.isFinite(gap) || gap < -.003 || gap > .005) throw Error(arch + ' finger/glass gap ' + gap + ' at ' + time);
        }
      }
      if (wet) {
        const {create} = await import('/npc/npc-places.js');
        const places = await create({ getJ:async path=>(await fetch(path)).json(), toX:x=>x, toZ:z=>z,
          scene, ar:{}, THREE:T, ok:()=>true, wx:()=> 'rain' });
        const actors = people.map(p=>p.a), finger = new T.Vector3();
        for (let j=1; j<=Math.round(time*60); j++) {
          if (!benches) for (const a of actors) a.p = j/60;
          places.props(actors,true);
          for (const {d,a} of people) {
            d.step(1/60, benches ? 0 : 1.4, undefined, a);
            const grip = a.soloCanopy;
            const nearest = Math.min(...['L','R'].map(side=>{
              d.obj.getObjectByName('Middle3'+side).getWorldPosition(finger);
              return Math.hypot(finger.x-grip.x,finger.z-grip.z,finger.y-grip.y+.77);
            }));
            if (!(nearest < .03)) throw Error(a.npc.uuid+' finger to grip '+nearest+' at frame '+j);
          }
        }
      }
      renderer.render(scene, camera);
      return count;
    }, [gesture, time, varied]);
    await page.screenshot({ path: path.join(out, gesture + '-' + (gesture === 'resume' ? Math.round(time * 60) : time) + (varied ? '-shapes' : '') + '.png') });
    assert.equal(phones, gesture === 'phone' && time < 5 ? 4 : 0, gesture + ' at ' + time);
    assert.deepEqual(errors, []);
  }
  // Match the game's camera and check where the player lands on screen,
  // including the space covered by the actual wardrobe and preview controls.
  await page.addStyleTag({ path: 'src/avatar/avatar.css' });
  await page.addStyleTag({ content: '*{box-sizing:border-box} .glass{background:#162338}' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(async () => {
    const { THREE: T } = globalThis.__koopLib;
    const av = await import('/avatar/avatar.js');
    const st = { pos: new T.Vector3(), mode: 'walk', yaw: 0, camYaw: 1, camPitch: .22, camDist: 7 };
    const camera = new T.PerspectiveCamera(65, innerWidth / innerHeight, .3, 24000);
    const casual = new T.Group(), mgr = av.createAvatarManager({ st, camera, skins: { casual } });
    const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setClearColor(0x8090a4);
    renderer.domElement.id = 'c';
    document.querySelector('canvas').replaceWith(renderer.domElement);
    document.body.className = 'mb-touch mb-port';
    const scene = new T.Scene(), key = new T.DirectionalLight(0xfff8e8, 1.9);
    key.position.set(4, 6, 6);
    scene.add(casual, key, new T.HemisphereLight(0xffffff, 0xd7ced0, 1.8));
    // A non-default mask catches cleanup that resets the camera to layer 0.
    camera.layers.enable(4);
    casual.layers.enable(5);
    const cameraMask = camera.layers.mask, hostMask = casual.layers.mask;
    await mgr.toggleWardrobe(true);
    const checkStudio = () => {
      const rig = scene.getObjectByName('wardrobe-studio');
      if (!rig?.visible || !camera.layers.test(rig.layers) || camera.layers.test(key.layers)) throw Error('studio isolation');
      let meshes = 0;
      casual.traverseVisible(o => {
        if (o.isSkinnedMesh && camera.layers.test(o.layers)) meshes++;
        else if (o.isMesh && !camera.layers.test(o.layers)) throw Error('hidden outfit part');
      });
      if (!meshes) throw Error('missing studio avatar');
    };
    const checkClosed = () => {
      if (camera.layers.mask !== cameraMask || casual.layers.mask !== hostMask || scene.getObjectByName('wardrobe-studio')) throw Error('studio layer restoration');
      casual.traverse(o => { if (o.isMesh && o.layers.mask !== 1) throw Error('studio layer on outfit'); });
    };
    checkStudio();
    globalThis.preview = (closeUp, layout) => {
      document.body.className = 'aw-open ' + layout;
      dispatchEvent(new Event('resize'));
      const score = document.querySelector('.aw-summary'), review = document.querySelector('.aw-crit');
      const tabs = document.querySelector('.aw-tabs'), rect = tabs.getBoundingClientRect();
      score.click();
      const open = tabs.getBoundingClientRect();
      if (review.hidden || rect.top !== open.top || rect.height !== open.height) throw Error('review shifted tabs');
      score.click();
      if (!review.hidden) throw Error('review did not close');
      const buttons = document.querySelector('#aw-camera').children;
      if (buttons[+closeUp].getAttribute('aria-pressed') !== 'true') throw Error('incorrect camera mode');
      renderer.setSize(innerWidth, innerHeight);
      camera.position.set(0, 1.6, st.camDist);
      camera.lookAt(0, 1.6, 0);
      renderer.render(scene, camera);
      // Include the forward foot. The origin at ground level can be above
      // the sheet even when the shoe itself is occluded.
      const v = new T.Vector3(), bounds = new T.Box3();
      casual.traverseVisible(mesh => {
        if (!mesh.isSkinnedMesh) return;
        for (let i = 0; i < mesh.geometry.attributes.position.count; i++) {
          mesh.getVertexPosition(i, v).applyMatrix4(mesh.matrixWorld).project(camera);
          bounds.expandByPoint(v);
        }
      });
      const panel = document.querySelector('#avatar-wardrobe').getBoundingClientRect();
      const portrait = layout.includes('mb-port');
      const bottom = portrait ? panel.top : innerHeight, width = portrait ? innerWidth : panel.left;
      const top = buttons[0].parentNode.getBoundingClientRect().bottom;
      const head = (1 - bounds.max.y) * innerHeight / 2, shoe = (1 - bounds.min.y) * innerHeight / 2;
      const x = (1 + v.set(0, 1.6, 0).project(camera).x) * innerWidth / 2;
      if (Math.abs(x - width / 2) > 1 || head < top || (!closeUp && shoe > bottom) ||
          shoe - head < (bottom - top) * (closeUp ? 1.5 : .75)) throw Error('wardrobe framing ' + [layout, top, head, shoe, bottom]);
    };
    const fill = () => [...av.avatarNightMats()].some(m => m.emissive.r > .01);
    if (!fill()) throw Error('missing wardrobe fill');
    globalThis.previewState = { st, camera, mgr, fill, scene, renderer, casual, cameraMask, checkStudio, checkClosed };
  });
  await page.waitForFunction(() => document.querySelector('#avatar-style-css').sheet);
  for (const [width, height, layout] of [[390, 844, 'mb-touch mb-port'], [844, 390, 'mb-touch mb-land'], [1024, 768, '']]) {
    await page.setViewportSize({ width, height });
    for (const close of [false, true]) {
      await page.evaluate(([face, mode]) => {
        if (mode.includes('mb-port')) document.querySelectorAll('.aw-tab')[+face].click();
        else document.querySelectorAll('#aw-camera button')[+face].click();
        return globalThis.preview(face, mode);
      }, [close, layout]);
      if (layout.includes('mb-port')) await page.screenshot({ path: path.join(out, close ? 'face.png' : 'outfit.png') });
    }
  }
  await page.mouse.move(180, 200);
  await page.mouse.down();
  await page.mouse.move(280, 200);
  await page.mouse.up();
  await page.evaluate(async () => {
    const { st, camera, mgr } = globalThis.previewState;
    if (Math.abs(st.camYaw + 1.2) > .001) throw Error('drag rotation');
    document.querySelectorAll('#aw-camera button')[2].click();
    if (st.camYaw !== st.yaw) throw Error('front view');
    const { scene, renderer, cameraMask, checkStudio, checkClosed } = globalThis.previewState;
    const studio = document.querySelector('#aw-camera button:last-child');
    studio.click();
    if (camera.layers.mask !== cameraMask || scene.getObjectByName('wardrobe-studio').visible) throw Error('city preview');
    studio.click();
    document.querySelector('.aw-tab').click();
    const edit = async el => {
      el.click();
      while (mgr.status === 'loading') await new Promise(requestAnimationFrame);
      checkStudio();
      renderer.render(scene, camera);
      return JSON.stringify(mgr.profile);
    };
    const initial = JSON.stringify(mgr.profile);
    const looks = document.querySelectorAll('.aw-gallery .aw-cover');
    if (looks.length !== 10) throw Error('missing outfits');
    const changed = await edit(looks[1]);
    if (initial === changed || mgr.profile.body !== 'f') throw Error('outfit switch');
    const [undo, redo] = document.querySelectorAll('.aw-history');
    if (await edit(undo) !== initial || await edit(redo) !== changed) throw Error('outfit history');
    for (let i = 0; i < looks.length; i++) await edit(document.querySelectorAll('.aw-gallery .aw-cover')[i]);
    await mgr.apply({ ...mgr.profile, face: 12, irisColor: null, eyeGap: 2 }, false);
    document.querySelectorAll('.aw-tab')[1].click();
    const eyeCard = i => document.querySelectorAll('.aw-eyes .aw-cover')[i];
    await edit(eyeCard(0));
    if (mgr.profile.face !== 12) throw Error('active eye lost blue iris');
    await edit(eyeCard(1)); await edit(eyeCard(0));
    if (mgr.profile.face !== 12 || mgr.profile.eyeGap !== 2) throw Error('legacy eye colour or gap lost');
    document.querySelector('.aw-tab').click();
    const saved = JSON.stringify(mgr.profile);
    document.querySelector('.aw-save').click();
    await edit(document.querySelector('.aw-gallery .aw-cover'));
    if (await edit(document.querySelector('.aw-look button')) !== saved) throw Error('saved look changed');
    document.querySelector('.aw-palette[aria-pressed="false"]').click();
    while (mgr.status === 'loading') await new Promise(requestAnimationFrame);
    checkStudio();
    renderer.render(scene, camera);
    await mgr.toggleWardrobe(false);
    checkClosed();
    const size = renderer.info.memory.geometries;
    await mgr.toggleWardrobe(true);
    checkStudio();
    renderer.render(scene, camera);
    await mgr.toggleWardrobe(false);
    checkClosed();
    if (renderer.info.memory.geometries !== size) throw Error('studio geometry leak');
    if (globalThis.previewState.fill()) throw Error('wardrobe fill left on in daylight');
    if (camera.view?.enabled || camera.zoom !== 1 || st.camYaw !== 1 || st.camPitch !== .22 || st.camDist !== 7) throw Error('camera restoration');
  });
  // Render the actual wardrobe meshes, including styles from the same source.
  // A cache keyed by source instead of cut would give them identical silhouettes.
  await page.setViewportSize({ width: 1440, height: 480 });
  for (const refit of [false, true]) {
    await page.evaluate(async refit => {
      const { THREE: T } = globalThis.__koopLib, { hairCuts } = await import('/avatar/avatar.js');
      const { mgr, renderer, scene, casual } = globalThis.previewState;
      scene.remove(casual);
      const styles = refit ? ['f-adventurer-head', 'f-soldier-head', 'f-casual-head', 'f-suit-head', 'f-scifi-head', 'm-crop'] : hairCuts.map(h => h[0]);
      const models = [], bounds = new Set(), dye = '835545';
      for (const id of styles) {
        const acc = refit && id === 'm-crop' ? { hat: ['cap', '#325d7e'] } : {};
        const d = await mgr.makeDouble({ body: 'm', head: 'm-suit-head', acc, face: 1, mouth: 1, hair: id, colors: { hair: '#' + dye } });
        if (d.profile.hair !== id) throw Error('hair lost on normalize ' + id);
        if (acc.hat && !d.obj.getObjectByName('avatar-acc')) throw Error('missing cap');
        const box = new T.Box3();
        d.obj.traverseVisible(o => {
          if (o.name !== 'avatar-hair') return;
          if (o.material.color.getHexString() !== dye) throw Error('hair dye ' + id);
          o.geometry.computeBoundingBox();
          box.union(o.geometry.boundingBox);
        });
        const size = box.getSize(new T.Vector3()).toArray();
        if (!size.every(x => x > 0 && Number.isFinite(x))) throw Error('missing hair ' + id);
        bounds.add(size.map(x => x.toPrecision(3)).join());
        d.obj.position.x = (models.length - (styles.length - 1) / 2) * .6;
        models.push(d); scene.add(d.obj);
      }
      if (bounds.size !== models.length || models.length < 6) throw Error('duplicate hair geometry');
      const cam = new T.OrthographicCamera(-1.8, 1.8, .3, -.3, .01, 15);
      cam.position.set(0, 1.52, 4);
      renderer.setSize(innerWidth, innerHeight);
      renderer.autoClear = false; renderer.clear();
      for (const front of [true, false]) {
        for (const d of models) d.obj.rotation.y = front ? 0 : 1.36;
        renderer.setViewport(0, front ? 240 : 0, 1440, 240);
        renderer.render(scene, cam);
      }
      for (const d of models) { d.obj.removeFromParent(); d.dispose(); }
    }, refit);
    await page.screenshot({ path: path.join(out, refit ? 'hair-refit.png' : 'hair.png') });
  }
  const shots = await page.evaluate(streetLightCheck);
  for (const {id,gray,navy,png} of shots) {
    fs.writeFileSync(path.join(out, 'suits-'+id+'.png'), Buffer.from(png.split(',')[1], 'base64'));
    assert.ok(gray[1]>16 && gray[1]<81 && navy[2]-navy[0]>10 && gray[0]-navy[0]>5,
      'coats must retain their dyes at game exposure: '+JSON.stringify({id,gray,navy}));
    if (id.endsWith('-far')) {
      const close = shots.find(s=>s.id===id.replace('-far','-near'));
      for (const k of ['gray','navy'])
        assert.ok(close[k].every((c,i)=>Math.abs(c-(k==='gray'?gray:navy)[i])<=16), 'coat pops at '+id);
    }
  }
  assert.deepEqual(errors, []);
  console.log('[PASS] motion renders', out);
} finally { await browser.close(); }
