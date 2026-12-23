// 구례 화엄사 각황전.
// 구례 화엄사 각황전: 전남 구례군, 국보 제67호, 폭 약 22m x 15m, 높이 약 15.4m (높은 화강암 장대석 기단과 3곳 전면 돌계단, 정면 7칸 측면 5칸 하층과 5칸 3칸 상층의 중층 다포 목조 불전, 붉은 기둥과 회벽 및 전통 창호, 이중 처마 팔작 기와지붕과 용마루, 야간 은은한 불전과 처마 조명).
// 치수, 외벽 비례, 창호 구성, 공포와 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.70))
      .setMetallicFactor(lit ? 0.05 : (matOpts.metal ?? 0.06))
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

function addPillar(buckets, x0, x1, y0, y1, z0, z1, hex, lit = 0) {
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

// 팔작 기와지붕 생성기 (지붕 곡선, 합각면, 내림마루, 추녀마루, 용마루, 처마 막새 및 야간 처마 조명)
function addPaljakRoof(buckets, {
  cx = 0, cz = 0, eaveX, eaveZ, ridgeX, eaveH, ridgeH, topH,
  eaveLift = 0.62, ridgeLift = 0.30, xSegs = 4, zSegs = 3,
  gableSplit = 0.44, glowHex = '#f4d186', addGlow = true, liteRidges = false,
}) {
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };
  const roofY = (lx, lzAbs) => {
    const uz = Math.min(1, lzAbs / eaveZ);
    const ux = Math.min(1, Math.abs(lx) / eaveX);
    const rh = ridgeH + ridgeLift * Math.pow(Math.min(1, Math.abs(lx) / ridgeX), 2);
    const eh = eaveH + eaveLift * ux * ux;
    const slope = Math.pow(1 - uz, 1.42);
    return eh + (rh - eh) * slope;
  };

  for (let iz = 0; iz < zSegs; iz++) {
    const t0 = iz / zSegs;
    const t1 = (iz + 1) / zSegs;
    const z0 = t0 * eaveZ;
    const z1 = t1 * eaveZ;
    const halfSpan = t => (t < gableSplit ? ridgeX : ridgeX + ((t - gableSplit) / (1 - gableSplit)) * (eaveX - ridgeX));
    const hs0 = halfSpan(t0);
    const hs1 = halfSpan(t1);
    for (let ix = 0; ix < xSegs; ix++) {
      const u0 = -1 + (ix / xSegs) * 2;
      const u1 = -1 + ((ix + 1) / xSegs) * 2;
      const x00 = u0 * hs0, x10 = u1 * hs0;
      const x01 = u0 * hs1, x11 = u1 * hs1;
      const y00 = roofY(x00, z0), y10 = roofY(x10, z0);
      const y01 = roofY(x01, z1), y11 = roofY(x11, z1);
      const tileHex = (ix + iz) % 2 === 0 ? '#353b43' : '#3f464f';
      pushQuad([cx + x01, y01, cz + z1], [cx + x00, y00, cz + z0], [cx + x10, y10, cz + z0], [cx + x11, y11, cz + z1], tileHex, 0);
      pushQuad([cx + x11, y11, cz - z1], [cx + x10, y10, cz - z0], [cx + x00, y00, cz - z0], [cx + x01, y01, cz - z1], tileHex, 0);
    }
  }

  const sideZ0 = gableSplit * eaveZ;
  for (const sx of [-1, 1]) {
    const x0 = sx * ridgeX;
    const x1 = sx * eaveX;
    for (let j = 0; j < 2; j++) {
      const v0 = -1 + (j / 2) * 2;
      const v1 = -1 + ((j + 1) / 2) * 2;
      const z00 = v0 * sideZ0, z10 = v1 * sideZ0;
      const z01 = v0 * eaveZ, z11 = v1 * eaveZ;
      const y0 = roofY(x0, sideZ0);
      const y1 = roofY(x1, eaveZ);
      const tileHex = j % 2 === 0 ? '#373d45' : '#414851';
      if (sx > 0) {
        pushQuad([cx + x1, y1, cz + z01], [cx + x0, y0, cz + z00], [cx + x0, y0, cz + z10], [cx + x1, y1, cz + z11], tileHex, 0);
      } else {
        pushQuad([cx + x1, y1, cz + z11], [cx + x0, y0, cz + z10], [cx + x0, y0, cz + z00], [cx + x1, y1, cz + z01], tileHex, 0);
      }
    }
    const gx = sx * ridgeX;
    const yPeak = roofY(gx, 0);
    const yShoulder = roofY(gx, sideZ0);
    const gablePts = sx > 0
      ? [[cx + gx, yShoulder, cz - sideZ0], [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz + sideZ0]]
      : [[cx + gx, yShoulder, cz + sideZ0], [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz - sideZ0]];
    buckets[0].push([gablePts, null, new Color('#dfd9cb').toArray()]);
    if (!liteRidges) {
      addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz + sideZ0], 0.14, '#272c33', 0);
      addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz - sideZ0], 0.14, '#272c33', 0);
    }
    addStrut(buckets, [cx + gx, yShoulder, cz + sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz + eaveZ], 0.16, '#252a30', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz - sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz - eaveZ], 0.16, '#252a30', 0);
  }

  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const lx1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    const y0 = roofY(lx0, eaveZ), y1 = roofY(lx1, eaveZ);
    pushQuad([cx + lx0, y0 - 0.28, cz + eaveZ], [cx + lx0, y0, cz + eaveZ], [cx + lx1, y1, cz + eaveZ], [cx + lx1, y1 - 0.28, cz + eaveZ], '#dad5ca', 0);
    pushQuad([cx + lx1, y1 - 0.28, cz - eaveZ], [cx + lx1, y1, cz - eaveZ], [cx + lx0, y0, cz - eaveZ], [cx + lx0, y0 - 0.28, cz - eaveZ], '#cec9be', 0);
    if (addGlow) {
      pushQuad([cx + lx0, y0 - 0.46, cz + eaveZ - 0.28], [cx + lx0, y0 - 0.26, cz + eaveZ - 0.28], [cx + lx1, y1 - 0.26, cz + eaveZ - 0.28], [cx + lx1, y1 - 0.46, cz + eaveZ - 0.28], glowHex, 1);
      pushQuad([cx + lx1, y1 - 0.46, cz - eaveZ + 0.28], [cx + lx1, y1 - 0.26, cz - eaveZ + 0.28], [cx + lx0, y0 - 0.26, cz - eaveZ + 0.28], [cx + lx0, y0 - 0.46, cz - eaveZ + 0.28], glowHex, 1);
    }
  }
  for (const sx of [-1, 1]) {
    const ye = roofY(sx * eaveX, eaveZ);
    if (sx > 0) {
      pushQuad([cx + eaveX, ye - 0.28, cz + eaveZ], [cx + eaveX, ye, cz + eaveZ], [cx + eaveX, ye, cz - eaveZ], [cx + eaveX, ye - 0.28, cz - eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx + eaveX - 0.28, ye - 0.46, cz + eaveZ - 0.30], [cx + eaveX - 0.28, ye - 0.26, cz + eaveZ - 0.30], [cx + eaveX - 0.28, ye - 0.26, cz - eaveZ + 0.30], [cx + eaveX - 0.28, ye - 0.46, cz - eaveZ + 0.30], glowHex, 1);
    } else {
      pushQuad([cx - eaveX, ye - 0.28, cz - eaveZ], [cx - eaveX, ye, cz - eaveZ], [cx - eaveX, ye, cz + eaveZ], [cx - eaveX, ye - 0.28, cz + eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx - eaveX + 0.28, ye - 0.46, cz - eaveZ + 0.30], [cx - eaveX + 0.28, ye - 0.26, cz - eaveZ + 0.30], [cx - eaveX + 0.28, ye - 0.26, cz + eaveZ - 0.30], [cx - eaveX + 0.28, ye - 0.46, cz + eaveZ - 0.30], glowHex, 1);
    }
  }

  const ridgeSegs = liteRidges ? 1 : 2;
  for (let i = 0; i < ridgeSegs; i++) {
    const lx0 = -ridgeX + (i / ridgeSegs) * (ridgeX * 2);
    const lx1 = -ridgeX + ((i + 1) / ridgeSegs) * (ridgeX * 2);
    addStrut(buckets, [cx + lx0, roofY(lx0, 0), cz], [cx + lx1, roofY(lx1, 0), cz], 0.20, '#262b32', 0);
  }
  if (!liteRidges) {
    for (const sx of [-1, 1]) {
      const lx = sx * (ridgeX - 0.08);
      const base = roofY(lx, 0);
      addBox(buckets, cx + lx - 0.20, cx + lx + 0.20, base, topH, cz - 0.16, cz + 0.16, '#363b42', 0);
    }
  }
}

// 1. 구례 화엄사 각황전 (국보 제67호, 폭 22m x 15m, 높이 15.4m, 중층 다포 팔작 불전)
async function buildHwaeomsaGakhwangjeon() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 높은 화강암 장대석 기단과 전면 3개소 돌계단, 후면 중앙 돌계단 (y: 0 ~ 2.05m)
  addBox(buckets, -10.2, 10.2, 0.0, 0.85, -6.5, 6.5, '#a29c90', 0);
  addBox(buckets, -9.65, 9.65, 0.85, 1.85, -6.0, 6.0, '#b5afa3', 0);
  addBox(buckets, -9.85, 9.85, 1.85, 2.05, -6.2, 6.2, '#c8c2b6', 0);

  // 전면(+Z) 중앙 및 좌우 3개소 돌계단(3단)과 소맷돌
  const addStair = (cx, sz, halfW, zBase, hTop) => {
    for (let s = 0; s < 3; s++) {
      const y0 = (s / 3) * hTop;
      const y1 = ((s + 1) / 3) * hTop;
      const zNear = sz * (zBase + (2 - s) * 0.42);
      const zFar = sz * (zBase + (3 - s) * 0.42);
      addBox(buckets, cx - halfW, cx + halfW, y0, y1, Math.min(zNear, zFar), Math.max(zNear, zFar), s % 2 === 0 ? '#c3bdb1' : '#b4aea2', 0);
    }
    for (const sx of [-1, 1]) {
      const x0 = cx + sx * halfW;
      const x1 = cx + sx * (halfW + 0.30);
      addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, hTop * 0.86, Math.min(sz * zBase, sz * (zBase + 1.28)), Math.max(sz * zBase, sz * (zBase + 1.28)), '#a9a397', 0);
    }
  };
  addStair(0, 1, 1.75, 6.0, 2.02);
  addStair(-5.8, 1, 1.05, 6.0, 2.02);
  addStair(5.8, 1, 1.05, 6.0, 2.02);
  addStair(0, -1, 1.35, 6.0, 2.02);

  // 기단 전면/측면 은은한 야간 상향 조명 띠
  pushQuad([-4.1, 1.62, 6.06], [-4.1, 1.80, 6.06], [-2.2, 1.80, 6.06], [-2.2, 1.62, 6.06], '#f3d084', 1);
  pushQuad([2.2, 1.62, 6.06], [2.2, 1.80, 6.06], [4.1, 1.80, 6.06], [4.1, 1.62, 6.06], '#f3d084', 1);
  pushQuad([9.70, 1.62, 4.8], [9.70, 1.80, 4.8], [9.70, 1.80, -4.8], [9.70, 1.62, -4.8], '#eec97e', 1);
  pushQuad([-9.70, 1.62, -4.8], [-9.70, 1.80, -4.8], [-9.70, 1.80, 4.8], [-9.70, 1.62, 4.8], '#eec97e', 1);

  // 2) 하층 정면 7칸 측면 5칸 붉은 기둥, 회벽, 다포 공포 띠, 전통 창호 (y: 2.05 ~ 6.45m)
  const colXs = [-8.4, -6.0, -3.6, -1.2, 1.2, 3.6, 6.0, 8.4];
  const colZs = [-4.8, -2.88, -0.96, 0.96, 2.88, 4.8];
  for (let ix = 0; ix < colXs.length; ix++) {
    for (let iz = 0; iz < colZs.length; iz++) {
      const isPerimeter = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
      if (!isPerimeter) continue;
      const cx = colXs[ix], cz = colZs[iz];
      addPillar(buckets, cx - 0.24, cx + 0.24, 2.05, 5.72, cz - 0.24, cz + 0.24, '#883a2c');
    }
  }
  // 본체 회벽, 하부 화강암 초석띠, 상부 다포 공포 단청 띠
  addBox(buckets, -8.25, 8.25, 2.05, 5.75, -4.65, 4.65, '#e3ddd1', 0);
  addBox(buckets, -8.68, 8.68, 2.05, 2.34, -5.08, 5.08, '#c5bfb3', 0);
  addBox(buckets, -8.85, 8.85, 5.56, 5.84, -5.25, 5.25, '#863c2d', 0);
  addBox(buckets, -9.20, 9.20, 5.84, 6.20, -5.60, 5.60, '#466958', 0);
  addBox(buckets, -9.52, 9.52, 6.20, 6.48, -5.92, 5.92, '#6c4832', 0);

  // 전면(+Z) 7칸 창호 (중앙 3칸 대형 분합문, 양측 4칸 전통 살창) 및 후면 중앙 출입문
  for (let i = 0; i < 7; i++) {
    const x0 = colXs[i] + 0.28;
    const x1 = colXs[i + 1] - 0.28;
    const xm = (x0 + x1) * 0.5;
    const isDoor = i >= 2 && i <= 4;
    const yLo = isDoor ? 2.48 : 3.45;
    const yHi = 5.25;
    const ym = (yLo + yHi) * 0.5;
    pushQuad([x0, yLo, 4.70], [x0, yHi, 4.70], [x1, yHi, 4.70], [x1, yLo, 4.70], isDoor ? '#f7d88f' : '#e9c87f', 1);
    pushQuad([xm - 0.05, yLo - 0.02, 4.74], [xm - 0.05, yHi + 0.02, 4.74], [xm + 0.05, yHi + 0.02, 4.74], [xm + 0.05, yLo - 0.02, 4.74], '#4e3121', 0);
    pushQuad([x0, ym - 0.05, 4.74], [x0, ym + 0.05, 4.74], [x1, ym + 0.05, 4.74], [x1, ym - 0.05, 4.74], '#4e3121', 0);
    if (i === 3) {
      pushQuad([x1, 2.52, -4.70], [x1, 5.18, -4.70], [x0, 5.18, -4.70], [x0, 2.52, -4.70], '#ecc880', 1);
      pushQuad([xm + 0.05, 2.50, -4.74], [xm + 0.05, 5.20, -4.74], [xm - 0.05, 5.20, -4.74], [xm - 0.05, 2.50, -4.74], '#4e3121', 0);
    }
  }
  // 좌우 측면 중앙 칸 창호
  const cz0 = colZs[2] + 0.26, cz1 = colZs[3] - 0.26, czm = (cz0 + cz1) * 0.5;
  pushQuad([8.30, 3.05, cz1], [8.30, 5.15, cz1], [8.30, 5.15, cz0], [8.30, 3.05, cz0], '#e8c67d', 1);
  pushQuad([-8.30, 3.05, cz0], [-8.30, 5.15, cz0], [-8.30, 5.15, cz1], [-8.30, 3.05, cz1], '#e8c67d', 1);
  pushQuad([8.34, 3.03, czm + 0.05], [8.34, 5.17, czm + 0.05], [8.34, 5.17, czm - 0.05], [8.34, 3.03, czm - 0.05], '#4e3121', 0);
  pushQuad([-8.34, 3.03, czm - 0.05], [-8.34, 5.17, czm - 0.05], [-8.34, 5.17, czm + 0.05], [-8.34, 3.03, czm + 0.05], '#4e3121', 0);

  // 3) 하층 사면 차양 기와지붕 (폭 22m x 15m, y: 6.26 ~ 8.35m)
  const lowEaveX = 11.0, lowEaveZ = 7.5;
  const lowTopX = 6.65, lowTopZ = 3.75;
  const lowY0 = 6.32, lowY1 = 8.32;
  const cornerLift = 0.56;
  const skirtSegs = 2;
  const skirtPt = (side, u, v) => {
    const xOuter = side === 'front' || side === 'back' ? u * lowEaveX : (side === 'right' ? lowEaveX : -lowEaveX);
    const zOuter = side === 'front' ? lowEaveZ : (side === 'back' ? -lowEaveZ : u * lowEaveZ);
    const xInner = side === 'front' || side === 'back' ? u * lowTopX : (side === 'right' ? lowTopX : -lowTopX);
    const zInner = side === 'front' ? lowTopZ : (side === 'back' ? -lowTopZ : u * lowTopZ);
    const x = xOuter + (xInner - xOuter) * v;
    const z = zOuter + (zInner - zOuter) * v;
    const lift = cornerLift * Math.pow(Math.abs(u), 2.2) * (1 - v);
    const y = lowY0 + (lowY1 - lowY0) * Math.pow(v, 1.18) + lift;
    return [x, y, z];
  };
  for (const side of ['front', 'back', 'right', 'left']) {
    for (let i = 0; i < skirtSegs; i++) {
      const u0 = -1 + (i / skirtSegs) * 2;
      const u1 = -1 + ((i + 1) / skirtSegs) * 2;
      const p00 = skirtPt(side, u0, 0), p10 = skirtPt(side, u1, 0);
      const p01 = skirtPt(side, u0, 1), p11 = skirtPt(side, u1, 1);
      const tileHex = i % 2 === 0 ? '#363c44' : '#404750';
      if (side === 'front' || side === 'left') {
        pushQuad(p00, p01, p11, p10, tileHex, 0);
        pushQuad([p00[0], p00[1] - 0.28, p00[2]], p00, p10, [p10[0], p10[1] - 0.28, p10[2]], '#dad5ca', 0);
      } else {
        pushQuad(p10, p11, p01, p00, tileHex, 0);
        pushQuad([p10[0], p10[1] - 0.28, p10[2]], p10, p00, [p00[0], p00[1] - 0.28, p00[2]], '#d2cdc2', 0);
      }
    }
  }
  // 하층 네 귀퉁이 추녀마루 및 야간 처마 조명
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addStrut(buckets, [sx * lowTopX, lowY1, sz * lowTopZ], [sx * lowEaveX, lowY0 + cornerLift, sz * lowEaveZ], 0.16, '#262b31', 0);
    }
  }
  pushQuad([-10.2, lowY0 - 0.44, lowEaveZ - 0.34], [-10.2, lowY0 - 0.24, lowEaveZ - 0.34], [10.2, lowY0 - 0.24, lowEaveZ - 0.34], [10.2, lowY0 - 0.44, lowEaveZ - 0.34], '#f4d186', 1);
  pushQuad([10.2, lowY0 - 0.44, -lowEaveZ + 0.34], [10.2, lowY0 - 0.24, -lowEaveZ + 0.34], [-10.2, lowY0 - 0.24, -lowEaveZ + 0.34], [-10.2, lowY0 - 0.44, -lowEaveZ + 0.34], '#f0cb7f', 1);

  // 4) 상층 정면 5칸 측면 3칸 목조 불전, 다포 공포 단청 띠 (y: 8.15 ~ 10.80m)
  const upXs = [-6.2, -3.72, -1.24, 1.24, 3.72, 6.2];
  const upZs = [-3.3, 3.3];
  for (const cx of upXs) {
    for (const cz of upZs) {
      addPillar(buckets, cx - 0.20, cx + 0.20, 8.20, 10.20, cz - 0.20, cz + 0.20, '#883a2c');
    }
  }
  addBox(buckets, -6.08, 6.08, 8.15, 10.24, -3.18, 3.18, '#e3ddd1', 0);
  addBox(buckets, -6.58, 6.58, 10.05, 10.30, -3.68, 3.68, '#863c2d', 0);
  addBox(buckets, -6.92, 6.92, 10.30, 10.60, -4.02, 4.02, '#466958', 0);
  addBox(buckets, -7.20, 7.20, 10.60, 10.84, -4.30, 4.30, '#6c4832', 0);

  // 상층 전면/후면 고창(살창) 야간 은은한 발광
  for (let i = 1; i <= 3; i++) {
    const x0 = upXs[i] + 0.28, x1 = upXs[i + 1] - 0.28;
    pushQuad([x0, 8.75, 3.24], [x0, 9.85, 3.24], [x1, 9.85, 3.24], [x1, 8.75, 3.24], '#f3d289', 1);
    pushQuad([x1, 8.75, -3.24], [x1, 9.85, -3.24], [x0, 9.85, -3.24], [x0, 8.75, -3.24], '#e8c57c', 1);
  }

  // 5) 상층 웅장한 팔작 기와지붕 (높이 15.40m)
  addPaljakRoof(buckets, {
    eaveX: 8.55,
    eaveZ: 5.30,
    ridgeX: 4.85,
    eaveH: 10.76,
    ridgeH: 14.86,
    topH: 15.40,
    eaveLift: 0.64,
    ridgeLift: 0.30,
    xSegs: 4,
    zSegs: 2,
    glowHex: '#f5d288',
  });

  await exportBuckets(
    buckets,
    ['GuryeHwaeomsaGakhwangjeon_panel', 'GuryeHwaeomsaGakhwangjeon_glow'],
    [0.72, 0.56, 0.28],
    'public/models/heroes/gurye-hwaeomsa-gakhwangjeon.glb',
    { rough: 0.66, metal: 0.06 }
  );
  console.log('Generated public/models/heroes/gurye-hwaeomsa-gakhwangjeon.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildHwaeomsaGakhwangjeon();
