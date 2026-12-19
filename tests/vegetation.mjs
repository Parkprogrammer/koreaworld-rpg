import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import '../scripts/patches/vegetation.mjs';
import { packTreeShadows } from '../src/tree-shadows.js';

const bytes = readFileSync(new URL('../public/textures/turf.webp', import.meta.url));
assert.ok(bytes.length <= 96 * 1024);
const { data, info } = await sharp(bytes).raw().toBuffer({ resolveWithObject: true });
assert.deepEqual([info.width, info.height, info.channels], [512, 512, 3]);
for (let k = 0; k < 3; k++) {
  let sum = 0, edges = 0, inner = 0;
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const i = (y * 512 + x) * 3 + k, v = data[i];
    sum += v;
    if (x) inner += Math.abs(v - data[i - 3]);
    else edges += Math.abs(v - data[i + 511 * 3]);
    if (y) inner += Math.abs(v - data[i - 512 * 3]);
    else edges += Math.abs(v - data[i + 511 * 512 * 3]);
  }
  assert.ok(Math.abs(sum / (512 * 512) - 128) < 4, 'mip averages stay neutral');
  assert.ok(inner > 0 && edges * 511 < 1.3 * inner, 'no artificial line between tiles');
}

// Preserve complete transforms and unused capacity when the camera moves.
const ids = [200, -96, 97, 0, 14, 600];
const transforms = ids.map((x, i) => Float32Array.from({length: 16},
  (_, j) => j === 12 ? x : j === 14 ? 0 : 16 * i + j));
const buffer = Float32Array.from(transforms.flatMap(m => [...m]));
const order = () => ids.map((_, i) => buffer.slice(i * 16, i * 16 + 16));
assert.equal(packTreeShadows(buffer, 80, 0, 0), 3);
assert.deepEqual(order().slice(0, 3), [transforms[1], transforms[3], transforms[4]]);
assert.equal(packTreeShadows(buffer, 80, 200, 0), 1);
assert.deepEqual(order()[0], transforms[0]);
assert.deepEqual(order()[5], transforms[5]);
assert.deepEqual(order().sort((a, b) => a[0] - b[0]), transforms);
console.log('[PASS] Turf tile, shader consistency and tree shadow packing');
