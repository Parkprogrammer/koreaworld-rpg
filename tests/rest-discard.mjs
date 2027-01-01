// public/lib/geometry-rest.js discard(): a shape thrown away for good gives its numbers back at once and is not read back from disk.
import assert from 'node:assert/strict';
import fs from 'node:fs';
await import('../public/lib/geometry-rest.js');
const R = globalThis.__koopRest;
assert.equal(typeof R.discard, 'function');
const attr = (n, r) => ({ _a: new Float32Array(n), _r: r, _own: null });
const plain = attr(3000), owned = attr(3000, { mine: null, weak: null }), mine = { _a: null, _own: null, _r: { mine: new Float32Array(3000), weak: null } };
const weakArr = new Float32Array(3000), resting = { _a: null, _own: null, _r: { mine: null, weak: new WeakRef(weakArr) } };
const big = new Float32Array(6000), part = { _a: big.subarray(0, 3000), _own: null, _r: null }; // shares a buffer: must stay
const index = attr(600), held = [plain._a, owned._a, mine._r.mine, weakArr, index._a];
R.discard({ attributes: { position: plain, normal: owned, color: mine, uv: resting, shared: part, three: { array: new Float32Array(9) } }, index });
for (const x of held) assert.equal(x.byteLength, 0, 'the numbers left memory');
assert.equal(big.byteLength, 24000, 'an array that shares its buffer is left alone');
for (const a of [owned, mine, resting]) assert.ok(a._r.dead && a._r.mine === null && a._r.weak === null);
// A dead record: the card's buffer is deleted by three at once (false) and nothing is loaded.
const rec = { dead: true, buffer: 7, asleep: true, read: () => { throw new Error('must not be read back'); } };
assert.equal(R.remove({ _r: rec }, 7), false); assert.equal(rec.buffer, null);
R.discard(null); R.discard({});

// A disposed buffer may be drawn again. An editor can still hold the
// original, or the only copy left can be the one on disk.
const callbacks = [], saved = globalThis.setTimeout, gl = { isContextLost: () => false, deleteBuffer() {} };
globalThis.__game = { renderer: { isWebGLRenderer: true, getContext: () => gl } };
try {
  globalThis.setTimeout = fn => { callbacks.push(fn); return {}; };
  const make = () => {
    const a = { ...attr(16384, null), get array() { return this._a ?? R.wake(this); }, version: 0, usage: 35044 };
    a.array.fill(42);
    R.up(a, {}, gl);
    a._r.at -= 5000;
    return a;
  };
  const edit = make(), hidden = make(), original = edit.array, old = hidden.array;
  const borrowed = make(), view = borrowed.array;
  const tick = callbacks.shift();
  await tick();
  borrowed._r.buffer = null;
  view[1] = 765;
  assert.ok(R.whole({ attributes: { position: borrowed } }), 'a live array can draw without a disk wait');
  assert.ok(borrowed.array === view && borrowed.array[1] === 765);
  for (const a of [edit, hidden]) assert.ok(R.remove(a, a._r.buffer));
  original[0] = 12345;
  old.buffer.transfer(0);
  for (const dispose of callbacks.splice(0)) await dispose();
  assert.ok(edit.array === original, 'the held view is still the source of truth');
  assert.equal(edit.array[0], 12345);
  assert.equal(R.stats.loads, 1);
  const copy = hidden._r.mine;
  const mesh = { layers: { mask: 1 << 27 }, geometry: { attributes: { position: hidden }, boundingBox: {}, boundingSphere: {} } };
  const show = R.lay({ children: [mesh], traverse: f => f(mesh) });
  const sweep = callbacks.at(-1);
  hidden._r.at -= 15000;
  await tick();
  sweep();
  hidden._r.at -= 5000;
  await tick();
  assert.equal(copy.byteLength, 0, 'the hidden group returned the private copy');
  assert.equal(original.byteLength, 65536, 'a caller still owns the edited view');
  mesh.layers.mask = 1;
  assert.equal(show(), false);
  await hidden._r.loading;
  assert.ok(show() && hidden.array.length === 16384 && hidden.array.every(v => v === 42));
  assert.equal(R.stats.blind, 0);
} finally {
  globalThis.setTimeout = saved;
  delete globalThis.__game;
}

const py = fs.readFileSync(new URL('../public/app-ext/pyongyang.js', import.meta.url), 'utf8');
assert.ok(py.includes("globalThis.__koopRest?.discard?.(p.mesh.geometry);\n          p.mesh.geometry.dispose();"), 'Pyongyang models are discarded before dispose');
assert.ok(py.includes("for(const a of Object.values(g.attributes))if('_a' in a)a._own=a._a;"), 'and given up when made');
const nw = fs.readFileSync(new URL('../public/app-ext/north-world.js', import.meta.url), 'utf8');
assert.ok(nw.includes('job?.data?.buffer.transfer?.(0);') && nw.includes('if(meta.detailPlanes)buf.transfer?.(0);'), 'fine model files leave with their place');
console.log('[PASS] rest discard: arrays emptied, shared buffers kept, no read back from disk');
