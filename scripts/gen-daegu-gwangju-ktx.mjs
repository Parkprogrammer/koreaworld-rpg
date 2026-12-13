// 대구와 광주 주요 KTX 역사 랜드마크 2종 (동대구역 KTX 역사, 광주송정역 KTX 역사).
// 동대구역 KTX 역사: 대구 동구 동대구로 550, 높이 약 26m (선상 아치 트러스 철골 지붕, 광장 전면 유리 대합실, 출입구 캐노피).
// 광주송정역 KTX 역사: 광주 광산구 상무대로 201, 높이 약 22m (현대식 캔틸레버 곡면 지붕, 전면 유리 대합실, 야간 광장 조명).
// 외벽 패널 분할, 아치 곡률, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color, Vector3 } from 'three';

function triNormal(a, b, c) {
  const ab = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const ac = new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const n = ab.cross(ac);
  const len = n.length();
  return len > 1e-6 ? [n.x / len, n.y / len, n.z / len] : [0, 1, 0];
}

async function exportBuckets(buckets, names, emissive, outPath, prefix, matOpts = {}) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  for (const [lit, faces] of buckets.entries()) {
    if (!faces.length) continue;
    const pos = [], norm = [], color = [], idx = [];
    for (const [pts, n, c] of faces) {
      const k = pos.length / 3;
      const fn = n || triNormal(pts[0], pts[1], pts[2]);
      for (const q of pts) {
        pos.push(...q);
        norm.push(...fn);
        color.push(...c);
      }
      if (pts.length === 3) {
        idx.push(k, k + 1, k + 2);
      } else {
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial()
      .setRoughnessFactor(lit ? 0.34 : (matOpts.rough ?? 0.36))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.30))
      .setDoubleSided(true);
    if (lit) mat.setEmissiveFactor(emissive);
    const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new IndexArr(idx), 'SCALAR'));
    for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) {
      prim.setAttribute(k, attr(new Float32Array(a)));
    }
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  const tmp = mkdtempSync(join(tmpdir(), prefix));
  try {
    const file = join(tmp, 'raw.glb');
    await new NodeIO().write(file, doc);
    execFileSync('node_modules/.bin/gltf-transform', ['meshopt', file, outPath, '--level', 'medium']);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

function addBox(buckets, x0, x1, y0, y1, z0, z1, hex, lit = 0) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[lit].push([[a, b, d, e], null, c]);
  q([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]);
  q([x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0]);
  q([x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]);
  q([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]);
  q([x0, y1, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1]);
}

// 1. 동대구역 KTX 역사 (선상 아치 트러스 지붕 + 전면 유리 대합실 + 광장 캐노피)
async function buildDongdaeguStationKtx() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const halfX = 52.0; // 총 폭 104m
  const halfZ = 19.0; // 총 깊이 38m
  const wallH = 18.0;
  const archY = x => 18.5 + 7.5 * Math.cos((x / halfX) * Math.PI * 0.5); // 최고 26.0m

  // 1) 저층 석재 기단 및 선상 유리 대합실 매스
  addBox(buckets, -halfX, halfX, 0, 4.0, -halfZ, halfZ, '#bfc6ce', 0);
  addBox(buckets, -halfX + 0.4, halfX - 0.4, 4.0, wallH, -halfZ + 0.4, halfZ - 0.4, '#346985', 0);

  // 남북 광장 전면(+Z, -Z) 수직 철골 멀리온과 야간 대합실 불빛
  const bays = 16;
  const dx = (halfX * 2) / bays;
  for (let i = 0; i <= bays; i++) {
    const x = -halfX + i * dx;
    const h = archY(x);
    addBox(buckets, x - 0.32, x + 0.32, 0, h - 0.4, halfZ - 0.35, halfZ + 0.35, '#dce3ea', 0);
    addBox(buckets, x - 0.32, x + 0.32, 0, h - 0.4, -halfZ - 0.35, -halfZ + 0.35, '#ccd4dc', 0);

    if (i < bays) {
      const x0 = x + 0.48, x1 = x + dx - 0.48;
      const hm = archY((x0 + x1) * 0.5);
      const litCenter = i >= 2 && i <= 13;
      pushQuad([x0, 5.0, halfZ + 0.1], [x0, 14.0, halfZ + 0.1], [x1, 14.0, halfZ + 0.1], [x1, 5.0, halfZ + 0.1], litCenter ? '#f2dfb8' : '#3d7490', litCenter ? 1 : 0);
      pushQuad([x1, 5.0, -halfZ - 0.1], [x1, 13.5, -halfZ - 0.1], [x0, 13.5, -halfZ - 0.1], [x0, 5.0, -halfZ - 0.1], (i % 2 === 0) ? '#ead7b0' : '#325f78', (i % 2 === 0) ? 1 : 0);
      // 아치 하부 상단 채광창
      pushQuad([x0, 14.6, halfZ + 0.05], [x0, hm - 1.1, halfZ + 0.05], [x1, hm - 1.1, halfZ + 0.05], [x1, 14.6, halfZ + 0.05], '#47809d', 0);
      pushQuad([x1, 14.6, -halfZ - 0.05], [x1, hm - 1.1, -halfZ - 0.05], [x0, hm - 1.1, -halfZ - 0.05], [x0, 14.6, -halfZ - 0.05], '#3d738f', 0);
    }
  }

  // 2) 선상 아치 트러스 지붕 (폭 108m, 깊이 44m 돌출)
  const rHalfZ = halfZ + 3.5;
  const segs = 16;
  const rDx = ((halfX + 2.5) * 2) / segs;
  for (let i = 0; i < segs; i++) {
    const x0 = -(halfX + 2.5) + i * rDx;
    const x1 = x0 + rDx;
    const y0 = archY(Math.max(-halfX, Math.min(halfX, x0)));
    const y1 = archY(Math.max(-halfX, Math.min(halfX, x1)));
    const shade = i % 2 === 0 ? '#e4eaf0' : '#d5dde5';
    pushQuad([x0, y0, rHalfZ], [x0, y0, -rHalfZ], [x1, y1, -rHalfZ], [x1, y1, rHalfZ], shade, 0);
    // 남측 광장 처마와 야간 라인 조명
    pushQuad([x0, y0 - 1.0, rHalfZ], [x0, y0, rHalfZ], [x1, y1, rHalfZ], [x1, y1 - 1.0, rHalfZ], '#c3cdd7', 0);
    pushQuad([x0, y0 - 0.85, rHalfZ + 0.08], [x0, y0 - 0.42, rHalfZ + 0.08], [x1, y1 - 0.42, rHalfZ + 0.08], [x1, y1 - 0.85, rHalfZ + 0.08], '#d8eefc', 1);
    // 북측 광장 처마
    pushQuad([x1, y1 - 1.0, -rHalfZ], [x1, y1, -rHalfZ], [x0, y0, -rHalfZ], [x0, y0 - 1.0, -rHalfZ], '#b8c3cd', 0);
  }

  // 3) 동대구역 광장 전면 출입구 캐노피 (+Z 돌출)
  addBox(buckets, -36.0, 36.0, 5.8, 7.2, halfZ, halfZ + 7.5, '#d8dfe6', 0);
  pushQuad([-35.5, 6.0, halfZ + 7.6], [-35.5, 6.7, halfZ + 7.6], [35.5, 6.7, halfZ + 7.6], [35.5, 6.0, halfZ + 7.6], '#f5e2ba', 1);
  for (let k = -2; k <= 2; k++) {
    const cx = k * 15.0;
    addBox(buckets, cx - 0.55, cx + 0.55, 0, 5.8, halfZ + 5.8, halfZ + 7.0, '#aeb8c2', 0);
  }

  await exportBuckets(
    buckets,
    ['DongdaeguStationKtx_panel', 'DongdaeguStationKtx_glow'],
    [0.64, 0.62, 0.54],
    'public/models/heroes/dongdaegu-station-ktx.glb',
    'dongdaegu-station-ktx-',
    { rough: 0.36, metal: 0.32 }
  );
  console.log('Generated public/models/heroes/dongdaegu-station-ktx.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 광주송정역 KTX 역사 (현대식 캔틸레버 곡면 지붕 + 전면 유리 대합실 + 야간 광장 캐노피)
async function buildGwangjuSongjeongStationKtx() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const halfX = 40.0; // 총 폭 80m
  const halfZ = 15.5; // 총 깊이 31m
  const wallH = 15.8;

  // 1) 본체 대합실 유리 커튼월과 기단
  addBox(buckets, -halfX, halfX, 0, 3.6, -halfZ, halfZ, '#c4cbd2', 0);
  addBox(buckets, -halfX + 0.4, halfX - 0.4, 3.6, wallH, -halfZ + 0.4, halfZ - 0.4, '#356b86', 0);

  // 남북 입면 수직 은색 멀리온과 따뜻한 야간 대합실 창
  const bays = 12;
  const dx = (halfX * 2) / bays;
  for (let i = 0; i <= bays; i++) {
    const x = -halfX + i * dx;
    addBox(buckets, x - 0.28, x + 0.28, 0, wallH + 1.0, halfZ - 0.32, halfZ + 0.32, '#dfe5ec', 0);
    addBox(buckets, x - 0.28, x + 0.28, 0, wallH + 0.5, -halfZ - 0.32, -halfZ + 0.32, '#ccd4dc', 0);

    if (i < bays) {
      const x0 = x + 0.42, x1 = x + dx - 0.42;
      const litFront = i >= 2 && i <= 9;
      pushQuad([x0, 4.4, halfZ + 0.1], [x0, 13.8, halfZ + 0.1], [x1, 13.8, halfZ + 0.1], [x1, 4.4, halfZ + 0.1], litFront ? '#f3e0b8' : '#3d7490', litFront ? 1 : 0);
      pushQuad([x1, 4.4, -halfZ - 0.1], [x1, 13.0, -halfZ - 0.1], [x0, 13.0, -halfZ - 0.1], [x0, 4.4, -halfZ - 0.1], (i % 2 === 0) ? '#ead7b0' : '#315f77', (i % 2 === 0) ? 1 : 0);
    }
  }

  // 2) 현대식 캔틸레버 경사 곡면 지붕 (광장 쪽 +Z로 높게 솟아오르는 날개형, 최고 22.0m)
  const wingZ0 = -halfZ - 2.5;
  const wingZ1 = halfZ + 9.5; // 광장 전면 9.5m 돌출 캔틸레버
  const segs = 12;
  const rDx = ((halfX + 4.0) * 2) / segs;
  const frontY = x => 19.6 + 2.4 * Math.cos((x / (halfX + 4.0)) * Math.PI * 0.5); // 중앙 22.0m, 양끝 19.6m
  const backY = x => 16.4 + 1.2 * Math.cos((x / (halfX + 4.0)) * Math.PI * 0.5);

  for (let i = 0; i < segs; i++) {
    const x0 = -(halfX + 4.0) + i * rDx;
    const x1 = x0 + rDx;
    const fy0 = frontY(x0), fy1 = frontY(x1);
    const by0 = backY(x0), by1 = backY(x1);
    const shade = i % 2 === 0 ? '#e6ecf2' : '#d8e0e8';

    // 지붕 상면
    pushQuad([x0, fy0, wingZ1], [x0, by0, wingZ0], [x1, by1, wingZ0], [x1, fy1, wingZ1], shade, 0);
    // 광장 쪽(+Z) 캔틸레버 날렵한 전면 처마와 야간 라인 조명
    pushQuad([x0, fy0 - 1.1, wingZ1], [x0, fy0, wingZ1], [x1, fy1, wingZ1], [x1, fy1 - 1.1, wingZ1], '#c8d2dc', 0);
    pushQuad([x0, fy0 - 0.9, wingZ1 + 0.08], [x0, fy0 - 0.45, wingZ1 + 0.08], [x1, fy1 - 0.45, wingZ1 + 0.08], [x1, fy1 - 0.9, wingZ1 + 0.08], '#e2f2fc', 1);
    // 캔틸레버 하부 천장 마감
    pushQuad([x0, fy0 - 1.1, wingZ1], [x1, fy1 - 1.1, wingZ1], [x1, by1 - 0.9, wingZ0], [x0, by0 - 0.9, wingZ0], '#b8c3cd', 0);
  }

  // 3) 광장 전면 진입 캐노피 및 경사 지지 기둥 4개
  addBox(buckets, -28.0, 28.0, 5.4, 6.6, halfZ, halfZ + 6.5, '#d8dfe6', 0);
  pushQuad([-27.5, 5.6, halfZ + 6.6], [-27.5, 6.2, halfZ + 6.6], [27.5, 6.2, halfZ + 6.6], [27.5, 5.6, halfZ + 6.6], '#f5e2ba', 1);
  for (const cx of [-24.0, -8.0, 8.0, 24.0]) {
    addBox(buckets, cx - 0.5, cx + 0.5, 0, 5.4, halfZ + 5.0, halfZ + 6.0, '#aeb8c2', 0);
  }

  await exportBuckets(
    buckets,
    ['GwangjuSongjeongStationKtx_panel', 'GwangjuSongjeongStationKtx_glow'],
    [0.64, 0.62, 0.54],
    'public/models/heroes/gwangju-songjeong-station-ktx.glb',
    'gwangju-songjeong-station-ktx-',
    { rough: 0.35, metal: 0.34 }
  );
  console.log('Generated public/models/heroes/gwangju-songjeong-station-ktx.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildDongdaeguStationKtx();
await buildGwangjuSongjeongStationKtx();
