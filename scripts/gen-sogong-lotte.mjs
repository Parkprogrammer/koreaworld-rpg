// Euljiro 1-ga. Work in chunk coordinates until export, with zero yaw.
// The original two outlines still drive doors, shop fronts and ground collision.
// Photo and map references, inferred heights: contributions/assets/sogong-lotte.json.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector3, ShapeUtils, Vector2 } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const id='sogong-lotte', origin=[267,128];
const chunk=decodeChunk(readFileSync('public/chunks/c_0_0.bin'));
const outline=(n,x)=>{
  const b=chunk.buildings.find(b=>b.pts.length===2*n && Math.abs(b.pts[0]-x)<.02);
  if (!b) throw Error('Check the Sogong-dong footprints');
  return Array.from({length:n},(_,i)=>[b.pts[i*2],b.pts[i*2+1]].map(v=>Math.round(v*10)/10));
};
const north=outline(67,364.8), south=outline(6,357.1);
const stone='#c1b4a2', sandstone='#dacbb7', fin='#ccd0cf', silver='#acb5bc', bronze='#8a694e';
const dark='#22313f', ink='#1e272f', glow=2, glass=1;
const batches=['cladding','glass','lights'].map(name=>({name,pos:[],normal:[],color:[],indices:[]}));
function quad(a,b,c,d,hex,batch=0){
  const {pos,normal,color,indices}=batches[batch], k=pos.length/3;
  const o=new Vector3(...a), n=new Vector3(...b).sub(o).cross(new Vector3(...c).sub(o)).normalize();
  if (!n.lengthSq()) throw Error('degenerate face');
  const rgb=new Color(hex).toArray();
  for (const p of d?[a,b,c,d]:[a,b,c]) {
    pos.push(p[0]-origin[0],p[1],p[2]-origin[1]);
    normal.push(...n.toArray());
    color.push(...rgb);
  }
  indices.push(k,k+1,k+2);
  if (d) indices.push(k,k+2,k+3);
}
// Each frame runs from left to right as viewed from outside. Positive depth points out.
function frame([x,z], [u,v]) {
  const w = Math.hypot(u-x,v-z), tx = (u-x)/w, tz = (v-z)/w;
  const pt = (a,y,d=0) => [x + tx*a + tz*d, y, z + tz*a - tx*d];
  function panel(l,r,b,t,d,hex,batch,top=d) {
    quad(pt(l,b,d),pt(l,t,top),pt(r,t,top),pt(r,b,d),hex,batch);
  }
  function box(l,r,b,t,i,o,hex) {
    panel(l,r,b,t,o,hex);
    panel(r,l,b,t,i,hex);
    quad(pt(l,b,i),pt(l,t,i),pt(l,t,o),pt(l,b,o),hex);
    quad(pt(r,b,o),pt(r,t,o),pt(r,t,i),pt(r,b,i),hex);
    quad(pt(l,t,i),pt(r,t,i),pt(r,t,o),pt(l,t,o),hex);
    quad(pt(l,b,o),pt(r,b,o),pt(r,b,i),pt(l,b,i),hex);
  }
  return {w,pt,panel,box, nx:tz, nz:-tx};
}

function roof(ring,h,tint) {
  const pt=i=>[ring[i][0],h,ring[i][1]];
  for(const [a,b,c] of ShapeUtils.triangulateShape(ring.map(p=>new Vector2(...p)),[]))
    quad(pt(a),pt(c),pt(b),null,tint);
}

// Two offset slabs. The western Main Tower has narrower silver ribs.
// The Executive Tower has broad dark paired bays above a stone string course.
const world=frame([0,0],[1,0]);
const panes=['#384b61','#415671','#4b6178','#3f5271','#374e67','#405471'];
function hotel(lo,hi,z,Z,top,lift,liftRight,highest,main){
  const upper=top-18, stories=main?27:26, bays=main?19:14;
  const pitch=(upper-20)/stories;
  world.box(lo,hi,17,top,-Z,-z,dark);
  for(const [side,f] of [frame([lo,z],[hi,z]),frame([hi,Z],[lo,Z])].entries()){
    const {w,panel,box}=f, span=(w-5)/bays;
    for(const u of [0,w-2.5]) box(u,u+2.5,18,top,-.45,.44,silver);
    for(let k=0;k<stories;k++){
      const y=20+k*pitch;
      panel(2.5,w-2.5,y,y+.84,.08,ink,glass);
      for(let j=0;j<bays;j++){
        const x=2.5+j*span;
        const seed=(j*31+k*17+k*j*7+side*11+(main?5:0))%89;
        panel(x,x+span,y+.84,y+pitch-.12,.10,panes[seed%panes.length],seed<12?glow:glass);
      }
    }
    for(let j=0;j<=bays;j++){
      const x=2.5+j*span, r=main?.31:.39;
      box(x-r,x+r,18.5,upper,-.16,.63,main?fin:silver);
      panel(x-r,x-r+.12,20,upper,.65,'#86909b');
    }
    const count=main?10:7, unit=(w-5)/count;
    for(let k=0;k<4;k++){
      const y=upper+k*3.5;
      panel(2.5,w-2.5,y,y+3.5,.05,'#273646',glass);
      for(let j=0;j<count;j++){
        const x=2.5+j*unit;
        panel(x,x+unit,y+.75,y+3.26,.12,'#33475e',(k*19+j*11+side*5)%13<4?glow:glass);
        panel(x+unit/2-.09,x+unit/2+.09,y,y+3.5,.16,dark);
      }
    }
    for(let j=0;j<=count;j++){
      const x=2.5+j*unit;
      box(x-.59,x+.59,upper,top-3,-.2,.67,main?silver:fin);
    }
    for(const y of [upper,top-4]) box(0,w,y-.33,y+.27,-.1,.66,silver);
    box(0,w,top-3.8,top,-.3,.48,fin);
    for(let j=1;j<20;j++) panel(w*j/20-.05,w*j/20+.05,top-3.8,top,.51,'#85919b');
    panel(0,w,top-.38,top-.08,.5,'#e7d6b9',glow);
  }
  for(const {panel,w,box} of [frame([hi,z],[hi,Z]),frame([lo,Z],[lo,z])]){
    box(0,w,18,top,-.15,.3,silver);
    for(let i=1;i<6;i++) panel(w*i/6-.06,w*i/6+.06,19,upper,.38,'#879098');
    for(let i=0;i<stories;i++) panel(0,w,20+i*pitch,20.08+i*pitch,.36,'#8c969d');
    panel(.9,w-.9,upper,top-4,.45,dark,glass);
    for(let i=0;i<4;i++)panel(.9,w-.9,upper+i*3.5,upper+i*3.5+.21,.5,'#48505c');
    panel(0,w,top-.38,top-.08,.42,'#e7d6b9',glow);
  }
  world.box(lift,liftRight,top,highest,-(z+18),-(z+4),silver);
  for(const f of [frame([lift,z+4],[liftRight,z+4]),frame([liftRight,z+18],[lift,z+18])]){
    f.panel(1.3,f.w-1.3,top+.7,highest-.7,.05,ink);
    for(let i=1;i<=7;i++) f.panel(1.3,f.w-1.3,top+.55+i*.5,top+.7+i*.5,.13,silver);
    f.box(0,f.w,highest-.31,highest,-.2,.25,fin);
  }
}
hotel(190,261,125,146,132.3,208,232,138,true);
hotel(261,328,109,131,130,281,299,135,false);

// Follow the survey outline through the curved Namdaemun-ro corner. A mitred
// band shares its vertices with both neighbouring faces around each turn.
function cladding(path,open,draw){
  const frames=path.slice(0,open?-1:path.length).map((p,i)=>frame(p,path[(i+1)%path.length]));
  function point(i,y,d){
    const n=frames.length;
    const a=frames[(i+n-1)%n], b=frames[i%n];
    const k=d/Math.max(.36,1+a.nx*b.nx+a.nz*b.nz);
    const [x,z]=path[i%path.length];
    return [x+(a.nx+b.nx)*k,y,z+(a.nz+b.nz)*k];
  }
  frames.forEach((f,i)=>{
    const band=(b,t,d,tint,batch)=>quad(point(i,b,d),point(i,t,d),point(i+1,t,d),point(i+1,b,d),tint,batch);
    draw({...f,band},i);
  });
}

// The separate southern retail wing retains its chunk roof. Close the top
// of the northern retail wing over the lower hotel podium only.
const retail=[[305.7,115.5],...north.slice(35),...north.slice(0,4)];
roof(retail,56.5,'#858483');
function retailFront({w,panel,box,band},i){
  band(4.8,56.5,.24,stone);
  band(6,12.5,.32,'#47505a',glass);
  band(12.5,13.7,.45,sandstone);
  for(const y of [13.7,21,28.3,35.6,42.9,50.2]){
    band(y,y+.19,.38,'#87786c');
    band(y+.19,y+.39,.38,sandstone);
  }
  band(48.3,52.1,.45,'#536068',glass);
  band(52.1,54.9,.38,sandstone);
  band(54.9,55.2,.47,'#dfc092',glow);
  band(55.2,56.5,.4,bronze);
  if(w<5) {
    if(i%3===0) panel(0,w,6.2,12.35,.47,'#b6a47d',glow);
    if(i%4===0) panel(0,w,48.6,51.8,.55,'#aca17f',glow);
    return;
  }
  const count=Math.max(1,Math.round(w/14)),unit=w/count;
  for(let j=0;j<count;j++){
    const x=unit*j, u=x+unit/2;
    for(let k=0;k<3;k++){
      const l=x+unit*k/3;
      panel(l+.18,l+unit/3-.18,6.3,12.1,.51,'#96866d',k===0?glass:glow);
      panel(l+.18,l+unit/3-.18,48.6,51.8,.54,'#aa9f8a',(j+k)%3===0?glow:glass);
    }
    box(u-1.58,u+1.58,14.4,47.6,.21,.68,sandstone);
    panel(u-1.19,u+1.19,16.9,45.4,.72,'#4f4b48');
    for(let k=0;k<7;k++){
      const y=17.4+4*k;
      panel(u-.87,u+.87,y,y+3.51,.77,k%2?'#8c7859':'#a28d72',k%3===0?glass:glow);
    }
    for(const a of [u-1.5,u+1.5]) box(a-.11,a+.11,15,47,.65,.9,bronze);
    box(u-1.88,u+1.88,45.4,46.4,.65,1.12,sandstone);
    box(u-1.88,u+1.88,15.8,16.9,.65,1.12,bronze);
    panel(x-.06,x+.06,13.6,48.2,.49,'#938574');
  }
}
cladding(retail,false,retailFront);
cladding(south,false,retailFront);

// West wing and lower hotel galleries. Keep the original ground floor.
cladding(north,false,({band,panel,w,box},i)=>{
  if(i<3||i>34)return;
  band(4.8,19,.18,'#866a58');
  band(5,10.5,.24,'#634e43');
  band(10.5,16.8,.24,'#705b4c');
  band(17.8,18.17,.34,'#e3ae73',glow);
  band(18.17,19,.28,stone);
  if(w<4)return;
  const n=Math.ceil(w/4.3),u=w/n;
  for(let k=0;k<n;k++){
    const x=k*u;
    panel(x+.19,x+u-.19,5.6,9.85,.34,'#a38869',(k+i)%3===0?glass:glow);
    panel(x+.19,x+u-.19,11.2,16.4,.34,'#49525a',(k+i)%4===1?glow:glass);
    panel(x+u/2-.06,x+u/2+.06,5.5,16.4,.45,dark);
  }
  box(0,w,10.14,10.56,.18,.81,bronze);
});
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const attr = (a,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
const scale = 160;
for (const [i,{name,pos,normal,color,indices}] of batches.entries()) {
  const mat = doc.createMaterial(name).setRoughnessFactor(i===0 ? 0.64 : 0.33).setMetallicFactor(i===0 ? 0.08 : 0.24);
  if (i===glow) mat.setEmissiveFactor([0.71,0.48,0.235]);
  if (pos.some(v => !(Math.abs(v*scale)<32767)) || pos.length/3>65535) throw Error('quantization overflow');
  const primitive = doc.createPrimitive().setMaterial(mat)
    .setIndices(attr(new Uint16Array(indices),'SCALAR'))
    .setAttribute('POSITION',attr(Int16Array.from(pos,v => Math.round(v*scale))))
    .setAttribute('NORMAL',attr(Int8Array.from(normal,v => Math.round(v*127))).setNormalized(true))
    .setAttribute('COLOR_0',attr(Uint8Array.from(color,v => Math.round(v*255))).setNormalized(true));
  scene.addChild(doc.createNode(id+'-'+name).setScale([1/scale,1/scale,1/scale])
    .setMesh(doc.createMesh().addPrimitive(primitive)));
}
await new NodeIO().registerExtensions([KHRMeshQuantization]).write('public/models/heroes/'+id+'.glb',doc);
console.log(id,batches.map(b=>b.indices.length/3).join(' + '),'triangles');
