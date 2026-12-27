import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { fountainOn, HAN_RIVER_URL, setHanRiverData } from '../src/hanriver.js';
import { buildHanRiverSystem } from '../src/han-river-build.js';
import { offsetAt, deckYAt, bridgeSurfaceAt, HAN_BRIDGE_PROFILES } from '../src/han-geo.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

const data = JSON.parse(readFileSync(new URL('../public/' + HAN_RIVER_URL, import.meta.url), 'utf8'));
setHanRiverData(data);
assert.equal(HAN_BRIDGE_PROFILES.length, 27);
for (const [id,bridge] of HAN_BRIDGE_PROFILES.entries()) {
  assert.ok(bridge.decks.length >= 1);
  const deck = bridge.decks[0], s = (deck.sa + deck.sb) / 2;
  if ([1,6,10,20].includes(id)) {
    // The old straight midpoint may be over water between separate rail decks.
    for (const line of data.rail[id]) for (let i=1;i<line.length;i++) {
      const [x,z,h] = line[i-1], [X,Z,H] = line[i];
      const y = bridgeSurfaceAt((x+X)/2,(z+Z)/2,0);
      assert.ok(Math.abs(y-(h+H)/2-.3)<.001, 'rail slab midpoint '+id);
    }
    continue;
  }
  if (id === 8) {
    // Independent samples of the measured 5 m grade, including two half stations.
    assert.equal(s,675);
    for (const [station,expected] of [[637.5,21.40925],[s,21.2526],[712.5,21.14395]]) {
      for (const side of [-9,0,9]) {
        const l = offsetAt(bridge.curve,station)+side;
        const top = bridgeSurfaceAt(bridge.x1 + station*bridge.ux - l*bridge.uz,
          bridge.z1 + station*bridge.uz + l*bridge.ux,0);
        if (side===0) assert.ok(!Number.isFinite(top), 'Mapo median opening at '+station);
        else assert.ok(Math.abs(top-expected) < .001, 'Mapo upper deck at '+station);
      }
    }
    continue;
  }
  const l = offsetAt(bridge.curve,s);
  const y = bridgeSurfaceAt(bridge.x1 + s * bridge.ux - l*bridge.uz, bridge.z1 + s * bridge.uz + l*bridge.ux, 0);
  // A graded span can slope through the midpoint. Its nominal deck height only applies on flat sections.
  if (deck.grade) assert.ok(Math.abs(y - deckYAt(deck, s)) < .001, `graded bridge ${id} midpoint`);
  else assert.equal(y, deck.D, 'the bridge midpoint must expose the upper deck surface');
}

const scene = new THREE.Scene();
const river = buildHanRiverSystem(scene, SEOUL_ORIGIN);
const countVisible = () => river.group.children.filter(mesh => mesh.isMesh && mesh.visible).length;
assert.equal(river.bridgeCount, 27);
assert.ok(river.fountainMesh);
river.update(0, null, 'noon');
assert.equal(countVisible(), 3);
for (let i = 0; i < 4; i++) {
  river.update(i, null, 'night');
  // 다리 조명 하나 + 분수 하나. 분수는 가동 철(3월 15일 ~ 10월 31일) 밖에서는 꺼져 있다 (tests/banpo-fountain-season.mjs)
  assert.equal(countVisible(), fountainOn(Date.now(), undefined, false) < 0 ? 5 : 4);
  river.update(i, null, 'night', true);
  assert.equal(countVisible(), 3);
}
const disposed = new Map();
const resources = new Set(river.group.children.flatMap(mesh => [mesh.geometry, mesh.material]));
for (const resource of resources) resource.addEventListener('dispose', () => disposed.set(resource, (disposed.get(resource) || 0) + 1));
river.dispose();
river.dispose();
assert.equal(scene.children.length, 0);
assert.equal(disposed.size, resources.size);
assert.ok([...disposed.values()].every(count => count === 1));
console.log('[PASS] Push8 bridge surface coverage, mesh budget and idempotent teardown');
