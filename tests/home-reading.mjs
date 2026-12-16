// Real avatar rig and home layout, no WebGL or network required.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';
import { collection } from '../public/avatar/collection.js';

const ctx = new Proxy({ measureText: () => ({ width: 60 }), createLinearGradient: () => ({ addColorStop() {} }) },
  { get: (o, k) => o[k] ?? (() => {}) });
const element = () => ({
  style: {}, classList: { add() {}, toggle() {}, contains: () => false }, children: [],
  querySelector: element, appendChild() {}, remove() {}, addEventListener() {}, getContext: () => ctx,
});
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, getElementById: element, body: element(), head: element(), createElement: element, addEventListener() {} };
const read = p => fs.readFileSync(new URL(p, document.baseURI));
globalThis.fetch = async p => new Response(read(p));
class FileLoader extends GLTFLoader {
  async loadAsync(p) { const b = read(p); return this.parseAsync(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), ''); }
}
globalThis.__koopLib = { THREE, GLTFLoader: FileLoader, lruG, getSh, makeGeo, ldJ: () => null, mkEl: element };
const AV = await import('../public/avatar/avatar.js');
await AV.loadAvatarMeta();
AV.setAvatarUi(JSON.parse(read('data/world-static.json')).avatarUi);
const dt = 1 / 30;
const pos = new THREE.Vector3(), person = new THREE.Group(), velVec = new THREE.Vector3();
const st = { home: { room:{} }, mode: 'walk', pos, onGround: true, vy: 0, yaw: 0 };
const getPerson = () => person;
const av = AV.createAvatarManager({ st, skins: { casual: person }, getPerson });

const { homeBook, homeGeometry, homeHit, homeReadingAt } = await import('../public/home/home.js');
const catalog = JSON.parse(read('data/life-ui.json'));
const items = Object.fromEntries(catalog.items.map(row => [row[0], row]));
const { build } = homeGeometry(THREE, items, () => new THREE.MeshBasicMaterial());
const book = homeBook(THREE);
assert(!book.visible && !book.parent && !book.material.transparent && book.material.vertexColors);
assert.equal(book.material.emissive.getHex(), 0);
assert(book.geometry.attributes.position.count / 3 <= 180 && !book.geometry.groups.length);

const spots = new Map();
for (const type of ['studio', 'villa', 'apt59', 'apt84']) {
  const home = build({ type, items: Object.keys(items) });
  for (const sp of home.spots.filter(s => s.acts.includes('read'))) {
    const at = homeReadingAt(sp);
    spots.set(type + '/' + sp.id, at);
    const sx = Math.sin(at.yaw), sz = Math.cos(at.yaw);
    if (sp.lie) {
      assert.equal(at.h, sp.lie.h, type + ' mattress height');
      assert(homeHit(home, at.x, at.z, .061));
      assert(!homeHit(home, at.x + sx * .26, at.z + sz * .26, .061), type + ' knees face the aisle');
    }
    // Sample the open book from near corner to far corner against the furniture footprint.
    for (const side of [-.21, 0, .21]) for (const d of [.36, .55, .74]) {
      assert(!homeHit(home, at.x + side * sz + d * sx, at.z - side * sx + d * sz, .061), type + '/' + sp.id);
    }
  }
}
assert.equal(spots.size, 7);

const twin = new THREE.Group(), twinState = { ...st, home: { room: {} }, lifeChat: {} };
const control = AV.createAvatarManager({ st: twinState, skins: { casual: twin }, getPerson: () => twin });
function advance(frames, seat) {
  for (let j = 0; j < frames; j++) {
    if (seat) { av.sit(seat); control.sit(seat); }
    av.update(dt, st, {}, velVec);
    control.update(dt, twinState, {}, velVec);
    if (st.home.room.act) st.home.room.act.t += dt;
  }
  person.updateMatrixWorld(true);
}

const p = new THREE.Vector3();
let checks = 0;
function checkGrip() {
  assert(book.visible && person.getObjectByName(book.name) === book);
  const inv = book.matrixWorld.clone().invert(), top = [1, 1], bottom = [1, 1];
  for (const side of ['L', 'R']) {
    const wrist = person.getObjectByName('Wrist' + side);
    p.setFromMatrixPosition(wrist.matrixWorld).applyMatrix4(inv);
    assert(Math.abs(p.x - (side === 'L' ? .12 : -.12)) < .003 && Math.abs(p.z + .172) < .003);
  }
  person.traverseVisible(mesh => {
    if (!mesh.isSkinnedMesh) return;
    const transform = inv.clone().multiply(mesh.matrixWorld);
    const { skinIndex, skinWeight } = mesh.geometry.attributes;
    for (let j = 0; j < skinIndex.count; j++) {
      let k = 0;
      for (let i = 1; i < 4; i++) if (skinWeight.getComponent(j, i) > skinWeight.getComponent(j, k)) k = i;
      const bone = mesh.skeleton.bones[skinIndex.getComponent(j, k)].name;
      if (!/^(Wrist|Thumb|Index|Middle|Ring|Pinky|LowerArm)/.test(bone)) continue;
      mesh.getVertexPosition(j, p).applyMatrix4(transform);
      const x = Math.abs(p.x), z = Math.abs(p.z), y = p.y - .145 * x;
      if (x > .15 || z > .105) continue;
      const pages = x <= .146 && z <= .101, depth = pages ? .013 : .003;
      assert(Math.min(y, depth - y) <= .001, bone + ' inside cover or pages');
      const side = bone.endsWith('L') ? 0 : 1;
      if (pages && bone.startsWith('Thumb3')) top[side] = Math.min(top[side], y - depth);
      if (/^(Index|Middle|Ring|Pinky)/.test(bone)) bottom[side] = Math.min(bottom[side], -y);
      checks++;
    }
  });
  assert([...top, ...bottom].every(d => d >= -.001 && d < .010), 'two thumbs on pages, fingers supporting cover');
}

const outfits = [collection[0], collection[1], collection.find(p => p.legs === 'f-formal-legs')];
for (const [n, ht, bw, key] of [
  [0, 2, 2, 'studio/bed'], [1, -2, -2, 'apt59/bed2'], [2, 0, 0, 'apt84/bed2'],
  [0, -2, 2, 'apt84/shelf'], [1, 2, -2, 'villa/shelf'],
]) {
  const profile = { ...outfits[n], ht, bw }, at = spots.get(key);
  assert(await av.apply(profile, false) && await control.apply(profile, false));
  person.position.set(at.x, 3, at.z);
  twin.position.copy(person.position);
  person.rotation.y = twin.rotation.y = st.yaw = twinState.yaw = at.yaw;
  advance(14);
  st.home.room.act = { book, k: 'read', dur: 6, t: 0 };
  advance(4, at.h);
  assert(!book.visible, 'book must not float before the hands arrive');
  for (const frames of [6, 10, 12]) { advance(frames, at.h); checkGrip(); }
  const deviation = name => person.getObjectByName(name).quaternion.angleTo(twin.getObjectByName(name).quaternion);
  assert(deviation('Head') > .2, 'look down at the pages');
  for (const hand of ['L', 'R']) {
    const [shoulder, elbow, wrist, finger] = ['UpperArm', 'LowerArm', 'Wrist', 'Middle2']
      .map(name => person.getObjectByName(name + hand).getWorldPosition(new THREE.Vector3()));
    const forearm = wrist.clone().sub(elbow);
    const bend = forearm.angleTo(elbow.sub(shoulder));
    assert(bend > 1.3 && bend < 2.4, 'relaxed elbows during reading');
    assert(forearm.angleTo(finger.sub(wrist)) < .63, 'no folded wrist');
  }
  if (n === 2) {
    st.home.room.act.t = 5.72;
    advance(5, at.h);
    checkGrip();
  }
  st.home.room.act = null;
  book.removeFromParent();
  book.visible = false;
  advance(22);
  assert(!book.parent);
  // Compare to the same clip time in the control, since an idle clip moves fingers too.
  assert(deviation('Head') < .15, 'release the downward gaze');
  for (const hand of ['L', 'R']) {
    for (const name of ['UpperArm', 'LowerArm', 'Wrist']) assert(deviation(name + hand) < .02, name + hand + ' stayed posed');
    for (let i = 1; i <= 3; i++) {
      const name = 'Thumb' + i + hand;
      assert(deviation(name) < .001, name + ' did not release');
    }
  }
}
console.log('[PASS] home reading', spots.size, 'places,', checks, 'deformed hand samples and release');
