// 대구 대표 전망 타워 외장 (대구 83타워). 대전 한빛탑은 scripts/regional-landmarks/chungcheong/daejeon-expo.mjs에서 만든다.
// 대구 83타워: 대구 달서구 두류공원로 200 (35.8533, 128.5666), 높이 202m (두류산 팔각 테이퍼 전망 타워, 2단 전망대 포드와 첨탑).
// 높이는 공개 기록 기준이며, 평면 치수, 창 분할, 패널 색, 야간 조명은 추정(approxFacade, approxDims, est: 1).
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';

function polyRing(sides, radius, rot = 0) {
  // Clockwise in top-down (x right, z south) so quad (a0, a1, b1, b0) has outward normal
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    pts.push([Math.cos(a) * radius, Math.sin(a) * radius]);
  }
  return pts;
}

function addQuad(buckets, lit, p0, p1, p2, p3, hex) {
  const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
  let nx = e1[1] * e2[2] - e1[2] * e2[1];
  let ny = e1[2] * e2[0] - e1[0] * e2[2];
  let nz = e1[0] * e2[1] - e1[1] * e2[0];
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  buckets[lit].push([[p0, p1, p2, p3], [nx, ny, nz], new Color(hex).toArray()]);
}

function addFrustum(buckets, lit, sides, r0, r1, y0, y1, hex, rot = 0) {
  const p0 = polyRing(sides, r0, rot);
  const p1 = polyRing(sides, r1, rot);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const col = Array.isArray(hex) ? hex[i % hex.length] : hex;
    addQuad(buckets, lit,
      [p0[i][0], y0, p0[i][1]],
      [p1[i][0], y1, p1[i][1]],
      [p1[j][0], y1, p1[j][1]],
      [p0[j][0], y0, p0[j][1]],
      col
    );
  }
}

function addCap(buckets, sides, radius, y, hex, up = true, rot = 0) {
  const ring = polyRing(sides, radius, rot);
  const col = new Color(hex).toArray();
  const norm = up ? [0, 1, 0] : [0, -1, 0];
  for (let i = 0; i < sides; i++) {
    const a = ring[i], b = ring[(i + 1) % sides];
    if (up) {
      buckets[0].push([[[a[0], y, a[1]], [0, y, 0], [b[0], y, b[1]], [b[0], y, b[1]]], norm, col]);
    } else {
      buckets[0].push([[[b[0], y, b[1]], [0, y, 0], [a[0], y, a[1]], [a[0], y, a[1]]], norm, col]);
    }
  }
}

function addAnnulus(buckets, sides, rIn, rOut, y, hex, up = true, rot = 0) {
  const pIn = polyRing(sides, rIn, rot);
  const pOut = polyRing(sides, rOut, rot);
  const col = new Color(hex).toArray();
  const norm = up ? [0, 1, 0] : [0, -1, 0];
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    if (up) {
      buckets[0].push([[[pOut[i][0], y, pOut[i][1]], [pIn[i][0], y, pIn[i][1]], [pIn[j][0], y, pIn[j][1]], [pOut[j][0], y, pOut[j][1]]], norm, col]);
    } else {
      buckets[0].push([[[pIn[i][0], y, pIn[i][1]], [pOut[i][0], y, pOut[i][1]], [pOut[j][0], y, pOut[j][1]], [pIn[j][0], y, pIn[j][1]]], norm, col]);
    }
  }
}

async function exportBuckets(buckets, names, emissive, outPath) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  for (const [lit, faces] of buckets.entries()) {
    if (!faces.length) continue;
    const pos = [], norm = [], color = [], idx = [];
    for (const [pts, n, c] of faces) {
      const k = pos.length / 3;
      for (const q of pts) {
        pos.push(...q);
        norm.push(...n);
        color.push(...c);
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.30 : 0.44).setMetallicFactor(lit ? 0.08 : 0.24);
    if (lit) mat.setEmissiveFactor(emissive);
    const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new IndexArr(idx), 'SCALAR'));
    for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) {
      prim.setAttribute(k, attr(new Float32Array(a)));
    }
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  await new NodeIO().write(outPath, doc);
}

// 대구 83타워 (202.0m, 두류산 팔각 테이퍼 전망 타워 + 2단 전망대 포드 + 방송 첨탑)
async function buildDaegu83Tower() {
  const buckets = [[], []];
  const S = 8;
  const rot = Math.PI / 8;
  const concreteA = '#cfc8be', concreteB = '#c0b9af';
  const silver = '#d6dde4', darkGlass = '#24495e', crownWhite = '#e4e8ec';

  // 1) 하부 팔각 파빌리온 기단 (0 ~ 18m)
  addFrustum(buckets, 0, S, 16.5, 15.2, 0, 18.0, [concreteA, concreteB], rot);
  addFrustum(buckets, 0, S, 15.8, 15.8, 4.5, 12.5, darkGlass, rot);
  addFrustum(buckets, 1, S, 15.9, 15.9, 5.2, 11.4, '#f0dcb6', rot);
  addFrustum(buckets, 0, S, 16.2, 16.2, 17.0, 18.4, crownWhite, rot);
  addAnnulus(buckets, S, 8.2, 16.2, 18.4, '#9a958d', true, rot);

  // 2) 팔각 테이퍼 콘크리트 타워 몸체 (18 ~ 138m)
  addFrustum(buckets, 0, S, 8.2, 5.4, 18.0, 138.0, [concreteA, concreteB], rot);
  for (let y = 32; y <= 126; y += 16) {
    const r = 8.2 + (5.4 - 8.2) * ((y - 18) / 120);
    addFrustum(buckets, 0, S, r + 0.25, r + 0.22, y, y + 1.1, silver, rot);
  }

  // 3) 2단 팔각 전망대 포드 (138 ~ 164m)
  addFrustum(buckets, 0, S, 5.4, 12.2, 138.0, 144.0, [concreteB, concreteA], rot);
  // 하단 전망층 (144 ~ 153.5m)
  addFrustum(buckets, 0, S, 12.2, 12.6, 144.0, 145.6, crownWhite, rot);
  addFrustum(buckets, 0, S, 12.6, 12.6, 145.6, 152.2, darkGlass, rot);
  addFrustum(buckets, 1, S, 12.68, 12.68, 146.4, 151.4, '#f2e0ba', rot);
  addFrustum(buckets, 0, S, 12.6, 13.4, 152.2, 154.0, crownWhite, rot);
  // 상단 스카이 라운지층 (154 ~ 164m)
  addFrustum(buckets, 0, S, 13.4, 13.4, 154.0, 161.2, darkGlass, rot);
  addFrustum(buckets, 1, S, 13.48, 13.48, 154.8, 160.4, '#dceeff', rot);
  addFrustum(buckets, 0, S, 13.4, 10.8, 161.2, 164.0, crownWhite, rot);
  addAnnulus(buckets, S, 5.0, 10.8, 164.0, '#8d97a1', true, rot);
  // 전망대 야간 테두리 조명 띠
  addFrustum(buckets, 1, S, 12.75, 12.75, 144.5, 145.2, '#8ed4ff', rot);
  addFrustum(buckets, 1, S, 13.55, 13.55, 161.6, 162.4, '#ffdfa8', rot);

  // 4) 상부 방송 장비 드럼과 첨탑 (164 ~ 202.0m)
  addFrustum(buckets, 0, S, 5.0, 3.8, 164.0, 174.0, [silver, '#8d99a6'], rot);
  addAnnulus(buckets, S, 1.8, 3.8, 174.0, '#788490', true, rot);
  addFrustum(buckets, 0, S, 1.8, 0.45, 174.0, 202.0, ['#d94a42', '#e8edf2'], rot);
  addFrustum(buckets, 1, S, 1.2, 0.52, 186.0, 201.6, '#ffd2c2', rot);
  addCap(buckets, S, 0.45, 202.0, '#f0f4f8', true, rot);

  await exportBuckets(buckets, ['Daegu83Tower_panel', 'Daegu83Tower_glow'], [0.72, 0.72, 0.76], 'public/models/heroes/daegu-83-tower.glb');
  console.log('Generated public/models/heroes/daegu-83-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildDaegu83Tower();
