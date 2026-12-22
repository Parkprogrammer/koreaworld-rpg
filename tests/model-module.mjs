// Real ESM imports with a temporary, local copy of each endpoint. A failed
// module evaluation stays in the module map. Repeating the same URL fails.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, unlinkSync, rmdirSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import '../scripts/lib/world-static.mjs';
import { modelModule, meshoptModule } from '../src/model-module.js';
import { GLTFLoader } from '../src/gltf-lazy.js';

const dir = mkdtempSync(join(tmpdir(), 'koop-model-')), lib = join(dir,'lib');
mkdirSync(lib);
const saved = new Map(['fetch','document','performance','__koopGL'].map(k => [k,Object.getOwnPropertyDescriptor(globalThis,k)]));
const endpoints = [];
function fixture(name, failures, body) {
  const file = join(lib, name + '.js');
  writeFileSync(file, `
    const n = +(new URL(import.meta.url).searchParams.get('retry') || 0);
    if (n < ${failures}) throw Error('unavailable ${name} ' + n);
    ${body}
  `);
  endpoints.push(file);
}
// Only during dispatch. The asynchronous import runs with Node restored.
function browser(call) {
  const node = globalThis.process;
  try { globalThis.process = undefined; return call(); }
  finally { globalThis.process = node; }
}
try {
  fixture('long',10,'export const count = n;');
  fixture('short',2,'export const count = n;');
  fixture('meshopt_decoder',3,'export const MeshoptDecoder = { count:n };');
  fixture('gltf-loader',4,`
    export class GLTFLoader {
      hooks = [];
      constructor(manager) { this.manager = manager; }
      register(f) { this.hooks.push(f); return this; }
      setMeshoptDecoder(d) { this.decoder = d; return this; }
      loadAsync(file) { return [file, n, this.hooks, this.manager]; }
      parseAsync(buf) { return this.loadAsync(buf); }
    }
  `);
  globalThis.document = { baseURI:pathToFileURL(join(dir,'index.html')).href };
  globalThis.fetch = async url => {
    assert.equal(url, 'data/landmarks-meta.json');
    return new Response(readFileSync('public/data/landmarks-meta.json'));
  };
  const { getGltfLoader } = await import('../src/landmarks/index.js');
  let now = 0;
  globalThis.performance = { now:() => now };
  const short = modelModule('lib/short.js'), long = modelModule('lib/long.js');
  const hook = () => ({}), loader = new GLTFLoader('owner').register(hook);
  const a = short(), b = getGltfLoader(), c = browser(() => loader.l);
  for (let i=0; i<32; i++) {
    assert.equal(short(),a);
    assert.equal(getGltfLoader(),b);
    assert.equal(browser(() => loader.l),c);
  }
  const results = await Promise.allSettled([a,b,c,long()]);
  assert.equal(results[0].value.count,2);
  assert.equal(short(),a);
  assert.match(results[1].reason.message,/meshopt_decoder 2/);
  assert.match(results[2].reason.message,/gltf-loader 2/);

  // During a longer outage the same rejected import is shared without
  // starting a new download for each model. Each module recovers separately.
  now=999;
  await assert.rejects(getGltfLoader(),/meshopt_decoder 2/);
  await assert.rejects(browser(() => loader.loadAsync('one')),/gltf-loader 2/);
  now=1000;
  const decoder = meshoptModule(), loaded = await getGltfLoader();
  assert.equal((await decoder).MeshoptDecoder.count,3);
  assert.equal(decoder,meshoptModule());
  assert.equal(loaded,await getGltfLoader());
  await assert.rejects(browser(() => loader.loadAsync('two')),/gltf-loader 3/);
  now=2999;
  await assert.rejects(browser(() => loader.parseAsync('three')),/gltf-loader 3/);
  now=3000;
  const [actual,other] = await browser(() => Promise.all([loader.l,loaded.l]));
  assert.equal(other.decoder,(await decoder).MeshoptDecoder);
  assert.equal(other.hooks.length,1);
  assert.equal(actual,await loader.l);
  assert.notEqual(actual,other);
  assert.deepEqual(await loader.loadAsync('four'),['four',4,[hook],'owner']);
  assert.deepEqual(await loader.parseAsync('five'),['five',4,[hook],'owner']);
  // Probe no faster than 1, 2, 4, ... seconds, capping the delay at 30.
  now = 0;
  let last = long();
  for (const [i, delay] of [1,2,4,8,16,30,30,30].entries()) {
    await assert.rejects(last, new RegExp('unavailable long ' + (i+2)));
    now += delay*1000-1;
    assert.equal(long(),last);
    now++;
    last = long();
  }
  assert.equal((await last).count,10);
  console.log('[PASS] Coalesced imports, bounded retries, cooldown, independent decoders and loader reuse');
} finally {
  for (const [k, descriptor] of saved) {
    if (descriptor) Object.defineProperty(globalThis,k,descriptor);
    else delete globalThis[k];
  }
  for (const f of endpoints) unlinkSync(f);
  rmdirSync(lib);
  rmdirSync(dir);
}
