// Startup may finish before a texture does. Late textures must still become visible.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { installPbrTextures } from '../src/pbr-textures.js';

const { ui } = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url)));
const uniforms = ui.r01.map(names => Object.fromEntries(names.split(',').map(k => [k, { value: 0 }])));
const street = { tScanTint: { value: null }, tScanRelief: { value: null }, uScans: { value: 0 } };
for (const k of ['StreetGrain', 'StreetWear', 'Exterior', 'Turf']) {
  street['u' + k] = { value: 0 };
  street['t' + k] = { value: null };
}
const mats = { road: {}, wall: {}, glass: {}, shop: {}, trunk: { color: { setRGB() {} }, normalScale: { set() {} } } };
const requests = new Map(), registered = new Set();
const ready = installPbrTextures({
  ui, mats, street, uniforms, normalMap: 'normalMap',
  load: name => new Promise(resolve => requests.set(name, resolve)),
  register(texture) {
    assert.ok(!registered.has(texture));
    registered.add(texture);
  }
}, 1);
const finish = (name, tex) => requests.get('textures/' + name + '.webp')(tex);
const late = ['scan_relief', 'exterior_finishes', 'facade_detail_atlas', 'street_grain', 'turf'];
for (const name of ui.pbr) if (!late.includes(name)) finish(name, name === 'street_wear' ? null : { name });
await ready;
assert.equal(requests.size, ui.pbr.length);
assert.equal(street.uScans.value, 0);
assert.equal(street.tScanTint.value, null);
assert.equal(street.uExterior.value, 0);
assert.equal(street.uTurf.value, 0);
assert.equal(street.uStreetWear.value, 0);
assert.equal(uniforms[0].uR01Fac.value, 0);
assert.equal(mats.road.roughnessMap.name, 'street_pbr');
assert.equal(mats.wall.roughnessMap.name, 'wall_rough');
for (const name of late) finish(name, { name });
await new Promise(resolve => setImmediate(resolve));
assert.equal(street.uScans.value, 1);
assert.equal(street.tScanTint.value.name, 'scan_tint');
assert.equal(street.tScanRelief.value.name, 'scan_relief');
assert.equal(street.uExterior.value, 1);
assert.equal(street.uTurf.value, 1);
assert.equal(street.tTurf.value.name, 'turf');
assert.equal(street.tExterior.value.name, 'exterior_finishes');
assert.equal(street.uStreetWear.value, 0);
assert.equal(street.tStreetGrain.value, mats.road.map);
assert.equal(uniforms[0].uR01Fac.value, 1);
assert.equal(uniforms[0].tR01BrickA.value.name, 'villa_brick_albedo');
assert.equal(uniforms[0].tR01At.value.name, 'facade_detail_atlas');
assert.equal(registered.size, ui.pbr.length - 1);
console.log('[PASS] Late maps and paired facade textures bind once after startup. Failed maps keep fallback.');

// A failed relief map must release its orphaned partner. Never leave
// partially bound scan uniforms or disable the older turf material.
const fallback = { ...street, tScanTint: {}, tScanRelief: {}, uScans: { value: 0 } };
const disposed = [];
await installPbrTextures({
  ui, mats, uniforms, street: fallback, normalMap: 'normalMap', register() {},
  load: async path => path.includes('scan_relief') ? null : { dispose() { disposed.push(path); } }
});
assert.deepEqual(disposed, ['textures/scan_tint.webp']);
assert.equal(fallback.uScans.value, 0);
assert.equal(fallback.uTurf.value, 1);
