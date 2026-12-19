// Verify both packed LODs and the movable player doors against the shipped geometry.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadFleetPack, loadTrafficPack, create, parkedGeometry } from '../src/fleet/models.js';
import { setFleetSpecs } from '../src/fleet/specs.js';
const read = p => fs.readFileSync('public/' + p);
globalThis.fetch = async url => new Response(read(url.replace('fleet-core', 'fleet-pack')));
setFleetSpecs(JSON.parse(read('data/world-static.json')).fleetSpecs);
await loadFleetPack('models/fleet-pack.fmb');
await loadTrafficPack('models/traffic-pack.fmb');
for (const id of ['sedan_c', 'sedan_l', 'sedan_mid', 'suv_c', 'suv_mid', 'kcar_box']) {
  const root = create(id);
  for (let i = 0; i < 4; i++) {
    const door = root.getObjectByName('door-' + i);
    const { position: p, color: c } = door.geometry.attributes;
    let trim = 0;
    for (let j = 0; j < p.count; j++) {
      if (p.getY(j) + door.position.y > 1.04 && c.getX(j) > .06 && c.getZ(j) > c.getX(j)) trim++;
    }
    assert.ok(trim >= 4, id + ' moving window surround ' + i);
  }
  const parked = parkedGeometry(id, 0xf2f4f7);
  assert.ok((parked.index?.count ?? parked.attributes.position.count) / 3 < 3800, id + ' traffic triangles');
}
// Near street cars use the same traffic-pack geometry (seoul-traffic.glb removed 2026-12-19), checked above.
console.log('Passenger trim OK');
