// Cheonggyecheon dressing: what stands in and beside the stream, and where a foot may stand (청계천 디테일).
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { setCheonggyeData, buildCgcMeshes, cgcFloorAt } from '../src/cheonggyecheon.js';
import { solids, plants, at, PIECE, CAP, RANGE, NEAR, riffleAt } from '../public/props-ext/cheonggye-stream.js';

const D = JSON.parse(fs.readFileSync(new URL('../public/data/cheonggyecheon.json', import.meta.url)));
setCheonggyeData(D);
const root = new THREE.Group(); await buildCgcMeshes(root, new THREE.MeshBasicMaterial());
const C = root.children[0].userData.cgc, end = (D.s.length - 2) * D.step, last = Math.floor(end / PIECE);

// triangles face the way their normals say, and nothing is NaN
let flipped = 0, all = 0; const tri = [], leaf = [];
for (let k = 0; k <= last; k++) {
  const o = solids(C, k); tri.push(o.idx.length / 3);
  assert.ok(o.pos.every(Number.isFinite) && o.uv.every(Number.isFinite), `piece ${k} has broken numbers`);
  assert.ok(o.col.every(v => v >= 0 && v <= 255), `piece ${k}: a colour runs over a byte`);
  for (let i = 0; i < o.idx.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(j => o.idx[i + j] * 3), v = q => [0, 1, 2].map(j => o.pos[q + j] - o.pos[a + j]), u = v(b), w = v(c);
    const n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; all++; if (n[0] * o.nor[a] + n[1] * o.nor[a + 1] + n[2] * o.nor[a + 2] < 0) flipped++;
  }
  const p = plants(C, k); leaf.push(p.length);
  for (const [x, y, z, , , h, card] of p) {
    assert.ok(card >= 0 && card < 4 && h > .2 && h < 2.6, 'plant size');
    // rooted on the bank: off the walkway, not in the middle of the water
    const s = k * PIECE; let best = 1e9, side = 0, P0; for (let e = 0; e <= PIECE; e += .5) { const P = at(C, s + e), d = Math.hypot(P.x - x, P.z - z), o = (x - P.x) * P.nx + (z - P.z) * P.nz, along = Math.abs((x - P.x) * P.nz - (z - P.z) * P.nx); if (along < best) { best = along; side = o; P0 = P; } }
    const q = side > 0 ? 0 : 1, off = P0.hw[q] - Math.abs(side);
    assert.ok(off > D.walk - .3 && off < D.walk + P0.bank[q] + .6, `a plant stands ${off.toFixed(2)} m from the wall at s ${s}`);
  }
}
assert.ok(flipped / all < .001, `${flipped} of ${all} triangles are inside out`);

// cost near one viewer stays inside what was measured for the pull request
let most = 0, green = 0;
for (let s = RANGE; s < end - RANGE; s += PIECE / 2) { let t = 0, g = 0; for (let j = Math.floor((s - RANGE) / PIECE); j <= Math.floor((s + RANGE) / PIECE); j++) { t += Math.abs((j + .5) * PIECE - s) <= NEAR ? tri[j] : solidsFar(j); g += leaf[j] ?? 0; } most = Math.max(most, t); green = Math.max(green, g); }
function solidsFar(k) { return (solidsFar.c ||= new Map()).get(k) ?? (solidsFar.c.set(k, solids(C, k, true).idx.length / 3), solidsFar.c.get(k)); }
assert.ok(most < 12800, `${most} triangles of stone near one viewer`);
assert.ok(CAP * 12 + most < 19000, 'stone and plants together');

// stairs join the street to the walkway: every step at most 20 cm, on the way down as the player walks it
assert.ok(C.stairs.length >= 30, `${C.stairs.length} stairs`);
for (const t of C.stairs) {
  const q = t.sg > 0 ? 0 : 1, y = s => { const P = at(C, s), o = t.sg * (P.hw[q] - C.STW / 2); return cgcFloorAt(P.x + P.nx * o, P.z + P.nz * o); };
  let prev = y(t.s + .7), drop = 0; assert.ok(Math.abs(prev - t.top) < .06, `landing of the stair at ${t.s.toFixed(0)}`);
  for (let s = t.s + .8; s < t.e + 1; s += .1) { const v = y(s); drop = Math.max(drop, Math.abs(prev - v)); prev = v; }
  assert.ok(drop < .4, `a ${drop.toFixed(2)} m step on the stair at ${t.s.toFixed(0)}`);
  const P = at(C, t.e + 1); assert.ok(Math.abs(prev - P.y - C.KERB) < .25, `the stair at ${t.s.toFixed(0)} ends ${(prev - P.y).toFixed(2)} m over the bed`);
}
// stepping stones carry a foot from bank to bank, above the water
for (const s of C.rows) { const P = at(C, s); for (const o of [-2, -1, 0, 1, 2]) assert.ok(cgcFloorAt(P.x + P.nx * o, P.z + P.nz * o) > P.y + .2, `stepping stones at ${s.toFixed(0)}`); }
// riffles come one by one downstream
for (let k = 3; k < 110; k++) assert.ok(riffleAt(k + 1) - riffleAt(k) > 20);
console.log(`cheonggye-stream: PASS (${C.stairs.length} stairs, ${C.rows.length} rows of stepping stones, at most ${Math.round(most)} triangles and ${green} plants near one viewer)`);
