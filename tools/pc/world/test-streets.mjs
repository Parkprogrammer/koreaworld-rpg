// Verify PC worker inputs against a second instance of the shipped loader
// with direct file reads. Also exercise the real regional DEM/road provider.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { openMap,manifest,locate } from './terrain.mjs';
import { roadAsset,roadInputs } from './streets.mjs';
import { decodeChunk } from '../../../src/chunk-format.js';
import { mkdtempSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { cutPaint,streetChannels } from './road-surface.mjs';
import { buildRegion } from './region.mjs';

const root=new URL('../../../public/',import.meta.url);
const read=name=>readFileSync(new URL(name,root));
const nodeul=JSON.parse(read('data/world-static.json')).heroLandmarks.find(x=>x.id==='nodeul-island');
const cells=[[-1,-1],[2,-2],[25,15],[11,-16],[367,535],[385,533],[36,1],
  locate(nodeul.lat,nodeul.lon).chunk,[96,-522]];
const outside=['https://example.org/data/hd/index.json','file:///etc/passwd','data/paint/anything.bin',
  'data/hd/index.json/../other.bin','data/hd/../../app-ext/north-world.js','data/hd/%2e%2e/extra/index.json'];
for (const path of outside) assert.equal(roadAsset(new URL(path,root)).status,404,path);
assert.equal(roadAsset('data/hd/index.json').status,404);
const source=await import('../../../public/traffic-ext/hd-roads.js?reference');
const original=globalThis.fetch,expected=[];
try {
  globalThis.fetch=async path=>{
    assert.ok(path.href.startsWith(new URL('data/',root).href));
    return new Response(readFileSync(path));
  };
  for (const [tx,tz] of cells) {
    const meta={tx,tz};
    expected.push({near:await source.hdChunk(meta),mid:await source.paintChunk(meta)});
  }
} finally { globalThis.fetch=original; }
assert.ok(expected[0].near?.lanes?.length>0 && expected[0].near?.survey);
assert.ok(expected[4].mid?.size>0);
const map=await openMap();
const total={stops:0,crossings:0,lanes:0,city:0,neighbours:0,links:0};
try {
  for (const [i,[x,z]] of cells.entries()) {
    const key=x+','+z;
    const {near,mid}=expected[i];
    const cell=await map.cell(x,z);
    assert.deepEqual(cell.hd,near,key);
    for (const item of ['stops','crossings','lanes','city']) total[item]+=near?.[item]?.length??0;
    const adjacent=cell.nbBufs;
    assert.equal(adjacent.length,8,key);
    total.neighbours+=adjacent.length;
    let index=0;
    for (let a=x-1;a<=x+1;a++) for (let b=z-1;b<=z+1;b++) {
      if (a===x && b===z) continue;
      const raw=adjacent[index++],source=manifest.chunks[a+','+b];
      const decoded=decodeChunk(raw,true);
      assert.deepEqual([decoded.tx,decoded.tz],[a,b]);
      if (source) assert.equal(Buffer.compare(Buffer.from(raw),read('chunks/'+source.file)),0);
    }
    const distant=await map.cell(x,z,'mid');
    assert.equal(distant.nbBufs,undefined);
    assert.deepEqual(distant.hd,manifest.chunks[key] || !mid?undefined:{paint:mid});
    if (distant.hd?.paint) total.links+=distant.hd.paint.size;
  }
  const empty=await roadInputs(1000,-1000,'near',true,()=>undefined);
  assert.equal(empty.nbBufs.length,0);
} finally { map.restore(); }
assert.equal(globalThis.fetch,original);
console.log('[PASS] Shipped road decisions and unmodified neighbours in',cells.length,'cells',total);

const quad=(d,x0,x1,y0,y1,b=0)=>({
  pos:Float32Array.from([0,0,y0,1,0,y0,1,0,y1,0,0,y1]),
  norm:Float32Array.from(Array(4).fill([0,1,0]).flat()),
  col:Float32Array.from([.3,y0,b,.3,y0,b,.3,y1,b,.3,y1,b]),
  detail:Float32Array.from([d,d,d,d]),idx:Uint32Array.from([0,1,2,0,2,3]),
  uv:Float32Array.from([x0,y0,x1,y0,x1,y1,x0,y1])
});
function area(part) {
  const {pos,idx}=part;
  let sum=0;
  for (let k=0;k<idx.length;k+=3) {
    const [a,b,c]=Array.from(idx.slice(k,k+3),i=>i*3);
    const cross=(pos[b]-pos[a])*(pos[c+2]-pos[a+2])-(pos[c]-pos[a])*(pos[b+2]-pos[a+2]);
    assert.ok(cross>0);
    sum+=cross*.5;
  }
  return sum;
}
for (const [x0,x1,duty] of [[-.1,.1,3],[1.1,1.3,4],[0,2,3.5]]) {
  const full=quad(4,x0,x1,-10,22);
  assert.equal(area(full),32);
  assert.ok(Math.abs(area(cutPaint(full))-duty*4)<1e-5);
}
assert.ok(Math.abs(area(cutPaint(quad(2,0,1,-2,5,-1)))-2)<1e-5);
assert.ok(Math.abs(area(cutPaint(quad(3,0,1,-1,4,-1)))-3.6)<1e-5);
const road=quad(64,-.8,.8,2,3);
const sample=[[0,0],[64,4227072],[248320,7897346],[262143,16777215]];
sample.forEach(([code,bits],i)=>road.col.set([code?-code*.25-.125:.125,.9,bits],i*3));
const {color,tags}=streetChannels(road);
for (const [i,[code,bits]] of sample.entries()) {
  assert.equal((color[4*i+1]-.125)*2**22,code);
  assert.equal(color[4*i+3]*2**24,bits);
  assert.equal(tags[i*2+1],road.col[i*3+1]);
  assert.equal(color[4*i],.125);
}
road.col[0]=-65536;
assert.throws(()=>streetChannels(road));
console.log('[PASS] Continuous phases over negative coordinates, both stripe duties, raised pads, web lane codes');
if (process.argv.includes('--region')) {
  const folder=mkdtempSync(join(tmpdir(),'koop-lanes-'));
  try {
    const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/streets.cpp',import.meta.url));
    const bin=join(folder,'streets');
    const flags=process.argv.includes('--sanitize')
      ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:['-O3'];
    execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
    const tiles=process.argv.includes('--all')?[[-1,-1],[12,7],[183,267],[-2,4],[4,7]]:[[-1,-1]];
    for(const [x,z] of tiles) {
      const inspect=process.argv.includes('--visit');
      const packet=await buildRegion(x,z,folder,inspect);
      if (inspect) for(const path of ['public/traffic-ext/hd-roads.js','public/data/hd/index.json',
        'public/data/hd-guides/index.json','public/data/paint/index.json','tools/pc/world/road-surface.mjs',
        'src/region-roofs.js','src/streamer.js','src/chunk-worker.js'])
        assert.ok(packet.inputs.includes(path),path);
      if (inspect && x===-1 && z===-1)
        assert.ok(packet.inputs.includes('public/data/seoul-district-boundaries.json'));
      execFileSync(bin,[join(folder,x+'_'+z+'.kwr'),String(x),String(z)],{stdio:'inherit'});
    }
  } finally { rmSync(folder,{recursive:true,force:true}); }
}
