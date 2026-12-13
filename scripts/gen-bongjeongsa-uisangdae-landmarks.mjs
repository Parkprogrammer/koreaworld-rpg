// 안동 봉정사 극락전과 양양 낙산사 의상대 지역 문화유산 랜드마크 2종 생성기.
// 안동 봉정사 극락전: 경북 안동시, 국보 제15호, 유네스코 산사 세계유산, 폭 약 11.5m x 깊이 7.5m, 높이 약 7.6m (정면 3칸 측면 4칸 주심포 맞배지붕, 낮은 화강암 기단과 중앙 돌계단, 배흘림 자연 목재 기둥, 고려 전기 주심포 공포대, 백색 회벽과 중앙 격자문 및 좌우 살창, 가파른 곡선 맞배 기와지붕과 박공판, 야간 전각 조명).
// 양양 낙산사 의상대: 강원 양양군, 동해 절벽 팔각정, 지름 약 7.6m, 높이 약 7.4m (해안 화강암 연석과 단을 이룬 팔각 기단, 주칠 목조 기둥 8주와 목재 난간, 단청 처마 공포대, 8면 곡선 팔모 기와지붕과 추녀마루, 정상부 절병통, 야간 등불 및 처마 조명).
// 치수, 외벽 비례, 단청과 야간 조명은 공개 문화재 자료에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.28 : (matOpts.rough ?? 0.65))
      .setMetallicFactor(lit ? 0.06 : (matOpts.metal ?? 0.06))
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

function addSideBox(buckets, x0, x1, y0, y1, z0, z1, hex, lit = 0) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[lit].push([[a, b, d, e], null, c]);
  q([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]);
  q([x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0]);
  q([x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]);
  q([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]);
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

function addPolyPrism(buckets, cx, cz, y0, y1, r0, r1, sides, rotOffset, hex, lit = 0, capTop = true) {
  const c = new Color(hex).toArray();
  const ring = (y, r) => {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = rotOffset + (i / sides) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
    }
    return pts;
  };
  const b = ring(y0, r0);
  const t = ring(y1, r1);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    buckets[lit].push([[b[i], t[i], t[j], b[j]], null, c]);
  }
  if (capTop && r1 > 1e-4) {
    const center = [cx, y1, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      buckets[lit].push([[center, t[j], t[i]], [0, 1, 0], c]);
    }
  }
}

function addEntasisColumn(buckets, cx, cz, y0, y1, rBase, rBelly, rTop, hex) {
  const yMid = y0 + (y1 - y0) * 0.38;
  addPolyPrism(buckets, cx, cz, y0, yMid, rBase, rBelly, 4, Math.PI / 4, hex, 0, false);
  addPolyPrism(buckets, cx, cz, yMid, y1, rBelly, rTop, 4, Math.PI / 4, hex, 0, false);
}

// 1. 안동 봉정사 극락전 (11.5m x 7.5m x 7.6m, 국보 제15호, 정면 3칸 측면 4칸 주심포 맞배지붕)
async function buildBongjeongsaGeungnakjeon() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 낮은 화강암 기단 (y: 0 ~ 0.92m, 10.6m x 6.6m) 및 중앙 돌계단
  addBox(buckets, -5.30, 5.30, 0.0, 0.42, -3.30, 3.30, '#a6a196', 0);
  addBox(buckets, -5.00, 5.00, 0.42, 0.80, -3.02, 3.02, '#b5b0a4', 0);
  addBox(buckets, -5.12, 5.12, 0.80, 0.92, -3.14, 3.14, '#c5c0b4', 0);

  // 전면(+Z) 중앙 화강암 3단 돌계단과 소맷돌
  for (let s = 0; s < 3; s++) {
    const y0 = s * 0.30;
    const y1 = Math.min(0.90, (s + 1) * 0.30);
    const z0 = 3.14 + (2 - s) * 0.34;
    const z1 = 3.14 + (3 - s) * 0.34;
    addBox(buckets, -1.28, 1.28, y0, y1, z0, z1, s % 2 === 0 ? '#c2bdb1' : '#b4afa3', 0);
  }
  for (const side of [-1, 1]) {
    const x0 = side * 1.28;
    const x1 = side * 1.54;
    addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 0.86, 3.14, 4.18, '#aca79c', 0);
  }

  // 기단 전면/후면 은은한 야간 상향 조명 띠
  pushQuad([-4.55, 0.50, 3.05], [-4.55, 0.68, 3.05], [-2.05, 0.68, 3.05], [-2.05, 0.50, 3.05], '#f4d593', 1);
  pushQuad([2.05, 0.50, 3.05], [2.05, 0.68, 3.05], [4.55, 0.68, 3.05], [4.55, 0.50, 3.05], '#f4d593', 1);
  pushQuad([4.35, 0.50, -3.05], [4.35, 0.68, -3.05], [-4.35, 0.68, -3.05], [-4.35, 0.50, -3.05], '#f0ce88', 1);

  // 2) 정면 3칸 측면 4칸 배흘림 자연 목재 기둥과 주춧돌, 주심포 공포
  const colXs = [-4.35, -1.55, 1.55, 4.35];
  const colZs = [-2.50, -1.25, 0.0, 1.25, 2.50];
  for (const cx of colXs) {
    for (const cz of colZs) {
      const isPerimeter = Math.abs(cx) > 4.2 || Math.abs(cz) > 2.4;
      if (!isPerimeter) continue;
      // 화강암 주춧돌
      addSideBox(buckets, cx - 0.24, cx + 0.24, 0.92, 1.14, cz - 0.24, cz + 0.24, '#c2bdb0', 0);
      // 배흘림 자연 고재 기둥 (y: 1.14 ~ 3.74m)
      addEntasisColumn(buckets, cx, cz, 1.14, 3.74, 0.20, 0.24, 0.17, '#6b4d37');
      // 고려 전기 주심포 공포 주두
      addSideBox(buckets, cx - 0.34, cx + 0.34, 3.72, 4.02, cz - 0.34, cz + 0.34, '#5e422d', 0);
    }
  }

  // 3) 백색 회벽 본체와 목조 인방재 (하인방, 중인방, 상인방)
  addSideBox(buckets, -4.32, 4.32, 0.92, 3.76, -2.47, 2.47, '#ece7db', 0);
  addSideBox(buckets, -4.40, 4.40, 0.94, 1.16, -2.53, 2.53, '#583d2a', 0);
  addSideBox(buckets, -4.38, 4.38, 2.02, 2.14, -2.52, 2.52, '#5c402c', 0);
  addSideBox(buckets, -4.42, 4.42, 3.54, 3.76, -2.55, 2.55, '#543927', 0);

  // 중앙 칸 격자 분합문 (전면 +Z, x: -1.25 ~ 1.25, y: 1.16 ~ 3.44m)
  pushQuad([-1.24, 1.18, 2.51], [-1.24, 3.44, 2.51], [1.24, 3.44, 2.51], [1.24, 1.18, 2.51], '#fae0a2', 1);
  for (const vx of [-1.24, -0.62, 0.0, 0.62, 1.24]) {
    pushQuad([vx - 0.04, 1.16, 2.54], [vx - 0.04, 3.46, 2.54], [vx + 0.04, 3.46, 2.54], [vx + 0.04, 1.16, 2.54], '#4b3322', 0);
  }
  for (const hy of [1.18, 1.74, 2.30, 2.86, 3.44]) {
    pushQuad([-1.26, hy - 0.035, 2.54], [-1.26, hy + 0.035, 2.54], [1.26, hy + 0.035, 2.54], [1.26, hy - 0.035, 2.54], '#4b3322', 0);
  }

  // 좌우 협칸 살창 (전면 +Z, 세로 살대 창호 + 내부 온화한 전각 조명)
  for (const side of [-1, 1]) {
    const cx = side * 2.95;
    const x0 = cx - 0.92;
    const x1 = cx + 0.92;
    pushQuad([x0, 2.16, 2.51], [x0, 3.36, 2.51], [x1, 3.36, 2.51], [x1, 2.16, 2.51], '#f7da98', 1);
    for (let k = 0; k <= 4; k++) {
      const bx = x0 + (k / 4) * (x1 - x0);
      pushQuad([bx - 0.028, 2.14, 2.54], [bx - 0.028, 3.38, 2.54], [bx + 0.028, 3.38, 2.54], [bx + 0.028, 2.14, 2.54], '#4c3423', 0);
    }
    pushQuad([x0 - 0.03, 2.13, 2.54], [x0 - 0.03, 2.21, 2.54], [x1 + 0.03, 2.21, 2.54], [x1 + 0.03, 2.13, 2.54], '#4c3423', 0);
    pushQuad([x0 - 0.03, 3.33, 2.54], [x0 - 0.03, 3.41, 2.54], [x1 + 0.03, 3.41, 2.54], [x1 + 0.03, 3.33, 2.54], '#4c3423', 0);
  }

  // 후면 중앙 칸 창호 (야간 은은한 불빛)
  pushQuad([1.05, 1.90, -2.51], [1.05, 3.30, -2.51], [-1.05, 3.30, -2.51], [-1.05, 1.90, -2.51], '#f4d48f', 1);
  pushQuad([0.04, 1.88, -2.54], [0.04, 3.32, -2.54], [-0.04, 3.32, -2.54], [-0.04, 1.88, -2.54], '#4b3322', 0);
  pushQuad([1.07, 2.56, -2.54], [1.07, 2.64, -2.54], [-1.07, 2.64, -2.54], [-1.07, 2.56, -2.54], '#4b3322', 0);

  // 주심포 창방, 장여 및 소박한 고려 고채 띠 (y: 3.76 ~ 4.24m)
  addSideBox(buckets, -4.55, 4.55, 3.76, 3.96, -2.68, 2.68, '#7a4834', 0);
  addSideBox(buckets, -4.75, 4.75, 3.96, 4.12, -2.86, 2.86, '#4c6654', 0);
  addBox(buckets, -4.92, 4.92, 4.12, 4.26, -3.02, 3.02, '#6c4d35', 0);

  // 4) 가파른 곡선 맞배 기와지붕 (11.5m x 7.5m, y: 4.18 ~ 7.60m)
  const halfX = 5.75;
  const halfZ = 3.75;
  const eaveY = 4.18;
  const ridgeY = 7.08;
  const peakY = 7.60;
  const nx = 5;
  const nz = 2;

  const roofH = (x, z) => {
    const az = Math.abs(z) / halfZ;
    const ax = Math.abs(x) / halfX;
    const slope = Math.pow(1 - az, 1.38);
    const endLift = 0.22 * Math.pow(ax, 2.2) + 0.16 * Math.pow(az * ax, 1.6);
    return eaveY + (ridgeY - eaveY) * slope + endLift;
  };

  for (let ix = 0; ix < nx; ix++) {
    const x0 = -halfX + (ix / nx) * (halfX * 2);
    const x1 = -halfX + ((ix + 1) / nx) * (halfX * 2);
    for (let iz = 0; iz < nz; iz++) {
      const z0 = (iz / nz) * halfZ;
      const z1 = ((iz + 1) / nz) * halfZ;
      const tileHex = (ix + iz) % 2 === 0 ? '#2f353d' : '#3a414b';
      pushQuad([x0, roofH(x0, z1), z1], [x0, roofH(x0, z0), z0], [x1, roofH(x1, z0), z0], [x1, roofH(x1, z1), z1], tileHex, 0);
      pushQuad([x1, roofH(x1, -z1), -z1], [x1, roofH(x1, -z0), -z0], [x0, roofH(x0, -z0), -z0], [x0, roofH(x0, -z1), -z1], tileHex, 0);
    }
    const yf0 = roofH(x0, halfZ), yf1 = roofH(x1, halfZ);
    pushQuad([x0, yf0 - 0.28, halfZ], [x0, yf0, halfZ], [x1, yf1, halfZ], [x1, yf1 - 0.28, halfZ], '#cbc6bc', 0);
    pushQuad([x1, yf1 - 0.28, -halfZ], [x1, yf1, -halfZ], [x0, yf0, -halfZ], [x0, yf0 - 0.28, -halfZ], '#beb9af', 0);
    if (Math.abs((x0 + x1) * 0.5) < halfX * 0.88) {
      pushQuad([x0, yf0 - 0.44, halfZ - 0.32], [x0, yf0 - 0.26, halfZ - 0.32], [x1, yf1 - 0.26, halfZ - 0.32], [x1, yf1 - 0.44, halfZ - 0.32], '#f6da9c', 1);
      pushQuad([x1, yf1 - 0.44, -halfZ + 0.32], [x1, yf1 - 0.26, -halfZ + 0.32], [x0, yf0 - 0.26, -halfZ + 0.32], [x0, yf0 - 0.44, -halfZ + 0.32], '#f2d390', 1);
    }
  }

  // 양측 박공벽(삼각형 백색 회벽 + 목조 가구)과 두드러진 목조 박공판(풍판)
  for (const sx of [-1, 1]) {
    const wx = sx * 4.35;
    const gx = sx * halfX;
    const yPeakW = roofH(wx, 0) - 0.08;
    const yEaveW = roofH(wx, 2.50);
    const triPts = sx > 0
      ? [[wx, yEaveW, -2.50], [wx, yPeakW, 0], [wx, yEaveW, 2.50]]
      : [[wx, yEaveW, 2.50], [wx, yPeakW, 0], [wx, yEaveW, -2.50]];
    buckets[0].push([triPts, null, new Color('#e8e3d6').toArray()]);
    // 박공벽 내부 대공과 중방 목재 부재
    addStrut(buckets, [wx + sx * 0.04, yEaveW, 0], [wx + sx * 0.04, yPeakW, 0], 0.10, '#5a3f2c', 0);
    addStrut(buckets, [wx + sx * 0.04, (yEaveW + yPeakW) * 0.5, -1.25], [wx + sx * 0.04, (yEaveW + yPeakW) * 0.5, 1.25], 0.09, '#5a3f2c', 0);

    // 박공판 (지붕 양끝을 따라 내려오는 목조 풍판과 내림마루)
    for (let iz = 0; iz < nz; iz++) {
      const z0 = (iz / nz) * halfZ;
      const z1 = ((iz + 1) / nz) * halfZ;
      const y0 = roofH(gx, z0);
      const y1 = roofH(gx, z1);
      if (sx > 0) {
        pushQuad([gx, y1 - 0.38, z1], [gx, y1 + 0.06, z1], [gx, y0 + 0.06, z0], [gx, y0 - 0.38, z0], '#644631', 0);
        pushQuad([gx, y0 - 0.38, -z0], [gx, y0 + 0.06, -z0], [gx, y1 + 0.06, -z1], [gx, y1 - 0.38, -z1], '#644631', 0);
      } else {
        pushQuad([gx, y0 - 0.38, z0], [gx, y0 + 0.06, z0], [gx, y1 + 0.06, z1], [gx, y1 - 0.38, z1], '#644631', 0);
        pushQuad([gx, y1 - 0.38, -z1], [gx, y1 + 0.06, -z1], [gx, y0 + 0.06, -z0], [gx, y0 - 0.38, -z0], '#644631', 0);
      }
      addStrut(buckets, [gx, y0 + 0.08, z0], [gx, y1 + 0.08, z1], 0.14, '#242930', 0);
      addStrut(buckets, [gx, y0 + 0.08, -z0], [gx, y1 + 0.08, -z1], 0.14, '#242930', 0);
    }
  }

  // 용마루와 양끝 망와(기와 마감)
  addStrut(buckets, [-halfX, roofH(-halfX, 0) + 0.12, 0], [0, roofH(0, 0) + 0.12, 0], 0.20, '#23282f', 0);
  addStrut(buckets, [0, roofH(0, 0) + 0.12, 0], [halfX, roofH(halfX, 0) + 0.12, 0], 0.20, '#23282f', 0);
  for (const sx of [-1, 1]) {
    const endY = roofH(sx * halfX, 0);
    addBox(buckets, sx * halfX - 0.22, sx * halfX + 0.22, endY - 0.02, peakY, -0.20, 0.20, '#2d323a', 0);
  }

  await exportBuckets(
    buckets,
    ['BongjeongsaGeungnakjeon_panel', 'BongjeongsaGeungnakjeon_glow'],
    [0.72, 0.56, 0.30],
    'public/models/heroes/andong-bongjeongsa-geungnakjeon.glb',
    { rough: 0.68, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/andong-bongjeongsa-geungnakjeon.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 양양 낙산사 의상대 (지름 7.6m x 높이 7.4m, 동해 절벽 팔각정)
async function buildNaksansaUisangdae() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const rot8 = Math.PI / 8; // 전면(+Z)이 평평한 변이 되도록 회전
  const octPt = (i, r, y) => {
    const a = rot8 + (i / 8) * Math.PI * 2;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  };

  // 1) 해안 화강암 연석과 단을 이룬 팔각 화강암 기단 (y: 0 ~ 1.14m)
  addPolyPrism(buckets, 0, 0, 0.0, 0.38, 3.68, 3.60, 8, rot8, '#9d9990', 0, true);
  addPolyPrism(buckets, 0, 0, 0.38, 0.98, 3.28, 3.22, 8, rot8, '#b5b0a5', 0, false);
  addPolyPrism(buckets, 0, 0, 0.98, 1.14, 3.38, 3.38, 8, rot8, '#c8c3b8', 0, true);

  // 전면(+Z) 진입 돌계단 3단
  for (let s = 0; s < 3; s++) {
    const y0 = s * 0.37;
    const y1 = Math.min(1.12, (s + 1) * 0.37);
    const z0 = 3.12 + (2 - s) * 0.32;
    const z1 = 3.12 + (3 - s) * 0.32;
    addBox(buckets, -0.92, 0.92, y0, y1, z0, z1, s % 2 === 0 ? '#c4bfb3' : '#b4afa3', 0);
  }

  // 2) 팔각 목조 마루와 주칠 원기둥 8주, 화강암 주춧돌, 목재 난간
  addPolyPrism(buckets, 0, 0, 1.14, 1.42, 2.96, 2.96, 8, rot8, '#7e5a3c', 0, true);

  const colR = 2.66;
  for (let i = 0; i < 8; i++) {
    const [cx, , cz] = octPt(i, colR, 0);
    addSideBox(buckets, cx - 0.21, cx + 0.21, 1.14, 1.44, cz - 0.21, cz + 0.21, '#c4bfb2', 0);
    addPolyPrism(buckets, cx, cz, 1.44, 4.10, 0.16, 0.145, 4, Math.PI / 4, '#922f24', 0, false);
    addSideBox(buckets, cx - 0.22, cx + 0.22, 3.98, 4.16, cz - 0.22, cz + 0.22, '#2b6f5e', 0);

    // 8면 중 전면(+Z)만 개방하고 나머지 7면에 목재 난간 설치
    const j = (i + 1) % 8;
    const pA = octPt(i, colR, 0);
    const pB = octPt(j, colR, 0);
    const midZ = (pA[2] + pB[2]) * 0.5;
    const isEntry = midZ > 2.2;
    if (!isEntry) {
      addStrut(buckets, [pA[0], 1.56, pA[2]], [pB[0], 1.56, pB[2]], 0.06, '#7a5234', 0);
      addStrut(buckets, [pA[0], 2.26, pA[2]], [pB[0], 2.26, pB[2]], 0.065, '#8f3025', 0);
      for (const t of [0.33, 0.67]) {
        const bx = pA[0] + (pB[0] - pA[0]) * t;
        const bz = pA[2] + (pB[2] - pA[2]) * t;
        addStrut(buckets, [bx, 1.54, bz], [bx, 2.24, bz], 0.038, '#764e32', 0);
      }
      const gA = octPt(i, 3.26, 0.64);
      const gB = octPt(j, 3.26, 0.64);
      const gAt = octPt(i, 3.26, 0.80);
      const gBt = octPt(j, 3.26, 0.80);
      pushQuad(gA, gAt, gBt, gB, '#f5d692', 1);
    }
  }

  // 3) 팔각 단청 공포대(주홍 창방, 청록 단청, 황금 띠) 및 천장 중앙 야간 등불
  addPolyPrism(buckets, 0, 0, 3.76, 3.98, 2.86, 2.86, 8, rot8, '#943025', 0, false);
  addPolyPrism(buckets, 0, 0, 3.98, 4.22, 3.04, 3.04, 8, rot8, '#266d5c', 0, false);
  addPolyPrism(buckets, 0, 0, 4.22, 4.40, 3.16, 3.16, 8, rot8, '#c89a48', 0, false);

  // 정자 내부 천장 아래 황금빛 야간 전통 등불 (전방위 발광)
  addStrut(buckets, [0, 4.20, 0], [0, 3.45, 0], 0.035, '#3b281c', 0);
  addPolyPrism(buckets, 0, 0, 2.95, 3.45, 0.34, 0.30, 6, 0, '#fce3a0', 1, true);
  addPolyPrism(buckets, 0, 0, 3.45, 3.55, 0.38, 0.24, 6, 0, '#462f20', 0, false);

  // 4) 8면 곡선 팔모 기와지붕 (지름 7.6m, r=3.80m, y: 4.38 ~ 6.72m)
  const eaveR = 3.80;
  const eaveY = 4.38;
  const apexY = 6.72;
  const rings = 2;
  const roofY = u => {
    const slope = Math.pow(1 - u, 1.42);
    const lift = 0.28 * Math.pow(u, 2.6);
    return eaveY + (apexY - eaveY) * slope + lift;
  };

  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8;
    for (let k = 0; k < rings; k++) {
      const u0 = k / rings;
      const u1 = (k + 1) / rings;
      const r0 = Math.max(0.16, u0 * eaveR);
      const r1 = u1 * eaveR;
      const y0 = roofY(u0);
      const y1 = roofY(u1);
      const tileHex = (i + k) % 2 === 0 ? '#2f353e' : '#3b424d';
      const p0a = octPt(i, r0, y0);
      const p0b = octPt(j, r0, y0);
      const p1a = octPt(i, r1, y1);
      const p1b = octPt(j, r1, y1);
      pushQuad(p1a, p0a, p0b, p1b, tileHex, 0);
    }
    // 처마 끝 평고대(백색 마감) 및 처마 아래 황금빛 야간 조명 띠
    const eA = octPt(i, eaveR, roofY(1));
    const eB = octPt(j, eaveR, roofY(1));
    pushQuad([eA[0], eA[1] - 0.26, eA[2]], eA, eB, [eB[0], eB[1] - 0.26, eB[2]], '#cbc6bc', 0);

    const gA = octPt(i, eaveR - 0.34, roofY(1) - 0.24);
    const gB = octPt(j, eaveR - 0.34, roofY(1) - 0.24);
    pushQuad([gA[0], gA[1] - 0.18, gA[2]], gA, gB, [gB[0], gB[1] - 0.18, gB[2]], '#f8dc9a', 1);

    // 8개 팔각 추녀마루
    for (let k = 0; k < rings; k++) {
      const u0 = k / rings;
      const u1 = (k + 1) / rings;
      const p0 = octPt(i, Math.max(0.14, u0 * eaveR), roofY(u0) + 0.06);
      const p1 = octPt(i, u1 * eaveR, roofY(u1) + 0.06);
      addStrut(buckets, p0, p1, 0.12, '#232830', 0);
    }
  }

  // 5) 팔모지붕 정상부 절병통 (세라믹 연꽃 보주, y: 6.66 ~ 7.40m)
  addPolyPrism(buckets, 0, 0, 6.66, 6.86, 0.36, 0.28, 6, 0, '#363e47', 0, false);
  addPolyPrism(buckets, 0, 0, 6.86, 7.16, 0.26, 0.30, 6, 0, '#4a555e', 0, false);
  addPolyPrism(buckets, 0, 0, 7.16, 7.40, 0.24, 0.02, 6, 0, '#5a6670', 0, true);

  await exportBuckets(
    buckets,
    ['NaksansaUisangdae_panel', 'NaksansaUisangdae_glow'],
    [0.78, 0.62, 0.30],
    'public/models/heroes/yangyang-naksansa-uisangdae.glb',
    { rough: 0.60, metal: 0.08 }
  );
  console.log('Generated public/models/heroes/yangyang-naksansa-uisangdae.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildBongjeongsaGeungnakjeon();
await buildNaksansaUisangdae();
