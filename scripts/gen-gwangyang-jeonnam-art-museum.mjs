// Jeonnam Museum of Art, on the site of the former Gwangyang station.
// node scripts/gen-gwangyang-jeonnam-art-museum.mjs
// Keep the mapped shell, the two Korean signs and the original lawn.
// The museum photograph published by Kyeongin shows a second narrow
// recess near the south west corner. Dimensions of both recesses,
// interior, vents, skylights, path widths and heights are estimates.
// https://www.kyeongin.com/article/1758575
// https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=523e4ac3-cb69-4f2d-baad-d221b7ac2d02
// Local +Z faces north west. The existing placement subtracts 1 m.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdirSync, writeFileSync } from 'node:fs';
import { Document, NodeIO, VertexLayout } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { weldPrimitive } from '@gltf-transform/functions';
import { oneDraw } from './lib/one-draw.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';
import { GLOW, addBox, addPolyFrustum, addQuad, addStrut, hexToLinear, jitter, panel, shade, startModel, wallFrame } from './lib/honam-kit.mjs';
import { signText } from './lib/hangul-mesh.mjs';

const detail = startModel(2026);
const slit = [15.1, 17.4], RZ = 7.6;
const door = [-17.95, -14.85], E = [-20.2, -12.6], cz = 13.9;
const b = startModel(2021, [.34, .31, .24]), id = 'gwangyang-jeonnam-art-museum';
const F = 1.95, T = 17.2, X = 43, BACK = -9.2, Z0 = 13.8, Z1 = 8.6, ROWS = 13;
const glass = 0x376583, joint = 0x222c33, white = 0xdcdedd;
const L1 = -21, edge = t => -11 - 7 * t;                       // straight edge, slanted edge
const zf = t => Z0 + (Z1 - Z0) * t, yf = t => F + (T - F) * t;

// Panes laid just in front of a dark sheet, so the joints need no geometry.
// at(u, t, d) maps onto the wall; lo(t) and hi(t) are its ends.
function grid(at, lo, hi, cols, rows, gain = 1, night = 0, tint = glass) {
  // The long-distance layer retains the blue vertical gradient. Its outside
  // edge meets the return panels. At street distance the joint and pane
  // layers sit separately, with the lower edge reflecting the dark lawn.
  for (let r = 0; r < 6; r++) {
    const m = r / 6, n = (r + 1) / 6;
    addQuad(b, at(lo(m), m, 0), at(hi(m), m, 0), at(hi(n), n, 0), at(lo(n), n, 0), shade(tint, gain * (.71 + .54 * m)), night && (r === 1 || r === 4) ? GLOW : 1);
  }
  addQuad(detail, at(lo(0), 0, .01), at(hi(0), 0, .01), at(hi(1), 1, .01), at(lo(1), 1, .01), joint);
  const a = Math.min(lo(0), lo(1)), w = (Math.max(hi(0), hi(1)) - a) / cols, j = .035;
  for (let r = 0; r < rows; r++) for (let i = 0; i < cols; i++) {
    const t0 = r / rows + .0025, t1 = (r + 1) / rows - .0025, p = a + i * w + j, q = p + w - 2 * j;
    const l = t => Math.min(q, Math.max(p, lo(t) + j)), h = t => Math.max(p, Math.min(q, hi(t) - j));
    const hex = shade(tint, gain * (.69 + .55 * r / rows) * (.94 + b.rng() * .12 + .07 * Math.cos((i - r) * .36))), lit = night && (r === 1 || r === rows-3) ? GLOW : 1;
    // A slanted end cuts the pane: split it where the end meets its sides.
    const cuts = [t0, t1]; for (const [g, o] of [[lo, j], [hi, -j]]) for (const v of [p, q]) { const t = (v - o - g(0)) / (g(1) - g(0)); if (t > t0 + .001 && t < t1 - .001) cuts.push(t); }
    cuts.sort((m, n) => m - n);
    for (let k = 1; k < cuts.length; k++) { const m = cuts[k - 1], n = cuts[k]; if (h(m) - l(m) > .02 || h(n) - l(n) > .02) addQuad(detail, at(l(m), m, .03), at(h(m), m, .03), at(h(n), n, .03), at(l(n), n, .03), hex, lit); }
  }
}
const front = (u, t, d) => [u, yf(t) + d * .32, zf(t) + d * .95];

// Plinth, front skins and the white boxes.
addBox(b, -X, X, 0, F, BACK, Z0, 0x8b8c89);
grid(front, () => -X, () => L1, 14, ROWS, .98, 0, 0x20416e);
grid(front, edge, () => slit[0], 22, ROWS, 1, 0, 0x26578a);
grid(front, () => slit[1], () => X, 16, ROWS, 1, 0, 0x447eaa);
for (let r = 0; r < 5; r++) for (let u = -X + (r % 2 ? 4.6 : 1.57); u < X - .5; u += 6.28) {
  const t = .955 - r * .185, s = .45 / (T - F), v = u;
  if ((v > L1 - .5 && v < edge(t - s) + 1) || (v > slit[0] - .35 && v < slit[1] + .35)) continue;
  const p = (a, k, d) => front(v + a * .2, t + k * s, d), c = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  addQuad(b, ...c.map(([a, k]) => p(a, k, .42)), white);
  // A fine light seam along the lower return, visible from the path.
  addQuad(detail, p(-.84, -.95, .427), p(.84, -.95, .427),
    p(.84, -.76, .427), p(-.84, -.76, .427), 0xeee9dc, GLOW);
  for (let i = 0; i < 4; i++) { const m = c[i], n = c[(i + 1) % 4]; addQuad(b, p(...m, .03), p(...n, .03), p(...n, .42), p(...m, .42), shade(white, i === 2 ? 1 : .8)); }
}

// Ends, back and roof.
const D = Z0 - BACK, end = s => (u, t, d) => [s * (X + d), yf(t), s > 0 ? Z0 - u : BACK + u];
grid(end(1), t => Z0 - zf(t), () => D, 14, ROWS, .92);
grid(end(-1), () => 0, t => zf(t) - BACK, 14, ROWS, .92);
grid((u, t, d) => [-u, yf(t), BACK - d], () => -X, () => X, 38, 7, .9, 1);
for (const [x0, x1, z0, z1] of [
  [-X, -20.4, BACK, RZ], [-20.4, -10.8, BACK, -2.8], [-20.4, -10.8, 5.1, RZ], [-10.8, X, BACK, RZ],
  [-X, L1, RZ, Z1], [edge(1), slit[0], RZ, Z1], [slit[1], X, RZ, Z1],
]) addQuad(b, [x0, T, z1], [x1, T, z1], [x1, T, z0], [x0, T, z0], 0x90979b);
for (const [x0, x1, z0, z1] of [[-X, L1, Z1 - .3, Z1], [edge(1), slit[0], Z1 - .3, Z1], [slit[1], X, Z1 - .3, Z1], [-X, X, BACK, BACK + .3], [-X, -X + .3, BACK, Z1], [X - .3, X, BACK, Z1]]) addBox(b, x0, x1, T, T + .16, z0, z1, 0x59646a);
for (const [x0, x1] of [[-38, -24.5], [4, 18], [25, 36]]) { addBox(b, x0, x1, T, T + .75, -6.4, 4.6, 0x6b7376); addBox(b, x0 + .3, x1 - .3, T + .75, T + .8, -6.1, 4.3, 0xa3a7a6); }
for (const [x, h] of [[-34, 2.6], [-26, 2.6], [-10, 4], [0, 2.4]]) addStrut(b, [x, T, 5.4], [x, T + h, 5.4], .035, 0x4a5256);

// The recess: glass set back, two reveals and the slanted shadow side.
const RT = .965, rec = (u, t, d) => [u, F + 3.8 + ((T - F) * RT - 3.8) * t, RZ + d];
panel(b, wallFrame('front', RZ), L1, edge(1), F + (T - F) * RT, T + .16, .02, 0x59646a);
grid(rec, () => L1, () => edge(0), 5, 10, 1.18, 1, 0x4486ad);
grid((u, t, d) => [u, yf(t), RZ + d], () => slit[0], () => slit[1], 2, ROWS, .66, 0, 0x38627a);
for (const [a, f] of [[slit[0], 1], [slit[1], -1]]) {
  for (let i = 0; i < 5; i++) {
    const m = i / 5, n = (i + 1) / 5;
    const face = [[a, yf(m), zf(m)], [a, yf(m), RZ], [a, yf(n), RZ], [a, yf(n), zf(n)]];
    addQuad(b, ...(f < 0 ? face.reverse() : face), shade(glass, .43 + .05 * i), 1);
  }
}
for (let r = 0; r < 6; r++) {
  const t0 = r / 6, t1 = (r + 1) / 6, tone = shade(glass, .42 + .05 * r);
  addQuad(b, [L1, yf(t0), zf(t0)], [L1, yf(t0), RZ], [L1, yf(t1), RZ], [L1, yf(t1), zf(t1)], shade(glass, .7 + .04 * r));
  addQuad(b, [edge(t0), yf(t0), RZ], [edge(t0), yf(t0), zf(t0)], [edge(t1), yf(t1), zf(t1)], [edge(t1), yf(t1), RZ], tone);
}

// Original text in the two positions in the tourism photograph.
const f = wallFrame('front', 0);
signText(b, f, '전남도립미술관', (E[0] + E[1]) / 2 + .1, F + 3.18, .5, { d: cz + .02, hex: 0xf4f5f4, w: .1, gap: .16, bucket: GLOW });

// The street edge of the grass is 5.28 cm above the front walk.
// The same rise is used on the three paths and the walkable surface.
const grade = .006, up = z => F + grade * (z - 16.2);
addBox(b, -X, X, 0, F, Z0, 16.2, 0xa8a7a1);
function bed(x0, x1, nx, nz, hex) {
  const y = up(25), side = shade(hex, .83);
  panel(b, wallFrame('front', 25), x0, x1, 0, y, 0, side);
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    const q = [[x, 0, 25], [x, 0, 16.2], [x, F, 16.2], [x, y, 25]];
    addQuad(b, ...(s < 0 ? q.reverse() : q), side);
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    const w = (x1 - x0) / nx, d = 8.8 / nz, a = x0 + i * w, c = a + w, z = 16.2 + j * d, e = z + d;
    addQuad(b, [a, up(e), e], [c, up(e), e], [c, up(z), z], [a, up(z), z], jitter(b, hex, .047));
  }
}
bed(-21, -8, 6, 4, 0xb5b5b0);
bed(-X, -21, 7, 2, 0x788f4e);
bed(-8, 14, 7, 2, 0x83964e);
addBox(b, -31, -25.4, F, F + 3.2, 22, 22.45, 0xe4e4e0);
signText(b, wallFrame('front', 22.45), '전남도립미술관', -27.3, F + 2.1, .36, { d: .02, hex: 0x3b4245, w: .1, gap: .14 });
for (const [x, z, h] of [[-41.6, 23, 6.4], [-38, 20.4, 5.6], [-34.4, 19.4, 4.6], [-32, 18.6, 4.9], [-29, 18, 4.4], [-25, 18, 4.3], [-22.8, 18.6, 4]]) {
  const F = up(z) - .1;
  addPolyFrustum(b, { cx: x, cz: z, y0: F, y1: F + .5, r0: .12, r1: .1, sides: 5, hex: 0x5b4a3b });
  for (const [k0, k1, r0, r1] of [[.06, .3, .085, .13], [.3, .55, .13, .108], [.55, .8, .108, .062], [.8, 1, .062, .004]]) addPolyFrustum(b, { cx: x, cz: z, y0: F + h * k0, y1: F + h * k1, r0: h * r0, r1: h * r1, sides: 6, hex: jitter(b, k0 < .3 ? 0x33483a : 0x3c5443, .1) });
}

const source = fileURLToPath(new URL('./blender/gen_hero_gwangyang_jeonnam_art_museum.py', import.meta.url));
const output = execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1',
  '--python-exit-code', '1', '-P', source, '--', JSON.stringify({ F, T, E, door, cz, grade, RZ, slit })],
{ encoding: 'utf8', maxBuffer: 6 * 1024 * 1024 });
const mesh = output.split('\n').find(line => line.startsWith('MuseumGeometry '));
if (!mesh) throw Error('Museum lobby and approach geometry missing');
const authored = JSON.parse(mesh.slice('MuseumGeometry '.length));

// One material for all finishes, one index prefix for distant views.
// Quantize after Blender and the original facade share one metre grid.
async function exportMuseum() {
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene(id);
  const attrs = (type,a) => doc.createAccessor().setType(type).setBuffer(buffer).setArray(a);
  const materials = [
    [.77,.01], [.305,.225], [.35,.15,[.043,.098,.154]], [.41,.53],
    [.37,.04,[.98,.75,.47]], [.48,.02,[.35,.24,.123]], [.41,.08,[.46,.625,.67]], [.81,.01],
  ].map(([r,m,light = [0,0,0]],i) => doc.createMaterial('finish'+i).setDoubleSided(true)
    .setRoughnessFactor(r).setMetallicFactor(m).setEmissiveFactor(light));
  let standard=0, full=0;
  for (const [tier,k] of [b,detail].entries()) {
    const parts=k.buckets.map(({pos,norm,color,idx},i)=>[i,pos,norm,color,idx]);
    for (const [fine,mat,p,n,hex,idx] of authored)
      if (fine===tier) parts.push([mat,p,n,hex.flatMap(v=>hexToLinear(v)),idx]);
    for (const [mat,pos,norm,color,idx] of parts) {
      if (!idx.length) continue;
      // Check the winding of narrow triangles at the slanted edge once
      // their corners have snapped to the 1/512 m export grid.
      const snapped=pos.map(v=>Math.round(v*512)), clean=[];
      for(let i=0;i<idx.length;i+=3){
        const [a,b,c]=idx.slice(i,i+3), delta=q=>[0,1,2].map(j=>snapped[3*q+j]-snapped[3*a+j]);
        const [x,y,z]=delta(b), [u,v,w]=delta(c);
        const d=(y*w-z*v)*norm[3*a]+(z*u-x*w)*norm[3*a+1]+(x*v-y*u)*norm[3*a+2];
        if (Math.abs(d)>.001) clean.push(a,d>0?b:c,d>0?c:b);
      }
      const prim=doc.createPrimitive().setMaterial(materials[mat])
        .setAttribute('POSITION',attrs('VEC3',new Float32Array(pos)))
        .setAttribute('NORMAL',attrs('VEC3',new Float32Array(norm)))
        .setAttribute('COLOR_0',attrs('VEC3',new Float32Array(color)))
        .setIndices(attrs('SCALAR',new Uint32Array(clean)));
      scene.addChild(doc.createNode().setMesh(doc.createMesh().addPrimitive(prim)));
      full+=clean.length;
      if (!tier) standard+=clean.length;
    }
  }
  const parts=doc.getRoot().listAccessors();
  if(!oneDraw(doc))throw Error('Expected a single museum material');
  for(const a of parts)a.dispose();
  const [node]=doc.getRoot().listNodes(),[p]=node.getMesh().listPrimitives();
  const pos=p.getAttribute('POSITION'),n=p.getAttribute('NORMAL'),uv=p.getAttribute('TEXCOORD_0'),tint=p.getAttribute('COLOR_0');
  const step=1/512, min=[Infinity,Infinity,Infinity],max=min.map(x=>-x);
  pos.getArray().forEach((x,i)=>{min[i%3]=Math.min(min[i%3],x);max[i%3]=Math.max(max[i%3],x);});
  if(pos.getArray().some(v=>Math.abs(v)>32767*step))throw Error('Outside museum grid');
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  pos.setArray(Int16Array.from(pos.getArray(),v=>Math.round(v/step)));
  n.setArray(Int8Array.from(n.getArray(),v=>Math.round(v*127))).setNormalized(true);
  for(const a of [uv,tint])a.setArray(Uint8Array.from(a.getArray(),v=>Math.round(v*255))).setNormalized(true);
  node.setScale([step,step,step]).setExtras({standardCount:standard,detailWithin:216,everyDevice:true});
  weldPrimitive(p,{overwrite:true});
  if(p.getIndices().getCount()!==full)throw Error('Lost museum faces at quantization');
  if(p.getAttribute('POSITION').getCount()<65535)p.getIndices().setArray(new Uint16Array(p.getIndices().getArray()));
  if (full>3*10939) throw Error('Museum triangle budget exceeded');
  const dir=process.env.HERO_OUT || 'public/models/heroes', out=dir+'/'+id+'.glb';
  const io=new NodeIO().setVertexLayout(VertexLayout.SEPARATE).registerExtensions([KHRMeshQuantization]);
  mkdirSync(dir,{recursive:true});
  writeFileSync(out,await io.writeBinary(doc));
  const bytes=markHeritageGlb(id,out), round=n=>+n.toFixed(4);
  console.log({id,standard:standard/3,full:full/3,bytes,drawCalls:1,min:min.map(round),max:max.map(round)});
}

await exportMuseum();
