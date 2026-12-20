// Offline only. After the Seoul DEM bake run this file, then tests/road-paint.mjs.
// NGII B2 503/212 heights from the processed survey-3d export. Recheck using
// scripts/hd-survey.py --world X Z --radius 26 --layers B2,A2 --format game.
// 41 samples along each HDR1 span match its B2 within 6 cm horizontally.
// Fit the relative grade only. Absolute Z, outer tapers and shoulder blends are
// estimates in game coordinates. Preserve the coarse bridge datum and decks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk, decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { propTerrainVertices } from './lib/prop-terrain-protect.mjs';

const write = process.argv.includes('--write');
assert.ok(write !== process.argv.includes('--check'), 'Use --write or --check');
const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t*t*(3-2*t);
const sites = [
  // Mapo north, road 70. B2238C800431 between A2238C800706 and A2238C800707.
  // Surveyed drop 0.443 m. Hold the fork beside the 13.775 m ramp lip.
  { tile:'-4_3', chunk:'-7_6', x:-3138.1, z:3304.95, dx:-17.2, dz:-31.1,
    before:'175763620325df46360ecb08fd637f97b1c979b0c7ac4174b63adbd509f335c7',
    after:'ceb76af9e09e21a1263c4d9db68828733dbd72ef32fa68f83b18526487059332',
    profile:[
      [-143,12.35,-.035945],[-117,11.58,-.021724],[-92,11.15,0],[-69,11.45,.021141],
      [-45,12.82,.054810],[-32,13.51,.001620],[-20,13.52,0],[0,13.04,-.003692],
      [20,13,-.001863],[43,12.96,0],[60,12.98,.001932],[80,13.1,.006974],
      [120,13.45,.003804],[139,13.5,.000661]],
    weight:(s,u)=>smooth((u+35)/8)*smooth((28-u)/12)*smooth((s+125)/35)*smooth((126-s)/35),
    fork:(s,u,y)=>y+(13.73-y)*smooth((-u-2)/10)*smooth((s+24)/43)*smooth((62-s)/25) },
  // Cheonho south, road 88. B2234B610103 between A2239B206360 and A2239B206657.
  // Surveyed rise 0.45 m. Pass under both existing bridge carriageways.
  { tile:'12_2', chunk:'24_5', x:12340.65, z:2827.7, dx:-12.7, dz:14.2,
    before:'a90f066bda1c90c615fd6f03cb1bfb1fd2414e7e70cd3e6f28c1620238a723b7',
    after:'079f110a3bf34de6ec1d58698cc941205a8f413120fc4b2481454f3df52929c6',
    profile:[
      [-190,22.8,0],[-150,22.6,-.009475],[-117,20.65,-.065273],[-85,18.32,-.07241],
      [-50,15.8,-.04223],[-32,15.23,0],[-20,15.28,.006587],[0,15.7,.02218],
      [20,16.17,.029094],[38,16.85,.048745],[70,19.25,.076418],
      [125,23.55,.069858],[165,26.1,.0316],[195,26.75,.003631]],
    weight:(s,u)=>smooth((u+47+Math.max(0,s-50)*.03)/13)*smooth((32-u-Math.max(0,-s-60)*.06)/17)*
      smooth((s+176)/43)*smooth((177-s)/31) }
];

// Monotone cubic Hermite controls [distance along line, height, grade].
function profileAt(curve,s) {
  const j=curve.findIndex(([t])=>t>=s);
  assert.ok(j>0);
  const [a,y,m]=curve[j-1], [b,h,k]=curve[j], t=(s-a)/(b-a);
  return y+(h-y)*smooth(t)+(b-a)*t*(1-t)*(m*(1-t)-k*t);
}
function near(pts,x,z,r,closed=false) {
  for(let i=closed?0:2;i<pts.length;i+=2) {
    const j=i?i-2:pts.length-2, dx=pts[i]-pts[j], dz=pts[i+1]-pts[j+1];
    const a=x-pts[j], b=z-pts[j+1];
    const t=Math.max(0,Math.min(1,(a*dx+b*dz)/(dx*dx+dz*dz||1)));
    if(Math.hypot(a-dx*t,b-dz*t)<=r)return true;
  }
  return false;
}
const props=propTerrainVertices(fileURLToPath(new URL('..',import.meta.url))), keep=new Set();
for(let i=0;i<props.length;i+=2)keep.add(props[i]+','+props[i+1]);
const digest=b=>createHash('sha256').update(b).digest('hex');
const file=name=>new URL('../public/chunks/'+name+'.bin',import.meta.url);
const pending=[];
for(const site of sites) {
  const url=file('height_'+site.tile), data=readFileSync(url), hash=digest(data);
  if(hash===site.after)continue;
  assert.equal(hash,site.before,'Review new terrain at '+site.tile);
  const tile=decodeTerrainTile(data), {x0,z0,cell,n,halo,heights,cover}=tile;
  const {roads,buildings}=decodeChunk(readFileSync(file('c_'+site.chunk)));
  const side=roads.filter(r=>!(r.flags&1) && !(r.c===0 && r.w>10));
  const ramps=roads.filter(r=>r.c===0 && r.flags===147 && r.w<8);
  const len=Math.hypot(site.dx,site.dz), ux=site.dx/len, uz=site.dz/len;
  // A shared border includes both tiles' halos. Skip all such samples.
  for(let j=2*halo+1;j<n-2*halo-1;j++)for(let i=2*halo+1;i<n-2*halo-1;i++) {
    const k=i+j*n, x=x0+i*cell, z=z0+j*cell;
    const s=(x-site.x)*ux+(z-site.z)*uz, u=(x-site.x)*uz-(z-site.z)*ux;
    const w=site.weight(s,u);
    if(!w || cover[k]===3 || keep.has(x+','+z))continue;
    if(buildings.some(b=>near(b.pts,x,z,15,true)) || side.some(r=>near(r.pts,x,z,13+r.w/2)))continue;
    const y=profileAt(site.profile,s), target=site.fork?site.fork(s,u,y):y;
    // Retain independent narrow ramp anchors. At the two actual joins
    // fit the ground below the curved deck, tapering across both shoulders.
    if(target<heights[k] && ramps.some(r=>near(r.pts,x,z,14)))continue;
    const h=(1-w)*heights[k]+w*target;
    // Keep the inside shoulder below the rebuilt Mapo ramp as well as
    // the legacy profile. Restore the existing landing over the last 12 m.
    const inset=site.fork ? .24*smooth((-u-12)/6)*smooth((30-s)/12) : 0;
    heights[k]=site.fork
      ? h+Math.min(0,13.01+.034*s-.00043*s*s-h-inset)*smooth((-u-9)/9)*smooth((s+24)/16)*smooth((44-s)/13)
      : h+Math.min(0,21.82+.074*(s-104)-.00012*(s-104)**2-h)*smooth((s-104)/12)*
        smooth((177-s)/9)*smooth((21-Math.abs(u+3))/9);
  }
  const out=Buffer.from(encodeTerrainTile(tile));
  assert.equal(digest(out),site.after,'Review changed road or prop mask at '+site.tile);
  pending.push([url,out]);
}
if (!write)assert.equal(pending.length,0,'Reapply river grades');
else for(const [url,out] of pending)writeFileSync(url,out);
console.log('Mapo and Cheonho ground lanes verified');
