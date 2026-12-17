import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { pointInPoly as pip, quadsOf, fmt, segProj, getSh, colGeo, n3 } from '../src/streamer.js';
import '../scripts/lib/world-static.mjs';
import '../scripts/lib/han-river.mjs';
import { createRealChunkReader } from './helpers/real-chunks.mjs';
import make from '../public/app-ext/subway.js';

const json = file => JSON.parse(fs.readFileSync('public/' + file));
const { origin, mapRoads, mapW } = json('chunks/manifest.json');
const stationsRaw = json('data/subway-stations.json');
const M = json('data/subway-meta.json');
const mkEl = () => ({style:{}, querySelector:mkEl, appendChild(){}, remove(){}});
const mkCv = () => [{},new Proxy({},{get: (o,k) => o[k] ?? (() => {})})];
globalThis.document = {body:mkEl()};
const metro = make({THREE,mergeGeometries,SEOUL_ORIGIN:origin,pip,quadsOf,fmt,segProj,getSh,colGeo,mkCv,mkEl,n3,
  J:{'data/subway-meta.json':async()=>({ok:true,json:async()=>M})}});
await metro.loadSubwayMeta();
const scene = new THREE.Scene(), streamer = {};
const original = JSON.stringify(stationsRaw);
const system = metro.createSubwaySystem({scene,stationsRaw,origin,mapRoads,mapW,streamer});
// Independent exhaustive reference. Check every padded segment in manifest
// order, including its lane width, after moving the origin and back.
function checkRoads(o) {
  assert.deepEqual(system.stations.map(s => s.id), stationsRaw.stations.map(s => s.id));
  for (const s of system.stations) {
    const [lat,lon] = s.exits?.[0] ?? [s.lat,s.lon];
    const x = (lon-o.lon)*o.kx, z = (o.lat-lat)*o.kz, expected = [];
    for (let j=0; j<mapRoads.length; j++) {
      const road = mapRoads[j], c = road[0], w = road[1];
      if (c>4) continue;
      for (let i=2; i+3<road.length; i+=2) {
        const ax=road[i], az=road[i+1], bx=road[i+2], bz=road[i+3];
        if (Math.min(ax,bx)>x+95 || Math.max(ax,bx)<x-95 || Math.min(az,bz)>z+95 || Math.max(az,bz)<z-95) continue;
        expected.push({c,w,ax,az,bx,bz,laneW:mapW[j]});
      }
    }
    assert.deepEqual(s._ns,expected,s.name);
  }
}
checkRoads(origin);
const shifted = {...origin,lon:origin.lon+.003,lat:origin.lat-.002};
system.setOrigin(shifted);
checkRoads(shifted);
system.setOrigin(origin);
checkRoads(origin);
const moved = [], bad = [];
for (const s of system.stations) {
  const ex = s.exits?.[0];
  if (!ex) continue;
  const d = Math.hypot(s.exitX-(ex[1]-origin.lon)*origin.kx,s.exitZ+(ex[0]-origin.lat)*origin.kz);
  assert.ok(Number.isFinite(d) && d <= 6, s.name);
  if (s.name === '화랑대') assert.equal(d, 0, s.name);
  assert.equal(s.exitYaw, ex[2]*Math.PI/180);
  for(const [x,z,f] of [[s.totemX,s.totemZ,3.8],[s.spawnX,s.spawnZ,3.2]]) {
    assert.ok(Math.hypot(x-s.exitX+Math.sin(s.exitYaw)*f,z-s.exitZ+Math.cos(s.exitYaw)*f)<1e-7);
  }
  if(d>.01) moved.push([s.name,d]);
  for (const [j,r] of mapRoads.entries()) if (r[0]<=4) for (let i=2;i+3<r.length;i+=2) {
    const ax=r[i],az=r[i+1],bx=r[i+2],bz=r[i+3];
    if (Math.min(ax,bx)>s.exitX+60||Math.max(ax,bx)<s.exitX-60||Math.min(az,bz)>s.exitZ+60||Math.max(az,bz)<s.exitZ-60) continue;
    for (const [x,z,pad] of [[s.exitX,s.exitZ,1.8],[s.totemX,s.totemZ,1.5],[s.spawnX,s.spawnZ,.5]]) {
      if(Math.sqrt(segProj(x,z,ax,az,bx,bz)[3])<(mapW[j] || r[1])/2+pad) bad.push(s.name);
    }
  }
}
assert.deepEqual(bad,[]);
assert.equal(JSON.stringify(stationsRaw),original);
console.log('main exits',system.stations.length,'moved',moved.length,'max',Math.max(...moved.map(r=>r[1])));
// The actual Near worker includes class 5 roads absent from the overview.
const chunkOf = await createRealChunkReader();
// Hapjeong checks the opposite case. There the original exit sits in a building.
for (const name of ['시청','화랑대','서울대입구','합정','혜화','도봉산','불암산']) {
  const s = system.stations.find(a=>a.name===name);
  const x = s._rx, z = s._rz;
  const segs = [];
  streamer.collider = {byChunk:new Map()};
  n3((dx,dz)=>{
    const c = chunkOf(Math.floor(x/500)+dx,Math.floor(z/500)+dz);
    if(c) streamer.collider.byChunk.set([Math.floor(x/500)+dx,Math.floor(z/500)+dz].join(','),c.coll);
    for(const r of c?.roads || []) if(r.c<=5) for(let i=1;i<r.pts.length;i++) {
      const [ax,az]=r.pts[i-1], [bx,bz]=r.pts[i];
      if(segProj(x,z,ax,az,bx,bz)[3] <= 85**2) segs.push({ax,az,bx,bz,w:r.w});
    }
  });
  assert.ok(segs.length);
  streamer.isChunkLoaded = (tx,tz) => tx===Math.floor(x/500) && tz===Math.floor(z/500);
  streamer.roadSegsAround = () => segs;
  system.refreshHeights();
  assert.ok(s._cs);
  console.log(name, Math.hypot(x-s.exitX,z-s.exitZ));
  if (name === '화랑대' || name === '혜화') assert.equal(Math.hypot(x-s.exitX,z-s.exitZ), 0, name);
  if (name === '혜화') {
    for (const ref of ['3','4']) {
      const [lat,lon] = s.exits.find(e => e[3] === ref);
      const ex = (lon-origin.lon)*origin.kx, ez = (origin.lat-lat)*origin.kz;
      for (const blocks of streamer.collider.byChunk.values()) for (const block of blocks)
        for (const b of quadsOf(block)) assert.ok(!pip(ex,ez,b.pts), name+' '+ref+' blocked by building');
    }
  }
  for(const blocks of streamer.collider.byChunk.values()) for(const block of blocks) for(const b of quadsOf(block)) {
    for(const [u,v] of [[s.exitX,s.exitZ],[s.totemX,s.totemZ],[s.spawnX,s.spawnZ]]) assert.ok(!pip(u,v,b.pts), name+" inside building");
  }
  for(const g of segs) for(const [a,b,p] of [[s.exitX,s.exitZ,1.8],[s.totemX,s.totemZ,1.5],[s.spawnX,s.spawnZ,.5]])
    assert.ok(segProj(a,b,g.ax,g.az,g.bx,g.bz)[3]>=(g.w/2+p)**2,name);
}
system.dispose();
