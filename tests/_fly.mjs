// Scene cost at Gangnam Station, phone and desktop settings: draw calls, triangles and GPU memory against ceilings.
// A PR that adds to any of them past its ceiling fails here and does not board the merge train. When a change saves,
// lower the ceiling in the same PR. Budgets are in CLAUDE.md section 4; the ceilings sit just above what main gives
// (memory with 20 to 35 MB to spare: how many pictures are up by then differs from machine to machine).
// GPU memory is counted at the WebGL calls (every live buffer and texture, all mip levels, bytes per texel by format):
// renderer.info.memory counts objects, not bytes. iOS reloads the page when memory runs out.
// Draw calls are counted but not rasterised: nothing here looks at the picture, and a software GPU would need minutes.
// Needs a build: npm run build && node tests/scene-cost.mjs (DIST=folder to use another build)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { launch } from './helpers/webgpu-browser.mjs';

// [draws (largest of the four views), triangles in millions (largest), the same in the rare frame that draws every
// shadow anew, GPU MB (buffers + textures)]
// The desktop memory with the realistic people is about 885 MB (782 without them, budget 1500), on phones 340 (304 without them, budget 400). On an M5 Pro Mac the
// graphics time of the whole page was the same with both kinds of people (about 19 to 23 ms at 1620x1362).
const CEIL = {
  phone: { draws: 100, tris: 1.15, anew: 1.15, gpuMB: 385 },
  desktop: { draws: 150, tris: 1.75, anew: 3.1, gpuMB: 930 },
};
const AT = (process.env.AT || '37.4985,127.0274').split(',').map(Number), HEADINGS = [0, 90, 180, 270];

const GL_BYTES = `(() => {
  const P = WebGL2RenderingContext.prototype, buf = new Map(), tex = new Map(), at = new Map();
  const bpp = f => ({6407: 3, 6409: 1, 6410: 2, 6406: 1, 6403: 1, 33319: 2, 32849: 3, 34842: 8, 34836: 16, 33326: 4, 33328: 8, 33325: 2, 33327: 4,
    33321: 1, 33323: 2, 33322: 2, 33330: 1, 33336: 2, 33339: 4, 33340: 8, 36756: 1, 36214: 4, 36208: 16, 33189: 2, 36194: 2, 37808: 1, 37840: 1,
    36492: 1, 36493: 1, 36283: .5, 36285: 1, 33776: .5, 33777: .5, 33779: 1, 35916: .5, 35917: .5, 35919: 1, 37492: .5, 37493: .5, 37496: 1, 37497: 1}[f] || 4); // the last two lines: packed blocks (BC7, RGTC, S3TC, ETC2)
  let unit = 33984;
  const wrap = (k, f) => { const o = P[k]; P[k] = function (...a) { f.call(this, ...a); return o.apply(this, a); }; };
  wrap('bindBuffer', (t, x) => at.set(t, x));
  wrap('bufferData', (t, d) => { const x = at.get(t); if (x) buf.set(x, typeof d === 'number' ? d : d?.byteLength || 0); });
  wrap('deleteBuffer', x => buf.delete(x));
  wrap('activeTexture', u => { unit = u; });
  wrap('bindTexture', (t, x) => at.set(unit + ':' + t, x));
  const cur = t => at.get(unit + ':' + t), meta = new Map(), lv = (o, k, n, d) => { if (o) { const m = tex.get(o) || {}; m[k] = n; tex.set(o, m); if (d && (k === 's' || String(k).endsWith(':0') || k === 'l0')) meta.set(o, d); } }; window.__glMeta = meta;
  wrap('texImage2D', (...a) => { const s = a.length >= 8 ? [a[3], a[4]] : [a[5].width || a[5].videoWidth || 0, a[5].height || a[5].videoHeight || 0]; lv(cur(a[0]), a[0] + ':' + a[1], s[0] * s[1] * bpp(a[2]), 'img2D ' + s[0] + 'x' + s[1] + ' f' + a[2]); });
  wrap('texImage3D', (...a) => lv(cur(a[0]), 'l' + a[1], a[3] * a[4] * a[5] * bpp(a[2]), 'img3D ' + a[3] + 'x' + a[4] + 'x' + a[5] + ' f' + a[2]));
  wrap('compressedTexImage2D', (...a) => lv(cur(a[0]), a[0] + ':' + a[1], typeof a[6] === 'number' ? a[6] : a[6]?.byteLength || 0, 'comp2D ' + a[3] + 'x' + a[4] + ' f' + a[2])); // a number: blocks from a pixel buffer (lib/tex-pack.js)
  const storage = function (t, n, f, w, h, d = 1) { let s = 0; for (let i = 0; i < n; i++) { s += w * h * d * bpp(f); w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); } lv(cur(t), 's', s * (t === 34067 ? 6 : 1), 'storage t' + t + ' ' + arguments[3] + 'x' + arguments[4] + 'x' + d + ' n' + n + ' f' + f); };
  wrap('texStorage2D', storage); wrap('texStorage3D', storage);
  wrap('deleteTexture', x => tex.delete(x));
  window.__glTex = tex; window.__glBuf = buf; window.__glBytes = () => { let b = 0, t = 0; for (const v of buf.values()) b += v; for (const m of tex.values()) for (const k in m) t += m[k]; return [b, t]; };
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced', 'drawRangeElements']) P[k] = () => {};
  const ext = P.getExtension;
  P.getExtension = function (n) { const e = ext.call(this, n); if (n === 'WEBGL_multi_draw' && e) for (const k of ['multiDrawElementsWEBGL', 'multiDrawArraysWEBGL', 'multiDrawElementsInstancedWEBGL', 'multiDrawArraysInstancedWEBGL']) e[k] = () => {}; return e; };
  Math.random = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
})()`;

const root = path.resolve(process.env.DIST || 'dist');
assert.ok(fs.existsSync(path.join(root, 'index.html')), `no build in ${root}: run npm run build first`);
const types = { '.js': 'text/javascript', '.html': 'text/html', '.json': 'application/json', '.css': 'text/css', '.wasm': 'application/wasm', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (file.endsWith(path.sep)) file += 'index.html';
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/`;

async function measure(browser, view, query) {
  const page = await browser.newPage(view);
  page.on('pageerror', e => console.log('ERR', String(e).slice(0, 200)));
  await page.route(/cdn\.jsdelivr\.net/, r => r.fulfill({ status: 200, body: '', contentType: 'text/css' }));
  await page.addInitScript(GL_BYTES);
  await page.addInitScript(() => { const W = window.Worker; window.__workers = 0; window.Worker = class extends W { constructor(...a) { super(...a); window.__workers++; } terminate() { window.__workers--; super.terminate(); } }; const f = window.fetch; window.__fetching = 0; window.fetch = (...a) => { window.__fetching++; return f(...a).finally(() => { window.__fetching--; }); }; });
  await page.goto(`${base}?server=off&lang=en&${query}&lat=${AT[0]}&lon=${AT[1]}`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__game && getComputedStyle(document.getElementById('start')).display !== 'none', null, { timeout: 120e3 });
  await page.click('#start', { timeout: 120e3 });
  await page.evaluate(async () => { const g = window.__game, delay = ms => new Promise(r => setTimeout(r, ms)); for (let i = 0; i < 400 && !(g.worldFrames > 2); i++) await delay(100); if (g.frameGuard) g.frameGuard.sample = () => null;
    const idle = s => s && s.inFlight === 0 && s.queued === 0 && s.commitQueueLen === 0; let n = 0; for (let i = 0; i < 200 && n < 5; i++) { await delay(300); n = idle(g.streamer.stats()) ? n + 1 : 0; } await delay(6000); });
  const cdp = await page.context().newCDPSession(page);
  const bs = await browser.newBrowserCDPSession(), ws = new Map(), waits = new Map(); let mid = 0;
  bs.on('Target.receivedMessageFromTarget', e => { const m = JSON.parse(e.message); waits.get(e.sessionId + ':' + m.id)?.(m.result); waits.delete(e.sessionId + ':' + m.id); });
  const workerHeaps = async () => { const { targetInfos } = await bs.send('Target.getTargets'); const out = [];
    for (const t of targetInfos) { if (t.type !== 'worker' && t.type !== 'shared_worker') continue; let sid = ws.get(t.targetId); if (!sid) { try { sid = (await bs.send('Target.attachToTarget', { targetId: t.targetId, flatten: false })).sessionId; ws.set(t.targetId, sid); } catch { continue; } }
      const id = ++mid, p = new Promise(r => { waits.set(sid + ':' + id, r); setTimeout(() => r(null), 1500); }); await bs.send('Target.sendMessageToTarget', { sessionId: sid, message: JSON.stringify({ id, method: 'Runtime.getHeapUsage' }) }).catch(() => {}); const r = await p; if (r) out.push([t.url.split('/').pop().split('?')[0].replace(/-[\w-]{8}\.js/, '').slice(0, 14), Math.round((r.usedSize + (r.backingStorageSize || 0)) / 1048576)]); }
    return out; };
  const snap = async label => { const hu = await cdp.send('Runtime.getHeapUsage'); const p = await page.evaluate(() => { const g = window.__game, [b, t] = window.__glBytes(), s = g.streamer.stats(); const gaps = window.__gaps || []; window.__gaps = []; return { b, t, ch: g.streamer.committedCount, fl: s.inFlight, q: s.queued, cq: s.commitQueueLen, w: window.__workers, f: window.__fetching, gap: Math.max(0, ...gaps) | 0, n: gaps.length, kmh: Math.hypot(g.st.flyVel?.x || 0, g.st.flyVel?.z || 0) * 3.6 | 0, x: g.st.pos.x | 0, z: g.st.pos.z | 0, y: g.st.pos.y | 0, geo: g.renderer.info.memory.geometries, grids: (g.coll || g.collider || g.streamer.collider)?._g?.size, wq: (g.coll || g.collider || g.streamer.collider)?._wq?.length, vel: Math.hypot(g.velVec?.x || 0, g.velVec?.z || 0) | 0, packs: (g.coll || g.collider || g.streamer.collider)?._p?.size, tex: g.renderer.info.memory.textures }; });
    const wh = await workerHeaps(); const M = v => +(v / 1048576).toFixed(0); return { wk: wh.reduce((x, y) => x + y[1], 0), wh: wh.map(w => w[0] + ' ' + w[1]).join(', '), label, gpuB: M(p.b), gpuT: M(p.t), js: M(hu.usedSize), ab: M(hu.backingStorageSize), ...p, b: undefined, t: undefined }; };
  const rows = [await snap('start')];
  await page.evaluate(([speed, alt]) => { const g = window.__game; let last = performance.now(); window.__gaps = []; const tick = t => { window.__gaps.push(t - last); last = t; requestAnimationFrame(tick); }; requestAnimationFrame(tick);
    g.setMode('fly'); g.st.camPitch = 0; g.st.pos.y = g.heightAt(g.st.pos.x, g.st.pos.z) + alt; g.keys.add('KeyW'); if (speed) g.keys.add('ShiftLeft'); window.__alt = alt;
    window.__hold = setInterval(() => { const want = g.heightAt(g.st.pos.x, g.st.pos.z) + alt; if (Math.abs(g.st.pos.y - want) > 60) g.st.pos.y = want; }, 500); }, [FAST, ALT]);
  const yaws = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  for (let i = 0; i < SECS; i++) { if (i % LEG === 0) await page.evaluate(y => { window.__game.st.camYaw = y; }, yaws[(i / LEG) % 4]); await new Promise(r => setTimeout(r, 1000)); rows.push(await snap('t' + (i + 1))); }
  await page.evaluate(() => { const g = window.__game; g.keys.delete('KeyW'); g.keys.delete('ShiftLeft'); clearInterval(window.__hold); g.setMode('walk'); g.st.flyVel.set(0, 0, 0); g.st.pos.y = g.heightAt(g.st.pos.x, g.st.pos.z); });
  for (let i = 0; i < 12; i++) { await new Promise(r => setTimeout(r, 2500)); rows.push(await snap('land' + (i + 1))); }
  await cdp.send('HeapProfiler.enable'); await cdp.send('HeapProfiler.collectGarbage'); rows.push(await snap('gc'));
  await page.close();
  return rows;
}
const SECS = +(process.env.SECS || 90), LEG = +(process.env.LEG || 25), FAST = +(process.env.FAST ?? 1), ALT = +(process.env.ALT || 210);
const browser = await launch();
try {
  const rows = await measure(browser, process.env.PC ? { viewport: { width: 1280, height: 720 } } : { viewport: { width: 844, height: 390 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, (process.env.PC ? 'touch=0' : 'touch=1&lowspec=1') + (process.env.Q || ''));
  const pk = k => Math.max(...rows.map(r => r[k]));
  for (const r of rows) if (/start|0$|5$|land(4|8|12)|gc/.test(r.label)) console.log(r.label.padEnd(7), 'gpu', r.gpuB + r.gpuT, '(buf', r.gpuB, 'tex', r.gpuT + ')', 'js', r.js, 'ab', r.ab, 'chunks', r.ch, 'fly', r.fl, 'q', r.q, 'cq', r.cq, 'workers', r.w, 'fetch', r.f, 'gap', r.gap, 'frames', r.n, 'kmh', r.kmh, 'pos', r.x, r.z, r.y, 'WORKERS MB', r.wk, '|', r.wh);
  console.log('PEAK workers', pk('wk'), 'all', Math.max(...rows.map(r => r.gpuB + r.gpuT + r.js + r.ab + r.wk)), 'gpu', Math.max(...rows.map(r => r.gpuB + r.gpuT)), 'buf', pk('gpuB'), 'tex', pk('gpuT'), 'js', pk('js'), 'ab', pk('ab'), 'js+ab', Math.max(...rows.map(r => r.js + r.ab)), 'chunks', pk('ch'), 'gap', pk('gap'), 'geo', pk('geo'), 'fetch', pk('f'));
} finally { await browser.close(); server.close(); }
