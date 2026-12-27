// The floating buildings of the Han river: the data are current and the map blocks they replace are gone, every building stands in the water on its
// pontoon and clear of the others, the shapes stay within their size and budget, one mesh is drawn round the player, walls stop people.
// Run: node tests/float-houses.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as THREE from 'three';
import { hanGround } from '../scripts/lib/han-ground.mjs';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { shape, STYLES } from '../public/hanriver/float-shapes.js';
import { assemble, createFloatHouses, DECK_Y, REACH } from '../public/hanriver/float-houses.js';

const root = new URL('..', import.meta.url).pathname, run = f => execFileSync('node', [root + f, '--check'], { stdio: 'pipe' }), { hypot, abs, min, max } = Math;
run('scripts/hide-float-buildings.mjs'); run('scripts/nature/river-floats.mjs');
const { houses, floats } = JSON.parse(fs.readFileSync(root + 'public/data/nature/river-floats.json', 'utf8')), { ground: H, wet } = hanGround(root), piers = JSON.parse(fs.readFileSync(root + 'public/data/hangang-water.json', 'utf8')).piers;
assert.ok(houses.length >= 60); assert.ok(houses.every((h, i) => !i || h[0] >= houses[i - 1][0]), 'sorted along the river');

const box = ([x, z, ux, uz, a, b]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => [x + ux * a * s - uz * b * t, z + uz * a * s + ux * b * t]);
const meet = (p, q) => { const A = box(p), B = box(q); return [[p[2], p[3]], [-p[3], p[2]], [q[2], q[3]], [-q[3], q[2]]].every(e => { const a = A.map(v => v[0] * e[0] + v[1] * e[1]), b = B.map(v => v[0] * e[0] + v[1] * e[1]); return max(...a) > min(...b) + .8 && max(...b) > min(...a) + .8; }); };
let tris = 0;
houses.forEach((h, i) => {
  const [x, z, , , a, b, r, style, floors] = h, name = `${style} at ${x}, ${z}`; assert.ok(STYLES[style] && abs(r) === 1, name);
  assert.ok(wet(x, z), name + ' stands in the river'); for (const p of box(h)) assert.ok(H(...p) < DECK_Y, `${name}: the bank is above its deck, ${H(...p)}`);
  for (let j = 0; j < i; j++) assert.ok(!meet(h, houses[j]), `${name} runs into ${houses[j][7]}`);
  // on a pontoon of its own or on that of a pier
  const on = (X, Z, ux, uz, A, B) => abs((x - X) * ux + (z - Z) * uz) < A && abs(-(x - X) * uz + (z - Z) * ux) < B; assert.ok(floats.some(f => on(...f)) || piers.some(p => on(...p.c, ...p.u, p.hl + 2.5, p.hw + 2.5)), name + ' has a pontoon');
  const { G, S } = shape({ x, z, a, b, style, floors }); tris += G.i.length / 3; assert.ok(S.length, name + ' has walls');
  for (let k = 0; k < G.p.length; k += 3) { const [u, y, v] = G.p.slice(k, k + 3); assert.ok(abs(u) < a + 6 && abs(v) < b + 3.2 && y > -1 && y < 20, `${name}: ${[u, y, v].map(q => q.toFixed(1))} is out of its size`); }
});
assert.ok(tris < 20000, `${tris} triangles`);

// in the game: one mesh, the stretch round the player
const scene = new THREE.Scene(), solids = createSolids(); globalThis.__game = { streamer: { collider: { solids } } }; globalThis.fetch = async () => ({ json: async () => ({ houses }) });
const m = createFloatHouses({ THREE, scene, assetUrl: p => p }); await new Promise(r => setTimeout(r, 50)); assert.equal(scene.children.length, 1); const mesh = m.mesh, total = assemble(houses).at.at(-1);
const wave = houses.find(h => h[7] === 'wave'), P = { x: wave[0], y: 5, z: wave[1] - 100 }; m.update(.1, P, 'day'); assert.ok(mesh.visible); const { start, count } = mesh.geometry.drawRange; assert.ok(count > 0 && count < total && start > 0, 'only a stretch is drawn');
const near = houses.filter(h => hypot(h[0] - P.x, h[1] - P.z) < REACH), s = mesh.geometry.boundingSphere; for (const h of near) assert.ok(hypot(h[0] - s.center.x, h[1] - s.center.z) + h[4] < s.radius, 'inside the sphere that is tested against the view');
{ const p = { x: wave[0], y: DECK_Y, z: wave[1] }, x0 = p.x, z0 = p.z; assert.ok(solids.top(p.x, p.z, DECK_Y + 20) > DECK_Y + 10, 'the roof is solid'); const [, , ux, uz, , b] = wave; const q = { x: x0 - uz * (b + .1), y: DECK_Y, z: z0 + ux * (b + .1) }; const w = { x: q.x, z: q.z }; solids.push(q, .3, DECK_Y + .45, DECK_Y, {}); assert.ok(hypot(q.x - w.x, q.z - w.z) > .2, 'the wall pushes back'); }
m.update(.1, { x: 0, y: 40, z: -9000 }, 'night'); assert.ok(!mesh.visible, 'nothing is drawn far from the river'); assert.equal(solids.top(wave[0], wave[1], DECK_Y + 20) > DECK_Y, false, 'the walls are taken away'); m.dispose(); assert.equal(scene.children.length, 0);
console.log(`[PASS] ${houses.length} floating buildings, ${Object.keys(STYLES).length} kinds, ${tris} triangles, ${floats.length} pontoons`);
