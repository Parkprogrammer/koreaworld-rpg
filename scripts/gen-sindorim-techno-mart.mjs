// The station-side office tower and the lower mall share one chunk footprint.
// Keep the podium shops and the walkable roof. See the contribution manifest
// for the public reference images and the limits of the model dimensions.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color, Vector3 } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const id = 'sindorim-techno-mart';
const {buildings} = decodeChunk(readFileSync('public/chunks/c_-16_13.bin'));
const mall = buildings[16];
if (mall.pts.length !== 56 || Math.abs(mall.pts[52]+7764.5)>0.01) throw Error('Sindorim footprint changed');
const q = Array.from({ length:28 }, (_,i) => [
  Math.round(mall.pts[2*i]*10)/10 + 7753,
  Math.round(mall.pts[2*i+1]*10)/10 - 6590
]);
const podium = 56, roof = 182;
const ivory = '#dccfc0', white = '#e4e5e2', blue = '#315580', red = '#af3637', dark = '#1b2d45';
const glow = 2, glass = 1;
const batches = ['shell','glazing','lights'].map(name => ({name, pos:[], normal:[], color:[], indices:[]}));
function quad(a, b, c, d, hex, batch = 0) {
  const {pos, normal, color, indices} = batches[batch], k = pos.length/3;
  const origin = new Vector3(...a);
  const n = new Vector3(...b).sub(origin).cross(new Vector3(...c).sub(origin)).normalize();
  const rgb = new Color(hex).toArray();
  for (const point of [a,b,c,d]) {
    pos.push(...point);
    normal.push(...n.toArray());
    color.push(...rgb);
  }
  indices.push(k,k+1,k+2,k,k+2,k+3);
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

// The protruding north corner is on the station forecourt. Its long edge
// supplies the direction for both the glass curtain and the office roof.
const axis = frame(q[26],q[27]), width = axis.w, depth = 37.5;
const corner = (a,b) => [q[26][0]-axis.nz*a-axis.nx*b, q[26][1]+axis.nx*a-axis.nz*b];
const corners = [q[26],q[27],corner(width,depth),corner(0,depth)];
axis.box(0,width,podium,roof,-depth,0,dark);
const bronze = '#b28c6e', reveal = '#493f48';
const panes = ['#365b83','#3c678f','#336296','#3a6493','#406993','#4c7397'];
const levels = 27, dy = (roof-8-podium)/levels;
const top = roof-8;
// Adjacent offices sometimes share a light schedule. Hash once at generation
// time rather than repeating a diagonal checkerboard or running a night tick.
function occupied(seed) {
  let x = Math.imul(seed ^ (seed >>> 16),0x7feb352d);
  x = Math.imul(x ^ (x >>> 15),0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
for (let side=0;side<4;side++) {
  const {w,box,panel} = frame(corners[side],corners[(side+1)%4]);
  const unit = w/8;
  // Tall blue panes. The bronze centre joint and dark transfer bands wrap
  // all four elevations. Leave the street storefront in the streamed mesh.
  panel(0,w,4.8,roof,0.25,blue,glass);
  for (let i=-12;i<levels;i++) {
    const floor = i<0 ? (podium-5)/12 : dy;
    const y = podium+i*floor;
    for (let j=0;j<8;j++) {
      const x = j*unit;
      const floorSeed = ((i+13)*4+side)*32;
      const activity = 0.08+occupied(floorSeed)*0.45;
      const shared = occupied(floorSeed+1+Math.floor(j/2))<activity;
      const lit = occupied(floorSeed+8+j)<0.58 ? shared : occupied(floorSeed+16+j)<activity;
      panel(x,x+unit,y+0.4,y+floor-0.55,0.37,
        panes[(i+12+j*2+side)%panes.length],lit ? glow : glass);
    }
    panel(0,w,y+0.05,y+0.19,0.37,'#6988a2',glass);
    if ((i+12)%9===0) {
      box(-0.6,w+0.6,y,y+1.25,0,0.67,reveal);
      panel(0,w,y+0.21,y+0.38,0.72,bronze);
    }
  }
  for (let j=1;j<24;j++) {
    if (j===12) continue;
    const x = w*j/24;
    panel(x-0.05,x+0.05,5,top,0.48,j%3 ? '#7891a8' : '#a7a99f');
  }
  box(w/2-0.47,w/2+0.47,4.8,roof,-0.08,0.71,bronze);
  box(-0.19,0.19,4.8,roof,-0.16,0.55,reveal);
  box(w-0.19,w+0.19,4.8,roof,-0.16,0.55,reveal);
  box(0,w,top,top+1.35,0,0.66,dark);
  panel(0,w,top+1.35,roof,0.34,'#526f86',glass);
  for (let j=0;j<8;j++) {
    const x = j*unit;
    panel(x+0.38,x+unit-0.38,top+2,roof-1.15,0.47,dark);
    for (let k=0;k<4;k++) {
      const b = top+2.5+k;
      panel(x+0.38,x+unit-0.38,b,b+0.29,0.59,'#7890a4');
    }
  }
  box(-0.28,w+0.28,roof-0.93,roof,-0.3,0.8,'#b7c2c8');
}

// Panel the existing retail podium in warm stone and blue glass. The tower
// already covers the final four edges. Miter the rest to the streamed outline.
const edges = q.map((p,i) => frame(p,q[(i+1)%q.length]));
function offset(i,d,y) {
  const {nx,nz} = edges[i], prev = edges[(i+q.length-1)%q.length];
  const s = d/Math.max(0.3,1+nx*prev.nx+nz*prev.nz);
  return [q[i][0]+s*(nx+prev.nx),y,q[i][1]+s*(nz+prev.nz)];
}
for (let i=1;i<25;i++) {
  const {w,panel,box} = edges[i];
  const band = (b,t,d,c) => quad(offset(i,d,b),offset(i,d,t),offset(i+1,d,t),offset(i+1,d,b),c);
  band(4.8,podium,0.18,ivory);
  band(4.8,6.2,0.29,reveal);
  band(podium-1.2,podium,0.25,white);
  for (const y of [14.5,25.2,35.9]) band(y,y+0.86,0.32,red);
  if (w<5) continue;
  const count = Math.max(2,Math.round(w/3.9));
  for (let j=1;j<count;j++) {
    const x = w*j/count;
    panel(x-0.055,x+0.055,6.3,podium-1.25,0.23,'#bbb4aa');
  }
  for (let j=1;j<12;j++) {
    const y = 5+j*4.13;
    panel(0.18,w-0.18,y,y+0.105,0.24,'#b0a8a2');
  }
  // Paired atrium glazing, broad pale frames and deep vertical reveals.
  function atrium(center,span) {
    const l = center-span/2, r = center+span/2;
    panel(l,r,6.2,53.1,0.26,'#28496e',glass);
    for (let j=0;j<11;j++) {
      const y = 6.24+j*4.25;
      panel(l,r,y+0.29,y+4.15,0.29,panes[(j+i)%6],j%4===0 ? glow : glass);
      panel(l,r,y,y+0.25,0.31,white);
    }
    for (const x of [l,center,r]) box(x-0.34,x+0.34,6.2,53.5,0.08,0.68,white);
    for (const x of [l+span/4,r-span/4]) panel(x-0.065,x+0.065,6.2,53.1,0.31,'#829aaf');
    box(l-0.34,r+0.34,53.1,53.65,0.1,0.72,white);
  }
  if (i===1) {
    atrium(23,16);
    atrium(w-18,13);
    for (const x of [39,50,61,72,83]) {
      box(x-0.57,x+0.57,6.2,45,0.1,0.72,'#b4a59a');
      panel(x-0.32,x+0.32,6.2,45,0.79,ivory);
    }
    for (let j=0;j<5;j++) {
      const x = 39+j*11;
      for (const y of [8.1,18.1,28.1]) {
        panel(x+1.3,x+9.7,y,y+3,0.26,reveal);
        panel(x+1.3,x+9.7,y+0.2,y+2.9,0.28,'#5c7c96',j%2 ? glass : glow);
      }
    }
    box(37.9,84.1,44.4,45.25,0.05,1.1,white);
    box(34.4,87.6,5.05,5.8,0.04,2.3,'#728d9a');
  } else if (i===20 || i===4 || i===14) {
    atrium(w/2,Math.min(11,w*0.37));
    for (let j=1;j<4;j++) for (const x of [0.11*w,0.89*w]) {
      const y = 7+j*9;
      panel(x-1.85,x+1.85,y,y+4.9,0.27,'#567693',glass);
    }
  } else if (w>8) {
    for (let j=0;j<5;j++) {
      const y = 8+j*8.1;
      panel(w*0.28,w*0.72,y,y+3.2,0.28,'#557594',glass);
    }
  }
}
const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const attr = (a,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
const scale = 160;
for (const [i,{name,pos,normal,color,indices}] of batches.entries()) {
  const mat = doc.createMaterial(name).setRoughnessFactor(i===0 ? 0.64 : 0.33).setMetallicFactor(i===0 ? 0.08 : 0.24);
  if (i===glow) mat.setEmissiveFactor([0.43,0.42,0.38]);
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
