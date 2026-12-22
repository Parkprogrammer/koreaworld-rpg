// Hongdae Red Road (public/props-ext/red-road.js): the street line against its source, sections, smooth side clearance, lane ends, the stage
// against the busking show's audience, solids, the atlas text and the module's idle and dispose behaviour.
// Run: node tests/red-road.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { LINE, SECTIONS, STAGE, SEATS, LIM, POSTERS, rows, cutS, sectionAt, smooth, driveD, solid, drawAtlas, createRedRoad } from '../public/props-ext/red-road.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');

// every point of the line is a point of an 어울마당로 segment in the source data, and nothing is skipped by more than a crossing
const src = JSON.parse(read('data/gwanghwamun/overture-hongdae.json')).segments.filter(s => s.name === '어울마당로').flatMap(s => s.g.c);
const M = ([a, o], [b, p]) => Math.hypot((a - b) * 110950, (o - p) * 88237.38);
const off = LINE.map(p => Math.min(...src.map(q => M(p, q))));
assert.ok(Math.max(...off) < 1, 'line point off its source by ' + Math.max(...off).toFixed(1) + ' m');
for (let i = 1; i < LINE.length; i++) assert.ok(M(LINE[i - 1], LINE[i]) < 110);

// rows: even steps, unit directions, no folds inside the paved width
const R = rows(), cut = cutS(R);
assert.ok(R.at(-1)[4] > 1100 && R.at(-1)[4] < 1250);
let bend = 0;
for (let i = 1; i < R.length; i++) {
  const [ax, az, ux, uz] = R[i - 1], [bx, bz, vx, vz] = R[i];
  assert.ok(Math.hypot(bx - ax, bz - az) < .9 && Math.abs(Math.hypot(vx, vz) - 1) < 1e-6);
  if (Math.abs(R[i][4] - cut) > 14) bend = Math.max(bend, Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)));
}
assert.ok(bend * 5 < .8, 'the paving folds in a bend: ' + bend);

// sections run R1 to R7 in order
const S = R.map(r => sectionAt(r, cut));
assert.equal(S[0], 0); assert.equal(S.at(-1), 6); assert.deepEqual([...new Set(S)], [0, 1, 2, 3, 4, 5, 6]);
for (let i = 1; i < S.length; i++) assert.ok(S[i] >= S[i - 1], 'section goes back at row ' + i);
assert.deepEqual(SECTIONS.map(s => s[0]), ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7']);
assert.ok(LIM(37.5515) > LIM(37.554));

// smoothing never widens past the clear width
const E = Array.from({ length: 60 }, (_, i) => i > 25 && i < 30 ? .4 : 5), F = smooth(E);
F.forEach((v, i) => assert.ok(v <= E[i] + 1e-9)); assert.equal(F[5], 5);

// a side lane that ends at the street is cut square, a through road is not
const lane = [0, 0, 10, 0, 4];
assert.equal(driveD(12, 0, [...lane, 2]), 2); assert.equal(driveD(12, 0, [...lane, 0]), -2); assert.equal(driveD(5, 6, [...lane, 2]), 2); assert.equal(driveD(5, 0, [...lane, 3]), -4);

// the stage is where the busking show stands, the seats lie outside its audience (4.36 m) and leave a way along the street
const bk = JSON.parse(read('public/data/npc/places.json')).bk.find(b => b[3].includes('홍대'));
assert.ok(M([STAGE.lat, STAGE.lon], bk) < .1 && STAGE.yaw === bk[2]);
assert.ok(STAGE.seats[0] > 4.36 + .5, 'seats inside the audience');
const near = R.reduce((a, r) => Math.hypot(r[0] - (STAGE.lon - 126.978) * 88237.38, r[1] - (37.5665 - STAGE.lat) * 110950) < a[0] ? [Math.hypot(r[0] - (STAGE.lon - 126.978) * 88237.38, r[1] - (37.5665 - STAGE.lat) * 110950), r] : a, [1e9])[1];
const way = Math.atan2(near[2], near[3]) * 180 / Math.PI;
for (const [a, b] of SEATS) for (const t of [a, b]) assert.ok(Math.abs(t - way) > 22, `seat at ${t} blocks the street (${way.toFixed(0)})`);

const box = solid([[0, 0], [2, 0], [2, 1], [0, 1]], 3);
assert.deepEqual([box.x0, box.x1, box.z0, box.z1, box.top, box.pts.length], [0, 2, 0, 1, 3, 8]);

// atlas: all words drawn, no phone number or address
const words = [], ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? s => ({ width: s.length * 50 }) : k === 'fillText' ? s => words.push(s) : () => {}, set: (o, k, v) => (o[k] = v, true) });
const it = drawAtlas({ getContext: () => ctx }); let q; do q = it.next(); while (!q.done); assert.equal(q.value, true);
for (const w of ['RED', 'ROAD', 'R1', 'R7', '버', '라이브']) assert.ok(words.includes(w), 'missing ' + w);
assert.equal(POSTERS.length, 8);
const code = read('public/props-ext/red-road.js');
assert.ok(!/\b0\d{1,2}-\d{3,4}-\d{4}\b|https?:\/\//.test(code)); assert.ok(!/[\u2013\u2014\u00b7]/.test(code));

// far from Hongdae nothing is built, and dispose lets go of the shared pool
globalThis.requestAnimationFrame ||= f => setTimeout(f, 0); globalThis.cancelAnimationFrame ||= clearTimeout;
const extra = [], scene = new THREE.Scene(); let asked = 0;
globalThis.__game = { st: { pos: { x: 0, y: 0, z: 0 } }, hour: 13, heightAt: () => 0, streamer: { mats: {}, roadsOfChunk: () => (asked++, []), isChunkLoaded: () => (asked++, true), collider: { extra, roadAt: () => 0 } } };
const m = createRedRoad({ THREE }, scene);
await new Promise(r => setTimeout(r, 1150));
assert.equal(asked, 0); assert.equal(m.mesh, null); assert.equal(scene.children.length, 0);
// on a flat empty test street the whole mesh is built, stays in budget, and its paving faces up
Object.assign(globalThis.__game.st.pos, { x: -4912, z: 1392 });
globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
globalThis.__game.streamer.collider.hasRoad = () => ({}); globalThis.__game.streamer.collider.byChunk = new Map();
for (let i = 0; i < 80 && !(scene.userData.redRoad?.pieces === scene.userData.redRoad?.of && scene.userData.redRoad); i++) await new Promise(r => setTimeout(r, 250));
await new Promise(r => setTimeout(r, 1100)); // the next tick puts it on show
const st = scene.userData.redRoad; assert.ok(st && st.pieces >= 25, 'pieces ' + st?.pieces); assert.ok(st.tris < 120000, 'triangles ' + st.tris);
const g = m.mesh.geometry, P = g.attributes.position.array, K = g.attributes.aG.array, I = g.index.array; let up = 0, down = 0;
for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]]; if (K[a * 4] !== 0) continue; const y = (P[b * 3 + 2] - P[a * 3 + 2]) * (P[c * 3] - P[a * 3]) - (P[b * 3] - P[a * 3]) * (P[c * 3 + 2] - P[a * 3 + 2]); y > 0 ? up++ : down++; }
assert.ok(up > 10000 && down < up * .01, `paving faces up ${up}, down ${down}`);
for (const k in g.attributes) assert.ok(g.attributes[k].array.every(Number.isFinite), k);
assert.ok(extra.length > 40 && extra.every(e => e.redRoad), "solids " + extra.length); assert.equal(scene.children.filter(o => o.name === 'red-road').length, 1);
m.dispose(); assert.equal(extra.length, 0); assert.equal(scene.userData.boxPool, undefined); assert.ok(!scene.children.some(o => o.name === 'red-road'));
console.log('PASS red-road', { length: Math.round(R.at(-1)[4]), ...st, maxMs: undefined });
process.exit(0);
