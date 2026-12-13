import assert from 'node:assert/strict';
import { SkyProbe } from '../src/sky-probe.js';

// Exercise Three's actual cube allocation, including changes in quality.
const probe = new SkyProbe({});
for (const size of [128, 256, 128]) {
  probe._setSize(size);
  const target = probe._allocateTarget(), source = probe._getSourceTarget(true);
  assert.equal(target.width, size);
  assert.equal(source.width, size);
  assert.equal(source.height, size);
  const mips = target.texture.mipmaps;
  assert.deepEqual(mips.map(m => m.width), size === 128 ? [128, 64, 32, 16, 8] : [256, 128, 64, 32, 16, 8]);
  const last = mips.length - 1;
  for (let i = 0; i <= last; i++) {
    const roughness = SkyProbe.lodToRoughness(i, last);
    assert.ok(Math.abs(last * roughness * (2 - roughness) - i) < 1e-6);
  }
  target.dispose();
}
probe.dispose();
console.log('[PASS] Sky reflection mip chain, roughness coverage, quality changes');
