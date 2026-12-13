// node scripts/gen-asem-tower.mjs
// ASEM Tower, Bongeunsa Station. Exterior only. Keep the existing worker
// footprint, ground-level spaces and roof. Sources in the asset manifest.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const { buildings } = decodeChunk(readFileSync('public/chunks/c_14_11.bin'));
const tower = buildings.filter(b => b.h === 171.3 && b.pts.length === 92);
if (tower.length !== 1) throw Error('ASEM footprint changed');
const { pts, h } = tower[0];
const points = Array.from({ length: pts.length / 2 }, (_, i) => [pts[2*i], pts[2*i+1]]);
const centroid = axis => points.reduce((s, p) => s + p[axis] / points.length, 0);
const x0 = centroid(0), z0 = centroid(1);

// Keep both curved ends and merge almost collinear facets. Bridge the
// sub-metre jag in the south-west curtain wall so the mitres cannot fold.
// The original 46 points are still used to place the facade and test fit.
const perimeter = points.map(([x,z], i) => ({ x: x-x0, z: z-z0, i }))
  .filter(p => ![8,11,15,16,17,18,25,28,31,32,33,37].includes(p.i));
const count = perimeter.length;
for (let i = 0; i < count; i++) {
  const p = perimeter[i], q = perimeter[(i+1)%count];
  const w = Math.hypot(q.x-p.x,q.z-p.z);
  Object.assign(p,{w, nx:(q.z-p.z)/w, nz:(p.x-q.x)/w});
}
for (let i = 0; i < count; i++) {
  const p = perimeter[i], q = perimeter[(i+count-1)%count];
  const d = 1 + p.nx*q.nx + p.nz*q.nz;
  // Pull the cladding in over the short southwest recess so even the
  // outermost trim passes within 0.7 m of the existing wall.
  const depth = p.i === 30 || p.i === 34 ? .62 : 1;
  p.mx = depth*(p.nx+q.nx)/d;
  p.mz = depth*(p.nz+q.nz)/d;
}

const batches = [0,1].map(() => ({positions:[],normals:[],colors:[],indices:[]}));
const color = c => new Color(c);
const roof = h - .14, base = 4.88, start = 8.7, pitch = (roof-4.5-start)/38;
let seed = 9709;
const random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
for (let e = 0; e < count; e++) {
  const p = perimeter[e], q = perimeter[(e+1)%count];
  const {i,w,nx,nz} = p;
  // Every row uses the intersection between the offset walls. Interpolate
  // across that same row so that even the last vertical join follows the bend.
  const at = (s,y,d) => {
    const t = s/w;
    return [
      (1-t)*(p.x+d*p.mx) + t*(q.x+d*q.mx), y,
      (1-t)*(p.z+d*p.mz) + t*(q.z+d*q.mz)
    ];
  };
  function rect(a,b,l,r,d,bottom,top=bottom,lit=false) {
    const g = batches[+lit], k = g.positions.length/3;
    for (const [s,y,c] of [[l,a,bottom],[l,b,top],[r,b,top],[r,a,bottom]]) {
      g.positions.push(...at(s,y,d));
      g.normals.push(nx,0,nz);
      g.colors.push(...c.toArray());
    }
    g.indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const band = (a,b,d,lo,hi) => rect(a,b,0,w,d,color(lo),color(hi || lo));
  const west = i===0 || i>=40;
  const north = i>=1 && i<13;
  const side = i===1 || i===2 || i===12 || i===20 || i===22 || i===44;
  const bright = west || i===22;
  const topTrim = bright ? '#e2e3df' : side ? '#9cbed7' : '#b6c7ce';
  const lowerTrim = bright ? '#9ca8af' : side ? '#6387aa' : '#768fa3';
  // Two storeys behind a dark glazed lobby, with a silver reveal.
  band(base,start,.15,'#263644','#516269');
  band(start-.51,start-.12,.30,lowerTrim,topTrim);
  band(start-.12,start,.26,'#364859');
  // Daylight is baked into vertex tints. The glass behind the horizontal
  // spandrels is continuous, also under the short panels on the curved ends.
  band(start,roof,.142,bright?'#273b55':'#243a52',bright?'#718897':'#7d98ac');
  const bays = Math.max(1,Math.round(w/1.64));
  for (let j=0;j<bays;j++) {
    const x = j*w/bays;
    if (w<.55) continue;
    rect(base,roof-.26,x,x+(j ? .066 : .104),.243,color('#30425a'),color('#6c879b'));
  }
  const trim = side ? 1.05 : west ? 1.56 : 1.28;
  // The taller slab has office bands up to the plant floor. Continue the
  // existing solid mass over the lower wing with shaded louvres.
  const floors = north ? 36 : 38;
  for (let k=0;k<floors;k++) {
    const y = start+k*pitch, low = y+pitch-trim;
    const scale = .86 + .14*k/37;
    rect(low,y+pitch,0,w,.295,color(lowerTrim).multiplyScalar(scale),color(topTrim).multiplyScalar(scale));
    if (w>1.7) {
      band(low-.13,low,.25,'#223347');
      band(y+pitch-.13,y+pitch,.345,topTrim);
    }
    // Stagger short runs of occupied offices. Lights stay behind the metal
    // fins and silver bands, never on the vertical corner pillars.
    for (let j=0;j<bays;) {
      const n = Math.min(1+Math.floor(random()*5),bays-j);
      if (w>1.25 && random() < (k%6===1 ? .46 : .23)) {
        const left = w*j/bays+.07, right = w*(j+n)/bays-.07;
        const tint = color(random()<.42 ? '#34465d' : '#57677a');
        const sill = .2 + random()*.92;
        rect(y+sill,low-.22,left,right,.196,tint,tint.clone().multiplyScalar(1.3),true);
      }
      j+=n;
    }
  }
  // Two exposed slab edges are emphasised by return mullions and clipped
  // strip ends. The wider western elevation has pale dividing piers.
  if (i===0 || i===22 || i===43 || i===45 || i===13 || i===20) {
    const n = west ? Math.max(1, Math.round(w/5.6)) : 1;
    for (let j=0; j<n; j++) {
      const u=j*w/n, width=i===43 ? .46 : .28;
      rect(start,roof,u,u+width,.38,color(lowerTrim),color(topTrim));
      rect(start,roof,u,u+.08,.43,color('#d7dee2'));
    }
  }
  const crown=start+floors*pitch;
  band(crown,roof,.216,north?'#426482':'#3a5363',north?'#728ca9':'#748796');
  for (let y=crown+.55;y<roof-.5;y+=1.35) band(y,y+.22,.246,'#899aa4');
  band(roof-.35,roof,.34,lowerTrim,topTrim);
}

const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
doc.createExtension(KHRMeshQuantization).setRequired(true);
const accessor = (data,type='VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(data);
for (const [lit,g] of batches.entries()) {
  const material = doc.createMaterial().setRoughnessFactor(.44).setMetallicFactor(.18);
  if (lit) material.setEmissiveFactor([.24,.225,.19]);
  const scale = 128;
  if (g.positions.length/3>65535 || g.positions.some(v=>Math.abs(v*scale)>32767)) throw Error('ASEM buffer overflow');
  const prim = doc.createPrimitive().setMaterial(material)
    .setIndices(accessor(new Uint16Array(g.indices),'SCALAR'))
    .setAttribute('POSITION',accessor(Int16Array.from(g.positions,v=>Math.round(v*scale))))
    .setAttribute('NORMAL',accessor(Int8Array.from(g.normals,v=>Math.round(v*127))).setNormalized(true))
    .setAttribute('COLOR_0',accessor(Uint8Array.from(g.colors,v=>Math.round(v*255))).setNormalized(true));
  scene.addChild(doc.createNode(lit?'asem-offices':'asem-spandrels').setScale([1/scale,1/scale,1/scale])
    .setMesh(doc.createMesh().addPrimitive(prim)));
}
const io = new NodeIO().registerExtensions([KHRMeshQuantization]);
await io.write('public/models/heroes/asem-tower.glb',doc);
console.log('ASEM triangles',batches.map(g=>g.indices.length/3));
