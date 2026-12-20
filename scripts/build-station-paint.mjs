// Seoul Open Data Plaza, crosswalk facilities, A055_P and A058_L.
// NGII B2/A2 and OSM road chunks determine the fit in the game.
// Run with --write to publish, or without arguments to check the bake.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {wgs84ToLocal} from './lib/ngii-hdmap.js';
import {decodeChunk} from '../src/chunk-decode.js';
import {stationSignature} from '../public/structs/road-paint.js';
import {hdNear} from '../public/traffic-ext/hd-roads.js';

const {abs,hypot,min,max,round}=Math;
const local=([lon,lat])=>{
  const [x,,z]=wgs84ToLocal(lat,lon);
  return [x,z];
};
const url=name=>new URL('../'+name,import.meta.url);
function source(name) {
  const f=url('data/ngii/'+name+'.geojson.gz');
  return JSON.parse(gunzipSync(fs.readFileSync(f))).features;
}
const registry=new Map(source('seoul-crosswalks-20260824').map(({properties:p,geometry:g})=>
  [+p.횡단보도관리번호.split('-')[1],[...local(g.coordinates),p.횡단보도종류]]));
const bus=source('seoul-a058-bus-lanes-20260213');
const turns=source('seoul-a055-turn-arrows').filter(({properties:p})=>
  p.EVE_CDE==='001' && p.STAT_CDE==='001' && [10,11,15].includes(+p.A055_KND_C))
  .map(f=>local(f.geometry.coordinates));
const tunnels=source('tunnels-n3a-a0110020').filter(f=>f.properties.SCLS==='A0110020')
  .map(f=>f.geometry.coordinates[0].map(local));
function inside(ring,x,z) {
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
    const [a,b]=ring[i],[u,v]=ring[j];
    if((b>z)!==(v>z) && x<a+(u-a)*(z-b)/(v-b))hit=!hit;
  }
  return hit;
}
globalThis.fetch=async file=>new Response(fs.readFileSync(file));
const tiles={};
const unit=(dx,dz)=>[dx/hypot(dx,dz),dz/hypot(dx,dz)];
const cm=x=>round(x*100)/100;
const axis=x=>round(x*1e6)/1e6;
async function tile(tx,tz) {
  const bytes=fs.readFileSync(url('public/chunks/c_'+tx+'_'+tz+'.bin'));
  const ch=decodeChunk(Uint8Array.from(bytes).buffer);
  const hd=await hdNear(tx*500+250,tz*500+250,250);
  const entry=tiles[tx+','+tz]={sig:stationSignature(ch,hd)};
  assert.ok(hd.links.length && hd.stops.length && entry.sig);
  // A point gives location and number of bands, not a width or azimuth.
  // Use the named road sections for width. Across two separate islands
  // the line joining the two observations fixes their common bearing.
  function section(i,j) {
    const {pts:p,w,c,flags}=ch.roads[i],k=j*2;
    assert.ok(c>0 && c<=4 && !(flags&1) && k>=0 && k+3<p.length);
    return [p[k],p[k+1],...unit(p[k+2]-p[k],p[k+3]-p[k+1]),w/2];
  }
  function crossing(id,rows,partner,advance=0) {
    const [x,z,kind]=registry.get(id);
    assert.ok(/^(일단|이단)/.test(kind) && !tunnels.some(t=>inside(t,x,z)),id);
    const paths=rows.map(r=>section(...r));
    let [,,u,v]=paths[0];
    if(partner) {
      const [X,Z]=registry.get(partner);
      [u,v]=unit(z-Z,X-x);
    } else if(paths.length===2) {
      const [,,U,V]=paths[1];
      assert.ok(u*U+v*V<-.90);
      [u,v]=unit(u-U,v-V);
    }
    // Follow a surveyed stop bar when it spans most of this approach.
    // The sign must face the same way as the selected road section.
    let nearest=14;
    if(!partner)for(const [a,b,A,B] of hd.stops) {
      const d=hypot((a+A)/2-x,(b+B)/2-z),[U,V]=unit(B-b,a-A);
      const dot=U*u+V*v;
      if(d<nearest && abs(dot)>.94 && hypot(B-b,A-a)>paths[0][4]) {
        nearest=d;
        [u,v]=dot>0?[U,V]:[-U,-V];
      }
    }
    let lo=Infinity,hi=-Infinity;
    for(const [a,b,U,V,w] of paths) {
      const dot=u*U+v*V;
      assert.ok(abs(dot)>.89,'bearing '+id);
      const t=((a-x)*V-(b-z)*U)/dot,r=w/abs(dot);
      assert.ok(abs(t)<w+(paths.length>1?12:5),'offset '+id);
      lo=min(lo,t-r);
      hi=max(hi,t+r);
    }
    const mid=(lo+hi)/2,w=(hi-lo)/2;
    // Limit the estimate to available space in front of the actual
    // stop line. Never relocate the bar to make a crossing fit.
    const double=kind.startsWith('이단');
    const half=double?3.2:1.8;
    let start=advance-half,end=advance+half;
    let X=x+mid*v,Z=z-mid*u;
    for(const [a,b,A,B] of hd.stops) {
      const [U,V]=unit(A-a,B-b);
      if(abs(U*u+V*v)>.4)continue;
      const proj=(x,z)=>[(x-X)*v-(z-Z)*u,(x-X)*u+(z-Z)*v];
      const [q,s]=proj(a,b),[t,l]=proj(A,B);
      if(min(q,t)>w || max(q,t)<-w)continue;
      if(s>0 && l>0 && min(s,l)<end+.6) {
        const move=min(2.4,end+.6-min(s,l));
        end=min(s,l)-.6;
        start-=move;
      }
      if(s<0 && l<0 && max(s,l)>start-.6) {
        const move=min(2.4,.6-start+max(s,l));
        start=max(s,l)+.6;
        end+=move;
      }
    }
    const offset=(end+start)/2,h=double?(end-start-.4)/4:(end-start)/2;
    assert.ok(h>1 && abs(offset)<3.4 && w>2 && w<28,'bar clearance '+id);
    const walk=[cm(X+u*offset),cm(Z+v*offset),axis(u),axis(v),cm(w),cm(h),+double];
    (entry.walks??=[]).push(walk);
    return walk;
  }
  // A junction may only suppress through lanes between accepted bands.
  // Match existing B3 rectangles as well as the supplemental city walks.
  function surveyed(id,tolerance=5) {
    const [x,z]=Array.isArray(id)?id:registry.get(id),d=([a,b])=>hypot(a-x,b-z);
    const row=hd.crossings.slice().sort((a,b)=>d(a)-d(b))[0];
    assert.ok(row && d(row)<tolerance,'missing B3 '+id);
    return row.map(cm);
  }
  function perimeter(...edges) {
    (entry.perimeters??=[]).push(edges.map(e=>e.slice(0,2).map(cm)));
  }
  return {entry,crossing,hd,surveyed,perimeter,ch};
}

// Jamsil Station. Two pairs next to the central islands, two crossings
// spanning both directions, and the four curved bypasses.
{
  const {entry,crossing,hd,perimeter}=await tile(21,11);
  crossing(28567,[[74,0]],28568);
  crossing(28568,[[86,2]],28567);
  crossing(31391,[[68,0]],44711);
  crossing(44711,[[53,1]],31391);
  crossing(31389,[[76,0],[77,1]]);
  crossing(31393,[[85,1],[52,0]]);
  crossing(28570,[[73,3]]);
  crossing(31390,[[70,3]]);
  crossing(31392,[[55,3]]);
  crossing(28569,[[47,5]]);
  entry.junction=[10776,5907,66];
  // The two divided axes leave a hole under the turning movements.
  // Continue the inner edges only inside the crossing perimeter. The
  // north and south pedestrian islands remain open between the walks.
  const [nw,ne,sw,se,w,e]=entry.walks;
  perimeter(nw,ne,sw,se,w,e);
  function gap(a,b) {
    return [(a[0]+b[0])/2,(a[1]+b[1])/2,hypot(a[0]-b[0],a[1]-b[1])-a[4]-b[4]];
  }
  const north=gap(nw,ne),south=gap(sw,se);
  function apron([x,z],[X,Z],width,pad) {
    const [dx,dz]=unit(X-x,Z-z);
    assert.ok(width>6 && width<15 && hd.links.some(([a,b,c,d])=>
      hypot(a-(x+X)/2,b-(z+Z)/2)<12 || hypot(c-(x+X)/2,d-(z+Z)/2)<12));
    return [x-dx*pad,z-dz*pad,X+dx*pad,Z+dz*pad,width].map(cm);
  }
  entry.aprons=[apron(north,south,max(north[2],south[2])+2,-3.6),
    apron(w,e,max(w[4]*2-14.3-14.5,e[4]*2-13.7-13.9)+2,5)];
}
// Suseo Station. The other three arms already have national polygons.
{
  const {crossing,perimeter,surveyed}=await tile(21,17);
  perimeter(crossing(53385,[[37,0]]),crossing(34777,[[38,1]]),surveyed(19085),surveyed(34778));
  crossing(19470,[[50,3]]);
}
// Yongsan Station, the two carriageways of Hangang-daero.
{
  const {crossing}=await tile(-3,8);
  crossing(33644,[[50,1],[51,3]]);
}
// Wangsimni Station. The diagonal facility has no surveyed direction.
// Do not guess which corners it connects from the point alone.
{
  const {crossing}=await tile(10,1);
  crossing(29271,[[180,0],[182,1]]);
  // Move both bands together to the first continuous section past
  // the tapered tip of the island. A split in the mesh fails the fit.
  crossing(29274,[[175,1],[173,0]],null,3);
  crossing(29275,[[169,1],[210,6]]);
  crossing(11484,[[55,1],[56,0]]);
  crossing(25262,[[57,2]]);
}
// Seoul Station. The bus platforms themselves have no driveable mesh.
{
  const {crossing}=await tile(-1,2);
  crossing(26844,[[100,4]]);
}
// Cheongnyangni Station, west of the station square.
{
  const {crossing}=await tile(11,-4);
  crossing(14805,[[156,1]]);
}
// Gwanghwamun. The two surveyed U-turn arrows and a reversing
// lane 1 movement confirm the opening between the B2 yellow endpoints.
{
  const {entry,hd,crossing,surveyed,perimeter}=await tile(-1,-2);
  crossing(30532,[[66,4]]);
  crossing(1986,[[67,1]]);
  crossing(30621,[[48,1]]);
  perimeter(surveyed(36383),surveyed(31200),surveyed(45498));
  entry.duplicates=[[-64.3,-698.1,...surveyed(36387).slice(0,2),...surveyed(2014).slice(0,2)]];
  const p=turns.filter(([x,z])=>abs(x+77)<2 && z>-924 && z<-887);
  assert.equal(p.length,2);
  const ends=hd.lanes.filter(([,,,,k])=>k===501).flatMap(([a,b,c,d])=>[[a,b],[c,d]])
    .filter(([a,b])=>abs(a+79)<.55 && b>-928 && b<-901).sort((a,b)=>a[1]-b[1]);
  assert.equal(ends.length,2);
  const [[x,z],[X,Z]]=ends;
  assert.ok(hd.links.some(([a,b,c,d,k])=>k===1 && abs(a-x)<1 && b>z && b<Z && c<a-1 && d<b));
  entry.turn=[x,z,X,Z].map(cm);
}
{
  const {perimeter,surveyed}=await tile(-1,-1);
  perimeter(surveyed(23200),surveyed(46713),surveyed(46716),surveyed([-77.7,-394.7]));
}
// Gangnam Station. Only the dashed median bus lines joining the two
// approaches within the verified junction. No red fill across the box.
{
  const {entry,surveyed,hd,ch}=await tile(8,15);
  // The registered zebra crosses the narrow side street. The worker
  // had inferred a second, much wider one on the through carriageway.
  const [x,z,u,v]=surveyed(37070,6);
  const {c,w,flags,pts:[a,b,A,B]}=ch.roads[100], [dx,dz]=unit(A-a,B-b);
  assert.ok(c===5 && flags===2 && abs((x-a)*dz-(z-b)*dx)<2 && abs(u*dx+v*dz)>.99);
  entry.side=[x,z,cm(w)];
  entry.duplicates=[[4320.9,7633.5,x,z]];
  const ends=hd.lanes.filter(([,,,,k])=>k===501).flatMap(([a,b,c,d])=>[[a,b],[c,d]]);
  const [start,end]=[[4403,7599],[4431.5,7588.3]].map(([x,z])=>ends.find(([a,b])=>hypot(x-a,z-b)<.55));
  assert.ok(start && end);
  assert.ok(turns.some(([a,b])=>hypot(a-start[0],b-start[1])<3));
  assert.ok(hd.links.some(([a,b,c,d,k])=>k===1 && hypot(a-4408,b-7598)<2 && d>b+1));
  entry.turn=[...start,...end].map(cm);
  entry.bus=bus.filter(({properties:p,geometry:g})=>p.EVE_CDE==='001' && p.STAT_CDE==='001' &&
    p.A058_KND_C==='017' && p.A058_KND2_==='002' && g.coordinates.length===2 &&
    g.coordinates.every(q=>{const [x,z]=local(q);return hypot(x-4377,z-7605)<23;}))
    .map(f=>f.geometry.coordinates.flatMap(local).map(cm));
  assert.equal(entry.bus.length,2);
}

const file=url('public/structs/station-paint.js');
const packed='// Seoul Open Data Plaza, NGII, OSM contributors. Generated by scripts/build-station-paint.mjs.\n'+
  'export const STATIONS='+JSON.stringify(tiles,null,2).replace(/\[\s*[-.0-9]+(?:,\s*[-.0-9]+)*\s*\]/g,s=>s.replace(/\s+/g,''))+';\n';
if(process.argv.includes('--write'))fs.writeFileSync(file,packed);
else assert.equal(fs.readFileSync(file,'utf8'),packed,'station markings need a rebuild');
console.log('Checked station paint against '+Object.keys(tiles).length+' road tiles');
