// Loose shop things keep off subway stairs and guide strips (public/app-ext/keep-clear.js, used by the A-boards of
// public/props/shop-alley-dress.js and by public/props-ext/street-clutter.js). Run: node tests/keep-clear.mjs
import assert from 'node:assert/strict';
import { inStairs, onStrip, onTiles, keepClear, STRIP } from '../public/app-ext/keep-clear.js';

const exit = { x: 100, z: 50, yaw: 1.633 }, at = (across, along) => [exit.x + Math.cos(exit.yaw) * across + Math.sin(exit.yaw) * along, exit.z - Math.sin(exit.yaw) * across + Math.cos(exit.yaw) * along];
assert.ok(inStairs([exit], ...at(0, 0)) && inStairs([exit], ...at(1.2, -2.6)) && inStairs([exit], ...at(0, -4)), 'on the stairs and before the mouth');
assert.ok(!inStairs([exit], ...at(3, 0)) && !inStairs([exit], ...at(0, 5)) && !inStairs([exit], ...at(0, -6)), 'beside the canopy');

// a carriageway at z < 0 whichever way it turns, the pavement behind it
for (const turn of [0, .1, .4, 1, 2.5]) {
  const n = [Math.sin(turn), Math.cos(turn)], road = (x, z) => x * n[0] + z * n[1] < 0, on = d => onStrip(road, n[0] * d, n[1] * d, .3);
  assert.ok(on(2.35) && on(2.1) && on(2.6), 'on the strip ' + turn);
  assert.ok(!on(1.2) && !on(3.2) && !on(8), 'off the strip ' + turn);
}
const pad = [10, 0, 10, 0, 4, 2, .3];
assert.ok(onTiles([pad], 10.5, 10.1) && !onTiles([pad], 10.5, 11) && !onTiles([[...pad.slice(0, 4), 1, 2, .3]], 10, 10));

// a board on the strip steps back toward its shop, one with no room is left out, one on the stairs too; the answer follows late data
const scene = { userData: {} }, road = { kindAt: (x, z) => z < 0 ? 1 : 2 }, clear = keepClear(scene, road);
assert.equal(clear.back(0, 5, 0, -1), 0);
const d = clear.back(0, STRIP[1], 0, -1);
assert.ok(d > 0 && d <= .5 && !clear.tactile(0, STRIP[1] + d), 'steps back ' + d);
assert.equal(clear.back(0, 2.1, 0, -1, .3, .25), null, 'no room');
const v = clear.version;
assert.equal(clear.back(100, 50, 0, -1), 0);
scene.userData.mxSeoul = (() => { const all = [exit]; return () => all; })();
assert.notEqual(clear.version, v);
assert.equal(clear.back(100, 50, 0, -1), null, 'on the stairs');
let asked = 0;
const cold = keepClear({ userData: {} }, { kindAt: () => { asked++; return 1; }, warmAt: () => false });
assert.equal(cold.back(0, 2.3, 0, -1), 0); assert.equal(asked, 0, 'never builds a cold road grid');
console.log('PASS keep-clear');
