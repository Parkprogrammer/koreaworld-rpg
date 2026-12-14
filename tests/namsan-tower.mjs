import assert from 'node:assert/strict';
import fs from 'node:fs';
import '../scripts/lib/world-static.mjs';

const id = 'namsan-tower';
const old = globalThis.fetch;
globalThis.fetch = async url => new Response(fs.readFileSync('public/' + url));
const { LandmarkAssembler, SEOUL_TOP15_META } = await import('../src/landmarks/index.js');
const region = await import('../src/landmarks/hero-regions/hero-namsan.js');
globalThis.fetch = old;
const A = new LandmarkAssembler();
region[id](A);
const buckets = Object.values(A.b).filter(b => b.pos.length);
const triangles = buckets.reduce((n, b) => n + b.pos.length / 9, 0);
assert.ok(SEOUL_TOP15_META.find(m => m.id === id)?.far);
assert.ok(buckets.length <= 5 && triangles <= 6500, 'near mesh budget');
for (const { pos, nor, uv, col } of buckets) {
  assert.ok([pos, nor, uv, col].every(a => a.every(Number.isFinite)));
  assert.equal(pos.length, nor.length);
  assert.equal(pos.length, col.length);
  assert.equal(pos.length * 2, uv.length * 3);
}

// Inspect actual emitted vertices, independent of which primitives made them.
function profile(mat) {
  const { pos } = A.b[mat], points = [];
  for (let i = 0; i < pos.length; i += 3) {
    points.push({ y: pos[i + 1], radius: Math.hypot(pos[i], pos[i + 2]) });
  }
  return points;
}
const glass = profile('glass'), metal = profile('metal'), glow = profile('glow');
const crown = glass.filter(p => p.y > 130);
const edges = [...new Set(crown.map(p => p.y))].sort((a, b) => a - b);
assert.equal(edges.length, 10, 'five separate panoramic window bands');
for (let i = 0; i < edges.length; i += 2) {
  const y = edges[i + 1];
  assert.ok(y - edges[i] >= 3);
  assert.ok(glow.some(p => p.y > y && p.y < y + 1 && p.radius > 13), 'lit cornice');
}
assert.ok(crown.every(p => p.radius > 12 && p.radius < 18));
assert.ok(crown.filter(p => p.y === edges.at(-1)).every(p => p.radius < 14));
const lower = crown.filter(p => p.y <= edges[5]);
const upper = crown.filter(p => p.y >= edges[6]);
assert.ok(Math.min(...lower.map(p => p.radius)) - Math.max(...upper.map(p => p.radius)) > 1.5,
  'top two window bands are set back from the lower drum');
for (const y of [39, 51]) {
  const { pos } = A.b.metal, angles = new Set();
  for (let i = 0; i < pos.length; i += 3) {
    if (pos[i + 1] === y && Math.hypot(pos[i], pos[i + 2]) > 10) {
      angles.add(Math.round(Math.atan2(pos[i + 2], pos[i]) * 100));
    }
  }
  assert.ok(angles.size >= 24, 'full circular relay deck');
}
const dishes = metal.filter(p => p.y > 40 && p.y < 50 && p.radius >= 8);
assert.ok(dishes.some(p => p.y < 44) && dishes.some(p => p.y > 46), 'relay dishes clear the support cage');
for (const [y, mastRadius] of [[176, 3.95], [192, 2.95], [208, 1.95]]) {
  const panels = metal.filter(p => Math.abs(p.y - y - 4) < 1e-5 && p.radius > mastRadius + 0.5);
  assert.ok(panels.length >= 8 * 4, 'antenna panels');
  const feet = metal.filter(p => Math.abs(p.y - y - 0.7) < 1e-5);
  assert.ok(panels.every(p => feet.some(q => Math.abs(p.radius - q.radius) < 1e-5)), 'panel bases meet deck');
  assert.ok(glow.some(p => p.y > y && p.y < y + 1 && p.radius > 3), 'service deck lights');
}
assert.ok(Math.abs(Math.max(...glow.map(p => p.y)) - 236.7) < 1e-4, 'beacon height');
assert.equal(Math.max(...metal.map(p => p.y)), 236);
console.log('Namsan Tower OK', triangles, 'triangles,', buckets.length, 'materials');

// Probe the generated pavilion footing against the actual summit slope.
const { heightAt } = await import('../scripts/bake-props.mjs');
const { SEOUL_ORIGIN: origin } = await import('../src/districts.js');
const tower = SEOUL_TOP15_META.find(m => m.id === id);
const x = (tower.lon-origin.lon)*origin.kx, z = (origin.lat-tower.lat)*origin.kz;
const base = heightAt(x,z), footing = new Set();
const stone = A.b.stone.pos;
for (let i = 0; i < stone.length; i += 3) {
  const [u,y,v] = stone.slice(i,i+3);
  if (Math.abs(Math.hypot(u+24,v-18)-10.4)>.01) continue;
  assert.ok(base+y < heightAt(x+u,z+v), 'pavilion foundation above terrain');
  footing.add([u,v].join());
}
assert.equal(footing.size,8);
assert.equal(tower.coll.at(-1).pts.length,8);
assert.ok(triangles <= 6368,'keep within the previous actual geometry cost');

// Every side of both plinths darkens towards the ground, including both
// triangles of each panel. Keep the gradient baked into the existing mesh.
for (const bottom of [-8, -9]) {
  let faces = 0;
  for (let i = 0; i < stone.length; i += 9) {
    const vertices = [i, i + 3, i + 6];
    const foot = vertices.find(j => stone[j + 1] === bottom);
    const rim = vertices.find(j => stone[j + 1] > 0);
    if (foot == null || rim == null) continue;
    const { col } = A.b.stone;
    const ratio = col[foot] / col[rim];
    assert.ok(ratio > .3 && ratio < .85, 'subtle baked gradient at ground contact');
    faces++;
  }
  assert.equal(faces, 16);
}
