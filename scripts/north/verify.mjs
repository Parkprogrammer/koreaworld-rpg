// Offline integration check against the same fetch/decode/mesh input path as the game.
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { decodeChunk, decodeTerrainTile } from '../../src/chunk-decode.js';
const read = path => readFileSync(new URL('../../public/' + path, import.meta.url));
const requests = [];
globalThis.fetch = async path => {
  requests.push(path);
  try { return new Response(read(path)); }
  catch { return new Response(null, { status: 404 }); }
};
const manifest = JSON.parse(read('chunks/manifest.json'));
const w = createKoreaStreamer({ manifest, assetUrl: s => s, scene: null });
await w.readyP;
const o = manifest.origin, xy = (lat, lon) => [(lon-o.lon)*o.kx, (o.lat-lat)*o.kz];
const sample = async (a, b) => {
  const [x,z] = xy(a,b), tx = Math.floor(x/1000), tz = Math.floor(z/1000);
  const { heights, cover } = decodeTerrainTile(await w.buildTerrain(tx,tz));
  const q = Math.round((x-tx*1000)/10)+2 + (Math.round((z-tz*1000)/10)+2)*105;
  return [heights[q],cover[q],w.getLakeData(tx,tz)?.pos?.length || 0];
};
assert.ok(w.north);
assert.equal(w.north.regions.length,28);
assert.equal(w.regions.length,134);
assert.equal(w.places.length,97);
assert.equal(w.detectRegion(39.0197,125.7533).countryCode,'KP');
assert.notEqual(w.detectRegion(37.57,126.98)?.countryCode,'KP');
assert.equal(w.detectRegion(37.9717,126.5528).countryCode,'KP');
assert.equal(w.north.has(...xy(37.9478,127.0739)),false);
assert.equal(w.north.has(...xy(37.57,126.98)),false);
const river = await sample(39.01832,125.76023);
const island = await sample(39.049697,125.77534);
const py = await sample(39.0197,125.75336);
const peak = await sample(41.9934043,128.0783021);
console.log({ river, island, py, peak });
assert.equal(river[1],3);
assert.ok(river[2] > 0);
assert.ok(island[0] < 16 && island[1] !== 3);
assert.ok(peak[0] > 2600);
for (const p of w.north.regions) {
  assert.equal(w.detectRegion(p.lat,p.lon).countryCode,'KP',p.sigungu);
  const tx = Math.floor(p.x/500), tz = Math.floor(p.z/500);
  assert(w.hasLandChunk(tx, tz));
  const c = decodeChunk((await w.buildChunk(tx,tz)).raw);
  assert(c.buildings.length || c.roads.length, p.sigungu);
  if (p.en === 'Pyongyang') console.log(p.en,c.buildings.length,c.roads.length);
}
for (const nx of [-112,-111,-108]) for (const nz of [-161,-162]) {
  const [a,b,c] = await Promise.all([[nx,nz],[nx+1,nz],[nx,nz+1]].map(([x,z])=>w.buildTerrain(x,z).then(buf=>decodeTerrainTile(buf))));
  for (const prop of ['heights','cover']) for(let i=0;i<105;i++) for(let j=0;j<5;j++){
    assert.equal(a[prop][i*105+100+j],b[prop][i*105+j]);
    assert.equal(a[prop][(100+j)*105+i],c[prop][j*105+i]);
  }
}
assert(!requests.some(path => path.startsWith('http')));
console.log('North offline checks passed');
