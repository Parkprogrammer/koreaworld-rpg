// Exercise the asset compiler and the near mesh together. The shader's
// longitudinal distance is 5 * uv.y, including any asphalt end overhang.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BufferAttribute, BufferGeometry, Mesh, Raycaster, Vector3 } from 'three';
import { paintGraph } from '../scripts/lib/paint-paths.mjs';
import { createLaneMatcher } from '../scripts/lib/paint-count.mjs';
import { regionalChunk } from '../scripts/lib/paint-regions.mjs';
import { hdChunk } from '../public/traffic-ext/hd-roads.js';
import { paintKey } from '../public/traffic-ext/paint-key.js';
import { decodeTerrainOverview, encodeChunk, ROOF_PALETTE } from '../src/chunk-format.js';
import { getWorkerBridges, setHanBridgePacked } from '../src/han-geo.js';
import { WORKER_TABLES } from '../src/worker-tables.js';

const path=name=>new URL('../public/'+name,import.meta.url);
const ab=name=>new Uint8Array(fs.readFileSync(path(name))).buffer;
const json=name=>JSON.parse(fs.readFileSync(path(name)));
const manifest=json('chunks/manifest.json');
const r=(pts,flags=0,w=14)=>({c:2,w,flags,pts});
const compile=roads=>{
  const graph=paintGraph();
  graph.add({tx:0,tz:0,roads});
  return graph.bake();
};
const first=r([10,80,28,80]), reverse=r([51,80,28,80]);
const straight=compile([first,reverse]);
assert.equal(straight.stats.joins,1);
assert.equal(straight.out.get('0,0').get(paintKey(2,14,0,reverse.pts))[0],2*512);
for(const pair of [
  [first,reverse,r([28,80,28,130])], [first,r([28,80,28,130])],
  [first,r([28,80,60,80],1)], [first,r([28,80,60,80],0,15)],
  [r(first.pts,2),r(reverse.pts,2)], [first,r([28.1,80,60,80])],
  [first,reverse,r([28,20,28,80,28,100])]
])assert.equal(compile(pair).stats.joins,0);
assert.throws(()=>createLaneMatcher(manifest,{sig:'other'}));
const shader=json('data/streamer-shaders.json').road.flat().join('\n');
assert.ok(shader.includes('rdCount(rdDet,') && !shader.includes('texture2D(uLn'));
assert.ok(shader.includes('nr-1.:-nr,3.') && shader.includes('dCStud=abs(absA-.145)') && shader.includes('dCStud=absA;') && !shader.includes('vRdGuide'));

let msg;
globalThis.self={postMessage:m=>msg=m};
globalThis.fetch=async url=>new Response(fs.readFileSync(new URL(url)));
await import('../src/chunk-worker.js');
const river=json('data/han-river.json');
setHanBridgePacked(river.packed,river.rail);
await self.onmessage({data:{type:'init',grid:manifest.grid,tables:WORKER_TABLES,
  overview:decodeTerrainOverview(ab(manifest.terrain.overview)),hanBridges:getWorkerBridges(),
  roofPalette:ROOF_PALETTE,structs:ab('data/road-structures.bin'),sm:path('structs/road-structs.js').href}});
assert.equal(msg.type,'ready');
const raw=new Map();
async function read(tx,tz) {
  const k=tx+','+tz;
  if(!raw.has(k)) {
    const c=manifest.chunks[k], regional=c?null:await regionalChunk(tx,tz);
    raw.set(k,c?ab('chunks/'+c.file):regional?encodeChunk(tx,tz,[],regional.roads):null);
  }
  return raw.get(k);
}
async function build(tx,tz,{neighbours=true,paint=true,selectLanes}={}) {
  const hd=await hdChunk({tx,tz}),nbBufs=[];
  if(!paint && hd)delete hd.paint;
  if(selectLanes)hd.lanes=hd.lanes.filter(selectLanes);
  if(neighbours) for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++) if(i||j) {
    const b=await read(tx+i,tz+j);
    if(b)nbBufs.push(b);
  }
  const dem='chunks/height_'+(tx>>1)+'_'+(tz>>1)+'.bin';
  self.onmessage({data:{type:'build',lod:'near',buffer:await read(tx,tz),nbBufs,hd,
    demBuf:fs.existsSync(path(dem))?ab(dem):null}});
  assert.equal(msg.type,'built',msg.message);
  return msg.road;
}
function row(road,x,z,code,ac=0) {
  const {pos:p,col:c,uv,detail:d}=road;
  let best;
  for(let i=0;i<d.length;i++) {
    if(Math.floor(d[i])!==code || Math.abs(uv[i*2]*5-ac)>.055)continue;
    const dist=Math.hypot(p[3*i]-x,p[3*i+2]-z);
    if(!best || dist<best.dist) best={i,dist,y:p[3*i+1],x:p[3*i],z:p[3*i+2],
      count:Math.round((d[i]-code)*32),arc:uv[2*i+1]*5,j:c[3*i+1]*24-6,b:c[3*i+2]};
  }
  assert.ok(best && best.dist<3,JSON.stringify({x,z,code,ac,best}));
  return best;
}
const phaseError=(a,b)=>Math.abs(a-b-8*Math.round((a-b)/8));
for(const [from,to,x,z,w,flags] of [
  [[-5,-10],[-4,-10],-2000,-4679.7998046875,13.2,1],
  [[286,375],[286,374],143464.59375,187480.59375,21.6,0],
  [[366,534],[367,534],183561.296875,267264.09375,26,0]
]) {
  const code=Math.round(w*5)*16+flags;
  const left=await build(...from),right=await build(...to);
  const a=row(left,x,z,code), b=row(right,x,z,code);
  const halfCols=w>16?2:1;
  for(let k=-halfCols;k<=halfCols;k++)for(const axis of [0,2])
    assert.equal(left.pos[3*(a.i+k)+axis],right.pos[3*(b.i+k)+axis],'shared transverse row');
  if(x>100000){
    const oldA=row(await build(...from,{paint:false}),x,z,code);
    const oldB=row(await build(...to,{paint:false}),x,z,code);
    const before=phaseError(oldA.arc-oldA.dist,oldB.arc+oldB.dist);
    console.log(from,'dash error (m)',before,'->',phaseError(a.arc,b.arc));
    assert.ok(before>1);
  }
  assert.ok(a.dist<.001 && b.dist<.001);
  assert.equal(a.count,b.count);
  assert.ok(phaseError(a.arc,b.arc)<.0021);
}
// An orthogonal arm in the next chunk must clear the centre stripe.
const ix=-1290.73,iz=4479.86;
assert.equal(row(await build(-3,9,{neighbours:false}),ix,iz,624).j,18);
assert.ok(row(await build(-3,9),ix,iz,624).j<0);

// The parallel main road has five lanes. The unresolved 20.5 m branch must
// use its own six-lane width estimate across the old 2 m texture boundary.
const gangnam=await build(8,15);
const mid=row(gangnam,4346,7569.2,1649);
for(let i=mid.i-12;i<=mid.i+12;i++) assert.equal(gangnam.detail[i],1649);
assert.equal(Math.floor((2*10.3-1)/3.2+.35),6);

// At SNU station the surveyed yellow pair lies 0.86 and 1.27 m to the
// same side of the model centre. The visible pair must straddle U=0
// whether both, one or neither survey fit the worker budget.
for(const selectLanes of [undefined,([x,z])=>x===-2348.5 && z===9341.1,()=>false]) {
  const snu=await build(-5,18,{selectLanes});
  let measured=0;
  for(let k=0;k<=15;k++) {
    const {i,count,b,j}=row(snu,-2382.6+2.9*k,9337.94+.37*k,1760);
    assert.equal(count,3);
    assert.ok(j>13.5 && !(b&192),'uninterrupted centre through the straight');
    if(b&2)measured++;
    for(let t=i-2;t<=i+2;t++)
      assert.equal(snu.col[3*t+2]&28,0,'both sides keep their two equally spaced dividers');
    for(const col of [1,2]) {
      assert.ok(Math.abs(snu.uv[2*(i-col)]+snu.uv[2*(i+col)])<1e-6);
      for(const axis of [0,2]) {
        const midpoint=(snu.pos[(i-col)*3+axis]+snu.pos[(i+col)*3+axis])/2;
        assert.ok(Math.abs(midpoint-snu.pos[i*3+axis])<.001,'lane pair is on the road axis');
      }
    }
  }
  if(!selectLanes)assert.ok(measured>5,'real measured styles reach the shader');
  for(let i=0;i<snu.detail.length;i++) {
    if(snu.detail[i]!==3 && snu.detail[i]!==4)continue;
    const x=snu.pos[3*i],z=snu.pos[3*i+2];
    if(x> -2383 && x< -2339 && Math.abs(z-9337.94-(x+2382.6)*.1276)<9) {
      assert.ok(snu.col[3*i+2]>.1,'no separate yellow stripe over the original survey');
      assert.notEqual(snu.detail[i],4,'no displaced white dashes between the shader lanes');
    }
  }
}
// Keep the real phase context. A skewed dash can start in a legal lane
// yet cross a fixed stripe further along. A gap may cross it safely.
for(const [tx,tz,x,z,visible] of [
  [0,19,330.3882,9638.2602,false],    // Sadang, bus lane
  [2,-1,1250.5163,-385.245,false],    // Jongno 3-ga, white edge
  [1,-1,687.0822,-401.5668,false],    // Jongno, curbside bus lane
  [-1,10,-362.3913,5497.0719,false],  // Ichon, inner yellow on a one-way road
  [-4,12,-1691.8215,6003.9295,true],  // The gap falls on blue here
  [8,16,4408.5367,8213.0806,true]     // A valid taper crossing the edge in a gap
]) {
  const {pos,uv,detail,idx,col}=await build(tx,tz);
  const geom=new BufferGeometry();
  geom.setAttribute('position',new BufferAttribute(pos,3));
  geom.setAttribute('uv',new BufferAttribute(uv,2));
  geom.setIndex(new BufferAttribute(idx.filter(i=>detail[i]===4 || detail[i]>=10),1));
  const mesh=new Mesh(geom);
  const hits=new Raycaster(new Vector3(x,200,z),new Vector3(0,-1,0)).intersectObject(mesh);
  assert.ok(hits.some(h=>detail[h.face.a]>=10),'road under '+[tx,tz,x,z]);
  assert.equal(hits.some(h=>detail[h.face.a]===4 && h.uv.y%8<=3),visible,'white dash at '+[tx,tz,x,z]);
  // At Sadang an east T arm previously removed both the bus paint
  // and yellow lines for 18 m. Use the visible face, including the
  // section where the opposite carriageway overlaps from below.
  if(tx===0 && tz===19) {
    const sample=(x,z)=>{
      const h=new Raycaster(new Vector3(x,200,z),new Vector3(0,-1,0))
        .intersectObject(mesh).find(h=>detail[h.face.a]>=10);
      assert.ok(h,'Sadang road '+[x,z]);
      const {a,b,c}=h.face,w=h.barycoord;
      const g=w.x*col[3*a+1]+w.y*col[3*b+1]+w.z*col[3*c+1];
      return {ac:h.uv.x*5,j:24*g-6,code:detail[a]};
    };
    for(let z=9638;z<=9672;z+=.5) {
      const east=353.4-(z-9660.9)*(z<9660.9?1/75.4:1.3/38.8);
      const west=320.4-(z-9586.9)*3.8/121.8,mid=(west+east)/2;
      const center=sample(mid,z);
      assert.ok(Math.abs(center.ac)<.035 && center.j>5.05,'Sadang centre '+z);
      assert.equal(center.code,2818.125);
      for(const side of [-1,1]) {
        const bus=sample(mid+side*2,z);
        assert.ok(Math.abs(bus.ac-side*2)<.06 && bus.j>5.05,'Sadang bus '+[side,z]);
      }
    }
    assert.ok(sample(352.9,9661).j<.6,'Keep the east arm open');
    assert.ok(sample(337,9607).j<4.3,'Keep the real north stop clear');
  }
  geom.dispose();
  mesh.material.dispose();
}
console.log('[PASS] Seoul, Daegu and Busan counts, dash phase, joins and centred survey paint');
