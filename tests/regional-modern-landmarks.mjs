// Match each live placement to a single regional mass and check both LOD
// transitions, the night channels and the clear space under the overhangs.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { Box3, Scene } from 'three';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { heroLandmarkExclusion, heroLandmarkHitsBuilding } from '../src/districts.js';
import { pointInPoly } from '../src/streamer.js';
import { inspectGlb } from '../public/contribute/asset-checks.mjs';
import { localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const heights = new Map([
  ['jeju-dream-tower', 169], ['daejeon-expo-tower', 193],
  ['daegu-the-arc', 19.8], ['yeosu-sky-tower', 67],
]);
const json = path => JSON.parse(readFileSync(path));
const { origin } = json('public/chunks/manifest.json');
const catalog = json('public/data/landmarks-meta.json');
catalog.meta = catalog.meta.filter(m => heights.has(m.id));
const en = json('public/i18n/en.json');

function checkSite(e) {
  const { id, x, z } = e;
  const sites = WORLD_STATIC.heroLandmarks.filter(s => s.id === id);
  assert.equal(sites.length, 1);
  const site = sites[0];
  assert.ok(site.est && site.kr && e.approxFacade && e.approxDims && en[site.name]);
  const spec = json('contributions/assets/' + id + '.json');
  assert.deepEqual([e.lon, e.lat], spec.origin);
  assert.deepEqual(spec.files, [e.glb]);
  const glb = inspectGlb(readFileSync('public/' + e.glb));
  assert.ok(glb.drawCalls <= 4 && glb.tris <= 12000 && glb.bytes < 350 * 1024, id);
  assert.ok(glb.min[1] < 0 && Math.abs(glb.max[1] - heights.get(id)) < .05, id);
  const exclusion = heroLandmarkExclusion(site,
    lon => (lon - origin.lon) * origin.kx, lat => (origin.lat - lat) * origin.kz);
  // Include the mall west of the Daejeon tower and neighbours across the
  // junction in Jeju. Expanding the mask into either would erase real blocks.
  const bounds = [x - 180, z - 180, x + 180, z + 180].map(String);
  const buildings = JSON.parse(execFileSync(process.execPath,
    ['scripts/palaces/dump-korea-buildings.mjs', ...bounds]));
  const hits = buildings.filter(({ pts }) => {
    let cx = 0, cz = 0;
    for (let i = 0; i < pts.length; i += 2) { cx += pts[i]; cz += pts[i + 1]; }
    return heroLandmarkHitsBuilding(exclusion, pts, cx * 2 / pts.length, cz * 2 / pts.length);
  });
  assert.equal(hits.length, 1, id + ' must replace one building');
  assert.ok(pointInPoly(x, z, hits[0].pts), id + ' anchor outside source building');
}

const restore = localLandmarkFiles();
const local = globalThis.fetch;
globalThis.fetch = async url => url === 'data/landmarks-meta.json' ? Response.json(catalog) : local(url);
let manager, scale = 1;
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  manager = createLandmarkManager({ scene: new Scene(), origin, nearScale: () => scale });
  assert.deepEqual(new Set(manager.entries.map(e => e.id)), new Set(heights.keys()));
  for (const e of manager.entries) {
    checkSite(e);
    const at = d => manager.update({ x: e.x, z: e.z + d });
    const solid = (x, z, y) => {
      const c = Math.cos(e.ry), s = Math.sin(e.ry);
      return e.footprints.some(f => (f.low ?? -Infinity) <= e.y + y && f.top >= e.y + y &&
        pointInPoly(e.x + x*c + z*s, e.z - x*s + z*c, f.pts));
    };
    assert.ok(solid(0, 0, 1.6), e.id);
    if (e.id === 'daegu-the-arc') {
      assert.ok(!solid(0, -16, 1.6) && solid(0, -16, 8) && solid(0, -12, 1.6), 'recessed entrance');
    }
    if (e.id === 'yeosu-sky-tower') {
      assert.ok(!solid(0, 10, 1.6) && solid(0, 10, 12), 'walk under organ');
    }
    if (e.id === 'jeju-dream-tower') {
      assert.ok(!solid(-18, -20, 100) && solid(30, -34, 100) && solid(-8, 27, 100), 'separate towers');
    }
    for (scale of [1, .6]) {
      const d = scale * e.nearRadius;
      at(4000);
      assert.ok(e.farMesh.visible && !e.nearLoaded);
      at(d - 1);
      assert.ok(e.farMesh.visible, e.id + ' must stay visible while loading');
      await e.nearPromise;
      at(d - 1);
      assert.ok(e.nearGroup.visible && !e.farMesh.visible, e.id);
      const box = new Box3().setFromObject(e.nearGroup);
      assert.ok(Math.abs(box.max.y - e.y - e.h) < .05 && box.min.y < e.y);
      e.farMesh.geometry.computeBoundingBox();
      assert.ok(Math.abs(e.farMesh.geometry.boundingBox.max.y - e.h) < .01);
      const glow = [...e.glbMats].filter(m => m._em);
      assert.ok(glow.length > 0);
      for (const id of ['night', 'noon']) {
        manager.setTod({ id });
        assert.ok(glow.every(m => m.emissiveIntensity === (id === 'night' ? e.emissiveNight : 0)));
      }
      at(d + 1);
      assert.ok(!e.nearGroup.visible && e.farMesh.visible);
      at(4000);
      assert.ok(!e.nearLoaded && !e.nearPromise);
    }
  }
} finally {
  manager?.dispose();
  restore();
}
console.log('[PASS] Four regional landmarks, neighbours, clearances, lighting, streaming and eviction');
