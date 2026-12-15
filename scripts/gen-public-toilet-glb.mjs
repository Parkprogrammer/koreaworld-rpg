#!/usr/bin/env node
// 공원, 길가 공중화장실 일반형. 기존 6 m x 4 m 본체, 두 입구(+Z), 남녀 표시와 평지붕을 유지한다.
// OSM / Overture 근거는 배치점뿐이다(scripts/bake-street-furniture.mjs). 치수, 재료와 외관은 추정.
// node scripts/gen-public-toilet-glb.mjs
import fs from 'node:fs';
import { buildGlbBuffer, watermarkGlbBuffer } from './lib/glb-watermark.mjs';

const P = [], C = [], I = [];
// Independent flat faces let glb-lite recover normals. Bake contact shade into RGBA8.
function quad(a, b, c, d, col, light = [1, 1, 1, 1]) {
  const o = P.length / 3;
  P.push(...a, ...b, ...c, ...d);
  for (const l of light) C.push(...col.map(v => Math.round(v * l * 255)), 255);
  I.push(o, o + 1, o + 2, o, o + 2, o + 3);
}
const wall = (x, z, X, Z, lo, hi, ...paint) =>
  quad([x,lo,z], [X,lo,Z], [X,hi,Z], [x,hi,z], ...paint);
const front = (x, X, lo, hi, z, ...paint) => wall(x, z, X, z, lo, hi, ...paint);
const cap = (x, X, z, Z, h, ...paint) =>
  quad([x,h,z], [x,h,Z], [X,h,Z], [X,h,z], ...paint);
const stone = [.64,.59,.49], granite = [.27,.28,.26], metal = [.095,.12,.13];
const edge = [.28,.33,.34], shade = [.026,.034,.038], oak = [.42,.23,.105];
const ledge = [.63,.64,.59], white = [.95,.95,.93];

// The plinth stops at the jambs. The original continuous base hid the bottom
// 45 cm of both entrances. The skirt below the threshold still covers slopes.
front(-3.05, 3.05, -.8, .025, 2.05, granite);
for (const [x, X] of [[-3,-2.18],[-.92,.92],[2.18,3]]) {
  const l = x === -3 ? -3.05 : x, r = X === 3 ? 3.05 : X;
  front(l, r, .025, .4, 2.05, granite, [.52,.52,1,1]);
  cap(l, r, 2, 2.05, .4, ledge);
  front(x, X, .4, 2.25, 2, stone, [.87,.87,1,1]);
}
front(-3, 3, 2.25, 2.87, 2, stone, [1,1,.49,.49]);
for (const [x, z, X, Z] of [[3,2,3,-2],[3,-2,-3,-2],[-3,-2,-3,2]]) {
  const sx = x + Math.sign(x)*.05, sz = z + Math.sign(z)*.05;
  const ex = X + Math.sign(X)*.05, ez = Z + Math.sign(Z)*.05;
  wall(sx, sz, ex, ez, -.8, .4, granite, [.35,.35,1,1]);
  quad([x,.4,z], [sx,.4,sz], [ex,.4,ez], [X,.4,Z], ledge);
  wall(x, z, X, Z, .4, 2.87, stone, [.93,.93,.68,.68]);

  // High ventilation band with angled blades and vertical frame divisions.
  const dx = Math.sign(X-x), dz = Math.sign(Z-z), span = dx ? 4.8 : 2.8;
  const at = (u, y, v) => [(x+X)/2 + dx*u - dz*v, y, (z+Z)/2 + dz*u + dx*v];
  const panel = (u, U, y, Y, v, V, ...paint) =>
    quad(at(u,y,v), at(U,y,v), at(U,Y,V), at(u,Y,V), ...paint);
  for (let j = -1; j <= 1; j++) {
    const u = j * (dx ? 1.5 : 1);
    panel(u-.008, u+.008, .4, 2.12, .004, .004, granite);
  }
  const h = span / 2;
  panel(-h, h, 2.14, 2.59, .008, .008, shade);
  for (let j = 0; j < 4; j++) {
    const y = 2.18 + j*.1;
    panel(-h, h, y, y+.063, .046, .012, edge, [.9,.9,.49,.49]);
  }
  const n = dx ? 6 : 4;
  for (let j = 0; j <= n; j++) {
    const u = span * j/n - h;
    panel(u-.024, u+.024, 2.14, 2.59, .05, .05, metal);
  }
  panel(-h-.024, h+.024, 2.12, 2.17, .05, .05, edge);
}

// Recessed privacy screens, a flush stone sill and a metal reveal at each entry.
for (const [x, badge] of [[-1.55,[.03,.20,.46]],[1.55,[.52,.054,.065]]]) {
  const l = x-.63, r = x+.63, back = 1.19;
  front(l, r, .025, 2.25, back, shade, [.88,.88,.23,.23]);
  cap(l, r, back, 2.05, .025, ledge, [.18,1,1,.18]);
  cap(l, r, 2, back, 2.25, metal);
  for (const s of [-1, 1]) {
    const u = x + s*.63;
    wall(u, s < 0 ? 2 : back, u, s < 0 ? back : 2, .025, 2.25,
      oak, s < 0 ? [.76,.14,.08,.51] : [.14,.76,.51,.08]);
    wall(u, s < 0 ? 2.05 : 2, u, s < 0 ? 2 : 2.05, .025, .4, granite);
    front(u-.048, u+.048, .4, 2.32, 2.012, metal);
  }
  front(l-.05, r+.05, 2.25, 2.32, 2.016, metal);
  front(l-.05, r+.05, 2.32, 2.35, 2.016, edge);

  // Keep the two original colour cues. No names or invented facility numbers.
  front(x-.225, x+.225, 2.39, 2.78, 2.016, badge);
  const icon = (a, b, y, Y) => front(x+a, x+b, y, Y, 2.025, white);
  const p = (u,y) => [x+u,y,2.025];
  icon(-.035,.035,2.67,2.7);
  quad(p(-.015,2.65),p(.015,2.65),p(.035,2.67),p(-.035,2.67),white);
  quad(p(-.035,2.7),p(.035,2.7),p(.015,2.72),p(-.015,2.72),white);
  for (const s of [-1,1]) {
    const dx = s*.071;
    icon(dx-.011,dx+.011,2.562,2.629);
  }
  const hem = x < 0 ? .04 : .078;
  quad([x-hem,2.512,2.025], [x+hem,2.512,2.025],
    [x+.039,2.635,2.025], [x-.039,2.635,2.025], white);
  icon(-.035,-.009,2.45,2.512);
  icon(.009,.035,2.45,2.512);
}

// Vertical battens over a recessed backing between the two bays.
front(-.695,.695,.4,2.8,2.008,shade);
for (let j = -5; j <= 5; j++) {
  const x = .126*j, tint = [1,.87,.95][(j+5)%3];
  front(x-.046,x+.046,.41,2.8,2.045,oak,[tint,tint,.57,.57]);
  wall(x+.046,2.045,x+.046,2.008,.41,2.8,oak,[.64,.25,.14,.48]);
  wall(x-.046,2.008,x-.046,2.045,.41,2.8,oak,[.25,.64,.48,.14]);
}
cap(-.695,.695,2.008,2.045,2.8,metal);

// Thin folded coping and a shaded soffit, within the existing 30 cm overhang.
cap(-3.3,3.3,2.3,-2.3,2.87,oak);
for (const [x,z,X,Z] of [[-3.3,2.3,3.3,2.3],[3.3,2.3,3.3,-2.3],[3.3,-2.3,-3.3,-2.3],[-3.3,-2.3,-3.3,2.3]]) {
  wall(x,z,X,Z,2.87,3.034,metal,[.58,.58,1,1]);
  wall(x,z,X,Z,3.034,3.063,edge);
}
cap(-3.3,3.3,-2.3,2.3,3.063,metal);
for (let i = -4; i <= 4; i++) cap(i*.72-.012,i*.72+.012,-2.23,2.23,3.07,edge);

const positions = Buffer.from(new Float32Array(P).buffer);
const indices = Buffer.from(new Uint16Array(I).buffer);
const bin = Buffer.concat([positions, Buffer.from(C), indices]);
const count = P.length / 3;
const bounds = fn => [0,1,2].map(k => fn(...P.filter((v,i) => i%3 === k)));
const json = {
  asset: { version: '2.0', generator: 'gen-public-toilet-glb.mjs' },
  scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'public-toilet' }],
  meshes: [{ name: 'public-toilet', primitives: [{ attributes: { POSITION: 0, COLOR_0: 1 }, indices: 2, material: 0 }] }],
  materials: [{ name: 'toilet', pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: .9 } }],
  buffers: [{ byteLength: bin.length }],
  bufferViews: [
    { buffer: 0, byteOffset: 0, byteLength: positions.length, target: 34962 },
    { buffer: 0, byteOffset: positions.length, byteLength: C.length, target: 34962 },
    { buffer: 0, byteOffset: positions.length + C.length, byteLength: indices.length, target: 34963 },
  ],
  accessors: [
    { bufferView: 0, componentType: 5126, count, type: 'VEC3', min: bounds(Math.min), max: bounds(Math.max) },
    { bufferView: 1, componentType: 5121, normalized: true, count, type: 'VEC4' },
    { bufferView: 2, componentType: 5123, count: I.length, type: 'SCALAR' },
  ],
};
const file = 'models/public-toilet.glb';
const marked = watermarkGlbBuffer(buildGlbBuffer(json, bin), file);
fs.writeFileSync(new URL('../public/' + file, import.meta.url), marked.buffer);
console.log(`[public-toilet] ${count} verts, ${I.length/3} tris, ${marked.bytes} B`);
