import fs from 'node:fs';
import { heightAt } from './bake-props.mjs';
import { decodeChunk } from '../src/chunk-format.js';

// OpenStreetMap contributors, ODbL, relation 6033901, ways 402253987/8.
// Corners ordered from the NW side, clockwise. http://www.openstreetmap.org/relation/6033901
const outlines = [
  [[126.9291031,37.5311473],[126.9296092,37.5314792],[126.9300999,37.5312557],[126.9295744,37.5309274]],
  [[126.9280329,37.5304009],[126.9291031,37.5310863],[126.9295242,37.5308874],[126.928441,37.5302044]],
];
const read = name => fs.readFileSync('public/chunks/' + name);
const O = JSON.parse(read('manifest.json')).origin;
const round = x => Math.round(x*1000)/1000;
const point = ([x,z]) => [round(x),round(heightAt(x,z)),round(z)];
const pads = outlines.map(ring => ring.map(([lon,lat]) => [(lon-O.lon)*O.kx,(O.lat-lat)*O.kz]));
const mix = (a,b,t) => a.map((v,i) => v+(b[i]-v)*t);
const at = ([a,b,c,d],u,v) => mix(mix(a,b,u),mix(d,c,u),v);

// Clip to both triangles of each DEM cell, including the diagonal. Interpolating
// only the four corners would put the paving several metres above the paths.
function clip(poly, distance) {
  const result = [];
  for (let i=0;i<poly.length;i++) {
    const a=poly[i], b=poly[(i+1)%poly.length], da=distance(a), db=distance(b);
    if (da>=0) result.push(a);
    if ((da<0)!==(db<0)) result.push(mix(a,b,da/(da-db)));
  }
  return result;
}
const floors = [], jets = [];
for (const pad of pads) {
  const ring=pad.map(([x,z],i)=>[x,z,...[[0,0],[1,0],[1,1],[0,1]][i]]);
  for (let x=-4410;x<-4220;x+=10) for (let z=3880;z<4030;z+=10) {
    let cell=ring;
    for (const f of [p=>p[0]-x,p=>x+10-p[0],p=>p[1]-z,p=>z+10-p[1]]) cell=clip(cell,f);
    for (const s of [-1,1]) {
      const poly=clip(cell,p=>s*(p[0]+p[1]-x-z-10));
      if (poly.length>=3) floors.push(poly.map(([a,b,u,v])=>[...point([a,b]),round(u*100),round(v*40)]));
    }
  }
  // Nozzle spacing and height are illustrative. Leave the through path clear.
  for (let i=1;i<=9;i++) for (const v of [.22,.78]) {
    const p=at(pad,i/10,v), q=at(pad,i/10,v<.5?.29:.71);
    if (Math.abs(heightAt(...p)-heightAt(...q))<.65) jets.push([...point(p),...point(q)]);
  }
}
const roads=[], buildings=[];
for (const id of ['-9_7','-9_8','-8_7','-8_8']) {
  const c=decodeChunk(Uint8Array.from(read('c_'+id+'.bin')).buffer);
  roads.push(...c.roads);
  buildings.push(...c.buildings);
}
const props=JSON.parse(read('bake.json')).filter(([,x,,z])=>x>-4460&&x<-3800&&z>3800&&z<4460);
function clear(x,z,r) {
  if (props.some(([,a,,b])=>Math.hypot(x-a,z-b)<r+3)) return false;
  for (const {pts:p,w} of [...roads,...buildings]) {
    let inside=false;
    for (let i=0,j=p.length-2;i<p.length;j=i,i+=2) {
      const a=p[j],b=p[j+1],dx=p[i]-a,dz=p[i+1]-b;
      if (!w && (b>z)!==(p[i+1]>z) && x<a+dx*(z-b)/dz) inside=!inside;
      if (i===0 && w) continue;
      const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
      if (Math.hypot(a+t*dx-x,b+t*dz-z)<r+(w?w/2+1:2)) return false;
    }
    if (inside) return false;
  }
  return true;
}
// Estimated planting strips on the two flanks and picnic lawns east of Mapo Bridge.
const beds=[], mats=[];
let seed=6033901;
const rand=()=> (seed=seed*16807%2147483647)/2147483647;
for (const [a,b] of [[[-4416,3998],[-4324,3925]],[[-4366,4032],[-4273,3960]],[[-4321,3916],[-4282,3885]],[[-4340,4048],[-4245,4019]],[[-4095,4055],[-3950,4165]]]) {
  for (let i=0;i<35;i++) {
    const [x,z]=mix(a,b,i/35).map(v=>v+rand()*2-1);
    if (heightAt(x,z)>5 && clear(x,z,1.6)) beds.push(point([x,z]));
  }
}
for (let i=0;i<600&&mats.length<22;i++) {
  const x=-4090+rand()*180,z=4085+(x+4090)*.76+rand()*46;
  if (z>4210 || mats.some(([a,,b])=>Math.hypot(a-x,b-z)<7) || !clear(x,z,2.2)) continue;
  const y=heightAt(x,z);
  const dx=(heightAt(x+1,z)-heightAt(x-1,z))/2, dz=(heightAt(x,z+1)-heightAt(x,z-1))/2;
  if (y<6 || y>15 || Math.hypot(dx,dz)>.105) continue;
  if ([-1.5,0,1.5].some(a=>[-1.5,0,1.5].some(b=>Math.abs(heightAt(x+a,z+b)-y-a*dx-b*dz)>.024))) continue;
  mats.push([...point([x,z]),round(dx),round(dz)]);
}
// Korean cherry trees are illustrative. Keep the path, both plaza polygons
// and views across the water open. Exclude steep banks and the bridge approach.
const trees=[], signs=[];
for (const [a,b,n] of [
  [[-4383,4043],[-4216,4021],20],
  [[-4372,3988],[-4314,3941],10],
  [[-4270,3963],[-4370,4037],14],
  [[-4109,4108],[-3982,4263],21],
]) for(let j=0;j<n;j++) {
  const [x,z]=mix(a,b,(j+rand()*.4)/n);
  const u=x+rand()*5-2.5,v=z+rand()*7-3.5;
  if (pads.some(ring=>ring.every(([px,pz],k)=>{
    const [qx,qz]=ring[(k+1)%4];
    return (qx-px)*(v-pz)-(qz-pz)*(u-px)>-3*Math.hypot(qx-px,qz-pz);
  }))) continue;
  if (!clear(u,v,2.4) || [...trees,...mats].some(([i,,k])=>Math.hypot(u-i,v-k)<6)) continue;
  const h=heightAt(u,v);
  if (h<6 || [1,-1].some(d=>Math.abs(heightAt(u+d,v+d)-h)>.48)) continue;
  trees.push([...point([u,v]),round(.84+rand()*.37)]);
}
// Seoul Hangang HQ, /www/bbsPost/17/665/detail.do?mid=604. Approximate
// pickup signs on the park side of exits 3/2 and beside the plaza steps.
// Kiosk signs reference the two existing interactive booths, not new shops.
for(const [id,x,z,yaw] of [[1,-3981,4405,.75],[2,-4021,4366,.75],[3,-4367,4045,.1],
  ...props.filter(([k])=>k===30).map(([,a,,b,yaw])=>[0,a,b,yaw])]) {
  let placed=false;
  for(let r=id?0:5;r<=14 && !placed;r+=1) for(let j=0;j<16;j++) {
    const a=yaw+j*Math.PI/8, u=x+r*Math.sin(a),v=z+r*Math.cos(a);
    if (!clear(u,v,.45) || [...trees,...mats].some(([i,,k])=>Math.hypot(u-i,v-k)<2.5)) continue;
    if (Math.abs(heightAt(u,v)-heightAt(x,z))>1.1) continue;
    signs.push([id,...point([u,v]),yaw]);
    placed=true;
    break;
  }
  if (!placed) throw Error('No clear sign location at '+x);
}
const data={source:'OpenStreetMap contributors (ODbL) relation 6033901, game terrain. Planting, signs, picnic props, nozzle layout and finishes estimated.',floors,jets,beds,mats,trees,signs};
console.log({faces:floors.length,jets:jets.length,beds:beds.length,mats:mats.length});
fs.writeFileSync('public/hanriver/yeouido-data.js','// Generated by scripts/bake-yeouido-plaza.mjs\nexport default '+JSON.stringify(data)+';\n');
