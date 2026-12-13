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

// Exercise the sender and the same GLB reconstruction path used by nearby peers.
const { collection } = await import('../public/avatar/collection.js');
const legacy = 'v22010zz3p4f43g0';
assert.equal(mgr.untok(legacy).face, 16);
assert.equal(mgr.tok(mgr.untok(legacy)), legacy);
for (const badToken of ['w', 'w' + 'z'.repeat(15), 'w' + '1'.repeat(16), {}, null]) {
  assert.equal(mgr.untok(badToken), null);
}
const codes = new Set();
for (const [i, look] of collection.entries()) {
  const item = { ...look, face: i === 9 ? 21 : 16, brow: 5, mouth: 9, cheek: 4, fs: 4, ns: 2, bd: 4,
    bw: 2, ht: 2, hs: 2, eyeSize: 2, eyeTilt: 2, eyeGap: i === 0 ? -2 : 2, irisSize: 2,
    irisColor: ['#45dab3', '#000000', null][i] ?? (i === 2 ? null : '#ffffff'),
    colors: { ...look.colors, skin: i === 9 ? '#ffffff' : '#f6d7bd' } };
  if (i === 9) item.hair = 'f-layer';
  assert.ok(await mgr.apply(item, false));
  const code = mgr.onlineToken();
  assert.match(code, /^w[0-9a-z]{15}$/);
  assert.equal(mgr.onlineToken(), code);
  codes.add(code);
  const peer = await mgr.makeDouble(mgr.untok(code));
  assert.deepEqual(peer.profile, mgr.profile, look.label[0]);
  peer.dispose();
}
assert.equal(codes.size, 10);
const pastel = { preset: 'pastel-hoodie' };
assert.ok(await mgr.apply(pastel, false));
const reset = mgr.profile;
assert.equal(reset.colors.top, '#f7c6d9');
delete reset.colors.top;
assert.ok(await mgr.apply(reset, false));
assert.deepEqual(mgr.profile.colors, reset.colors, 'cleared dye stays off when the profile is normalized again');
assert.equal(mgr.onlineToken(), mgr.tok(), 'classic parts keep their original token');
console.log('[PASS] multiplayer collection looks, face adjustments, legacy dye reset and token compatibility');

// Sight lines in the head bone frame, including the two long cuts that used to
// hide the entire ear cup. Both the pad and the band should be in front of hair.
const fits = [
  ['f', 'f-scifi-head', 0], ['f', 'f-adventurer-head', -2], ['f', 'f-layer', 1], ['f', 'f-curl', 2],
  ['m', 'm-volume', 1], ['m', 'm-crop', -2], ['m', 'm-wolf', 0],
];
for (const [body, hair, bw] of fits) {
  const item = collection.find(p => p.body === body && p.acc.ear?.[0] === 'phones');
  const d = await mgr.makeDouble({ ...item, hair, bw, hs: -bw });
  assert.equal(d.profile.hair, hair);
  d.obj.updateMatrixWorld(true);
  const pads = d.obj.getObjectByName('avatar-acc'), meshes = [];
  d.obj.traverseVisible(o => { if (o.isMesh) meshes.push(o); });
  assert.ok(pads && meshes.includes(pads), 'missing headphones for ' + hair);
  const g = pads.geometry;
  assert.ok((g.index?.count ?? g.attributes.position.count) / 3 <= 344, 'stay within the old headset triangle count');
  g.computeBoundingBox();
  const box = g.boundingBox, size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  const ray = new THREE.Raycaster();
  for (const side of [-1, 1]) {
    const visible = (y, z) => {
      ray.ray.origin.set(c.x + side * size.x, box.min.y + y * size.y, c.z + z * size.z).applyMatrix4(pads.matrixWorld);
      ray.ray.direction.set(-side, 0, 0).transformDirection(pads.matrixWorld);
      return ray.intersectObjects(meshes, false)[0]?.object === pads;
    };
    for (const y of [.075, .13, .185]) for (const z of [-.21, 0, .21]) {
      assert.ok(visible(y, z), `hidden ear pad on ${hair}, side ${side} at ${y},${z}`);
    }
    for (let i = 3; i <= 9; i++) {
      assert.ok(visible(i / 10, 0), `broken headband on ${hair}, side ${side} at ${i / 10}`);
    }
  }
  d.dispose();
}
console.log('[PASS] headphone clearance across both ears, seven cuts and varied builds');
