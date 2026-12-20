import * as THREE from '../src/three-ns.js';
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
const mgr = AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } });
assert.ok(await mgr.ensureReady());
const { archAvatar } = await import('../public/avatar/look.js');

// Check both the original skinned part and the hair copied to another head.
// The tied cut used to expose the sky behind the temples of the bobbed head.
function checkTemples(o) {
  o.geometry.computeBoundingBox();
  const bounds = o.geometry.boundingBox, size = bounds.getSize(new THREE.Vector3()), centre = bounds.getCenter(new THREE.Vector3());
  const ray = new THREE.Raycaster();
  for (const side of [-1, 1]) for (const y of [.23, .27, .31]) for (const z of [.03, .08, .13]) {
    ray.ray.origin.set(centre.x + side * size.x, bounds.min.y + y * size.y, centre.z + z * size.z).applyMatrix4(o.matrixWorld);
    ray.ray.direction.set(-side, 0, 0).transformDirection(o.matrixWorld);
    const hit = ray.intersectObject(o, false)[0];
    assert.ok(hit && o.worldToLocal(hit.point).x * side > 0, 'uncovered temple ' + [side, y, z]);
  }
}

let shared;
const cuts = [...ui.hairStyles, ...AV.hairCuts];
for (const [hair] of cuts) {
  const female = hair.startsWith('f-');
  const preset = archAvatar({ uuid: 'hair', age: 25 }, female ? 'kr-office-f' : 'kr-office-m');
  const head = female ? 'f-casual-head' : 'm-casualhoodie-head';
  const d = await mgr.makeDouble({ ...preset, head, hair, colors: { ...preset.colors, hair: '#79312f' } });
  assert.equal(d.profile.hair, hair);
  d.obj.updateMatrixWorld(true);
  const visible = [];
  d.obj.traverseVisible(o => {
    if (o.isMesh && /^Hair/.test(o.material.name) && o.material.map) visible.push(o);
  });
  assert.equal(visible.length, 1, 'one textured hair mesh on ' + hair);
  const [o] = visible, { material, geometry: g } = o;
  const { position, uv } = g.attributes;
  assert.equal(uv?.count, position.count, hair);
  assert.ok(uv.array.every(v => v >= 0 && v <= 1), 'invalid UV on ' + hair);
  assert.ok(g.index.array.every(i => i < position.count), 'invalid index on ' + hair);
  assert.equal(material.color.getHexString(), '79312f', hair);
  shared ||= material.map;
  assert.equal(material.map, shared);
  assert.equal(material.emissiveMap, shared);
  if (hair === 'f-adventurer-head') checkTemples(o);
  d.dispose();
}
assert.ok(shared.generateMipmaps && shared.image.data.byteLength <= 256);
console.log('[PASS] dyed and shared hair flow, temple fit, native and transplanted cuts', cuts.length);
