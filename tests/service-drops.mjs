// Service drops of the alley poles (src/street-poles.js): wires from a pole to the walls near it, in the mesh of the street wires.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const src = readFileSync('src/street-poles.js', 'utf8');
const body = src.slice(src.indexOf('function* addWires'), src.indexOf('\nexport function createStreetPoles'));
const { pip, hash, Mmax, Mmin, Mhypot } = await import('../src/street-props.js');
const addWires = new Function('pip', 'hash', 'Mmax', 'Mmin', 'Mhypot', 'STRANDS', `${body}; return addWires;`)(pip, hash, Mmax, Mmin, Mhypot, []);
const box = (x0, z0, x1, z1, top) => ({ x0, z0, x1, z1, top, pts: [x0, z0, x1, z0, x1, z1, x0, z1] });
const run = (blds, p = { x: 0, y: 20, z: 0, yaw: 0 }) => {
  const g = addWires([p], (x, z) => blds.filter(b => x > b.x0 - 20 && x < b.x1 + 20 && z > b.z0 - 20 && z < b.z1 + 20));
  while (!g.next().done); 
  const drops = [];
  for (let i = 0; i < 72; i += 24) if (p.drop[i + 1]) drops.push([...p.drop.slice(i, i + 24)]);
  return drops;
};
const house = box(3, -5, 12, 5, 30), across = box(-20, -5, -9, 5, 29);
const two = run([house, across]);
assert.equal(two.length, 2);
assert.ok(Math.abs(two[0][21] - 3) < 1e-4 && Math.abs(two[1][21] + 9) < 1e-4, 'they end on the wall, the nearest first');
for (const d of two) { assert.ok(Math.abs(d[1] - 27.6) < 1e-4, 'from the low voltage rack'); assert.ok(d[22] > 24 && d[22] < 27, 'at the second or third floor'); }
assert.equal(run([box(3, -5, 12, 5, 60)]).length, 0, 'a tall building takes its power underground');
assert.equal(run([box(3, -5, 12, 5, 22)]).length, 0, 'nor to a low shed');
assert.equal(run([box(3, -5, 4, 5, 29), box(6, -5, 12, 5, 29)]).length, 1, 'no wire through one house to the next');
assert.equal(run([house, across, box(-5, 6, 5, 12, 30), box(-5, -12, 5, -6, 30)]).length, 3, 'three at most');
assert.match(src, /coverAt\(x, z\) === 3\) return true/, 'no pole in the water');
console.log('[PASS] service drops: up to three a pole, on the walls, none through a house');
