// The CC0 Quaternius field outfit is decimated before it reaches the game.
// Fit its navy cap in the source bind pose. Keep every existing triangle,
// vertex colour, weight and draw call. Measurements are in rig metres.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { Color, Vector3 } from 'three';
import { parseGlbBuffer, buildGlbBuffer, sha256Hex } from './lib/glb-watermark.mjs';

const dir = new URL('../public/models/citizens/',import.meta.url);
const manifest = new URL('manifest.json',dir);
const pack = JSON.parse(fs.readFileSync(manifest)), row = pack.archetypes.find(a => a.id === 'kr-worker');
const file = new URL('kr-worker.glb',dir), raw = fs.readFileSync(file);
assert.equal(sha256Hex(raw), row.sha256);
const { json,bin } = parseGlbBuffer(raw);
const { attributes,indices } = json.meshes[0].primitives[0];
function data(i,Type,n) {
  const a=json.accessors[i], v=json.bufferViews[a.bufferView];
  assert.ok(!v.byteStride && !a.sparse);
  return new Type(bin.buffer,bin.byteOffset+(v.byteOffset||0)+(a.byteOffset||0),a.count*n);
}
const P=data(attributes.POSITION,Float32Array,3), N=data(attributes.NORMAL,Float32Array,3);
const C=data(attributes.COLOR_0,Uint16Array,4), I=data(indices,Uint16Array,1), uv=data(attributes.TEXCOORD_0,Float32Array,2);
const points=Array.from({length:P.length/3},(_,i)=>new Vector3().fromArray(P,3*i));
const colour=points.map((_,i)=>new Color(C[i*4]/65535,C[i*4+1]/65535,C[i*4+2]/65535).getHex());
const by=c=>colour.flatMap((k,i)=>k===c && Math.round(uv[2*i])>>8===5 ? [i] : []);
const crown=by(0x1f3554), bill=by(0x172942), hair=by(0x1a1718);
assert.deepEqual([crown.length,bill.length,hair.length],[21,4,236]);
const x0=-.0275, y0=1.617, z0=-.047;
const centre=new Vector3(x0,y0,z0);
const top=()=>Math.max(...crown.map(i=>points[i].y));
const source=top()<1.72;
if (source) {
  assert.ok(Math.abs(top()-1.710)<.001,'Unsupported cap profile');
  // Recover the crown from the sloping brim line, then round out its sides.
  for (const i of crown) {
    const v=points[i], x=(v.x-x0)/.122, z=(v.z+.06)/.137;
    const y=Math.max(0,(v.y-1.637-.10*(v.z+.06))/.073);
    const d=(x**4+y**4+z**4)**-.25;
    const nx=x*d, ny=y*d, nz=z*d;
    v.set(x0+.121*nx,y0+.12*ny,z0+.139*nz);
    new Vector3(nx**3/.121,ny**3/.12,nz**3/.139).normalize().toArray(N,3*i);
  }
  for (const i of bill) {
    const v=points[i];
    if (v.z>.08) v.z+=.036;
    v.y=y0+.005-.13*(v.z-.085);
    new Vector3(0,1,.13).normalize().toArray(N,i*3);
  }
}

// Keep the fringe below the rim. Above it, the clipped hull has a small
// margin inside the real triangles, even at grazing camera angles.
const planes=[];
for (let i=0;i<I.length;i+=3) {
  const tri=Array.from(I.subarray(i,i+3));
  if (!tri.every(j=>crown.includes(j))) continue;
  const [a,b,c]=tri.map(j=>points[j]);
  const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
  if (n.dot(a.clone().sub(centre))<0) n.negate();
  const d=n.dot(a.clone().sub(centre));
  assert.ok(d>.04);
  planes.push([n,d]);
}
let tucked=0;
for (const i of hair) {
  if (points[i].y<y0-.003) continue;
  const q=points[i].clone().sub(centre);
  if (source) {
    let k=1;
    for (const [n,d] of planes) if (n.dot(q)>d-.004) k=Math.min(k,(d-.004)/n.dot(q));
    if (k<1) { tucked++; points[i].copy(q.multiplyScalar(k)).add(centre); }
  }
  assert.ok(planes.every(([n,d])=>n.dot(q)<d-.003));
}
assert.ok(planes.length>=20 && top()>1.73 && top()<1.745);
assert.ok(bill.some(i=>points[i].y>y0) && bill.some(i=>points[i].y<y0));
if (source) {
  assert.ok(process.argv.includes('--write'),'Use --write after reviewing the existing model');
  points.forEach((p,i)=>p.toArray(P,i*3));
  json.accessors[attributes.POSITION].max[1]=Math.max(...points.map((p,i)=>P[i*3+1]));
  const out=buildGlbBuffer(json,bin);
  row.bytes=out.length; row.sha256=sha256Hex(out);
  fs.writeFileSync(file,out);
  fs.writeFileSync(manifest,JSON.stringify(pack,null,2)+'\n');
}
console.log(row.id,{tucked,triangles:row.tris,top:top(),sha:row.sha256});
