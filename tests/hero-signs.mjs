// Gangnam block details: redrawn name signs and the measured panes behind the recessed narrow windows.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { LABELS, labelAt, plates } from '../public/props-ext/hero-signs.js';
import { measurePanes, prepareLandmarkMaterial } from '../src/surface-highlights.js';

const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
for (const [id, names] of Object.entries(LABELS)) {
  assert.ok(existsSync(new URL(`../public/models/heroes/${id}.glb`, import.meta.url)), id);
  // Same names in the same order as the generator that painted the atlas.
  const source = read(`scripts/blender/station_${id.replace('gangnam-', 'gangnam_')}.py`);
  const table = /^(?:LABELS|NAMES) = \{([^}]*)\}/m.exec(source)[1];
  assert.deepEqual([...table.matchAll(/:\s*'([^']*)'/g)].map(m => m[1]), names, id);
}
assert.equal(labelAt(.51, .76, 6), 0);
assert.equal(labelAt(.7, .76, 6), 1);
assert.equal(labelAt(.51, (768 + 50) / 1024, 6), 4);
assert.equal(labelAt(.51, (768 + 70) / 1024, 6), -1, 'art below the last name');
assert.equal(labelAt(.4, .76, 6), -1);

const quad = (corners, uv, index = [0, 1, 2, 0, 2, 3]) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(corners.flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.flat(), 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(corners.flatMap(() => [0, 0, 1]), 3));
  g.setIndex(index);
  return g;
};
const U = [[.505, .765], [.62, .765], [.62, .755], [.505, .755]];
const lamp = new THREE.Mesh(quad([[0, 5, 0], [6, 5, 0], [6, 6, 0], [0, 6, 0]], U), new THREE.MeshStandardMaterial({ map: new THREE.Texture() }));
lamp.rotation.y = Math.PI / 2; lamp.updateMatrixWorld(true);
const [sign, extra] = plates(lamp, ['가'], THREE);
assert.equal(extra, undefined);
assert.ok(Math.abs(sign.w - 6) < 1e-4 && Math.abs(sign.h - 1) < 1e-4 && sign.text === '가');
assert.ok(sign.out.distanceTo(new THREE.Vector3(1, 0, 0)) < 1e-6, 'faces the way the turned wall faces');

// Panes: metres from the left and the sill, size, and none for panes sharing corners.
const slit = new THREE.Mesh(quad([[2, 1, 0], [2.6, 1, 0], [2.6, 3, 0], [2, 3, 0]], U));
slit.position.x = 100; slit.updateMatrixWorld(true);
measurePanes(slit);
const pane = slit.geometry.attributes.aPane, near = (a, b) => assert.ok(Math.abs(a - b) < 1e-3, `${a} ${b}`);
for (const [i, s, t] of [[0, 0, 0], [1, .6, 0], [2, .6, 2], [3, 0, 2]]) {
  near(pane.getX(i), s); near(pane.getY(i), t); near(pane.getZ(i) % 100, .6); near(pane.getW(i), 2);
}
const strip = new THREE.Mesh(quad([[0, 0, 0], [1, 0, 0], [1, 2, 0], [0, 2, 0], [2, 0, 0], [2, 2, 0]], [...U, U[1], U[2]], [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2]));
strip.updateMatrixWorld(true);
measurePanes(strip);
assert.ok(strip.geometry.attributes.aPane.array.every(v => v === 0), 'shared corners stay unmeasured');

const compiled = name => {
  const m = new THREE.MeshStandardMaterial({ name, map: new THREE.Texture() });
  prepareLandmarkMaterial(m, undefined, undefined, name === 'Sky glazing' ? m.map : null, 'gangnam-pagoda');
  const s = { ...THREE.ShaderLib.standard, uniforms: {} };
  m.onBeforeCompile(s);
  return s;
};
const glass = compiled('Sky glazing');
assert.match(glass.vertexShader, /vPane = aPane;/);
assert.ok(glass.fragmentShader.indexOf('float solid = 0.') < glass.fragmentShader.indexOf('(1.-solid)'));
assert.match(compiled('Masonry').fragmentShader, /vec2 ease=/);
console.log(`[PASS] ${Object.values(LABELS).flat().length} building names, sign directions, pane measurements and shader joins`);
