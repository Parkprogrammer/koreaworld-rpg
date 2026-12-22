// public/lib/geometry-rest.js with the real three: a still shape leaves memory after its upload and is drawn again, the same,
// after each lost graphics context.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
const { restGeometry } = await import('../public/lib/geometry-rest.js');
assert.equal(restGeometry(null), null); assert.deepEqual(restGeometry({}), {});

const chrome = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome', '/opt/pw-browsers/chromium'].find(p => p && existsSync(p));
let chromium; try { ({ chromium } = await import('playwright')); } catch {}
if (!chrome || !chromium) { console.log('[SKIP] geometry rest: no browser'); process.exit(0); }
const server = createServer((q, r) => {
  if (q.url === '/') return r.end('<!doctype html>');
  if (!q.url.endsWith('.js')) return r.writeHead(404).end();
  r.setHeader('content-type', 'text/javascript');
  r.end(readFileSync(q.url === '/geometry-rest.js' ? 'public/lib/geometry-rest.js' : 'node_modules/three/build' + q.url));
}).listen(0);
const browser = await chromium.launch({ executablePath: chrome, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  const out = await page.evaluate(async () => {
    const T = await import('/three.module.js'), { restGeometry } = await import('/geometry-rest.js');
    const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true }), gl = renderer.getContext(); renderer.setSize(64, 64, false);
    globalThis.__game = { renderer };
    const camera = new T.PerspectiveCamera(50, 1, .1, 10), scene = new T.Scene(); camera.position.set(1, 1, 3); camera.lookAt(0, 0, 0);
    const g = restGeometry(new T.TorusKnotGeometry(.6, .2, 60, 8)), h = restGeometry(new T.BoxGeometry(.5, .5, .5), false), mat = new T.MeshNormalMaterial();
    const box = new T.Mesh(h, mat); box.position.set(-.9, .8, 0); scene.add(new T.Mesh(g, mat), box);
    const shot = () => { renderer.render(scene, camera); const d = new Uint8Array(64 * 64 * 4); gl.readPixels(0, 0, 64, 64, gl.RGBA, gl.UNSIGNED_BYTE, d); return d.join(); };
    const until = async f => { const t = performance.now(); while (!f()) { if (performance.now() - t > 8000) return false; await new Promise(r => setTimeout(r, 15)); } return true; };
    const all = x => [...Object.values(x.attributes), x.index], rests = () => until(() => [...all(g), ...Object.values(h.attributes)].every(a => !a.array.length));
    const want = shot(), res = { rests: await rests(), index: h.index.array.length, same: shot() === want, back: [] };
    const ext = gl.getExtension('WEBGL_lose_context');
    for (let i = 0; i < 2; i++) {
      ext.loseContext(); await new Promise(r => setTimeout(r, 200)); ext.restoreContext(); await until(() => !gl.isContextLost());
      if (i) shot(); // a frame before the numbers are back
      res.back.push(await until(() => shot() === want) && await rests() && shot() === want);
    }
    return res;
  });
  assert.deepEqual(errors, []);
  assert.deepEqual(out, { rests: true, index: 36, same: true, back: [true, true] });
  console.log('geometry rest ok');
} finally { await browser.close(); server.close(); }
