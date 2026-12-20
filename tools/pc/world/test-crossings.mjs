// Compare the near road input to the same published regional macro. Avoid
// introducing a second copy of the map coordinates in PC fixtures.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { decodeCrossingSlot } from '../../../scripts/lib/korea-crossings.mjs';
import { openMap } from './terrain.mjs';

const map=await openMap();
try {
  let count=0;
  for (const [x,z] of [[367,535],[385,533]]) {
    const key=(x>>5)+'_'+(z>>5);
    const raw=inflateRawSync(readFileSync(new URL('../../../public/korea/xw_'+key+'.bin',import.meta.url)));
    const expected=Float32Array.from(decodeCrossingSlot(raw,x,z));
    assert.ok(expected.length>0);
    const near=await map.cell(x,z,'near');
    assert.deepEqual(near.xw,expected);
    count+=expected.length/6;
    const mid=await map.cell(x,z,'mid');
    assert.equal(mid.xw,undefined);
  }
  console.log('[PASS] Busan mid-block crossings',count,'in two close cells, absent at middle distance');
} finally {map.restore();}
