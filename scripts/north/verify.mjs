// Offline integration check against the same fetch/decode/mesh input path as the game.
import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import * as THREE from 'three';
import * as land from '../../public/app-ext/north-land.js';
import { loadNorth } from '../../public/app-ext/north-world.js';
import { service } from '../../public/app-ext/north-transit.js';
import { locate } from '../../public/app-ext/crossing.js';
import { possible, regionTravel } from '../../src/region-travel.js';
const { seaWalk, shore, front } = land;
import { createKoreaStreamer } from '../../src/korea-stream.js';
import { decodeChunk, decodeTerrainTile } from '../../src/chunk-decode.js';
import { ChunkCollider, sampleTri } from '../../src/streamer.js';
const read = path => readFileSync(new URL('../../public/' + path, import.meta.url));
// Check every content-addressed shard, including the ones outside the demo cities.
const inflate = name => inflateRawSync(read('north/'+name+'.bin'));
const atlas = JSON.parse(inflate('atlas'));
const all = new Set(), active = new Set(), layers = ['t','r','rw','m'];
for (const [hash,...row] of atlas.pages) {
  const file = 'p_'+hash+'.bin', bytes = read('north/'+file);
  assert.equal(createHash('sha256').update(bytes).digest('hex').slice(0,16), hash, file);
  assert.equal(row.length%4,0);
  let offset=0;
  for(let i=0;i<row.length;i+=4) {
    const [layer,x,z,end] = row.slice(i,i+4), key = [layers[layer],x,z].join('_');
    assert.ok(layers[layer] && !all.has(key) && end>offset && end<=bytes.length,key);
    all.add(key);
    offset=end;
  }
  assert.equal(offset,bytes.length,file);
  active.add(file);
}
assert.deepEqual(active,new Set(readdirSync(new URL('../../public/north/',import.meta.url)).filter(f=>f.startsWith('p_'))));
for (const layer of layers) {
  const a = atlas.tiles[layer];
  for (let i=0;i<a.length;i+=2) assert(all.delete([layer,a[i],a[i+1]].join('_')));
}
assert.equal(all.size,0);
console.log(active.size,'verified pages');
const streams = new Map(), platforms=new Map();
for(const s of atlas.sites) {
  const key=s.pack || (s.city?'cities':'models');
  if(!streams.has(key))streams.set(key,[]);
  const group=streams.get(key);
  if(group.length)assert.equal(s.finish,atlas.sites.find(p=>p.key===group[0]).finish,key);
  group.push(s.key);
}
assert.equal(new Set(atlas.sites.map(s=>s.key)).size,atlas.sites.length);
for (const [key,wanted] of streams) {
  const models = inflate(key), start=4+models.readUInt32LE(0);
  const entries = JSON.parse(models.subarray(4,start));
  assert.deepEqual(entries.map(e=>e.key),wanted);
  let bytes=0;
  for (const entry of entries) {
    if(entry.treads)platforms.set(entry.key,entry.treads.map(i=>entry.colliders[i]));
    for (const [offset,count] of [entry.far,entry.near]) {
      assert.equal(offset,bytes);
      assert.ok(count>0 && count%3===0);
      if(key!=='models' && key!=='cities') {
        // Quantisation must not erase fine reliefs or leave a zero normal.
        for(let i=start+offset,end=i+count*13;i<end;i+=39){
          const u=models.readInt16LE(i),v=models.readInt16LE(i+2),w=models.readInt16LE(i+4);
          const a=models.readInt16LE(i+13)-u,b=models.readInt16LE(i+15)-v,c=models.readInt16LE(i+17)-w;
          const x=models.readInt16LE(i+26)-u,y=models.readInt16LE(i+28)-v,z=models.readInt16LE(i+30)-w;
          if(a*y===b*x && c*x===a*z && b*z===c*y)assert.fail('Collapsed face '+entry.key);
        }
      }
      bytes+=count*13;
    }
    if(entry.nearShine!=null)for(const level of ['near','far']){
      const k=entry[level+'Shine'];
      assert.ok(k>0 && k<entry[level][1] && !(k%3));
    }
    for(const t of entry.treads || [])assert.equal(entry.colliders[t].length,10);
    for(const [top,low,...xy] of entry.colliders) {
      assert.ok(Number.isFinite(top) && (low==null || low<top) && xy.length>=6 && xy.length%2===0 && xy.every(Number.isFinite));
    }
  }
  assert.equal(bytes+start,models.length,key);
}
const requests = [];
globalThis.fetch = async path => {
  requests.push(path);
  try { return new Response(read(path)); }
  catch { return new Response(null, { status: 404 }); }
};
const manifest = JSON.parse(read('chunks/manifest.json'));
const w = createKoreaStreamer({ manifest, assetUrl: s => s, scene: null });
await w.readyP;
const original = w.kov;
assert.equal(w.north, null);
assert.equal(requests.filter(url=>url.startsWith('north/')).length,0);
assert.equal(w.detectRegion(37.57,126.98)?.countryCode === 'KP', false);
const [first,second]=await Promise.all([w.enableNorth(),w.enableNorth()]);
assert.ok(first === second && w.north === first);
assert.equal(requests.filter(url=>url==='north/surface.bin').length,1);
assert.ok(w.kov.nx*w.kov.nz > original.nx*original.nz);
const o = manifest.origin, xy = (lat, lon) => [(lon-o.lon)*o.kx, (o.lat-lat)*o.kz];
const sample = async (a, b) => {
  const [x,z] = xy(a,b), tx = Math.floor(x/1000), tz = Math.floor(z/1000);
  const { heights, cover } = decodeTerrainTile(await w.buildTerrain(tx,tz));
  const q = Math.round((x-tx*1000)/10)+2 + (Math.round((z-tz*1000)/10)+2)*105;
  return [heights[q],cover[q],w.getLakeData(tx,tz)?.pos?.length || 0];
};
assert.ok(w.north);
const inside=await locate(), grid=inflate('surface');
const x0=grid.readInt32LE(4), z0=grid.readInt32LE(8);
const nx=8*grid.readUInt16LE(12), nz=8*grid.readUInt16LE(14);
const start=16+7*nx*nz/64;
// Every cell, including islands and the holes between them. An overzealous
// coarse reject would let a player cross the line without asking.
for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
  const x=x0+i*250,z=z0+j*250, owned=!!grid[start+j*nx+i];
  if(inside(x,z)!==owned || (owned&&!possible(x+249,z+249)))
    assert.fail('Unreachable border cell '+[x,z]);
}
const pins=JSON.parse(read('data/peninsula.json'));
assert.deepEqual(pins.cities,atlas.cities);
assert.deepEqual(pins.places.map(r=>r[0]),[...atlas.places.map(r=>r[0]),...atlas.sites.map(p=>p.name)]);
for (const [, ,a,b] of [...pins.cities,...pins.places]) assert.ok(inside(...xy(a,b)));
for(const p of [[37.57,126.98],[38.205,128.591],[37.89,126.742],[38.15,127.308],[37.96,124.68],[37.66,125.7]])
  assert.ok(!inside(...xy(...p)),p);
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
assert.equal(w.north.walls(0,0),undefined);
assert.equal(w.north.skipProps('hanok-roofs',0,0),false);
const profiles=new Set();
for (const p of w.north.regions) {
  assert.equal(w.detectRegion(p.lat,p.lon).countryCode,'KP',p.sigungu);
  const tx = Math.floor(p.x/500), tz = Math.floor(p.z/500);
  assert(w.hasLandChunk(tx, tz));
  const c = decodeChunk((await w.buildChunk(tx,tz)).raw);
  assert(c.buildings.length || c.roads.length, p.sigungu);
  assert.ok(w.north.walls(tx,tz)?.endsWith('/north-homes.js'));
  assert.ok(w.north.skipProps('hanok-roofs',tx,tz));
  for(const b of c.buildings) profiles.add(b.flags>>>6);
  if (p.en === 'Pyongyang') console.log(p.en,c.buildings.length,c.roads.length);
}
for(const shape of [0,1,2])assert.ok(profiles.has(shape),'missing roof profile '+shape);
const sites = Object.fromEntries(w.north.sites.map(s=>[s.key,s]));
function world(p,u,v) {
  const a=p.angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return [p.x+c*u-s*v,p.z+s*u+c*v];
}
for(let i=1;i<seaWalk.length;i++) {
  const [x,z]=seaWalk[i-1], [a,b]=seaWalk[i];
  for (let t=0;t<=1;t+=.03125) {
    const p=world(sites.walkway,x+t*(a-x),z+t*(b-z));
    assert.equal(w.north.deck(...p),sites.walkway.y);
  }
}
assert.equal(w.north.deck(...world(sites.walkway,0,50)),undefined);
assert.equal(w.north.deck(...world(sites.wonsan,42,5)),sites.wonsan.y);
assert.equal(w.north.deck(...world(sites.wonsan,0,7)),undefined);
for (let z=shore[0][1]+1;z<shore.at(-1)[1];z+=3) {
  assert.equal(w.north.deck(...world(sites.square,front(z)-3,z)),7.2);
  assert.equal(w.north.deck(...world(sites.square,front(z)+2,z)),undefined);
}
// City and mountain shortcuts land at the same authored approaches as
// their detailed entries. Coordinate links still use the original position.
for(const [name,a,b,key] of [['개성',37.9717,126.5528,'namdae'],['백두산',41.9934,128.0783,'janggunPeak']]){
  const s=sites[key];
  assert.deepEqual(w.north.view(name,...xy(a,b)),w.north.view(s.name,s.x,s.z));
}
for (const s of w.north.sites) {
  const p=w.north.view(s.name,s.x,s.z);
  if (s.pack)assert.ok(p && s.estimated && s.en && s.city,s.name);
  if (p) assert.ok(p.every(Number.isFinite) && w.north.has(...p),s.name);
}
for (const [nx,nz] of [[-112,-161],[-111,-161],[-108,-161],[-112,-162],[-111,-162],
    [-108,-162],[-109,-162],[-109,-161],[39,-179],[40,-179],[-38,-46],[96,-491]]) {
  const [a,b,c] = await Promise.all([[nx,nz],[nx+1,nz],[nx,nz+1]].map(([x,z])=>w.buildTerrain(x,z).then(buf=>decodeTerrainTile(buf))));
  for (const prop of ['heights','cover']) for(let i=0;i<105;i++) for(let j=0;j<5;j++){
    assert.equal(a[prop][i*105+100+j],b[prop][i*105+j]);
    assert.equal(a[prop][(100+j)*105+i],c[prop][j*105+i]);
  }
}
// Exercise the actual Three.js geometry, switching from the capital to
// smaller cities with no skyline layer, then leaving the map. Only paint is stubbed.
const scene = new THREE.Scene(), boxes = [];
const ctx = new Proxy({}, { get:()=>()=>{} });
globalThis.document = { createElement:()=>({ getContext:()=>ctx }) };
let closed=0, displayHour=12;
globalThis.__game = { THREE, clockH:()=>displayHour };
globalThis.createImageBitmap=async blob=>{
  const file=Buffer.from(await blob.arrayBuffer());
  assert.equal(file.toString('ascii',8,12),'WEBP');
  assert.ok(file.length < 24000);
  return { close(){closed++} };
};
const local = await loadNorth({ toXZ:xy, scene, land,
  loadScenery:()=>import('../../public/app-ext/pyongyang.js'),
  loadTransit:()=>import('../../public/app-ext/north-transit.js'),
  loadHeritage:name=>import('../../public/app-ext/'+name) });
const collider={ addExtra: list => boxes.push(...list), removeExtra(list) {
  for (const b of list) { assert.ok(boxes.includes(b)); boxes.splice(boxes.indexOf(b),1); }
} };
assert.equal(sites.goeup.footprintEstimated,true);
assert.equal(requests.includes('north/station-art.webp'),false);
for (const id of ['namdae','station','square','walkway','wonsan','friendship','kwaksan','goeup','ryugyong']) {
  const p=sites[id], city=p.city || '평양';
  await local.prime(p.x,p.z,collider);
  local.update(p,new Map(),collider);
  assert.deepEqual(scene.children.filter(v=>v.visible && !v.name.startsWith('KP ')).map(v=>v.name),p.pack?[]:[city]);
  if(id==='namdae'){
    assert(requests.includes('north/kae-city.bin'));
    assert(!requests.includes('north/summit.bin'));
    assert(!requests.includes('north/sinuiju.bin'));
    assert(!requests.includes('north/hamhung.bin'));
    assert(!requests.includes('north/mansu.bin'));
  }
  const obj=scene.getObjectByName(p.name);
  assert.ok(obj?.geometry.boundingSphere.radius>1,p.name);
  assert.ok(Math.hypot(obj.position.x-p.x,obj.position.z-p.z)<.01);
  if (id==='namdae')assert(!requests.includes('north/station-art.webp'));
  if (id==='station') {
    const clock=scene.getObjectByName('Station clock');
    assert.equal(clock.count,8);
    const hands=clock.instanceMatrix.array;
    assert.ok([...hands].every(Number.isFinite));
    const dial=hands.slice();
    displayHour=15.25;
    local.update(p,new Map(),collider);
    for(let i=0;i<8;i++){
      const off=i*16;
      assert.notDeepEqual(hands.slice(off,off+16),dial.slice(off,off+16));
      assert.ok(Math.abs(hands[off+13]-33)<1.16);
    }
    displayHour=12;
  }
}
// Use actual walking radius and shin clearance on the four stands. Check
// the aisles and both ends as well as every riser in both directions.
const walk=new ChunkCollider();
walk.addExtra(boxes);
for (const [x,z,yaw] of [[-81.25,-77.26,-.012],[-36.2,-77.86,-.022],[-36.2,118.2,Math.PI-.012],[-94.5,118.75,Math.PI-.007]]) {
  for(const u of [-14,0,14]) {
    let prev=12, high=12;
    for(let j=0;j<=220;j++){
      const v=Math.abs(110-j)*.05-2.28;
      const [a,b]=world(sites.square,x+u*Math.cos(yaw)-v*Math.sin(yaw),z+u*Math.sin(yaw)+v*Math.cos(yaw));
      const deck=local.deck(a,b) ?? 12;
      assert.ok(Math.abs(deck-prev)<.23,'step '+[x,z,u,v,deck,prev]);
      assert(!walk.push({x:a,z:b},.35,prev+.5),'blocked '+[x,z,u,v]);
      prev=deck;
      high=Math.max(high,deck);
    }
    assert.equal(high,14);
  }
}
for(const [u,v] of [[-59,-77],[-65,118]])for(const direction of [1,-1]){
  let prev=local.deck(...world(sites.square,u,v-4.2*direction)) ?? 12;
  for(let i=-42;i<=42;i++){
    const [x,z]=world(sites.square,u,v+direction*i*.1);
    assert(!walk.push({x,z},.35,prev+.5),'aisle '+[u,v,i]);
    const h=local.deck(x,z) ?? 12;
    assert.ok(Math.abs(prev-h)<.23,'aisle step '+[u,v,i]);
    prev=h;
  }
}
assert.equal(requests.filter(p=>p==='north/station-art.webp').length,1);
assert.equal(requests.filter(p=>p==='north/cities.bin').length,1);
assert.equal(requests.filter(p=>p==='north/models.bin').length,1);
assert.ok(boxes.length && boxes.every(p=>p.x0<p.x1 && p.z0<p.z1 && Number.isFinite(p.top)));
const heritage=Object.values(sites).filter(s=>s.pack);
assert.ok(heritage.length>=77);
assert.ok(heritage.filter(s=>s.finish==='culture').length>=21);
// Check every corner and the interior of broad walking surfaces against
// the terrain triangles the player sees, including adjacent terrain tiles.
const fields=new Map();
let samples=0;
async function groundAt(x,z) {
  const tx=Math.floor(x/1000),tz=Math.floor(z/1000),id=tx+'_'+tz;
  if(!fields.has(id))fields.set(id,decodeTerrainTile(await w.buildTerrain(tx,tz)));
  const f=fields.get(id);
  return sampleTri(f.heights,f.n,f.n,f.x0,f.z0,f.cell,x,z,f.cover);
}
// The third-person camera starts seven metres behind the player. A clear
// spawn can still put a crest between the character and the camera.
async function checkApproach(p,x,z,y,yaw,pitch) {
  const range=7*Math.cos(pitch),dx=range*Math.sin(yaw),dz=range*Math.cos(yaw);
  const focus=y+1.6;
  const floorAt=async (x,z)=>Math.max(local.deck(x,z)??-Infinity,await groundAt(x,z));
  const eye=Math.max(focus+7*Math.sin(pitch),await floorAt(x+dx,z+dz)+.8);
  // A gate lintel, tree trunk or lantern can also hide the player even
  // when the terrain and staircase are completely clear.
  scene.updateMatrixWorld(true);
  const ray=new THREE.Raycaster(), delta=new THREE.Vector3(-dx,focus-eye,-dz);
  ray.far=delta.length()-.15;
  ray.set(new THREE.Vector3(x+dx,eye,z+dz),delta.normalize());
  const hit=ray.intersectObjects(scene.children,true).find(h=>h.object.visible && h.object.parent.visible);
  assert.ok(!hit,'Object between camera and player at '+p.key+' '+hit?.object.name);
  for(let i=1;i<16;i++){
    const t=i/16;
    assert.ok(await floorAt(x+t*dx,z+t*dz)<focus+(eye-focus)*t-.1,'Obscured approach '+p.key);
  }
}
async function checkSurface(p) {
  for(const [top,,x,z,a,b,,,u,v] of platforms.get(p.key)||[]){
    const n=Math.ceil(Math.hypot(a-x,b-z)/4),m=Math.ceil(Math.hypot(u-x,v-z)/4);
    assert.ok(n>0 && m>0,p.key);
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
      const [px,pz]=world(p,x+(a-x)*i/n+(u-x)*j/m,z+(b-z)*i/n+(v-z)*j/m);
      const y=local.deck(px,pz),ground=await groundAt(px,pz);
      if(!local.has(px,pz) || !(y>=p.y+top-.001 && ground<=y+.03))
        assert.fail('Inaccessible platform '+[p.key,px,pz,ground,y,p.y+top]);
      samples++;
    }
  }
}
// Start outside the stairs and walk both ways, including the first and
// last riser. The two Yonggwang entrances descend below the pavement.
async function checkStairs(p,collider,x,start,end,change) {
  let prev,first;
  for(let i=0;i<=480;i++){
    const f=1-Math.abs(240-i)/240;
    const [u,v]=world(p,x,start+(end-start)*f);
    const h=local.deck(u,v)??await groundAt(u,v);
    if(!i)first=prev=h;
    assert.ok(Math.abs(h-prev)<.235,'riser '+[p.key,i,h,prev]);
    assert(!collider.push({x:u,z:v},.35,prev+.5),'stair obstacle '+[p.key,x,i]);
    if(i===240)assert.ok(Math.abs(h-first-change)<.13,'landing '+[p.key,h,first,change]);
    prev=h;
  }
}
for(const p of heritage) {
  const [x,z,yaw,pitch]=local.view(p.name,p.x,p.z);
  await local.prime(x,z,collider);
  local.update({x,z},new Map(),collider);
  const obj=scene.getObjectByName(p.name);
  assert.ok(obj?.geometry.boundingSphere.radius>1,p.key);
  assert.equal(obj.parent.name,'KP '+p.pack);
  assert.ok(obj.parent.visible);
  const field=decodeTerrainTile(await w.buildTerrain(Math.floor(x/1000),Math.floor(z/1000)));
  const y=local.deck(x,z) ?? sampleTri(field.heights,field.n,field.n,field.x0,field.z0,field.cell,x,z,field.cover);
  assert.ok(Number.isFinite(y));
  const nearby=new ChunkCollider();
  nearby.addExtra(boxes);
  assert(!nearby.push({x,z},.35,y+.5),'blocked view '+[p.key,x,z,y]);
  if(p.key==='mansu'){
    assert.equal(obj.geometry.groups.length,2);
    assert.ok(obj.material[1].isMeshStandardMaterial);
    assert.equal(local.deck(...world(p,0,28)),p.y+.06);
  }
  if(p.key==='kaesonMetro') {
    const clock=scene.getObjectByName('Kaeson clock');
    assert.equal(clock.count,4);
    const dial=clock.instanceMatrix.array.slice();
    displayHour=16.35;
    local.update({x,z},new Map(),collider);
    for(let i=0;i<4;i++) {
      const offset=i*16;
      assert.notDeepEqual(clock.instanceMatrix.array.slice(offset,offset+16),dial.slice(offset,offset+16));
    }
    displayHour=12;
    await checkStairs(p,nearby,0,37.5,19,2.04);
    await checkStairs(p,nearby,-3.7,-26.5,-17.1,2.04);
  }
  if(p.key==='puhungMetro')await checkStairs(p,nearby,-.88,26,16.8,.8);
  if(p.key==='yonggwangMetro') {
    await checkStairs(p,nearby,.75,17,3.5,-2.82);
    await checkStairs(p,nearby,.75,-20,-11.3,-2.82);
  }
  if(p.key==='jangdok') assert.equal(local.deck(x,z),p.y);
  await checkSurface(p);
  await checkApproach(p,x,z,y,yaw,pitch);
}
console.log(heritage.length,'heritage entrances,',samples,'platform samples and',streams.size,'model files verified');
local.update({x:0,z:0},new Map(),collider);
assert.equal(boxes.length,0);
assert.equal(local.deck(...world(sites.mansu,0,28)),undefined);
assert.equal(scene.children.length,0);
assert.ok(scene.children.every(group=>!group.visible));
assert(!requests.includes('north/cars.bin'));
const lines=JSON.parse(inflate('transit'));
assert.deepEqual(lines.map(l=>l.line),[1,2,3,0,0]);
assert.equal(lines.reduce((a,b)=>a+b.stops.length,0),102);
for (const row of lines) {
  const r=service(row);
  assert.deepEqual(row.path.slice(0,2),row.path.slice(-2),'loop must close');
  assert.ok(r.length>10000 && r.length<25000);
  for(let i=0;i<row.path.length-2;i+=2) {
    const segment=Math.hypot(row.path[i+2]-row.path[i],row.path[i+3]-row.path[i+1]);
    assert.ok(segment>0,'zero length link');
  }
  for (const mark of row.stops) {
    const p=mark/10,t=r.timeAt(p);
    assert.ok(Math.abs(r.distance(t-6)-p)<.01,'tram dwells at the stop');
    assert.ok(Math.abs(r.distance(t+3)-p-3.96)<.03,'pull away without snapping');
  }
  for (let i=0;i<921;i++) {
    const d=r.length*(i+.3)/921;
    assert.ok(Math.abs(r.distance(r.timeAt(d))-d)<1e-5);
    assert.ok(r.xy(d).every(Number.isFinite));
  }
}
// Three independent articulated sections stay on the rail when the terrain
// changes. An obsolete async response must not bring back a hidden fleet.
const run=service(lines[0]), station={x:-109435.53,z:-159653.7};
const {miss,arc}=run.nearest(station.x,station.z);
assert.ok(miss<40);
const sampleTrack=Array.from({length:171},(_,k)=>[...run.xy(arc-142+k*2),12+k*.005,0,k*2]);
const args=[[sampleTrack],station.x,station.z];
const preparing=local.tramTracks(...args);
local.tramTracks([],0,0);
await preparing;
local.vehicles.frame(0,station);
const fleet=scene.getObjectByName('KP streetcars');
assert.equal(fleet.children.length,0);
local.tramTracks(...args);
local.vehicles.frame(10,station);
const parts=fleet.children.filter(m=>m.visible && m.name.startsWith('평양시'));
assert.equal(parts.length,3);
const before=parts[0].position.clone();
for(let k=1;k<=100;k++)local.vehicles.frame(10+k*20,station);
assert.ok(before.distanceTo(parts[0].position)>10);
for(const mesh of parts)assert.ok(mesh.position.y>12 && mesh.position.y<14);
local.tramTracks([],0,0);
assert.ok(!fleet.children.some(m=>m.visible));
local.dispose();
await Promise.resolve();
assert.equal(closed,1);
delete globalThis.createImageBitmap;
assert.equal(scene.children.length,0);
assert.equal(boxes.length,0);
w.disableNorth();
assert.equal(w.kov,original);
assert.equal(w.north,null);
assert.notEqual(w.detectRegion(39.0197,125.7533)?.countryCode,'KP');
assert(!requests.some(path => path.startsWith('http')));
let prompts=0, consent=false, enters=0, loads=0, pauses=0;
const demo={
  korea:{
    async enableNorth(){ enters++; this.north={warm:()=>{}}; },
    disableNorth(){ this.north=null; }
  },
  enableKorea(){return this.korea;},
  ensureInitial(){loads++;}
};
const gate=regionTravel(demo,()=>pauses++,assert.fail,async()=>({
  locate:()=>inside,
  async confirmCrossing(enter){
    prompts++;
    assert.ok(gate.busy);
    if(!consent)return false;
    await enter(); return true;
  }
}));
const pyongyang=xy(39.019,125.754), se=xy(37.566,126.978);
assert.equal(gate.needed(...se),false);
assert.equal(gate.needed(...pyongyang),true);
assert.equal(await gate.travel(...pyongyang),false);
assert.equal(enters+loads,0);
consent=true;
const trip=gate.travel(...pyongyang);
assert.equal(await gate.travel(...pyongyang),false);
assert.equal(await trip,true);
assert.equal(gate.needed(...xy(37.9717,126.5528)),false);
assert.equal(gate.needed(...se),true);
assert.equal(await gate.travel(...se),true);
assert.equal(demo.korea.north,null);
assert.equal(gate.needed(...pyongyang),true);
assert.equal(await gate.travel(...pyongyang,true),true);
assert.deepEqual([prompts,enters,loads,pauses],[2,2,2,2]);
console.log('North offline checks passed');
