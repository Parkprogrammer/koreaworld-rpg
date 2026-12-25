// The old wood of Jongmyo, the bare courts of its shrines and the level square before its gate (scripts/paint-palace-grounds.mjs)
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url)), man = JSON.parse(read('public/chunks/manifest.json')), O = man.origin, tiles = {};
const at = (x, z) => {
  const a = Math.floor(x / 1000), c = Math.floor(z / 1000), b = tiles[[a, c]] ??= read('public/' + man.terrain.template.replace('{tx}', a).replace('{tz}', c));
  const step = b.readUInt16LE(10), n = b.readUInt16LE(12), halo = b.readUInt16LE(14), q = Math.round((z - 1000 * c) / step + halo) * n + Math.round((x - 1000 * a) / step + halo);
  return [b.readInt16LE(16 + q * 2) / 10, b[16 + n * n * 2 + q]];
};
const wall = JSON.parse(read('data/palaces/regions.json')).jongmyo.map(([lat, lon]) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz]);
const inside = (x, z) => { let r = false; for (let i = 0, j = wall.length - 1; i < wall.length; j = i++) { const [a, b] = wall[i], [c, d] = wall[j]; if (b > z !== d > z && x < (c - a) * (z - b) / (d - b) + a) r = !r; } return r; };
let all = 0, wood = 0;
for (let x = 1190; x < 1680; x += 10) for (let z = -1190; z < -600; z += 10) if (inside(x, z)) { all++; wood += at(x, z)[1] === 1; }
assert.ok(wood / all > .6, `only ${(wood / all * 100).toFixed(0)} % of Jongmyo is wood`);
for (const [x, z] of [[1290, -1040], [1300, -1010], [1420, -900], [1380, -920]]) assert.notEqual(at(x, z)[1], 1, `trees in a court at ${x}, ${z}`);
for (let z = -610; z <= -470; z += 10) for (let x = 1450; x <= 1500; x += 10) {
  const [y] = at(x, z);
  assert.ok(y > 26.9 && y < 29.5, `the square lies at ${y} m at ${x}, ${z}`);
  assert.ok(Math.abs(y - at(x, z - 10)[0]) < 1.5, `a step in the square at ${x}, ${z}`);
}
console.log(`[PASS] Jongmyo: ${(wood / all * 100).toFixed(0)} % wood, level square before the gate`);
