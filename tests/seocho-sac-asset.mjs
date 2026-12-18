// Seoul Arts Center. Probe the shipped GLB against the same triangle heights
// as the walking camera. Coordinates are in the rotated campus frame, metres.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Raycaster, Vector3, Scene } from 'three';
import { decodeChunk, decodeTerrainTile, quadFlip, quadH } from '../src/chunk-format.js';
import { heroLandmarkExclusion, inHeroLandmarkExclusion, heroLandmarkHitsBuilding } from '../src/districts.js';
import { ChunkCollider, pointInPoly } from '../src/streamer.js';
import { WORLD_STATIC } from '../scripts/lib/world-static.mjs';
import { landmarkMeshes, localLandmarkFiles } from './helpers/landmark-meshes.mjs';

const read = path => readFileSync('public/' + path);
const json = path => JSON.parse(read(path + '.json'));
const find = a => a.find(m => m.id === 'seoul-arts-center');
const lm = { ...find(WORLD_STATIC.heroLandmarks), ...find(json('data/landmarks-meta').meta) };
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
// Guard the two existing neighbouring walls at the narrow end of the plaza.
// A larger exclusion could otherwise delete the evidence of its own overlap.
const adjacent = [world(154,-109), world(202,-110)].map(([x,z]) => ({x,z,kept:false}));
let neighbours = 0;
for (const k of ['5_18','6_18','5_19','6_19']) {
  const chunk = decodeChunk(new Uint8Array(read('chunks/c_' + k + '.bin')).buffer);
  for (const { pts } of chunk.buildings) {
    neighbours++;
    for (const p of adjacent) if (pointInPoly(p.x,p.z,pts)) p.kept = true;
    let x = 0, z = 0;
    for (let i = 0; i < pts.length; i += 2) { x += pts[i]; z += pts[i+1]; }
    assert.ok(!heroLandmarkHitsBuilding(exclusion, pts, x*2/pts.length, z*2/pts.length),
      'unexpected campus overlap in ' + k);
  }
}

assert.ok(adjacent.every(p => p.kept), 'missing building beside Stairs Square');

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

// North approach. The two pedestrian strips end on opposite sides of
// Stairs Square. Between them the GLB supplies the stone surface.
const local = (x,z) => [(x-cx)*c - (z-cz)*s, (x-cx)*s + (z-cz)*c];
for (const offset of [-1,0,1]) for (const t of [.01,.03,.045,.08,.92,.985]) {
  floor(...local(3115.3 + 14.7*t + .957*offset, 9569.9 + 48.4*t - .291*offset));
}
// A bare slope also passes a positive-clearance check. Check that each
// tread is level along the walking direction and joins the next riser.
for (const x of [3122,3125,3128]) {
  let prev;
  for (let i=0; i<24; i++) {
    const z = 9600 + i*10/24, h = floor(...local(x,z+.08));
    assert.ok(Math.abs(h - floor(...local(x,z+.34))) < .01, 'sloping tread at ' + [x,z]);
    if (i) assert.ok(h-prev > .12 && h-prev < .15, 'bad stair rise at ' + [x,z]);
    prev = h;
  }
}
for (const x of [3118,3132]) for (const z of [9601,9605,9609]) floor(...local(x,z));

// Exercise the shipped rotation and terrain-relative platforms. A loose
// box around all six planters would also block the walking route.
const coll = new ChunkCollider(), restore = localLandmarkFiles();
let campus;
try {
  const { createLandmarkManager } = await import('../src/landmarks/index.js');
  const heightAt = (x,z) => grade(...local(x,z));
  campus = createLandmarkManager({ scene: new Scene(), origin: o, coll, heightAt });
  for (const x of [162,192]) for (const z of [-108,-87,-69]) {
    for (const dx of [-1.65,0,1.65]) {
      const [X,Z] = world(x+dx,z);
      const hit = coll.push({ x:X, z:Z }, .35, grade(x+dx,z)+.5);
      assert.equal(!!hit, dx===0, 'planter footprint at ' + [x+dx,z]);
    }
  }
  for (let i=0; i<=102; i++) for (const offset of [-1,0,1]) {
    const x = 3115.3 + 14.7*i/102 + .957*offset, z = 9569.9 + 48.4*i/102 - .291*offset;
    assert.ok(!coll.push({ x,z }, .35, heightAt(x,z)+.5), 'blocked square at ' + [x,z]);
  }
  for (const z of [9577,9595,9601,9606,9609,9616]) {
    const x = 3115.3 + (z-9569.9)*14.7/48.4;
    const support = campus.platformAt(x,z,heightAt(x,z),.35);
    assert.ok(Math.abs(floor(...local(x,z))+base-support) < .085, 'step out of reach at ' + [x,z]);
  }
} finally {
  campus?.dispose();
  restore();
}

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
console.log('Seoul Arts Center', { neighbours, probes, meshes: meshes.length, triangles, bytes });
