// 가까이서 보는 철도 차량(props-ext/train-models.js)과 역 안 열차 겉모습(metro/metro-shell.js)
//   모양이 비지 않고, 값이 유한하고, 법선 길이가 1이고, 한국 차량 한계 안에 있는지 본다.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { MODELS, carData } from '../public/props-ext/train-models.js';
import { exterior } from '../public/metro/metro-shell.js';

function sound(name, d) {
  const n = d.position.length / 3;
  assert.ok(n > 40, name + ' has a real shape');
  for (const k of ['position', 'normal', 'color']) assert.ok(d[k].every(Number.isFinite), name + ' ' + k);
  for (let i = 0; i < n; i++) { const l = Math.hypot(d.normal[i * 3], d.normal[i * 3 + 1], d.normal[i * 3 + 2]); assert.ok(Math.abs(l - 1) < .01, `${name} normal ${i} = ${l}`); }
  assert.ok(d.index.every(i => i < n), name + ' index');
}
let tris = 0;
for (const name of Object.keys(MODELS)) {
  const d = carData(name); sound(name, d); tris += d.index.length / 3;
  let w = 0, lo = 9, hi = -9;
  for (let i = 0; i < d.position.length; i += 3) { w = Math.max(w, Math.abs(d.position[i])); lo = Math.min(lo, d.position[i + 1]); hi = Math.max(hi, d.position[i + 1]); }
  assert.ok(w < 1.85, `${name} half width ${w.toFixed(2)} m`);
  assert.ok(lo > -.06, `${name} below the rail top: ${lo.toFixed(2)} m`);
  assert.ok(hi < 6.6, `${name} height ${hi.toFixed(2)} m`);
}
const metal = new THREE.MeshStandardMaterial(), glass = metal.clone(), lamps = metal.clone();
for (const express of [false, true]) {
  const g = new THREE.Group(); exterior(THREE, g, { express, band: 0x285386, keyline: 0xb2bcc2 }, { metal, glass, lamps });
  assert.deepEqual(g.children.map(m => m.name), express ? ['express-nose', 'express-windscreen', 'express-lamps'] : ['metro-train-shell']);
  for (const m of g.children) {
    const a = m.geometry.attributes; sound(m.name, { position: a.position.array, normal: a.normal.array, color: a.color.array, index: m.geometry.index.array });
    assert.equal(a.uv.count, a.position.count); m.geometry.computeBoundingBox();
  }
  const b = new THREE.Box3(); for (const m of g.children) b.union(m.geometry.boundingBox);
  assert.ok(b.min.y > -1.02 && b.max.y < 3.05, `express ${express} y ${b.min.y.toFixed(2)}~${b.max.y.toFixed(2)}`);
  assert.ok(Math.max(b.max.z - 1.7, 1.7 - b.min.z) < 1.75, 'clear of the platform');
  assert.ok(Math.max(b.max.x, -b.min.x) < 20.5, 'length');
}
console.log(`[PASS] train models: ${Object.keys(MODELS).length} near cars (${tris} triangles) and both station trains hold their size, normals and index`);
