// What the markets build with (public/markets/kit): the sheets of goods, the heaps and boxes made from them, the row of shops and the strips where the made up fronts of the game stay away.
import assert from 'node:assert/strict';
import { readdirSync, existsSync, statSync } from 'node:fs';
import * as THREE from 'three';
globalThis.__game = { heightAt: () => 3, st: { pos: { x: 0, y: 3, z: 0 } } };
const { GRID, joinSheets, loadTable, spot } = await import('../public/markets/kit/sheets.js');
const { geometryOf, maker } = await import('../public/markets/kit/build.js');
const { cut, TRADES } = await import('../public/markets/kit/row.js');
const { holdFloor, strip } = await import('../public/markets/floor.js');
const dir = new URL('../public/markets/sheets/', import.meta.url), sheets = readdirSync(dir).filter(f => f.endsWith('.js')).map(f => f.slice(0, -3)), all = {};
for (const s of sheets) {
  const t = await loadTable(s), used = new Set(); assert.ok(existsSync(new URL(s + '.webp', dir)), s); assert.ok(statSync(new URL(s + '.webp', dir)).size < 400e3, s + ' is small');
  for (const [k, c] of Object.entries(t)) {
    for (let a = 0; a < (c.across || 1); a++) for (let b = 0; b < (c.down || 1); b++) { const at = c.at + a + b * 4; assert.ok(at >= 0 && at < 20 && !used.has(at), `${s} ${k}: a cell of its own`); used.add(at); }
    assert.ok(c.w > 0 && c.d > 0 && ['top', 'front'].includes(c.view), k); if (c.h) assert.equal(c.h.length, GRID[0] * GRID[1], k);
    all[k] = c;
  }
}
assert.deepEqual(spot(3, 4), [.5, .5, .5, .5]);
{ const px = v => ({ data: new Uint8Array(16).fill(v), width: 2, height: 2 }), [j] = joinSheets([[px(1)], [px(2)], [px(3)]], false); assert.equal(j.width, 4); assert.equal(j.height, 4); assert.deepEqual([j.data[0], j.data[8], j.data[32], j.data[40]], [1, 2, 3, 0]); }
// heaps and boxes
const M = maker({ x: 100, y: 3, z: -50 }, ['raw', 'shop']); M.tray('apple', 100, 3.5, -50, 0, { fine: true }); M.box(101, 3, -50, 1, .5, .3, .4, [.5, .5, .5], { cell: 'crate' }); M.card('scale', 102, 3, -50, 0);
const g = M.geometry(THREE), P = g.attributes.position; assert.ok(P.count > 200); g.computeBoundingBox(); assert.ok(g.boundingBox.min.y > -.01 && g.boundingBox.max.y < 1 && g.boundingBox.max.x < 3, 'near its origin');
{ const n = g.attributes.normal; let up = 0; for (let i = 0; i < 221; i++) up += n.getY(i) > 0; assert.equal(up, 221, 'a heap looks up'); }
{ // seen from outside every face runs against the clock
  const I = g.index, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(); for (let i = 0; i < I.count; i += 3) { a.fromBufferAttribute(P, I.getX(i)); b.fromBufferAttribute(P, I.getX(i + 1)); c.fromBufferAttribute(P, I.getX(i + 2)); n.fromBufferAttribute(g.attributes.normal, I.getX(i)); assert.ok(b.sub(a).cross(c.sub(a)).dot(n) >= -1e-9); } }
const two = geometryOf(THREE, [M.packed(), M.packed()]); assert.equal(two.attributes.position.count, P.count * 2); assert.equal(two.index.getX(two.index.count - 1), g.index.getX(g.index.count - 1) + P.count);
assert.throws(() => M.tray('gold', 0, 0, 0, 0), /gold/);
for (const t in TRADES) { assert.ok(TRADES[t].goods.some(k => all[k]), t + ' has goods'); assert.ok(TRADES[t].boards.length > 3); }
// the row: shops on both sides of the lane that look into it, side by side, with room for the gaps, and none in another on a bend
const line = [[0, 0], [30, 0], [50, 14]], row = { id: 't', line, half: 3, gaps: { 1: [[10, 14]] } }, S = cut(row); assert.deepEqual(cut(row), S, 'the same on every device'); assert.ok(S.length > 20);
const dist = (x, z) => Math.min(...line.slice(1).map((b, k) => { const a = line[k], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); }));
for (const s of S) { assert.ok(Math.abs(dist(s.x, s.z) - 3) < .01, 'on its side'); assert.ok(dist(s.x + s.fx, s.z + s.fz) < 2.1, 'it looks into the lane'); assert.ok(s.w > 1.7 && s.w < 6); assert.ok(Math.abs(Math.sin(s.yaw) - s.fx) < 1e-9 && Math.abs(Math.cos(s.yaw) - s.fz) < 1e-9); assert.ok(!(s.side === 1 && s.at + s.w / 2 > 10.01 && s.at - s.w / 2 < 13.99), 'the gap stays free'); }
for (const a of S) for (const b of S) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.z - b.z) > (a.w + b.w) / 2 - .8, 'no shop in another');
// the made up fronts of the game keep off the strip while the market stands, and come back
const scene = { userData: {} }, one = holdFloor(scene, strip(line, 5)), two2 = holdFloor(scene, strip([[100, 0], [120, 0]], 5, 3));
assert.ok(__marketFloor(10, 4) && __marketFloor(10, 4, 4.5) && !__marketFloor(10, 4, 5.5) && !__marketFloor(10, 6) && __marketFloor(110, 1, 2) && !__marketFloor(110, 1, 3.5));
one(); assert.ok(!__marketFloor(10, 4) && __marketFloor(110, 1)); const turn = scene.userData.marketFloorTurn; two2(); assert.equal(globalThis.__marketFloor, undefined); assert.equal(scene.userData.marketFloorTurn, turn + 1);
console.log('ok market kit', sheets.join(' '));
