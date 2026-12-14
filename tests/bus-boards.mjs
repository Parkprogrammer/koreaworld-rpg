import assert from 'node:assert/strict';
import { setImmediate as tick } from 'node:timers/promises';
import { createBusBoards } from '../public/props-ext/bus-boards.js';

// Keep every move inside one refresh interval and control when each tile arrives.
const host = { count: 1, instanceMatrix: { array: new Float32Array(16) } };
const meshes = new Set(), requests = new Map();
const scene = { userData: {}, getObjectByName: () => host, add: mesh => meshes.add(mesh) };
let label, disposed = 0;
const boards = createBusBoards({
  line(atlas, uv, positions, u, i, name) { positions.push(0, 0, 0); label = name; },
  legendMesh(atlas, positions) {
    return {
      label, removeFromParent() { meshes.delete(this); },
      geometry: {
        attributes: { aSgEm: { array: [] }, color: { array: new Float32Array(positions.length) } },
        dispose() { disposed++; },
      },
    };
  },
}, scene);
const move = x => { host.instanceMatrix.array[12] = x; boards.update(x, 0); };
const respond = async (path, data) => {
  assert.ok(requests.has(path), path);
  requests.get(path)({ json: async () => data });
  requests.delete(path);
  await tick();
};
const { fetch, document, performance } = globalThis;
try {
  globalThis.document = { baseURI: 'https://scene.test/' };
  globalThis.performance = { now: () => 1000 };
  globalThis.fetch = url => new Promise(resolve => requests.set(url.pathname, resolve));
  move(0);
  assert.ok(boards.busy);
  await respond('/data/bus-boards.json', { s: [0, 0, 2, 0] });
  assert.ok(boards.busy);
  await respond('/busb/b_0_0.json', { '0,0': [[0, 0, '시청']] });
  assert.equal(boards.busy, false);
  assert.deepEqual([...meshes].map(m => m.label), ['시청']);
  move(8000);
  assert.equal(disposed, 1);
  assert.equal(meshes.size, 0);
  assert.ok(boards.busy);
  await respond('/busb/b_2_0.json', { '8,0': [[8000, 0, '서울대']] });
  assert.deepEqual([...meshes].map(m => m.label), ['서울대']);
  host.count = 0;
  move(8000);
  assert.equal(disposed, 2);
  assert.equal(meshes.size, 0);
  host.count = 1;
  move(0);
  boards.dispose();
  await respond('/busb/b_0_0.json', { '0,0': [[0, 0, '시청']] });
  assert.equal(boards.busy, false);
  assert.equal(meshes.size, 0);
  console.log('bus-boards: rapid teleport, empty shelters and late tile disposal passed');
} finally {
  globalThis.fetch = fetch;
  globalThis.performance = performance;
  if (document === undefined) delete globalThis.document;
  else globalThis.document = document;
}
