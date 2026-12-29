// Mobile render indices must cover the same ground, including detailed patch seams.
import assert from 'node:assert/strict';
import { refineMeter } from '../src/meter-mesh.js';
import { meterView } from '../src/meter-view.js';

const base = {
  pos: new Float32Array(36*3), col: new Float32Array(36*3), idx: new Uint32Array(5*5*6),
};
const tile = h => refineMeter(base, new Map([[0,h]]), 0, 0, 5, true);
const h = new Int16Array(2601+326);
for (let i = 0; i < 2601; i++) h[i] = i%51 + Math.floor(i/51)*2;
assert.equal(tile(h).idx.length / 3, 25*25*2 + 4*25, 'flat slope plus the metre perimeter');
h[21*51+11] += 3; // 3 cm ridge
const paint = 29*51+29;
h[2601+(paint>>3)] = 2 << ((paint&7)*2);
const before = h.slice();
const compact = tile(h);
const full = refineMeter(base, new Map([[0,h]]), 0, 0, 5);
assert.equal(full.idx.length, 15000);
assert.deepEqual(h,before);
for (const part of ['pos','norm','col']) assert.deepEqual(compact[part],full[part]);
assert.ok(compact.idx.length < full.idx.length * .3);
assert.equal(compact.idx.byteLength,compact.idx.buffer.byteLength);
function surface(indices, local) {
  const edges = new Set(), used = new Set();
  let area = 0;
  function edge(a,b) {
    if (edges.delete(b*2601+a)) return;
    assert.ok(!edges.has(a*2601+b));
    edges.add(a*2601+b);
  }
  for (let i=0; i<indices.length; i+=3) {
    const a = local(indices[i]), b = local(indices[i+1]), c = local(indices[i+2]);
    for (const n of [a,b,c]) { assert.ok(n>=0 && n<2601); used.add(n); }
    const twice = (b-a - (b%51-a%51))/51 * (c%51-a%51) - (c-a - (c%51-a%51))/51 * (b%51-a%51);
    assert.ok(twice>0,'upward winding');
    area += twice;
    edge(a,b); edge(b,c); edge(c,a);
  }
  assert.equal(area,5000);
  for (let i=0; i<50; i++) {
    edge(i,i+1); edge(2551+i,2550+i);
    edge((i+1)*51,i*51); edge(i*51+50,(i+1)*51+50);
  }
  assert.equal(edges.size,0,'no holes or T junctions');
  return used;
}
const used = surface(compact.idx, n => n-36);
for (const n of [21*51+11,paint]) assert.ok(used.has(n),'preserve ridges and surface marks');

// A split outer leg also creates a sloping edge. Check halfway between
// metre samples, where the new edge crosses the metre grid.
function drawnCm(heights, x, z) {
  const { pos, idx } = tile(heights);
  for (let j = 0; j < idx.length; j += 3) {
    const a = 3*idx[j], b = 3*idx[j+1], c = 3*idx[j+2];
    const dx = x-pos[a], dz = z-pos[a+2];
    const u = pos[b]-pos[a], v = pos[b+2]-pos[a+2], p = pos[c]-pos[a], q = pos[c+2]-pos[a+2];
    const area = v*p-u*q, s = (dz*p-dx*q)/area, t = (dx*v-dz*u)/area;
    if (s >= 0 && t >= 0 && s+t <= 1)
      return 100*((1-s-t)*pos[a+1]+s*pos[b+1]+t*pos[c+1]);
  }
  assert.fail('missing edge');
}
// Each omitted sample is within 2 cm of the original plane, but
// connecting +2 to zero can pass 3 cm above two samples at -2.
for (const corner of [0, 2600]) for (const edge of [1,51]) {
  const slope = new Int16Array(2601);
  const step = corner ? -1 : 1;
  slope[corner+step*edge] = 2;
  slope[corner+step*(52-edge)] = slope[corner+step*52] = -2;
  const x = corner%51 + step*(edge === 1 ? .5 : 1);
  const z = Math.floor(corner/51) + step*(edge === 1 ? 1 : .5);
  assert.ok(Math.abs(drawnCm(slope,x,z)+2) <= 2.0001,'2 cm between adjacent samples');
}
// The pool stores two index ranges and only one set of vertices. Check
// the data actually seen by both ranges, including adjacent rough ground.
{
  const survey = new Int16Array(2601 + 326), rough = new Int16Array(2601);
  for (let i = 0; i < 2601; i++) {
    const x = i % 51, z = Math.floor(i / 51);
    survey[i] = x + 2*z;
    if (x >= 9 && x < 23) survey[2601 + (i >> 3)] |= 1 << ((i & 7) * 2);
    rough[i] = i % 2 ? 100 : 0;
  }
  const step = 11*51 + 11, ridge = 37*51 + 29;
  survey[step] += 6; survey[ridge] += 70;
  const patch = survey.slice(), ground = {
    pos: new Float32Array(101*101*3), col: new Float32Array(101*101*3), idx: new Uint16Array(60000),
  };
  const map = new Map([[0, survey], [2048, rough]]);
  const old = refineMeter(ground, map, 0, 0, 100, true);
  const pack = refineMeter(ground, map, 0, 0, 100, 'packed');
  const close = pack.meter.map(({first, end}) => old.idx.slice(first, end));
  const bytes = old.idx.byteLength + old.pos.length / 3 * 32;
  const beforeUpload = pack.idx.byteLength + pack.pos.length / 3 * 32;
  const arrays = [pack.pos, pack.norm, pack.col];
  const gen = meterView(pack, true, true);
  let result, pauses = 0;
  while (!(result = gen.next()).done) pauses++;
  const { src, cut, bands } = result.value;
  assert.ok(pauses >= 2 && !pack.meter);
  assert.ok(src.byteLength + pack.pos.length / 3 * 32 <= bytes);
  assert.equal(pack.idx.length, bands.near);
  assert.equal(pack.idx.length, old.idx.length);
  assert.ok(beforeUpload < bytes);
  assert.ok(src.byteLength + pack.pos.length / 3 * 23 <= beforeUpload);
  for (const [i, f] of ['pos','norm','col'].entries()) assert.equal(pack[f], arrays[i]);
  assert.deepEqual(survey, patch);
  for (let j = 0; j < close.length; j++) {
    const o = cut.length - (close.length - j)*8;
    assert.equal(cut[o+7], close[j].length);
    for (let i = 0; i < close[j].length; i++) {
      const a = close[j][i]*3, b = src[cut[o+3] + i]*3;
      for (const key of ['pos','col','norm'])
        for (let k = 0; k < 3; k++) assert.equal(old[key][a+k], pack[key][b+k]);
    }
  }
  const [start, count, , skipped] = bands.far.slice(-4);
  assert.equal(start, bands.near);
  assert.equal(start + count, src.length);
  assert.ok(count && count < close[0].length);
  assert.equal(skipped, 0, 'a rough patch needs no second copy');
  const far = surface(src.subarray(start), i => pack.pos[i*3] + 51*pack.pos[i*3+2]);
  assert.ok(far.has(step) && far.has(ridge));
  for (let z = 0; z <= 50; z++) for (const x of [8,9,22,23]) assert.ok(far.has(z*51+x), 'keep the paint boundary');
  // A 10 cm corrugation needs every near vertex. Even if a distant
  // version would be much cheaper to draw, it cannot grow this tile.
  const ripple = Int16Array.from(rough, cm => cm / 10);
  const tight = refineMeter(ground, new Map([[0, ripple]]), 0, 0, 100, 'packed');
  const beforeBytes = tight.idx.byteLength + tight.pos.length / 3 * 32;
  const only = meterView(tight, false, true).next().value;
  assert.equal(only.bands.near, 60000 - 150 + 15000);
  assert.ok(!only.bands.far.some(Boolean));
  assert.equal(only.src.byteLength + tight.pos.length / 3 * 32, beforeBytes);
}
// The end points can all be within 2 cm while the middle of a new
// diagonal is 3 cm high. Exercise both turns at each end of the patch.
for (const [i,high,low] of [[0,51,1], [2,1,51], [48*51+48,53,103], [48*51+2,103,53]]) {
  const bend = new Int16Array(2601);
  bend[i+high] = 2;
  bend[i+low] = bend[i+52] = -2;
  assert.ok(tile(bend).idx.includes(36+i+52), 'keep the centre near a split edge');
}

// The renderer may drop unused samples. Compare the attributes of every
// indexed corner in order, including partial tiles and large index offsets.
const size = 40, coarse = (size+1)**2;
const land = {
  pos: new Float32Array(3*coarse), norm: new Float32Array(3*coarse),
  col: new Float32Array(3*coarse), idx: new Uint16Array(size*size*6),
};
for (let i=0; i<land.col.length; i++) land.col[i]=(i%37)/36;
for (let i=0; i<land.idx.length; i++) land.idx[i]=i%coarse;
const patches=new Map();
for (let z=0; z<8; z++) for (let x=0; x<8; x++) {
  if ((x+z)%7===0) continue;
  const patch=h.slice();
  if (x%2) for (let k=0; k<2601; k++) patch[k]+=k%3*7;
  patches.set((x-20)*2048+z+20,patch);
}
const build=mode=>refineMeter(land,patches,-1000,1000,size,mode);
const reference=build(true), packed=build('packed');
assert.ok(packed.pos.length<reference.pos.length*.8,'omit unused survey vertices on mobile');
assert.equal(packed.idx.length,reference.idx.length);
const seen = new Set();
for (const part of ['pos','col','norm','idx'])
  assert.equal(packed[part].byteLength,packed[part].buffer.byteLength,'no unused allocation');
for (let i=0; i<packed.idx.length; i++) {
  const a=packed.idx[i], b=reference.idx[i];
  assert.ok(a>=0 && a<packed.pos.length/3);
  if (a>=coarse) seen.add(a);
  for (const part of ['pos','norm','col']) for (let k=0; k<3; k++)
    assert.equal(packed[part][a*3+k],reference[part][b*3+k]);
}
assert.ok(seen.size>65535);
assert.equal(seen.size,packed.pos.length/3-coarse);
assert.equal(refineMeter(land,null,0,0,size,'packed'),land);
console.log('[PASS] Mobile survey mesh, unchanged samples, paving, winding and all metre seams');
