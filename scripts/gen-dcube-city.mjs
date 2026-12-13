// D-Cube City, Sindorim. Keep the street shops, doors, roof and terrain in
// the city chunk. Origins, reference views and estimates are in the manifest.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector2, ShapeUtils } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const id = 'dcube-city', podium = 40;
const building = decodeChunk(readFileSync('public/chunks/c_-16_12.bin')).buildings[42];
if (building.pts.length !== 238 || Math.abs(building.pts[0]+7829.7)>.01) throw Error('Check Sindorim footprint');
const q = Array.from({length:119}, (_, i) => [
  Math.round(building.pts[2*i]*10)/10+7800, Math.round(building.pts[2*i+1]*10)/10-6400
]);
// The exposed east arc follows the survey, including the two notches. The
// eight points across the hidden northwest arc are an estimate over the mall.
const east = [13,18,22,26,29,30,31,32,36,40,44,49,54,59,64,69,74,78,82,83,85];
const tower = [...east,111,112].map(i=>q[i]).concat([
  [-13.9,-20.2],[-12.4,-24.9],[-10,-29.1],[-6.8,-33],[-3.2,-36.1],[.9,-38.5],[5.4,-40.3],[10,-41.2]
]);
const hall = q.slice(93,110);
const stone = '#eeeae2', trim = '#bec7c9', charcoal = '#162938';
const glow = 2, glass = 1;
const batches = ['masonry','glazing','offices'].map(name=>({name,pos:[],normal:[],color:[],indices:[]}));
function rgb(hex) {
  return new Color(hex).toArray();
}
function cap(points,h,hex) {
  const g=batches[0], k=g.pos.length/3;
  for(const [x,z] of points) {
    g.pos.push(x,h,z); g.normal.push(0,1,0); g.color.push(...rgb(hex));
  }
  for(const [a,b,c] of ShapeUtils.triangulateShape(points.map(p=>new Vector2(...p)),[])) {
    g.indices.push(k+a,k+c,k+b);
  }
}

// All panels on a bend share corner offsets. Compute once in the horizontal
// plane to keep the aluminium bands continuous even on the concave returns.
function walls(points, visit) {
  const n=points.length;
  const edges=points.map(([x,z],i)=>{
    const [u,v]=points[(i+1)%n], w=Math.hypot(u-x,v-z);
    return {x,z,nx:(v-z)/w,nz:(x-u)/w,w};
  });
  for(const [i,p] of edges.entries()){
    const a=edges[(i+n-1)%n], d=Math.max(.65,1+a.nx*p.nx+a.nz*p.nz);
    p.dx=(a.nx+p.nx)/d; p.dz=(a.nz+p.nz)/d;
  }
  for(const [i,p] of edges.entries()){
    const next=edges[(i+1)%n], {nx,nz,w}=p;
    const at=(s,y,d)=>{
      const t=s/w;
      return [(1-t)*(p.x+p.dx*d)+t*(next.x+next.dx*d), y, (1-t)*(p.z+p.dz*d)+t*(next.z+next.dz*d)];
    };
    function panel(lo,hi,depth,c,kind=0,l=0,r=w,top=c) {
      const g=batches[kind], k=g.pos.length/3;
      for(const [s,y,col] of [[l,lo,c],[l,hi,top],[r,hi,top],[r,lo,c]]) {
        g.pos.push(...at(s,y,depth));g.color.push(...rgb(col));
        g.normal.push(nx,0,nz);
      }
      g.indices.push(k,k+1,k+2,k,k+2,k+3);
    }
    visit(i,w,panel);
  }
}

let seed=662;
const rand=()=> (seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
function mullions(w,panel,bottom,top,d,spacing) {
  const count=Math.max(1,Math.round(w/spacing));
  for(let i=0;i<count;i++){
    const u=w*i/count;
    panel(bottom,top,d,'#233a42',0,u,u+.115);
  }
}

// Dark glass folds back at both reveals. A continuous charcoal back plate
// leaves fine shadows between blue-green panes. Offices form uneven clusters.
const pitch=(182-podium)/32;
walls(tower,(i,w,panel)=>{
  const recess=[4,5,6,18,19,21].includes(i);
  panel(podium,189,0,charcoal,glass);
  for(let k=0;k<32;k++){
    const y=podium+k*pitch;
    const tint=recess ? '#305669' : (k<17 ? '#497d90' : '#52859d');
    panel(y+.15,y+pitch-.08,.065,tint,glass,0,w,recess ? '#41667a':'#719ba6');
    panel(y+.28,y+1.32,.12,k===17||k===18 ? '#183744':'#396077',glass);
    panel(y+1.32,y+1.48,.14,'#82a1a9');
    if(w>2 && rand()<.29) {
      const first=rand()<.45, full=rand()<.4;
      const left = full || first ? .08 : w/2;
      const right = (full || !first ? w : w/2) - .08;
      panel(y+1.56,y+pitch-.22,.16,'#749baa',glow,left,right);
    }
  }
  mullions(w,panel,podium,189,.205,1.72);
  panel(182,187.8,.055,'#32566c',glass,0,w,'#7396a9');
  for(let j=0;j<4;j++) panel(185.1+j*.72,185.3+j*.72,.128,'#7194a1');
  panel(188.25,189,.13,trim);
});
cap(tower,189,'#92a3a8');

// The theatre projects above the mall. Three ribbons of warm folded metal
// wrap its upper levels, separated by glazed reveals visible from the railway.
walls(hall,(i,w,panel)=>{
  panel(40,56,0,'#324452',glass);
  for(const [a,b] of [[40,43.4],[44,47.5],[48.6,56]]){
    panel(a,b,.21,'#aa9786',0,0,w,'#ddcec0');
    panel(a,a+.29,.225,'#78695e');
    for(let k=1;k<(b-a)/.7;k++) panel(a+k*.7,a+k*.7+.07,.26,'#97867d');
  }
  for(let j=0;j<w;j+=2.24) panel(40,56,.31,'#93857c',0,j,j+.078);
  if(i%4===1) panel(47.65,48.48,.09,'#bfa689',glow);
});
cap(hall,56,'#a8a5a1');

// The original street facade is deliberately exposed below 4.8 m. Thin
// ledges and recessed horizontal glazing on the retail wings contrast with
// the continuous tower glass and the green curtain wall of the central bay.
const perimeter=[...Array.from({length:13},(_,i)=>i),...east,...Array.from({length:33},(_,i)=>86+i)];
walls(perimeter.map(i=>q[i]),(index,w,panel)=>{
  const i=perimeter[index], wrap=i>=13&&i<85;
  const d = wrap ? .29 : .16;
  panel(4.8,40,d,charcoal,glass);
  if(w<.52) return;
  if(wrap || (i>=85&&i<93)){
    const start=wrap?4.8:15;
    if(!wrap){
      panel(4.8,15,d+.16,stone);
      for(let u=1;u+2.5<w;u+=4.8) panel(8.6,12.3,d+.25,'#697477',0,u,u+2.5);
    }
    for(let j=0;j<7;j++) {
      const y=4.8+j*5;
      if(y+5<=start) continue;
      panel(Math.max(start,y+.13),y+4.87,d+.04,'#3b697b',glass,0,w,'#75a39f');
      panel(Math.max(start,y+.13),y+1.42,d+.095,j===3||j===6?'#193447':'#365763',glass);
      if(w>2&&rand()<.33) panel(y+1.7,y+4.68,d+.11,'#699a9b',glow,.2,w-.2);
    }
    mullions(w,panel,start,39.95,d+.16,1.6);
    return;
  }
  const theatre=i>=93 && i<109;
  const bands=theatre ? [[4.8,10],[12.8,16],[19,22.3],[25,28.5],[32.2,39.9]]
                      : [[4.8,14],[17.6,21.1],[24.6,28.1],[31,39.9]];
  for(const [j,[a,b]] of bands.entries()){
    const colour=theatre&&j===4?'#b9aba0':stone;
    panel(a,b,d+.13,colour);
    panel(a,a+.24,d+.18,trim);
    if(w>3) for(let y=a+1.06;y<b-.1;y+=1.06) panel(y,y+.058,d+.17,'#b6b4ad');
    if(j===0) continue;
    const y=bands[j-1][1];
    panel(y+.17,a-.26,d+.025,'#416374',(i+j)%5===0?glow:glass);
    mullions(w,panel,y,a,d+.08,1.97);
  }
});
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const attr = (a,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
const scale = 160;
for (const [i,{name,pos,normal,color,indices}] of batches.entries()) {
  const mat = doc.createMaterial(name).setRoughnessFactor(i===0 ? 0.64 : 0.33).setMetallicFactor(i===0 ? 0.08 : 0.24);
  if (i===glow) mat.setEmissiveFactor([0.53,0.45,0.31]);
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
