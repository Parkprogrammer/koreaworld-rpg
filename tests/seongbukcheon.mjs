// Seongbukcheon (성북천) from Hansung University station to the Cheonggyecheon: the data is what the build makes, the bed only falls and
// meets the bed of the Cheonggyecheon, one can walk the whole way on its floor, the bridges leave headroom, and it stays cheap.
// Run: node tests/seongbukcheon.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import * as THREE from 'three';
import { cgcFloorAt, cgcShape, buildCgcMeshes, setCheonggyeData } from '../src/cheonggyecheon.js';
import { readStreams, loadStreams } from '../scripts/lib/streams.mjs';
import { at, CAP, solids, plants, barriers, pathAt, PIECE, RANGE, NEAR } from '../public/props-ext/cheonggye-stream.js';
import { fold, reeds } from '../public/props-ext/brook-mesh.js';
import { streamWalks } from '../public/npc/stream-walks.js';

for (const s of ['grade-seongbukcheon', 'build-seongbukcheon']) { const r = spawnSync(process.execPath, [`scripts/${s}.mjs`, '--check'], { encoding: 'utf8' }); assert.equal(r.status, 0, s + ' ' + r.stdout + r.stderr); }
const [A, B] = loadStreams(), S = B.s, N = S.length, st = B.step; assert.ok((N - 1) * st > 3600);
for (let i = 1; i < N; i++) assert.ok(S[i][4] <= S[i - 1][4] + .05, `the bed rises at ${i * st}`);
// two channels at once change nothing on the Cheonggyecheon away from the mouth
const spots = Array.from({ length: 6000 }, (_, i) => [i * 6500 / 6000, -650 + (i * 137) % 2100]).filter(([x]) => Math.abs(x - 4385) > 60), both = spots.map(p => cgcFloorAt(...p, true)); setCheonggyeData(A); assert.deepEqual(spots.filter(([, z]) => z > -440).map(p => cgcFloorAt(...p, true)), both.filter((_, i) => spots[i][1] > -440)); setCheonggyeData(...readStreams());
// water to water, without a sill
const end = S.at(-1), far = [end[0], end[1] + 10], bed = cgcFloorAt(end[0], end[1], true); assert.ok(Math.abs(bed - cgcFloorAt(...far, true)) < .25, 'the two beds meet');
// the shapes both streams hand to the renderer
const Bs = (() => { const root = new THREE.Group(); return buildCgcMeshes(root, new THREE.MeshBasicMaterial()).then(() => root.children); });
const [main, brook] = await Bs(), C = brook.userData.cgc; C.street = B.street; assert.equal(brook.name, 'seongbukcheon'); assert.equal(main.name, 'cheonggyecheon');
const tris = brook.children.reduce((t, m) => t + m.geometry.index.count / 3, 0); assert.equal(brook.children.length, 2, 'two draws'); assert.ok(tris < 16000, tris + ' triangles');
// on foot along the path: level floor, no wall or railing in the way, one side or the other all the way down
const fence = []; for (let k = 0; k <= N * st / PIECE; k++) fence.push(...barriers(C, k));
const hits = (x, z, y) => fence.some(b => { if (y > b.top || y < b.low || x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false; let c = false; for (let i = 0, j = 3; i < 4; j = i++) { const [a, d, e, f] = [b.pts[i * 2], b.pts[i * 2 + 1], b.pts[j * 2], b.pts[j * 2 + 1]]; if (d > z !== f > z && x < (e - a) * (z - d) / (f - d) + a) c = !c; } return c; });
let side = null, turns = 0, last = null;
for (let s = 10; s < (N - 4) * st; s += 1) {
  const P = at(C, s), open = [0, 1].filter(q => pathAt(C, s, q) > 2.4); assert.ok(open.length, `no path at ${s}`);
  if (!open.includes(side)) { side = open[0]; turns++; last = null; }
  const seat = (B.stands || []).some(([a, b, g]) => s > a - 9 && s < b + 9 && g === (side ? -1 : 1)), o = (side ? -1 : 1) * (P.hw[side] - pathAt(C, s, side) + (seat ? 1.2 : 1.5)), x = P.x + P.nx * o, z = P.z + P.nz * o, y = cgcFloorAt(x, z, true);
  assert.ok(y !== null && (last === null || Math.abs(y - last) < .3), `a step in the path at ${s}: ${last} to ${y}`); assert.ok(!hits(x, z, y + .5), `the path is blocked at ${s}`); last = y;
}
assert.ok(turns <= 2, turns + ' changes of side'); assert.ok(B.rows.some(r => r > 800 && r < 1080), 'stepping stones where the path changes sides');
// the street: nobody drives over the edge between the bridges
for (let s = 20; s < (N - 6) * st; s += 1.7) for (const q of [0, 1]) { const g = q ? -1 : 1; if (B.street.open[q].some(([a, b]) => s > a - .4 && s < b + .4) || C.stairs.some(t => t.sg === g && s > t.s - 1 && s < t.e + 1) || B.mouth.some(m => m[2] === g && s > m[0] - 1)) continue; const P = at(C, s), o = g * (P.hw[q] + .2); assert.ok(hits(P.x + P.nx * o, P.z + P.nz * o, P.top[q] + .58), `no railing at ${s.toFixed(0)}`); }
assert.ok(B.street.deck.length >= 36, 'both edges of the bridges');
for (const d of B.street.deck) { const i = Math.round(d[0] / st); for (let k = 2; k < d.length; k += 3) assert.ok(d[k] - (S[i][4] - B.depth + .4) > 2.7, `low bridge at ${d[0]}: ${(d[k] - S[i][4] + B.depth - .4).toFixed(1)}`); }
// close up
let most = 0; for (let s = RANGE; s < N * st - RANGE; s += 25) { let t = 0; for (let k = Math.floor((s - RANGE) / PIECE); k <= Math.floor((s + RANGE) / PIECE); k++) t += solids(C, k, Math.abs((k + .5) * PIECE - s) > NEAR).idx.length / 3; most = Math.max(most, t); }
assert.ok(most < 13300, most + ' triangles of stone near one viewer'); assert.ok(plants(C, 200).length > 20);
// what the game draws of it: two meshes, under 20,000 triangles beside it and a third of that from afar
const tub = fold(THREE, brook, st); tub.set(0, [], -1); const bare = tub.triangles; assert.ok(bare < 8000, bare + ' triangles from afar'); let drawn = 0;
for (let s = RANGE; s < N * st - RANGE; s += 45) {
  const list = [], P = []; for (let k = Math.floor((s - RANGE) / PIECE); k <= Math.floor((s + RANGE) / PIECE); k++) { const away = Math.abs((k + .5) * PIECE - s); list.push(solids(C, k, away > NEAR)); for (const p of plants(C, k)) if (away < RANGE * .5 || p[8] < .6) P.push([away, p]); }
  P.sort((p, r) => p[1][8] * (.35 + p[0] / RANGE) - r[1][8] * (.35 + r[0] / RANGE)); tub.set(s, [...list, reeds(P.slice(0, CAP), RANGE)]); drawn = Math.max(drawn, tub.triangles);
  for (const m of brook.children) { const g = m.geometry, n = g.attributes.position.count; for (let i = 0; i < g.drawRange.count; i++) assert.ok(g.index.array[i] < n); }
}
assert.ok(drawn < 20000, drawn + ' triangles beside it');
const walk = []; for (let x = 4; x < 10; x++) for (let z = -7; z < 0; z++) walk.push(...streamWalks(B, x, z)); assert.ok(walk.reduce((t, w) => t + w.pts.length, 0) * st > 3300, 'people stroll along it');
console.log(`seongbukcheon: PASS (${((N - 1) * st / 1000).toFixed(2)} km, ${B.street.deck.length / 2} bridges, ${tris} triangles in 2 draws, ${bare} from afar, at most ${drawn} beside it, floor query ${(() => { const t = performance.now(); for (let k = 0; k < 2e5; k++) cgcFloorAt(4400 + k % 7, -900 - k % 90); return ((performance.now() - t) / 200).toFixed(2); })()} us)`);
