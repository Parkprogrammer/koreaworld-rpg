// Pictures for the shared batches. Clothes live in two stacks: a small one for everybody in the street and a sharp one for
// the few who are close. Layers are reused, the one unused for longest first.
import { get } from './fetch.js';
import { trouble } from './switch.js';

const LINEAR = 1006, LINEAR_MIPMAP = 1008;

export function createArt({ THREE, renderer, base, sizes }) {
  const files = new Map(), at = new THREE.Vector3(), jobs = [], all = [];
  const blob = name => { if (!files.has(name)) files.set(name, get(`${base}${name}.webp`, 'blob').catch(e => { files.delete(name); throw e; })); return files.get(name); };
  const bitmap = (src, w, h) => createImageBitmap(src, { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...(w ? { resizeWidth: w, resizeHeight: h || w, resizeQuality: 'medium' } : {}) });

  // one picture on its own
  const plain = (name, { colour = false, repeat = false } = {}) => {
    const t = new THREE.Texture(); t.flipY = false; t.generateMipmaps = true; t.minFilter = LINEAR_MIPMAP; t.anisotropy = 8; if (colour) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    const p = blob(name).then(b => bitmap(b)).then(i => { t.image = i; t.needsUpdate = true; }); p.catch(() => {}); waiting.push(p); /* `ready` reports it */ all.push(t); return t;
  };
  const waiting = [];
  // a stack of equally large pictures. Every smaller step is made here, so adding one layer never rebuilds the others.
  const stack = (name, slot, w, h, depth, { colour = false, repeat = false } = {}) => {
    const t = new THREE.Texture({ data: null, width: w, height: h, depth }), levels = Math.floor(Math.log2(Math.max(w, h))) + 1;
    Object.assign(t, { isDataArrayTexture: true, flipY: false, generateMipmaps: false, magFilter: LINEAR, minFilter: LINEAR_MIPMAP, anisotropy: 4, unpackAlignment: 1, wrapR: 1001, layerUpdates: new Set(), clearLayerUpdates() {} }); t.source.dataReady = false; if (colour) t.colorSpace = THREE.SRGBColorSpace; if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.mipmaps = Array.from({ length: levels }, () => ({})); t.needsUpdate = true; all.push(t); return { name, at: slot, texture: { value: t }, w, h, levels, depth };
  };
  async function steps(file, s) { let b = await bitmap(await blob(file), s.w, s.h); const list = [b]; for (let k = 1; k < s.levels; k++) list.push(b = await bitmap(b, Math.max(1, s.w >> k), Math.max(1, s.h >> k))); return list; }
  function upload(s, layer, list) { at.set(0, 0, layer); list.forEach((b, k) => { const t = new THREE.Texture(b); t.flipY = false; renderer.copyTextureToTexture(t, s.texture.value, null, at, 0, k); t.dispose(); b.close(); }); }

  const skin = stack('uSkins', 'at_skin', sizes.skin, sizes.skin, 2, { colour: true }), old = stack('uOlds', 'at_old', 738, 760, 2, { colour: true }), weaves = ['pores', 'twill', 'knit', 'nylon', 'fleece', 'wool'], weave = stack('uWeaves', 'at_weave', 256, 256, 12, { repeat: true });
  const pair = (n, s, depth) => ({ c: stack(n + 'C', 'at_' + n, s, s, depth, { colour: true }), n: stack(n + 'N', 'at_' + n, s, s, depth) }), big = pair('big', sizes.big, sizes.bigLayers), small = pair('small', sizes.small, sizes.smallLayers);

  // fixed layers: skins and weaves
  const fixed = new Map(); let nextWeave = 0;
  const once = (s, name, layer) => { if (!fixed.has(name)) { const e = { layer, ready: false }; fixed.set(name, e); e.wait = steps(name, s).then(l => new Promise(ok => jobs.push(() => { upload(s, layer, l); e.ready = true; ok(); }))); e.wait.catch(x => { fixed.delete(name); trouble(name, x); }); } return fixed.get(name); };
  const skinLayer = name => once(skin, name, name === 'skin-m' ? 1 : 0), oldLayer = name => once(old, name, name === 'skin-m-old' ? 1 : 0), weaveLayer = name => (fixed.get(name) || (nextWeave < weave.depth ? once(weave, name, nextWeave++) : fixed.get('weave-pores')));
  weaves.forEach(k => weaveLayer('weave-' + k));

  // changing layers: clothes
  let turn = 0;
  const shelf = p => {
    const kept = new Map(), free = Array.from({ length: p.c.depth }, (_, i) => p.c.depth - 1 - i);
    return {
      kept,
      // returns { layer, ready } or null when every layer is worn by somebody; `changed` is called once it can be seen
      take(piece, changed) {
        let e = kept.get(piece);
        if (!e) {
          if (!free.length) { let old = null; for (const [k, x] of kept) if (!x.users && x.ready && (!old || x.last < kept.get(old).last)) old = k; if (!old) return null; free.push(kept.get(old).layer); kept.delete(old); }
          e = { layer: free.pop(), ready: false, users: 0, last: 0, told: new Set() }; kept.set(piece, e); const mine = e;
          Promise.all([steps(piece + '-c', p.c), steps(piece + '-n', p.n)]).then(([c, n]) => { jobs.push(() => upload(p.c, mine.layer, c)); jobs.push(() => { upload(p.n, mine.layer, n); mine.ready = true; for (const f of mine.told) f(); mine.told.clear(); }); }, e => trouble(piece, e)); // never ready: whoever wears it stays in the plain shape until switch.js has decided
        }
        e.users++; e.last = ++turn; if (!e.ready && changed) e.told.add(changed); return e;
      },
      give(piece) { const e = kept.get(piece); if (e && e.users) e.users--; },
    };
  };
  const bigShelf = shelf(big), smallShelf = shelf(small);
  return { plain, skin, old, weave, big, small, skinLayer, oldLayer, weaveLayer, bigShelf, smallShelf, get ready() { return Promise.all(waiting); }, get waiting() { return jobs.length; },
    // uploads wait for their turn: `ms` a frame at most, but always one
    work(ms = 1.5) { const t = performance.now(); while (jobs.length) { jobs.shift()(); if (performance.now() - t > ms) break; } },
    bytes: () => [[skin, 4], [old, 4], [weave, 4], [big.c, 4], [big.n, 4], [small.c, 4], [small.n, 4]].reduce((a, [s, b]) => a + s.w * s.h * s.depth * b * 4 / 3, 0), dispose() { all.forEach(t => t.dispose()); } };
}
