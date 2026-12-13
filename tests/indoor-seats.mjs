// Exercise the real interaction and avatar in their in-game update order, without a GPU.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { makeGeo, getSh, lruG } from '../src/streamer.js';
import { collection } from '../public/avatar/collection.js';
import { buildInterior, LAYER } from '../public/interact/interiors.js';
import { createCityInteract } from '../public/interact/city-interact.js';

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
const pos = new THREE.Vector3(), person = new THREE.Group(), keys = new Set(), velVec = new THREE.Vector3();
const st = { mode: 'walk', pos, onGround: true, vy: 0, yaw: 0 };
const getPerson = () => person;
const av = AV.createAvatarManager({ st, skins: { casual: person }, getPerson });
const city = await createCityInteract({ st, keys, getPerson, velVec, avatar: () => av, npc: () => null, traffic: () => null, toast() {} });

// The top surface under the center of the seat is measured independently of the action.
const J = JSON.parse(read('data/city-interact.json')), seats = {};
const ray = new THREE.Raycaster(undefined, new THREE.Vector3(0, -1, 0));
ray.layers.set(LAYER);
for (const sk of ['food', 'meat', 'cafe', 'kara', 'pc', 'hair', 'conv', 'bank', 'laundry', 'book', 'hosp']) {
  const kind = J.rooms[sk], room = buildInterior(THREE, kind, '가게', J.menu[kind], sk, { real: true, low: true });
  seats[sk] = room.seats;
  assert.ok(room.seats.length > 0, sk);
  room.group.updateMatrixWorld(true);
  for (const [x, z, , h] of room.seats) {
    ray.ray.origin.set(x, .82, z);
    const top = ray.intersectObject(room.group)[0]?.point.y;
    assert.ok(h > .3 && Math.abs(top - h) < .001, `${sk} seat at ${x},${z}: mesh ${top}, action ${h}`);
  }
  room.dispose();
}

const point = new THREE.Vector3(), inv = new THREE.Matrix4(), dt = 1 / 60;
const floor = 37.25;
let maxGap = 0;
for (const outfit of collection.slice(0, 2)) for (const ht of [-2, 0, 2]) {
  assert.ok(await av.apply({ ...outfit, ht }, false));
  assert.equal(av.profile.ht, ht);
  for (const [x, z, yaw, seatHeight] of [seats.food[0], seats.meat[2], seats.cafe[0]]) {
    city.run({ kind: 'seat', x, z, y: floor, yaw, seatHeight });
    for (let i = 0; i < 90; i++) {
      assert.ok(st.seat(dt));
      av.update(dt, st, {}, velVec);
      city.update(dt);
    }
    assert.equal(person.position.y, floor, 'interaction must not lower the avatar a second time');
    assert.equal(person.rotation.y, yaw);
    person.updateMatrixWorld(true);
    inv.copy(person.matrixWorld).invert();
    let contact = Infinity;
    person.traverseVisible(m => {
      if (!m.isSkinnedMesh) return;
      for (let i = 0; i < m.geometry.attributes.position.count; i++) {
        m.getVertexPosition(i, point).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
        if (Math.abs(point.x) < .16 && Math.abs(point.z) < .16) contact = Math.min(contact, point.y);
      }
    });
    // Allow for fabric thickness across the different outfits.
    const gap = Math.abs(contact - seatHeight);
    assert.ok(gap < .03, `${outfit.body} ht=${ht}: contact ${contact}, chair ${seatHeight}`);
    maxGap = Math.max(maxGap, gap);
    keys.add('KeyW');
    assert.equal(st.seat(dt), false);
    keys.clear();
    for (let i = 0; i < 60; i++) av.update(dt, st, {}, velVec);
    assert.ok(person.getObjectByName('UpperLegL').getWorldPosition(point).y > floor + .74, 'stands after walking');
  }
}
console.log('Indoor seats', Object.values(seats).flat().length, 'chair surfaces, 18 poses, max gap in metres', maxGap);
