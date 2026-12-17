import * as THREE from 'three';
import fs from 'node:fs';
import { checkPack } from './helpers/pack-shape.mjs';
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
const bagMats = {};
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
    assert.equal(bag.material, bagMats[kind] ||= bag.material, kind + ' uses one shared material');
    assert.ok(position.array.every(Number.isFinite) && position.count <= 48 * 3);
    if (kind === 'backpack') {
      const g = bag.geometry;
      const bytes = Object.values(g.attributes).reduce((n,v) => n + v.array.byteLength, g.index?.array.byteLength || 0);
      assert.ok(bytes <= 5184, 'pack exceeds the previous single-draw buffer');
      checkPack(g, top, null, bag.matrixWorld);
    }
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
// Preserve individual vertex hues without brightening all the other accessories.
assert.equal(bagMats.backpack.gradientMap, bagMats.cross.gradientMap);
const light = m => m.color.toArray();
const base = [1,1,1];
for (const k of [0,.35,1,0]) {
  AV.avatarNight(k);
  assert.deepEqual(light(bagMats.cross),base);
  const [r,g,b] = light(bagMats.backpack);
  assert.ok(r===g && r===b && (k ? r>1 && r<=5 : r===1));
}
// The same commuter pack should not get deeper with the wearer's
// chest. Project the real seated double through both turns against one
// rowSeats backrest from public/interact/interiors.js.
const chair = new THREE.Box3(new THREE.Vector3(-.25,.445,-.245),new THREE.Vector3(.25,.995,-.195));
const hoodie = collection.find(x => x.top === 'm-casualhoodie-top');
const widths = [];
for (const bw of [-2,0,2]) {
  const d = await mgr.makeDouble({ ...hoodie, heightM:1.73, bw, acc:{back:['backpack','#242830']} });
  for (const yaw of [-.28,0,.28]) {
    const seat = { sit:true, st:{seatHeight:.45}, x:0, z:0, _gy:0, gaitMode:-2, yaw };
    d.obj.rotation.y = yaw;
    for (let k=0;k<14;k++) d.step(1/30,0,undefined,seat);
    d.obj.updateMatrixWorld(true);
    const bag = d.obj.getObjectByName('Chest').children.find(o=>o.name==='avatar-acc');
    const g = bag.geometry, pos = g.attributes.position;
    const pts = Array.from({length:pos.count},(_,i)=>new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(bag.matrixWorld));
    if (!yaw) {
      const col=g.attributes.color, dye=new THREE.Color().fromBufferAttribute(col,0);
      const shell=pts.filter((_,i)=>new THREE.Color().fromBufferAttribute(col,i).equals(dye));
      const box=new THREE.Box3().setFromPoints(shell);
      widths.push(box.max.x-box.min.x);
    }
    const ix=g.index.array;
    for(let i=0;i<ix.length;i+=3){
      const tri = new THREE.Triangle(pts[ix[i]],pts[ix[i+1]],pts[ix[i+2]]);
      assert.ok(!chair.intersectsTriangle(tri),'commuter pack through seat at '+[bw,yaw]);
    }
  }
  d.dispose();
}
assert.ok(Math.max(...widths)-Math.min(...widths)<.001,'pack stretches with wearer');
console.log('[PASS]', samples, 'strap samples on the Seoul wardrobe, one draw per bag');
