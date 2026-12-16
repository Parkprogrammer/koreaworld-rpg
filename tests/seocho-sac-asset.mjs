// Seoul Arts Center. Probe the shipped GLB against the same triangle heights
// as the walking camera. Coordinates are in the rotated campus frame, metres.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3 } from 'three';
import { decodeChunk, decodeTerrainTile, quadFlip, quadH } from '../src/chunk-format.js';
import { heroLandmarkExclusion, inHeroLandmarkExclusion, heroLandmarkHitsBuilding } from '../src/districts.js';
import { landmarkMeshes } from './helpers/landmark-meshes.mjs';

const read = path => readFileSync('public/' + path);
const json = path => JSON.parse(read(path + '.json'));
const find = a => a.find(m => m.id === 'seoul-arts-center');
const lm = { ...find(json('data/world-static').heroLandmarks), ...find(json('data/landmarks-meta').meta) };
const { origin: o } = json('chunks/manifest');
const cx = (lm.lon - o.lon) * o.kx, cz = (o.lat - lm.lat) * o.kz;
const c = Math.cos(lm.ry), s = Math.sin(lm.ry);
const world = (x, z) => [cx + c*x + s*z, cz - s*x + c*z];
const tiles = [2,3].map(k => decodeTerrainTile(new Uint8Array(read('chunks/height_' + k + '_9.bin')).buffer));
function grade(x, z) {
  const [X,Z] = world(x, z);
  const t = tiles.find(t => t.tx === Math.floor(X/1000) && t.tz === Math.floor(Z/1000));
  const u = (X-t.x0)/t.cell, v = (Z-t.z0)/t.cell;
  const { heights: h, n } = t, k = Math.floor(v)*n + Math.floor(u);
  return quadH(h[k], h[k+1], h[k+n], h[k+n+1], u%1, v%1, quadFlip(h, t.cover, k, n));
}

// A fresh chunk bake must suppress the old generic opera house, while
// retaining the neighbouring buildings along the north and south approaches.
const exclusion = heroLandmarkExclusion(lm, () => cx, () => cz);
for (const shape of lm.coll) {
  const [left,right,back,front] = Array.isArray(shape) ? shape : [];
  for (const corner of shape.pts ?? [[left,back],[left,front],[right,back],[right,front]]) {
    assert.ok(inHeroLandmarkExclusion(exclusion, ...world(...corner)), 'outside campus at ' + corner);
  }
}
for (const k of ['5_18','6_18','5_19','6_19']) {
  const chunk = decodeChunk(new Uint8Array(read('chunks/c_' + k + '.bin')).buffer);
  for (const { pts } of chunk.buildings) {
    let x = 0, z = 0;
    for (let i = 0; i < pts.length; i += 2) { x += pts[i]; z += pts[i+1]; }
    assert.ok(!heroLandmarkHitsBuilding(exclusion, pts, x*2/pts.length, z*2/pts.length),
      'unexpected campus overlap in ' + k);
  }
}

const meshes = await landmarkMeshes({ ...lm, ry: 0 }), base = grade(0,0);
const ray = new Raycaster(new Vector3(), new Vector3(0,-1,0), 0, 4.5);
let probes = 0;
function floor(x, z) {
  const y = grade(x,z) - base;
  ray.ray.origin.set(x, y + 4, z);
  const hit = ray.intersectObjects(meshes, false)[0];
  // Look only below canopies, on approach lines clear of posts and lamps.
  const rise = hit?.point.y - y;
  assert.ok(rise > .02 && rise < .25, 'ground clearance at ' + [x,z] + ' = ' + rise);
  probes++;
  return hit.point.y;
}
for (const x of [-1.4, 7.1, 14.5, 20.8]) for (const z of [-5.8, -4.2, -2.6, -.6, 2.6]) floor(x,z);
for (const z of [-7.1, -4.1, -2, .3, 3.1]) for (const x of [129.7, 134.9, 137.3, 139.7]) floor(x,z);
for (const x of [170.2, 173.1, 176.7, 182.1, 184.7]) for (const z of [-104, -58, -55, -51.95, -50.2]) floor(x,z);
for (const x of [-32.3, 21.7, 34.8, 66.7, 81.1]) for (const z of [-1.3, 7.8, 22.7]) floor(x,z);

// The uphill side paths meet a single, flat threshold across all four
// door pairs. A paving mesh that merely follows the hill also passes the
// clearance checks above, but leaves the doors at different heights.
const landing = [];
for (const x of [136.8, 138.8, 139.9]) {
  for (const z of [-4.9, -2.3, .4, 2.5]) landing.push(floor(x, z));
}
assert.ok(Math.max(...landing) - Math.min(...landing) < .025, 'west foyer entrance is not level');

// Actual tree roots returned by the near chunk worker inside the south wing.
const circles = json('data/landmark-tree-clear').circles;
for (const p of [[198.38,52.20], [198.29,61.51], [178.62,61.03]]) {
  const [X,Z] = world(...p);
  assert.ok(circles.some(([lat, lon, r]) =>
    Math.hypot((lon-o.lon)*o.kx-X, (o.lat-lat)*o.kz-Z) < r), 'tree through roof at ' + p);
}
const triangles = meshes.reduce((n,m) => n + m.geometry.index.count/3, 0);
const bytes = read(lm.glb).length;
assert.ok(meshes.length <= 6 && triangles <= 27675 && bytes < 350000);
assert.ok(meshes.every(m => !m.material.map));
console.log('Seoul Arts Center', { probes, meshes: meshes.length, triangles, bytes });
