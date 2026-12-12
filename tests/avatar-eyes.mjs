import * as THREE from 'three';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';

const data = path => JSON.parse(fs.readFileSync(new URL('../public/data/' + path, import.meta.url)));
const ui = data('world-static.json').avatarUi;
const element = () => ({ style: {}, classList: { toggle() {} }, querySelector: element, remove() {}, appendChild() {}, addEventListener() {} });
globalThis.document = { getElementById: element, body: element(), head: element(), createElement: element };
const read = p => fs.readFileSync(new URL('../public/' + p, import.meta.url));
globalThis.fetch = async p => new Response(read(p));
class FileLoader extends GLTFLoader {
  async loadAsync(p) { const b = read(p); return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); }
}
globalThis.__koopLib = { THREE, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(ui);

// Saved face IDs stay stable even for colours that no longer have separate UI chips.
const mgr = AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } });
assert.ok(await mgr.ensureReady());
const seen = new Set();
for (const face of [1, 11, 12, 13, 16, 17, 18, 19, 20, 21]) {
  const item = { ...mgr.profile, face, brow: 1, eyeGap: -2, eyeTilt: 2, eyeSize: 2, irisSize: 2, irisColor: '#528ACB' };
  const d = await mgr.makeDouble(item);
  assert.equal(d.profile.face, face);
  assert.equal(d.profile.irisColor, '#528acb');
  const token = mgr.tok(d.profile);
  assert.match(token, /^v[0-9a-z]{15}$/);
  assert.equal(mgr.untok(token).face, face);
  let mesh;
  d.obj.traverse(o => { if (o.userData?.face) mesh = o; });
  assert.equal(mesh.userData.blink.eyes.length, 2);
  assert.ok(mesh.userData.face.gap() > .02, 'brows clear the upper lid ' + face);
  const pos = mesh.geometry.attributes.position.array;
  assert.ok(pos.every(Number.isFinite));
  if (face >= 16) seen.add(Buffer.from(pos.buffer).toString('base64'));
  d.dispose();
}
assert.equal(seen.size, 6, 'all six added shapes have distinct geometry');
// A wide iris used to hit a single cap on both positive steps.
const sizes = new Set();
for (const irisSize of [-2, -1, 0, 1, 2]) {
  const d = await mgr.makeDouble({ ...mgr.profile, face: 18, irisSize });
  d.obj.traverse(o => {
    if (o.userData?.face) sizes.add(Buffer.from(o.geometry.attributes.position.array.buffer).toString('base64'));
  });
  d.dispose();
}
assert.equal(sizes.size, 5, 'each iris adjustment changes the rendered geometry');
const bad = await mgr.makeDouble({ ...mgr.profile, eyeGap: 7, irisColor: 'broken', eyeSize: NaN });
assert.deepEqual([bad.profile.eyeGap, bad.profile.irisColor, bad.profile.eyeSize], [2, null, 0]);
bad.dispose();
console.log('[PASS] eye shapes, blink, brow clearance, profile validation and 16-character tokens');
