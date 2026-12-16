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
const { Vector4: unused, ...gameThree } = THREE; // src/three-ns.js omits Vector4
globalThis.__koopLib = { THREE: gameThree, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(ui);

const mgr = AV.createAvatarManager({ st: {}, skins: { casual: new THREE.Group() } });
assert.ok(await mgr.ensureReady());
const { collection } = await import('../public/avatar/collection.js');

// Raycast the actual rig at several heights across the upper torso. Find
// each strap independently of vertex order, then check the shirt beneath.
const ray = new THREE.Raycaster();
ray.ray.direction.set(0, 0, -1);
let samples = 0;
for (const [top, bw] of [['f-suit', -2], ['f-formal', 2], ['m-casual2', 0], ['m-adventurer', 0], ['f-punk', 0], ['m-suit', 2], ['m-casualhoodie', -2], ['f-casual', 0]]) {
  const look = collection.find(x => x.top === top + '-top');
  for (const kind of ['cross', 'backpack']) {
    const d = await mgr.makeDouble({ ...look, bw, acc: { back: [kind, '#563425'] } });
    d.step(.1, 0);
    d.obj.updateMatrixWorld(true);
    const chest = d.obj.getObjectByName('Chest');
    const parts = chest.children.filter(o => o.name === 'avatar-acc');
    assert.equal(parts.length, 1);
    const bag = parts[0], { position } = bag.geometry.attributes;
    assert.ok(position.array.every(Number.isFinite) && position.count <= 48 * 3);
    const torso = [];
    d.obj.traverseVisible(o => { if (o.isSkinnedMesh) torso.push(o); });
    const mid = chest.getWorldPosition(new THREE.Vector3()), box = new THREE.Box3().setFromObject(bag, true);
    const size = box.getSize(new THREE.Vector3());
    assert.ok(size.y > .22, top + ' bag follows the shirt');
    for (let row = 0; row < 11; row++) {
      const y = box.max.y - size.y * (.27 + .032 * row);
      for (const side of kind === 'cross' ? [0] : [-1, 1]) {
        const line = [];
        for (let i = 0; i < 90; i++) {
          const x = box.min.x + size.x * (i + .5) / 90;
          if (side * (x - mid.x) < 0) continue;
          ray.ray.origin.set(x, y, mid.z + .6);
          const p = ray.intersectObject(bag, false)[0]?.point;
          if (p && p.z > mid.z + .015) line.push(p);
        }
        const msg = [top, kind, side, row].join(' ');
        assert.ok(line.length >= 2, 'missing strap ' + msg);
        const p = line[Math.floor(line.length / 2)];
        ray.ray.origin.set(p.x, p.y, mid.z + .6);
        const hit = ray.intersectObjects(torso, false)[0];
        assert.ok(hit && p.z > hit.point.z, 'strap passes through shirt ' + msg);
        samples++;
      }
    }
    d.dispose();
  }
}
console.log('[PASS]', samples, 'strap samples on the Seoul wardrobe, one draw per bag');
