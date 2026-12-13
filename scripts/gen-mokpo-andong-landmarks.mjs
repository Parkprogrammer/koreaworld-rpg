// 목포와 안동 지역 랜드마크 2종 (목포해상케이블카 북항승강장, 안동 월영교 월영정).
// 목포해상케이블카 북항승강장: 전남 목포시 북항, 높이 약 28m (계단형 백색 해안 파도 지붕선, 전면 유리 탑승 데크, 옥상 전망 테라스, 철골 케이블 지주 프레임, 야간 수변 조명).
// 안동 월영교 월영정: 경북 안동시 낙동강, 높이 약 16m (낙동강을 가로지르는 목재 보도교, 중앙 2층 팔각 전통 정자 월영정, 검정 기와 곡선 처마, 목재 데크와 난간, 석재,목재 교각, 야간 황금빛 교량 등불 조명).
// 지붕 곡률, 지주 규격, 교량 경간, 정자 비례, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.38))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.34))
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

function addPrism(buckets, sides, rBot, rTop, y0, y1, hex, lit = 0, capTop = true) {
  const c = new Color(hex).toArray();
  const pts0 = [], pts1 = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2 + Math.PI / sides;
    pts0.push([Math.cos(a) * rBot, y0, Math.sin(a) * rBot]);
    pts1.push([Math.cos(a) * rTop, y1, Math.sin(a) * rTop]);
  }
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    buckets[lit].push([[pts0[i], pts1[i], pts1[j], pts0[j]], null, c]);
    if (capTop && rTop > 0.05) {
      buckets[lit].push([[pts1[i], [0, y1, 0], pts1[j]], null, c]);
    }
  }
}

// 1. 목포해상케이블카 북항승강장 (28m, 계단형 백색 해안 파도 지붕 + 유리 탑승 데크 + 옥상 전망 테라스 + 케이블 철골 지주 + 야간 수변 조명)
async function buildMokpoCablecarNorth() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 수변 광장 기단 및 1층 매표 로비 (0 ~ 6.0m)
  addBox(buckets, -25.0, 25.0, 0, 2.2, -15.5, 15.5, '#c4ccd4', 0);
  addBox(buckets, -22.5, 22.5, 2.2, 6.0, -12.5, 12.5, '#2d5c76', 0);
  // 1층 전면,후면 따뜻한 수변 조명 유리띠
  pushQuad([-20.0, 2.8, 12.6], [-20.0, 5.4, 12.6], [20.0, 5.4, 12.6], [20.0, 2.8, 12.6], '#f5dfae', 1);
  pushQuad([20.0, 2.8, -12.6], [20.0, 5.4, -12.6], [-20.0, 5.4, -12.6], [-20.0, 2.8, -12.6], '#f2d9a4', 1);

  // 2) 2층~3층 전면 유리 탑승 데크 (6.0 ~ 13.8m)
  addBox(buckets, -21.5, 21.5, 6.0, 6.7, -13.4, 13.4, '#e3e9ef', 0);
  addBox(buckets, -21.0, 21.0, 6.7, 13.8, -11.8, 11.8, '#2b6787', 0);

  const bays = 8;
  const dx = 42.0 / bays;
  for (let i = 0; i <= bays; i++) {
    const x = -21.0 + i * dx;
    addBox(buckets, x - 0.32, x + 0.32, 2.2, 14.0, 11.6, 12.2, '#e6ecf2', 0);
    addBox(buckets, x - 0.32, x + 0.32, 2.2, 14.0, -12.2, -11.6, '#d3dce4', 0);
    if (i < bays) {
      const x0 = x + 0.45, x1 = x + dx - 0.45;
      const litFront = i >= 1 && i <= 6;
      pushQuad([x0, 7.3, 11.9], [x0, 12.9, 11.9], [x1, 12.9, 11.9], [x1, 7.3, 11.9], litFront ? '#f6e2b4' : '#3a7a9c', litFront ? 1 : 0);
      pushQuad([x1, 7.3, -11.9], [x1, 12.6, -11.9], [x0, 12.6, -11.9], [x0, 7.3, -11.9], i % 2 === 0 ? '#f0daaa' : '#326d8d', i % 2 === 0 ? 1 : 0);
    }
  }
  // 측면 유리창 발광
  pushQuad([21.1, 7.4, 9.0], [21.1, 12.6, 9.0], [21.1, 12.6, -9.0], [21.1, 7.4, -9.0], '#f3deb0', 1);
  pushQuad([-21.1, 7.4, -9.0], [-21.1, 12.6, -9.0], [-21.1, 12.6, 9.0], [-21.1, 7.4, 9.0], '#f3deb0', 1);

  // 해상 방면(+Z) 케이블카 탑승 돌출 데크 및 출입 포털
  addBox(buckets, -10.5, 10.5, 9.2, 10.1, 11.8, 17.0, '#dce4ec', 0);
  addBox(buckets, -10.2, 10.2, 13.0, 13.8, 11.8, 17.2, '#e8eef4', 0);
  addBox(buckets, -10.0, -8.8, 6.0, 13.4, 15.8, 17.0, '#cfd8e2', 0);
  addBox(buckets, 8.8, 10.0, 6.0, 13.4, 15.8, 17.0, '#cfd8e2', 0);
  pushQuad([-9.6, 13.15, 17.28], [-9.6, 13.65, 17.28], [9.6, 13.65, 17.28], [9.6, 13.15, 17.28], '#bfeffc', 1);

  // 3) 계단형 백색 해안 파도 지붕선 및 옥상 전망 테라스 (13.8 ~ 19.4m)
  // 옥상 전망 테라스 바닥과 유리 난간
  addBox(buckets, -16.0, 16.0, 13.8, 14.4, -10.0, 10.0, '#cfd6de', 0);
  addBox(buckets, -15.6, 15.6, 14.4, 15.5, 9.6, 9.9, '#6ca4c0', 0);
  addBox(buckets, -15.6, 15.6, 14.4, 15.5, -9.9, -9.6, '#6ca4c0', 0);
  pushQuad([-14.8, 14.55, 9.96], [-14.8, 14.95, 9.96], [14.8, 14.95, 9.96], [14.8, 14.55, 9.96], '#f7e4b8', 1);

  // 계단형 2단 파도 지붕 쉘
  const waveUpper = x => {
    const u = x / 25.0; // -1 .. 1
    return 16.2 + 2.4 * Math.cos(u * Math.PI * 0.5) + 0.85 * Math.sin(u * Math.PI);
  };
  const waveLower = x => {
    const u = x / 24.0;
    return 14.2 + 1.3 * Math.cos(u * Math.PI * 0.5) - 0.55 * Math.sin(u * Math.PI);
  };
  const segs = 12;
  const rDx = 50.0 / segs;
  for (let i = 0; i < segs; i++) {
    const x0 = -25.0 + i * rDx;
    const x1 = x0 + rDx;
    const y0 = waveUpper(x0), y1 = waveUpper(x1);
    const ly0 = waveLower(x0), ly1 = waveLower(x1);
    const shade = i % 2 === 0 ? '#f0f4f8' : '#e2e9f0';
    // 상단 파도 지붕 (-Z측 메인 캐노피)
    pushQuad([x0, y0, 4.5], [x0, y0, -14.8], [x1, y1, -14.8], [x1, y1, 4.5], shade, 0);
    pushQuad([x0, y0 - 0.9, 4.5], [x0, y0, 4.5], [x1, y1, 4.5], [x1, y1 - 0.9, 4.5], '#d2dce6', 0);
    pushQuad([x1, y1 - 0.9, -14.8], [x1, y1, -14.8], [x0, y0, -14.8], [x0, y0 - 0.9, -14.8], '#c4d0dc', 0);
    // 파도 처마 야간 발광 라인
    pushQuad([x0, y0 - 0.72, 4.58], [x0, y0 - 0.35, 4.58], [x1, y1 - 0.35, 4.58], [x1, y1 - 0.72, 4.58], '#d4f2fc', 1);

    // 하단 계단형 해안 처마 (+Z측)
    pushQuad([x0, ly0, 14.6], [x0, ly0, 3.8], [x1, ly1, 3.8], [x1, ly1, 14.6], '#e6edf4', 0);
    pushQuad([x0, ly0 - 0.7, 14.6], [x0, ly0, 14.6], [x1, ly1, 14.6], [x1, ly1 - 0.7, 14.6], '#cbd6e0', 0);
  }
  // 옥상 전망대 지붕 지지 기둥
  for (const sx of [-16.0, -6.0, 6.0, 16.0]) {
    addBox(buckets, sx - 0.38, sx + 0.38, 13.8, waveUpper(sx) - 0.5, -11.5, -10.7, '#d8e1ea', 0);
    addBox(buckets, sx - 0.38, sx + 0.38, 13.8, waveUpper(sx) - 0.5, 3.2, 4.0, '#e0e7ef', 0);
  }

  // 4) 해상 케이블카 철골 지주 프레임 (Y: 0 ~ 28.0m) 및 현수 케이블, 곤돌라 캐빈
  const pz = 15.2;
  const topY = 26.8;
  for (const sx of [-1, 1]) {
    const baseF = [sx * 7.4, 2.0, pz + 2.2];
    const baseB = [sx * 7.4, 2.0, pz - 2.2];
    const topP = [sx * 4.2, topY, pz];
    addStrut(buckets, baseF, topP, 0.48, '#e2e9f0', 0);
    addStrut(buckets, baseB, topP, 0.48, '#d4dde6', 0);
    // 수평 브레이스
    addStrut(buckets, [sx * 6.0, 13.5, pz + 1.2], [sx * 6.0, 13.5, pz - 1.2], 0.28, '#c8d3de', 0);
    addStrut(buckets, [sx * 5.0, 20.5, pz + 0.6], [sx * 5.0, 20.5, pz - 0.6], 0.26, '#c8d3de', 0);
  }
  // 지주 상부 횡빔 및 X 브레이싱
  addStrut(buckets, [-5.6, 17.0, pz], [5.6, 17.0, pz], 0.34, '#dce4ec', 0);
  addStrut(buckets, [-4.8, 22.5, pz], [4.8, 22.5, pz], 0.32, '#dce4ec', 0);
  addStrut(buckets, [-5.4, 17.2, pz], [4.6, 22.3, pz], 0.20, '#cfd8e2', 0);
  addStrut(buckets, [5.4, 17.2, pz], [-4.6, 22.3, pz], 0.20, '#cfd8e2', 0);

  // 최상부 도르래 횡완 (28.0m 꼭대기 포함)
  addBox(buckets, -7.8, 7.8, 25.8, 27.2, pz - 0.9, pz + 0.9, '#dce5ee', 0);
  addBox(buckets, -4.5, 4.5, 27.2, 28.0, pz - 0.5, pz + 0.5, '#e8eff6', 0);
  // 지주 상부 야간 비콘 및 수변 강조 조명
  pushQuad([-7.4, 26.2, pz + 0.96], [-7.4, 26.8, pz + 0.96], [7.4, 26.8, pz + 0.96], [7.4, 26.2, pz + 0.96], '#f7e1ad', 1);
  pushQuad([7.4, 26.2, pz - 0.96], [7.4, 26.8, pz - 0.96], [-7.4, 26.8, pz - 0.96], [-7.4, 26.2, pz - 0.96], '#f7e1ad', 1);

  // 케이블 라인 및 승객용 곤돌라 캐빈 2대
  for (const sx of [-5.2, 5.2]) {
    addStrut(buckets, [sx, 12.2, 10.5], [sx, 26.2, pz], 0.14, '#54616e', 0);
    addStrut(buckets, [sx, 26.2, pz], [sx, 24.4, 21.8], 0.14, '#54616e', 0);
    // 곤돌라 캐빈
    const cz = sx < 0 ? 18.8 : 13.0;
    const cy = sx < 0 ? 22.2 : 17.2;
    addStrut(buckets, [sx, cy + 2.4, cz], [sx, cy + 0.9, cz], 0.10, '#788490', 0);
    addBox(buckets, sx - 1.1, sx + 1.1, cy - 1.3, cy + 0.9, cz - 1.2, cz + 1.2, sx < 0 ? '#e6eef5' : '#d6e3ee', 0);
    pushQuad([sx - 0.85, cy - 0.8, cz + 1.26], [sx - 0.85, cy + 0.4, cz + 1.26], [sx + 0.85, cy + 0.4, cz + 1.26], [sx + 0.85, cy - 0.8, cz + 1.26], '#f9e5b4', 1);
  }

  await exportBuckets(
    buckets,
    ['MokpoCablecarNorth_panel', 'MokpoCablecarNorth_glow'],
    [0.64, 0.66, 0.58],
    'public/models/heroes/mokpo-cablecar-north.glb',
    { rough: 0.34, metal: 0.38 }
  );
  console.log('Generated public/models/heroes/mokpo-cablecar-north.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 안동 월영교 월영정 (16m, 낙동강 목재 보도교 + 중앙 2층 팔각 전통 정자 월영정 + 검정 기와 곡선 처마 + 야간 황금빛 교량 등불)
async function buildAndongWolyeonggyo() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const spanHalf = 64.0; // 총 길이 128m 중심 구간
  const deckY = 4.9;
  const halfW = 2.4;

  // 1) 중앙 팔각 석재 교각 및 좌우 석재,목재 교각 (0 ~ 4.9m)
  addPrism(buckets, 8, 9.1, 8.5, 0, 4.7, '#928e86', 0, true);
  addPrism(buckets, 8, 8.9, 8.9, 4.4, 4.9, '#7a7770', 0, true);

  for (const px of [-60, -48, -36, -24, -14, 14, 24, 36, 48, 60]) {
    // 석재 기초 받침
    addBox(buckets, px - 1.15, px + 1.15, 0, 1.8, -2.5, 2.5, '#8c8981', 0);
    // 목재 교각 기둥 쌍 + 수평 보
    for (const sz of [-1.7, 1.7]) {
      addBox(buckets, px - 0.38, px + 0.38, 1.8, deckY - 0.3, sz - 0.38, sz + 0.38, '#6a4830', 0);
    }
    addBox(buckets, px - 0.45, px + 0.45, deckY - 0.65, deckY - 0.15, -2.55, 2.55, '#5e3f29', 0);
  }

  // 2) 목재 보도교 데크, 종방향 보, 전통 난간 및 황금빛 야간 교량 등불
  // 좌우 교량 상판 (-64..-8, 8..64)
  for (const [x0, x1] of [[-spanHalf, -7.8], [7.8, spanHalf]]) {
    addBox(buckets, x0, x1, deckY - 0.25, deckY + 0.22, -halfW, halfW, '#9b6b43', 0);
    // 양측 목재 난간 상하 레일
    for (const sz of [-1, 1]) {
      const rz = sz * (halfW - 0.12);
      addBox(buckets, x0, x1, deckY + 0.95, deckY + 1.12, rz - 0.10, rz + 0.10, '#784e30', 0);
      addBox(buckets, x0, x1, deckY + 0.50, deckY + 0.64, rz - 0.08, rz + 0.08, '#855838', 0);
      // 야간 황금빛 교량 하부 수변 조명 띠
      const lz = sz * (halfW + 0.06);
      if (sz > 0) {
        pushQuad([x0, deckY - 0.22, lz], [x0, deckY + 0.08, lz], [x1, deckY + 0.08, lz], [x1, deckY - 0.22, lz], '#f5c76c', 1);
      } else {
        pushQuad([x1, deckY - 0.22, lz], [x1, deckY + 0.08, lz], [x0, deckY + 0.08, lz], [x0, deckY - 0.22, lz], '#f5c76c', 1);
      }
    }
  }

  // 난간 동자주 (6m 간격) 및 교량 황금빛 전통 등불 (12m 간격)
  for (let x = -60; x <= 60; x += 6) {
    if (Math.abs(x) < 10) continue;
    for (const sz of [-1, 1]) {
      const rz = sz * (halfW - 0.12);
      addBox(buckets, x - 0.11, x + 0.11, deckY + 0.22, deckY + 1.20, rz - 0.11, rz + 0.11, '#6b452a', 0);
      if (Math.abs(x) % 12 === 0) {
        // 전통 등불 기둥 및 황금빛 발광 등롱
        addBox(buckets, x - 0.09, x + 0.09, deckY + 1.20, deckY + 2.05, rz - 0.09, rz + 0.09, '#5a3a22', 0);
        addBox(buckets, x - 0.24, x + 0.24, deckY + 2.05, deckY + 2.60, rz - 0.24, rz + 0.24, '#ffda86', 1);
        addBox(buckets, x - 0.30, x + 0.30, deckY + 2.60, deckY + 2.76, rz - 0.30, rz + 0.30, '#32373f', 0);
      }
    }
  }

  // 3) 중앙 2층 팔각 전통 정자 월영정 (4.9 ~ 16.0m)
  // 팔각 목재 마루 데크
  addPrism(buckets, 8, 8.7, 8.7, 4.9, 5.45, '#96653d', 0, true);

  // 1층 팔각 주칠 기둥 8개 (반지름 6.3m, 높이 5.45 ~ 9.5m)
  const rCol1 = 6.3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * rCol1;
    const cz = Math.sin(a) * rCol1;
    addBox(buckets, cx - 0.34, cx + 0.34, 5.45, 9.5, cz - 0.34, cz + 0.34, '#8b3a2b', 0);
    // 기둥 상단 창방,평방 연결
    const b = ((i + 1) / 8) * Math.PI * 2 + Math.PI / 8;
    const nx = Math.cos(b) * rCol1;
    const nz = Math.sin(b) * rCol1;
    addStrut(buckets, [cx, 9.1, cz], [nx, 9.1, nz], 0.26, '#7a3326', 0);
    // 팔각 난간 (교량 출입구 2방향 제외)
    if (i !== 3 && i !== 7) {
      const rx0 = Math.cos(a) * 8.2, rz0 = Math.sin(a) * 8.2;
      const rx1 = Math.cos(b) * 8.2, rz1 = Math.sin(b) * 8.2;
      addStrut(buckets, [rx0, 6.35, rz0], [rx1, 6.35, rz1], 0.14, '#7a4f30', 0);
    }
  }

  // 1층 정자 내부 따뜻한 황금빛 등불 조명 코어 및 처마 하부 간접 조명
  addPrism(buckets, 8, 5.4, 5.4, 8.3, 9.05, '#ffd478', 1, false);

  // 팔각 곡선 기와 지붕 생성 함수 (처마 반전 포함)
  const addOctRoof = (rEave, rMid, rTop, yEave, yMid, yTop, tileHex, eaveTrimHex) => {
    const cTile = new Color(tileHex).toArray();
    const cTrim = new Color(eaveTrimHex).toArray();
    const ring = (r, y, lift = 0) => {
      const arr = [];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        arr.push([Math.cos(a) * r, y + lift, Math.sin(a) * r]);
      }
      return arr;
    };
    const eBot = ring(rEave, yEave - 0.22, 0.25);
    const eTop = ring(rEave, yEave, 0.32);
    const mid = ring(rMid, yMid, 0.0);
    const top = rTop > 0.1 ? ring(rTop, yTop, 0.0) : null;
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8;
      // 처마 끝단
      buckets[0].push([[eBot[i], eTop[i], eTop[j], eBot[j]], null, cTrim]);
      // 하단 완만 곡선 기와면
      buckets[0].push([[eTop[i], mid[i], mid[j], eTop[j]], null, cTile]);
      // 상단 급경사 기와면
      if (top) {
        buckets[0].push([[mid[i], top[i], top[j], mid[j]], null, cTile]);
      } else {
        buckets[0].push([[mid[i], [0, yTop, 0], mid[j]], null, cTile]);
      }
      // 추녀마루(모서리 기와선) 강조
      addStrut(buckets, eTop[i], mid[i], 0.13, '#252a30', 0);
      addStrut(buckets, mid[i], top ? top[i] : [0, yTop, 0], 0.11, '#252a30', 0);
    }
  };

  // 1층 팔각 검정 기와 지붕 (Y: 9.2 ~ 11.4m)
  addOctRoof(8.9, 6.6, 4.7, 9.25, 10.25, 11.35, '#30363e', '#d8d2c6');

  // 2층 팔각 상부 누각 (Y: 11.35 ~ 13.3m)
  addPrism(buckets, 8, 4.35, 4.35, 11.35, 12.95, '#3b6a58', 0, false);
  // 2층 창호 황금빛 야간 조명 띠
  addPrism(buckets, 8, 4.42, 4.42, 11.65, 12.65, '#ffdf8e', 1, false);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const cx = Math.cos(a) * 4.45;
    const cz = Math.sin(a) * 4.45;
    addBox(buckets, cx - 0.24, cx + 0.24, 11.35, 13.15, cz - 0.24, cz + 0.24, '#8b3a2b', 0);
  }

  // 2층 팔각 검정 기와 지붕 (Y: 12.95 ~ 15.35m) 및 꼭대기 절병통 (15.35 ~ 16.0m)
  addOctRoof(6.4, 3.8, 0.0, 12.95, 14.05, 15.35, '#2b3038', '#dcd5c8');
  addPrism(buckets, 8, 0.42, 0.16, 15.30, 16.0, '#c8a052', 0, true);

  await exportBuckets(
    buckets,
    ['AndongWolyeonggyo_panel', 'AndongWolyeonggyo_glow'],
    [0.72, 0.56, 0.28],
    'public/models/heroes/andong-wolyeonggyo.glb',
    { rough: 0.46, metal: 0.18 }
  );
  console.log('Generated public/models/heroes/andong-wolyeonggyo.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildMokpoCablecarNorth();
await buildAndongWolyeonggyo();
