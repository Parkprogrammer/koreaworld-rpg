// 종각역 6번 출구와 광화문역 5번 출구의 기존 건물에 덧대는 외장.
// 높이와 평면은 서울 청크, 외장 색과 분할, 층 간격, 실내 점등은 추정치다.
// 사진은 형태 대조용이며 결과물에는 이미지나 로고를 넣지 않는다.
// https://drawingoffice.co.kr/building/123 (stepped corner, blue returns and twin peaks)
// https://commons.wikimedia.org/wiki/File:Jong_gak_st.JPG
// https://data.si.re.kr/photo/06w08206dc10000 (영풍빌딩 남동쪽 석재와 창틀)
// https://commons.wikimedia.org/wiki/Category:Dong-a_Media_Center
// https://commons.wikimedia.org/wiki/File:Cheonggyecheon_evening_2.jpg
// https://ko.wikipedia.org/wiki/동아미디어센터 (5~20층의 여덟 가지 색유리)
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const io = new NodeIO().registerExtensions([KHRMeshQuantization]);

// 모서리 양쪽 패널은 깊이마다 같은 점에서 만나게 한다. 곡면이 잘게 쪼개진
// 동아미디어센터에서 고정 길이로 연장하면 틈이 생기거나 겹쳐서 깜빡인다.
async function facade(id, chunk, height, count, decorate, emissive) {
  const { buildings } = decodeChunk(readFileSync('public/chunks/c_' + chunk + '.bin'));
  const matches = buildings.filter(b => b.h === height && b.pts.length === 2 * count);
  if (matches.length !== 1) throw Error(id + ': expected one building footprint');
  const p = matches[0].pts;
  const points = Array.from({ length: count }, (_, i) => [p[2*i], p[2*i+1]]);
  const cx = points.reduce((a, q) => a + q[0], 0) / count;
  const cz = points.reduce((a, q) => a + q[1], 0) / count;
  const next = i => (i + 1) % count;
  if (points.reduce((s, [x, z], i) => s + x * points[next(i)][1] - z * points[next(i)][0], 0) < 0) points.reverse();
  const edges = points.map(([x, z], i) => {
    const dx = points[next(i)][0] - x, dz = points[next(i)][1] - z;
    const w = Math.hypot(dx, dz);
    return { w, nx: dz/w, nz: -dx/w };
  });
  const corners = edges.map(({nx, nz}, i) => {
    const prev = edges[(i + count - 1) % count];
    const dot = 1 + prev.nx * nx + prev.nz * nz;
    return [(nx + prev.nx) / dot, (nz + prev.nz) / dot];
  });
  const punched = id === 'youngpoong-jonggak';
  const batches = [0, 1].map(() => ({ pos: [], uv: [], normal: [], color: [], indices: [] }));
  for (const [i, {w, nx, nz}] of edges.entries()) {
    const at = (u, y, d) => {
      const j = u === w ? next(i) : i;
      const [mx, mz] = u === 0 || u === w ? corners[j] : [nx, nz];
      const offset = u === w ? 0 : u;
      return [points[j][0] - cx - nz * offset + d * mx, y, points[j][1] - cz + nx * offset + d * mz];
    };
    const rect = (l, r, b, t, d, hex, lit = false, finish = 'stone', rightTop = t, rightBase = b) => {
      const batch = batches[+lit], k = batch.pos.length / 3;
      const color = new Color(hex).toArray();
      for (const [u,y] of [[l,b],[l,t],[r,rightTop],[r,rightBase]]) {
        batch.pos.push(...at(u,y,d));
        batch.normal.push(nx, 0, nz);
        batch.color.push(...color);
        // Reserve half the UV range for pane coordinates, the rest for
        // the atrium, brushed metal and granite. No extra material pass.
        if (finish === 'atrium') batch.uv.push(u === l ? 156 : 184, Math.round((y-4.9)*20));
        else if (punched) batch.uv.push(finish === 'pane' ? (u === l ? 0 : 128) : finish === 'metal' ? 192 : 255, y === b ? 0 : 255);
      }
      batch.indices.push(k, k+1, k+2, k, k+2, k+3);
    };
    decorate(i, w, rect, (b,t,d,color) => rect(0,w,b,t,d,color));
  }
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  const attr = (a, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(a);
  for (const [lit, { pos, uv, normal, color, indices }] of batches.entries()) {
    const material = doc.createMaterial().setRoughnessFactor(0.48).setMetallicFactor(0.16);
    if (lit) material.setEmissiveFactor(emissive);
    // 1/256 m 단위의 비정규화 좌표. 청크와 맞추는 오차는 축별 2 mm 미만이다.
    const scale = 256;
    if (pos.some(v => Math.abs(v * scale) > 32767)) throw Error(id + ': position overflow');
    const primitive = doc.createPrimitive().setMaterial(material)
      .setIndices(attr(new Uint16Array(indices), 'SCALAR'))
      .setAttribute('POSITION', attr(Int16Array.from(pos, v => Math.round(v * scale))))
      .setAttribute('NORMAL', attr(Int8Array.from(normal, v => Math.round(v * 127))).setNormalized(true))
      .setAttribute('COLOR_0', attr(Uint8Array.from(color, v => Math.round(v * 255))).setNormalized(true));
    if (punched) {
      material.setName(lit ? 'JonggakLit' : 'JonggakStone').setRoughnessFactor(lit ? .34 : .72).setMetallicFactor(.015);
      primitive.setAttribute('TEXCOORD_0', attr(Uint8Array.from(uv), 'VEC2').setNormalized(true));
    }
    scene.addChild(doc.createNode(id + (lit ? '-office' : '-cladding')).setScale([1/scale, 1/scale, 1/scale])
      .setMesh(doc.createMesh().addPrimitive(primitive)));
  }
  await io.write('public/models/heroes/' + id + '.glb', doc);
  console.log(id, batches.map(b => b.indices.length / 3).join(' + '), 'triangles');
}

// 영풍빌딩. 분홍빛 석재에 사각창이 줄지어 있고 두 모서리가 계단식으로 파인다.
function youngpoong(i, w, rect, band) {
  const granite = '#876259', shade = '#59423d';
  const glass = ['#305271','#365772','#244460','#446883','#293f52'];
  const main = w > 30;
  const recess = !main && (i === 3 || i === 4 || i === 9 || i === 10);
  band(4.9, 84.8, 0.16, recess ? '#1e4167' : granite);
  band(4.9, 8.3, 0.21, '#493f40');
  band(8.3, 8.9, 0.32, '#ac7362');
  band(8.9, 9.16, 0.22, shade);
  band(81.3, 82.15, 0.27, shade);
  band(84.6, 85.5, 0.33, '#aa7865');
  // Two glazed peaks across four SW returns. Camera orientation, heights
  // and the 5 by 7 module grid are estimates. Leave the entrance clear.
  if (i >= 2 && i <= 5) {
    const high = 17.45, low = 9.35, left = i%2 ? high : low, right = i%2 ? low : high;
    rect(0,w,4.9,left,.35,'#346695',false,'atrium',right);
    rect(0,w,left-.13,left,.36,'#374552',false,'metal',right,right-.13);
  }
  if (recess) {
    for (let k = 1; k < 4; k++) rect(k*w/4-0.055, k*w/4+0.055, 9.2, 84.6, 0.24, '#77919f', false, 'metal');
    for (let f = 0; f < 19; f++) band(9.2 + f*3.8, 9.63 + f*3.8, 0.20, '#1c303f');
    return;
  }
  const bays = main ? 12 : 1;
  const pitch = (w - 2.5) / bays;
  for (let k = 0; k < bays; k++) {
    const c = 1.25 + pitch * (k + 0.5);
    rect(c-1.05, c+1.05, 5.05, 8.15, 0.24, '#354857', false, 'pane');
    rect(c-0.85, c+0.85, 7.68, 7.83, 0.28, '#a59c88', true, 'metal');
    for (let f = 0; f < 19; f++) {
      const b = 10.03 + f * 3.8;
      const hash = (i * 37 + k * 23 + f * 31 + f*k*11) % 97;
      const lit = hash < 12 && f !== 0;
      rect(c-1, c+1, b, b+2.05, 0.205, lit ? '#738391' : glass[hash % glass.length], lit, 'pane');
      // Projecting sill below the near floors on the two street elevations.
      if (i < 2 && f < 6) rect(c-1.03,c+1.03,b-.07,b+.025,.31,'#977f71',false,'metal');
    }
  }
  if (main) {
    // 창 아래 반사광과 세로 돌줄눈.
    for (let f = 0; f < 19; f++) rect(1,w-1,9.41+3.8*f,9.45+3.8*f,0.19,'#754737');
    for (let k = 0; k <= bays; k++) {
      const x = 1.25 + k*pitch;
      rect(x-0.017,x+0.017,9.16,81.3,0.24,'#744638');
    }
    for (let k = 0; k < 4; k++) band(82.6+0.44*k,82.76+0.44*k,0.26,'#856e68');
  }
}

// 동아미디어센터. 청계광장을 따라 휘는 서쪽 입면의 은빛 띠와 색유리.
// 상가와 옥상 표지는 기존 청크에 맡긴다. 간판과 광고는 추가하지 않는다.
function donga(i, w, rect, band) {
  const films = ['#497479','#376187','#628a98','#748d83','#716482','#776b65','#768395','#44647b'];
  const silver = '#b9c4c9';
  band(4.8, 100.45, 0.15, '#314555');
  band(4.8, 5.48, 0.32, silver);
  band(5.48, 18.48, 0.20, '#547381');
  band(18.48, 19.96, 0.31, '#d3d6d4');
  for (let j = 1; j <= 2; j++) band(5.48+j*4.33,6+j*4.33,0.27,'#95a4ad');
  const bays = Math.max(1, Math.round(w / 2.05)), pitch = w / bays;
  for (let k = 0; k < bays; k++) {
    const u = k * pitch + 0.42;
    rect(u-0.07, u+0.07, 5.48, 18.48, 0.26, '#d1d0ca');
    if (k % 3 === 1) rect(u+0.11, (k+1)*pitch-0.18, 6.85, 9.37, 0.24, '#89989f', true);
  }
  for (let f = 0; f < 16; f++) {
    const y = 20 + f * 4.52;
    band(y, y+1.47, 0.24, f % 2 === 1 ? '#adbcc5' : silver);
    if (w > 3.5) band(y+1.31, y+1.47, 0.30, '#e4e6e6');
    for (let k = 0; k < bays; k++) {
      const hash = (29*i + 43*f + 7*k + f*k*5 + i*f*11) % 83;
      if (hash >= 45) continue;
      const lit = hash < 10;
      rect(k*pitch+0.19, (k+1)*pitch-0.19, y+1.58, y+4.38, 0.20, lit ? '#90a4aa' : films[hash % 8], lit);
    }
  }
  if (w > 3.5) {
    for (let k = 1; k < bays; k++) rect(k*pitch-0.05,k*pitch+0.05,20,92.3,0.22,'#6c828d');
  }
  band(92.32, 93.8, 0.28, silver);
  band(93.8, 98.35, 0.19, '#718793');
  band(98.35, 99.85, 0.24, '#a3aeb5');
  band(99.85, 100.5, 0.34, '#d7dbda');
}
await facade('youngpoong-jonggak', '0_-1', 88, 12, youngpoong, [0.52,0.38,0.23]);
if (!process.argv.includes('--youngpoong-only')) await facade('donga-media-center', '-1_-1', 103, 33, donga, [0.54,0.49,0.38]);
