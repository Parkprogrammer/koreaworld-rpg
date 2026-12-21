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
  // Central group of vertical sprays, rather than two rows of garden arches.
  // Radius, placement and operating heights are illustrative.
  if(pad===pads[1]) for(let i=0;i<31;i++){
    const a=i*Math.PI*2/(i<20?20:10),r=i<20?3.9:i<30?1.95:0;
    const [x,z]=[-4328,3962]; // flatter patch within the centre of the lower terrace
    jets.push([...point([x+Math.sin(a)*r,z+Math.cos(a)*r]),i<20?1.35:i<30?2.35:3.9]);
  }
}
// Terraces are visual stone nosings on the existing sloping ground.
// Preserve the flat centre crossing and keep each reveal below one riser.
const stones=[];
for(const pad of pads){
  const count=pad===pads[0]?5:10;
  for(let i=0;i<count;i++) {
    const u=(i+.5)/count;
    for(const side of [0,1]){
      const pt=(offset,d)=>point(at(pad,u+offset/count,side?1-d:d));
      const taper=(i+side)%3!==0;
      for(let row=0;row<5;row++){
        const d=.012+row*.022, w=taper?.456-row*.039:.45;
        const base=side===1?0xc4b49e:0xd1c4b2;
        stones.push([base,pt(-w,d),pt(w,d),pt(w,d+.021),pt(-w,d+.021)]);
      }
    }
    if(i%2 && (count===5 || Math.abs(u-.59)>.13)) {
      const v=i%4===1?.29:.72;
      stones.push([0xb4a998,...[[-.28,0],[.28,0],[.19,.025],[-.28,.025]].map(([a,b])=>point(at(pad,u+a/count,v+b)))]);
    }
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
function placeMat(x,z,spacing) {
  if (z>4210 || mats.some(([a,,b])=>Math.hypot(a-x,b-z)<spacing) || !clear(x,z,2.2)) return;
  const y=heightAt(x,z);
  const dx=(heightAt(x+1,z)-heightAt(x-1,z))/2, dz=(heightAt(x,z+1)-heightAt(x,z-1))/2;
  if (y<6 || y>15 || Math.hypot(dx,dz)>.105) return;
  if ([-1.5,0,1.5].some(a=>[-1.5,0,1.5].some(b=>Math.abs(heightAt(x+a,z+b)-y-a*dx-b*dz)>.024))) return;
  mats.push([...point([x,z]),round(dx),round(dz)]);
}
for(let i=0;i<600 && mats.length<22;i++){
  const x=-4090+rand()*180;
  placeMat(x,4085+(x+4090)*.76+rand()*46,7);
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
// Seoul Media Hub photo 2008853: cantilevered circular shade sails.
const shades=[];
for(const [x,,z] of mats){
  if(shades.length===11) break;
  for(let j=0;j<12;j++){
    const a=j*Math.PI/6+.35, u=x+2.2*Math.cos(a),v=z+2.2*Math.sin(a);
    if(!clear(u,v,.7) || trees.some(([a,,b])=>Math.hypot(x-a,z-b)<5)) continue;
    if(Math.abs(heightAt(u,v)-heightAt(x,z))>.38) continue;
    shades.push([...point([u,v]),x,z]);
    break;
  }
}
// Scattered bank trees leave gaps towards Mapo Bridge. Keep the civic
// footpath across the plaza unobstructed. All visitors are visual estimates.
const bank=[],waders=[];
for(const [a,b,n] of [
  [[-4422,3994],[-4323,3914],22], [[-4322,3909],[-4280,3880],9],
  [[-4256,3953],[-4223,3922],9], [[-4104,4054],[-3910,4170],36],
  [[-4082,4081],[-3927,4193],22]
]) for(let j=0;j<n;j++){
  const [x,z]=mix(a,b,j/n).map(v=>v+rand()*6-3);
  if(!clear(x,z,1.25) || heightAt(x,z)<5.6 || [...trees,...bank,...mats].some(([u,,v])=>Math.hypot(x-u,z-v)<5))continue;
  bank.push([...point([x,z]),round(.8+rand()*.72)]);
}
for(const pad of pads) for(let i=0;i<(pad===pads[0]?7:15);i++){
  const [a,b]=at(pad,.12+.76*rand(),.19+.62*rand());
  for(let j=0;j<2+i%3;j++){
    const x=a+2.7*Math.sin(j*2.1+i),z=b+1.65*Math.cos(j*2.1+i);
    if(Math.hypot(x+4328,z-3962)<4.6 || heightAt(x,z)<5 || waders.some(([u,,v])=>Math.hypot(u-x,v-z)<1.3)) continue;
    waders.push([...point([x,z]),round(Math.atan2(a-x,b-z)),round(.84+rand()*.25)]);
  }
}
// Smaller groups between the canopy rows, away from their posts.
for(let i=0;i<300 && mats.length<37;i++) {
  const x=-4020+rand()*72,z=4148+(x+4020)*.78+rand()*29;
  if([...trees,...bank].some(([u,,v])=>Math.hypot(u-x,v-z)<2.8) ||
      shades.some(([u,,v])=>Math.hypot(u-x,v-z)<2.5)) continue;
  placeMat(x,z,4.6);
}
const data={source:'OpenStreetMap contributors (ODbL) relation 6033901, game terrain. Planting, signs, picnic props, nozzle layout and finishes estimated.',floors,jets,beds,mats,trees,signs,stones,shades,bank,waders};
console.log({faces:floors.length,jets:jets.length,beds:beds.length,mats:mats.length});
fs.writeFileSync('public/hanriver/yeouido-data.js','// Generated by scripts/bake-yeouido-plaza.mjs\nexport default '+JSON.stringify(data)+';\n');
