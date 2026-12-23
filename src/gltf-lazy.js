// GLTFLoader with the same calls the game uses (new, setMeshoptDecoder, register, loadAsync, parseAsync), loaded on first use from
// public/lib/gltf-loader.js (out of the JS bundle, scripts/build-gltf-ext.mjs). Node scripts and tests get three's own loader.
import G from './gltf-three.js';
import { modelModule } from './model-module.js';
const browserLoader = modelModule('lib/gltf-loader.js');
// Node verification can supply a file: baseURI for model fixtures.
const real = () => !globalThis.process?.versions?.node && globalThis.document?.baseURI
  ? (globalThis.__koopGL = G, browserLoader())
  : import(/* @vite-ignore */ ['three', 'addons/loaders/GLTFLoader.js'].join('/'));
export class GLTFLoader {
  constructor(m) { this.m = m; this.q = []; }
  setMeshoptDecoder(d) { this.q.push(l => l.setMeshoptDecoder(d)); return this; }
  register(f) { this.q.push(l => l.register(f)); return this; }
  get l() {
    return this.p ||= real().then(M => {
      const l = new M.GLTFLoader(this.m);
      for (const f of this.q) f(l);
      return l;
    }).catch(err => { this.p = null; throw err; });
  }
  loadAsync(u, p) { return this.l.then(l => l.loadAsync(u, p)); }
  parseAsync(d, p) { return this.l.then(l => l.parseAsync(d, p)); }
}
// The accessor `far` holds a lighter index for the same vertices (scripts/lib/heritage-park-kit.mjs). Put it before the full one.
export async function addFarIndex({ parser, scene: model }) {
  const at = parser.json.accessors?.findIndex(a => a.name === 'far') ?? -1;
  let mesh; if (at >= 0) model.traverse(o => { if (o.isMesh) mesh ??= o; });
  if (!mesh?.userData.detailRange) return;
  const far = (await parser.getDependency('accessor', at)).array, g = mesh.geometry, full = g.index.array, both = new full.constructor(far.length + full.length);
  both.set(far); both.set(full, far.length);
  g.setIndex(new g.index.constructor(both, 1)); g.setDrawRange(far.length, Infinity);
  mesh.userData.standardCount = mesh.userData.fullStart = far.length;
}
