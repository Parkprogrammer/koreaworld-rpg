// Probe the installed models with the game's real GLB loader and collider.
// A rectangular box under the sloping crown used to allow midair landings.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Scene, Vector3 } from 'three';
import '../scripts/lib/world-static.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-format.js';
import { ChunkCollider, sampleTri } from '../src/streamer.js';

const read = path => readFileSync('public/' + path);
const { origin } = JSON.parse(read('chunks/manifest.json'));
const catalog = JSON.parse(read('data/landmarks-meta.json'));
const sites = new Map([
  ['gs-tower', ['10_14', 166, '5_7', 177.1]],
  ['db-financial-center', ['13_13', 244, '6_6', 158.3]],
]);
const tiles = [];
const close = (a, b, tolerance = .002) => assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b);
for (const [key, index, terrain] of sites.values()) {
  const { buildings } = decodeChunk(read('chunks/c_' + key + '.bin'));
  // The original worker still owns the street frontage. The tall duplicate
  // must be gone even if the player is too far away for the near model.
  assert.equal(buildings[index].h, 6.5);
  assert.ok(buildings[index].hEst);
  tiles.push(decodeTerrainTile(read('chunks/height_' + terrain + '.bin')));
}
function ground(x, z) {
  const t = tiles.find(t => x >= t.x0 && x < t.x0 + (t.n - 1) * t.cell);
  return sampleTri(t.heights, t.n, t.n, t.x0, t.z0, t.cell, x, z, t.cover);
}
const t = tiles[0];
let posts = 0;
for (const [k, left, count] of [[0,0,7],[1,0,8],[2,1,7],[3,1,8],[4,1,8],[5,2,4]]) {
  for (let j = 0; j < count; j++) {
    const x = 5200 + 10 * (left + j), z = 7170 + 10 * k;
    assert.equal(t.cover[(z - t.z0) / t.cell * t.n + (x - t.x0) / t.cell], 0);
    const y = ground(x, z);
    assert.ok(y > 54 && y < 59, 'cliff in the office block');
    const adjacent = ground(x - 10, z) + ground(x + 10, z) + ground(x, z - 10) + ground(x, z + 10);
    close(y, adjacent / 4, .101);
    posts++;
  }
}

const meta = catalog.meta.filter(m => sites.has(m.id));
assert.equal(meta.length, sites.size);
const restore = localLandmarkFiles(), local = globalThis.fetch;
globalThis.fetch = async f => (f.url ?? f) === 'data/landmarks-meta.json'
  ? Response.json({ ...catalog, meta }) : local(f);
const coll = new ChunkCollider();
let lm, samples = 0;
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  lm = createLandmarkManager({ scene: new Scene(), coll, heightAt: ground, hasTerrainAt: () => true, origin });
  assert.equal(lm.entries.length, sites.size);
  for (const e of lm.entries) {
    const gs = e.id === 'gs-tower', height = sites.get(e.id)[3];
    close(e.h, height);
    close(e.y, ground(e.x, e.z));
    const c = Math.cos(e.ry), s = Math.sin(e.ry);
    const point = (u, v, h = 0) => new Vector3(e.x + u*c + v*s, e.y + h, e.z - u*s + v*c);
    const pad = gs ? [-24.7, 10.35] : [-2.1, -.6];
    const p = point(...pad);
    close(coll.roofAt(p.x, p.z, Infinity), p.y + height);
    assert.ok(e.farMesh);
    assert.equal(catalog.skyline.walls[e.id].length, catalog.farShapes[e.id].length);
    await lm.ensureNear(e);
    lm.update(e);
    assert.ok(e.nearLoaded && e.nearGroup.visible && !e.farMesh.visible, e.id);
    e.nearGroup.updateMatrixWorld(true);
    const meshes = [];
    e.nearGroup.traverse(o => { if (o.isMesh) meshes.push(o); });
    assert.equal(meshes.length, 2);
    const glass = meshes.find(m => m.material.emissiveMap);
    assert.ok(glass?.geometry.attributes.uv1);
    const day = glass.material.emissiveIntensity;
    lm.setTod({ id: 'night' });
    assert.ok(glass.material.emissiveIntensity > day);
    lm.setTod({ id: 'noon' });
    close(glass.material.emissiveIntensity, day);
    const ray = (p, dir) => {
      const [hit] = new Raycaster(p, dir).intersectObjects(meshes);
      assert.ok(hit, e.id + ' open face at ' + p.toArray());
      return hit;
    };
    function landing(u, v, h) {
      const { x, y, z } = point(u, v, h);
      const top = coll.roofAt(x, z, Infinity);
      close(top, y);
      close(ray(point(u,v,200), new Vector3(0,-1,0)).point.y, top, .14);
      assert.ok(coll.roofAt(x,z,y-.61) < y-.6);
      close(coll.roofAt(x,z,y-.59), y);
      assert.ok(!coll.push({ x, z }, .3, y+.1));
      assert.ok(coll.push({ x, z }, .3, y-.1));
      samples++;
    }
    landing(...pad, height);
    if (gs) {
      for (let i = 1; i < 34; i++) {
        const x = -78.2 + i;
        for (const v of [-1, 12, 26]) landing(x, v, 96.8 + 60*i/34.2);
      }
      landing(-16, 24, 156.8);
      landing(-82, 0, 16.35);
      landing(-13, -14, 36.7);
    } else {
      landing(-2, -10, 148.3);
      // The diagonal does not fill the east elevation. Cast horizontally
      // into the recessed bay and at each of the two glazing planes.
      for (const [v, h, u] of [[.42,15,13.43],[-8.7,59,16.4],[.42,100,20.42]]) {
        const hit = ray(point(45,v,h), new Vector3(-c,0,s));
        close(45 - hit.distance, u, .12);
      }
      for (let x = -16; x <= 8; x += 3)
        close(ray(point(x,-11.26,200), new Vector3(0,-1,0)).point.y, e.y + 148.3, .04);
    }
    for (let i = -5; i <= 5; i++) {
      const p = gs ? point(-86, 13+i) : point(i, -12.3);
      assert.ok(!coll.push(p, .36, ground(p.x,p.z)+.5), 'clear approach to ' + e.id);
    }
  }
} finally {
  lm?.dispose();
  restore();
}
console.log('[PASS] Teheran-ro office towers', sites.size, 'buildings,', posts, 'ground posts,', samples, 'landings');
