// 천안과 통영 지역 랜드마크 2종 (천안 독립기념관 겨레의 집, 통영 케이블카 하부역사).
// 천안 독립기념관 겨레의 집: 충남 천안시 목천읍, 높이 약 45m (폭 126m 대형 전통 곡선 기와 지붕, 백색 화강암 열주 회랑, 넓은 의전 계단, 야간 건축 상향 조명).
// 통영 케이블카 하부역사: 경남 통영시 미륵산, 높이 약 22m (파도 아치형 백색 지붕, 전면 유리 탑승 데크, 강철 케이블 지주 프레임과 곤돌라, 야간 조명).
// 지붕 곡률, 열주 비례, 지주 규격, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
import { Document, NodeIO } from '@gltf-transform/core';
import { Color, Vector3 } from 'three';

function triNormal(a, b, c) {
  const ab = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const ac = new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const n = ab.cross(ac);
  const len = n.length();
  return len > 1e-6 ? [n.x / len, n.y / len, n.z / len] : [0, 1, 0];
}

async function exportBuckets(buckets, names, emissive, outPath, matOpts = {}) {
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.40))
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
  await new NodeIO().write(outPath, doc);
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

function addStrut(buckets, p0, p1, r, hex, lit = 0) {
  const c = new Color(hex).toArray();
  const dir = new Vector3(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]);
  const len = dir.length();
  if (len < 1e-4) return;
  dir.divideScalar(len);
  const up = Math.abs(dir.y) > 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
  const u = new Vector3().crossVectors(dir, up).normalize().multiplyScalar(r);
  const v = new Vector3().crossVectors(dir, u).normalize().multiplyScalar(r);
  const ring = (p, s) => [
    [p[0] + u.x * s, p[1] + u.y * s, p[2] + u.z * s],
    [p[0] + v.x * s, p[1] + v.y * s, p[2] + v.z * s],
    [p[0] - u.x * s, p[1] - u.y * s, p[2] - u.z * s],
    [p[0] - v.x * s, p[1] - v.y * s, p[2] - v.z * s],
  ];
  const a = ring(p0, 1), b = ring(p1, 1);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    buckets[lit].push([[a[i], b[i], b[j], a[j]], null, c]);
  }
}

// 1. 천안 독립기념관 겨레의 집 (45m, 폭 126m 대형 전통 곡선 기와 지붕 + 백색 화강암 열주 회랑 + 의전 계단 + 야간 상향 조명)
async function buildCheonanIndependenceHall() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 넓은 화강암 의전 계단 및 3단 기단 (0 ~ 5.2m)
  addBox(buckets, -66.0, 66.0, 0, 1.6, -31.0, 37.5, '#c4c9cf', 0);
  addBox(buckets, -64.0, 64.0, 1.6, 3.4, -29.0, 33.5, '#d2d7dd', 0);
  addBox(buckets, -62.0, 62.0, 3.4, 5.2, -27.5, 29.5, '#dfe4ea', 0);
  // 전면 계단 야간 은은한 상향 조명 띠
  pushQuad([-58.0, 1.7, 33.58], [-58.0, 2.2, 33.58], [58.0, 2.2, 33.58], [58.0, 1.7, 33.58], '#f5deb0', 1);
  pushQuad([-56.0, 3.5, 29.58], [-56.0, 4.0, 29.58], [56.0, 4.0, 29.58], [56.0, 3.5, 29.58], '#f5deb0', 1);

  // 2) 백색 화강암 열주 회랑 및 중앙 기념 홀 (5.2 ~ 23.2m)
  addBox(buckets, -50.0, 50.0, 5.2, 22.8, -20.5, 16.5, '#d4d9df', 0);
  // 중앙 청동 유리 주출입구 포털 및 내부 따뜻한 야간 조명
  addBox(buckets, -16.5, 16.5, 5.2, 16.8, 16.2, 17.2, '#2d3946', 0);
  pushQuad([-15.0, 6.0, 17.3], [-15.0, 15.6, 17.3], [15.0, 15.6, 17.3], [15.0, 6.0, 17.3], '#f7e1ae', 1);
  // 좌우 회랑 벽면 야간 건축 상향 조명 패널
  for (const [x0, x1] of [[-46.0, -21.0], [21.0, 46.0]]) {
    pushQuad([x0, 6.2, 16.65], [x0, 19.6, 16.65], [x1, 19.6, 16.65], [x1, 6.2, 16.65], '#f4dca8', 1);
    pushQuad([x1, 6.2, -20.65], [x1, 18.6, -20.65], [x0, 18.6, -20.65], [x0, 6.2, -20.65], '#eed59e', 1);
  }

  // 거대 백색 화강암 열주 (전면 10열, 후면 10열, 측면 4열)
  const colsX = 9;
  for (let i = 0; i <= colsX; i++) {
    const cx = -56.0 + (i / colsX) * 112.0;
    addBox(buckets, cx - 1.05, cx + 1.05, 5.2, 22.4, 23.2, 25.3, '#e8edf2', 0);
    addBox(buckets, cx - 1.05, cx + 1.05, 5.2, 22.4, -25.3, -23.2, '#dce2e8', 0);
  }
  for (const cz of [-12.0, 0.0, 12.0]) {
    addBox(buckets, -57.1, -55.0, 5.2, 22.4, cz - 1.05, cz + 1.05, '#e2e7ed', 0);
    addBox(buckets, 55.0, 57.1, 5.2, 22.4, cz - 1.05, cz + 1.05, '#e2e7ed', 0);
  }
  // 상부 화강암 대들보 및 공포 받침대
  addBox(buckets, -59.5, 59.5, 21.4, 23.2, -26.2, 26.2, '#dde3e9', 0);

  // 3) 폭 126m 대형 전통 곡선 기와 지붕 (22.6 ~ 45.0m)
  const halfX = 63.0; // 총 폭 126m
  const maxZ = 32.0;
  const xSegs = 12;
  const zSegs = 4;
  // 전통 맞배,팔작 곡선 지붕 높이 함수 (처마 22.8m -> 용마루 43.4m, 양 끝단 반전 45.0m)
  const roofY = (x, az) => {
    const ux = Math.abs(x) / halfX; // 0 .. 1
    const uz = az / maxZ; // 0 (ridge) .. 1 (eave)
    const ridgeBase = 43.2 + 1.8 * ux * ux; // 양 끝 45.0m로 반전 상승
    const eaveBase = 22.8 + 1.6 * ux * ux; // 처마 끝단 반전
    // 오목한 전통 기와 곡선 (현수선 느낌)
    const slope = Math.pow(1 - uz, 1.38);
    return eaveBase + (ridgeBase - eaveBase) * slope;
  };

  for (let ix = 0; ix < xSegs; ix++) {
    const x0 = -halfX + (ix / xSegs) * (halfX * 2);
    const x1 = -halfX + ((ix + 1) / xSegs) * (halfX * 2);
    for (let iz = 0; iz < zSegs; iz++) {
      const z0 = (iz / zSegs) * maxZ;
      const z1 = ((iz + 1) / zSegs) * maxZ;
      const y00 = roofY(x0, z0), y10 = roofY(x1, z0);
      const y01 = roofY(x0, z1), y11 = roofY(x1, z1);
      const tileHex = (ix + iz) % 2 === 0 ? '#363c44' : '#3f4650';
      // 전면 (+Z) 경사면
      pushQuad([x0, y01, z1], [x0, y00, z0], [x1, y10, z0], [x1, y11, z1], tileHex, 0);
      // 후면 (-Z) 경사면
      pushQuad([x1, y11, -z1], [x1, y10, -z0], [x0, y00, -z0], [x0, y01, -z1], tileHex, 0);
    }
    // 전면,후면 처마 끝단 흰색 막새 띠 및 야간 처마 하부 상향 조명
    const ye0 = roofY(x0, maxZ), ye1 = roofY(x1, maxZ);
    pushQuad([x0, ye0 - 0.85, maxZ], [x0, ye0, maxZ], [x1, ye1, maxZ], [x1, ye1 - 0.85, maxZ], '#d8d4ca', 0);
    pushQuad([x1, ye1 - 0.85, -maxZ], [x1, ye1, -maxZ], [x0, ye0, -maxZ], [x0, ye0 - 0.85, -maxZ], '#ccc8be', 0);
    pushQuad([x0, ye0 - 1.15, maxZ - 0.6], [x0, ye0 - 0.72, maxZ - 0.6], [x1, ye1 - 0.72, maxZ - 0.6], [x1, ye1 - 1.15, maxZ - 0.6], '#f5d89a', 1);
    pushQuad([x1, ye1 - 1.15, -maxZ + 0.6], [x1, ye1 - 0.72, -maxZ + 0.6], [x0, ye0 - 0.72, -maxZ + 0.6], [x0, ye0 - 1.15, -maxZ + 0.6], '#f5d89a', 1);
  }

  // 양쪽 박공벽(합각면) 삼각 채움 및 용마루 강조 보
  for (const sx of [-1, 1]) {
    const gx = sx * (halfX - 0.4);
    const yPeak = roofY(gx, 0);
    for (let iz = 0; iz < zSegs; iz++) {
      const z0 = (iz / zSegs) * maxZ;
      const z1 = ((iz + 1) / zSegs) * maxZ;
      const y0 = roofY(gx, z0), y1 = roofY(gx, z1);
      const base = 22.8;
      if (sx > 0) {
        pushQuad([gx, base, z0], [gx, y0, z0], [gx, y1, z1], [gx, base, z1], '#c8ced6', 0);
        pushQuad([gx, base, -z1], [gx, y1, -z1], [gx, y0, -z0], [gx, base, -z0], '#c8ced6', 0);
      } else {
        pushQuad([gx, base, z1], [gx, y1, z1], [gx, y0, z0], [gx, base, z0], '#c8ced6', 0);
        pushQuad([gx, base, -z0], [gx, y0, -z0], [gx, y1, -z1], [gx, base, -z1], '#c8ced6', 0);
      }
    }
    // 박공 끝단 굵은 기와 내림마루
    addStrut(buckets, [gx, yPeak, 0], [gx, roofY(gx, maxZ), maxZ], 0.42, '#282d34', 0);
    addStrut(buckets, [gx, yPeak, 0], [gx, roofY(gx, maxZ), -maxZ], 0.42, '#282d34', 0);
  }
  // 최상단 용마루 띠
  for (let ix = 0; ix < xSegs; ix++) {
    const x0 = -halfX + (ix / xSegs) * (halfX * 2);
    const x1 = -halfX + ((ix + 1) / xSegs) * (halfX * 2);
    addStrut(buckets, [x0, roofY(x0, 0), 0], [x1, roofY(x1, 0), 0], 0.52, '#252a30', 0);
  }

  await exportBuckets(
    buckets,
    ['CheonanIndependenceHall_panel', 'CheonanIndependenceHall_glow'],
    [0.68, 0.58, 0.36],
    'public/models/heroes/cheonan-independence-hall.glb',
    { rough: 0.44, metal: 0.22 }
  );
  console.log('Generated public/models/heroes/cheonan-independence-hall.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 통영 케이블카 하부역사 (22m, 파도 아치형 백색 지붕 + 전면 유리 탑승 데크 + 케이블 철골 지주 + 곤돌라 + 야간 조명)
async function buildTongyeongCablecarStation() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 미륵산 기슭 진입 기단 및 1층 매표 홀 (0 ~ 5.4m)
  addBox(buckets, -24.0, 24.0, 0, 2.0, -14.0, 14.0, '#c4ccd4', 0);
  addBox(buckets, -21.0, 21.0, 2.0, 5.4, -11.4, 11.4, '#2f5f7a', 0);
  pushQuad([-18.5, 2.6, 11.5], [-18.5, 4.9, 11.5], [18.5, 4.9, 11.5], [18.5, 2.6, 11.5], '#f5dfae', 1);
  pushQuad([18.5, 2.6, -11.5], [18.5, 4.9, -11.5], [-18.5, 4.9, -11.5], [-18.5, 2.6, -11.5], '#f2d9a4', 1);

  // 2) 전면 유리 탑승 데크 (5.4 ~ 11.8m)
  addBox(buckets, -20.6, 20.6, 5.4, 6.0, -12.2, 12.2, '#e4eaf0', 0);
  addBox(buckets, -20.0, 20.0, 6.0, 11.8, -10.8, 10.8, '#2b6a8a', 0);

  const bays = 8;
  const dx = 40.0 / bays;
  for (let i = 0; i <= bays; i++) {
    const x = -20.0 + i * dx;
    addBox(buckets, x - 0.30, x + 0.30, 2.0, 12.0, 10.6, 11.2, '#e6ecf2', 0);
    addBox(buckets, x - 0.30, x + 0.30, 2.0, 12.0, -11.2, -10.6, '#d3dce4', 0);
    if (i < bays) {
      const x0 = x + 0.42, x1 = x + dx - 0.42;
      const litFront = i >= 1 && i <= 6;
      pushQuad([x0, 6.6, 10.9], [x0, 11.1, 10.9], [x1, 11.1, 10.9], [x1, 6.6, 10.9], litFront ? '#f7e3b6' : '#3a7a9c', litFront ? 1 : 0);
      pushQuad([x1, 6.6, -10.9], [x1, 10.9, -10.9], [x0, 10.9, -10.9], [x0, 6.6, -10.9], i % 2 === 0 ? '#f0daaa' : '#326d8d', i % 2 === 0 ? 1 : 0);
    }
  }
  pushQuad([20.1, 6.6, 8.2], [20.1, 11.0, 8.2], [20.1, 11.0, -8.2], [20.1, 6.6, -8.2], '#f3deb0', 1);
  pushQuad([-20.1, 6.6, -8.2], [-20.1, 11.0, -8.2], [-20.1, 11.0, 8.2], [-20.1, 6.6, 8.2], '#f3deb0', 1);

  // 상행선(+Z) 케이블카 탑승 돌출 포털
  addBox(buckets, -9.5, 9.5, 8.2, 9.0, 10.8, 15.2, '#dce4ec', 0);
  addBox(buckets, -9.2, 9.2, 11.2, 12.0, 10.8, 15.4, '#e8eef4', 0);
  pushQuad([-8.6, 11.35, 15.48], [-8.6, 11.82, 15.48], [8.6, 11.82, 15.48], [8.6, 11.35, 15.48], '#c4eefc', 1);

  // 3) 파도 아치형 백색 지붕 (11.8 ~ 16.4m)
  const waveY = x => {
    const u = x / 24.0; // -1 .. 1
    return 12.6 + 3.2 * Math.cos(u * Math.PI * 0.5) + 0.65 * Math.sin(u * Math.PI);
  };
  const segs = 12;
  const rDx = 48.0 / segs;
  for (let i = 0; i < segs; i++) {
    const x0 = -24.0 + i * rDx;
    const x1 = x0 + rDx;
    const y0 = waveY(x0), y1 = waveY(x1);
    const shade = i % 2 === 0 ? '#f0f4f8' : '#e2e9f0';
    pushQuad([x0, y0, 13.8], [x0, y0, -13.4], [x1, y1, -13.4], [x1, y1, 13.8], shade, 0);
    pushQuad([x0, y0 - 0.85, 13.8], [x0, y0, 13.8], [x1, y1, 13.8], [x1, y1 - 0.85, 13.8], '#d2dce6', 0);
    pushQuad([x1, y1 - 0.85, -13.4], [x1, y1, -13.4], [x0, y0, -13.4], [x0, y0 - 0.85, -13.4], '#c4d0dc', 0);
    pushQuad([x0, y0 - 0.68, 13.88], [x0, y0 - 0.34, 13.88], [x1, y1 - 0.34, 13.88], [x1, y1 - 0.68, 13.88], '#dcf3fc', 1);
  }

  // 4) 강철 케이블 지주 프레임 (0 ~ 22.0m) 및 상행 케이블, 곤돌라 캐빈
  const pz = 14.8;
  const topY = 20.8;
  for (const sx of [-1, 1]) {
    addStrut(buckets, [sx * 6.4, 2.0, pz + 1.8], [sx * 3.8, topY, pz], 0.42, '#e2e9f0', 0);
    addStrut(buckets, [sx * 6.4, 2.0, pz - 1.8], [sx * 3.8, topY, pz], 0.42, '#d4dde6', 0);
    addStrut(buckets, [sx * 5.2, 11.4, pz + 0.9], [sx * 5.2, 11.4, pz - 0.9], 0.24, '#c8d3de', 0);
  }
  addStrut(buckets, [-4.8, 13.5, pz], [4.8, 13.5, pz], 0.30, '#dce4ec', 0);
  addStrut(buckets, [-4.2, 17.6, pz], [4.2, 17.6, pz], 0.28, '#dce4ec', 0);
  addStrut(buckets, [-4.6, 13.7, pz], [4.0, 17.4, pz], 0.18, '#cfd8e2', 0);
  addStrut(buckets, [4.6, 13.7, pz], [-4.0, 17.4, pz], 0.18, '#cfd8e2', 0);
  // 상부 도르래 횡완 (22.0m 꼭대기)
  addBox(buckets, -6.8, 6.8, 20.0, 21.2, pz - 0.8, pz + 0.8, '#dce5ee', 0);
  addBox(buckets, -3.8, 3.8, 21.2, 22.0, pz - 0.45, pz + 0.45, '#e8eff6', 0);
  pushQuad([-6.4, 20.3, pz + 0.86], [-6.4, 20.85, pz + 0.86], [6.4, 20.85, pz + 0.86], [6.4, 20.3, pz + 0.86], '#f7e1ad', 1);

  for (const sx of [-4.6, 4.6]) {
    addStrut(buckets, [sx, 10.6, 10.2], [sx, 20.4, pz], 0.13, '#54616e', 0);
    addStrut(buckets, [sx, 20.4, pz], [sx, 19.2, 20.8], 0.13, '#54616e', 0);
    const cz = sx < 0 ? 18.0 : 12.6;
    const cy = sx < 0 ? 17.4 : 14.0;
    addStrut(buckets, [sx, cy + 2.0, cz], [sx, cy + 0.8, cz], 0.09, '#788490', 0);
    addBox(buckets, sx - 1.0, sx + 1.0, cy - 1.2, cy + 0.8, cz - 1.1, cz + 1.1, sx < 0 ? '#e6eef5' : '#d6e3ee', 0);
    pushQuad([sx - 0.78, cy - 0.72, cz + 1.16], [sx - 0.78, cy + 0.35, cz + 1.16], [sx + 0.78, cy + 0.35, cz + 1.16], [sx + 0.78, cy - 0.72, cz + 1.16], '#f9e5b4', 1);
  }

  await exportBuckets(
    buckets,
    ['TongyeongCablecarStation_panel', 'TongyeongCablecarStation_glow'],
    [0.64, 0.66, 0.58],
    'public/models/heroes/tongyeong-cablecar-station.glb',
    { rough: 0.34, metal: 0.38 }
  );
  console.log('Generated public/models/heroes/tongyeong-cablecar-station.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildCheonanIndependenceHall();
await buildTongyeongCablecarStation();
