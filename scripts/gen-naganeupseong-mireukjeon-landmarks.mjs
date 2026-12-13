// 전남, 전북 지역 대표 문화유산 랜드마크 2종 (순천 낙안읍성 남문 쌍청루, 김제 금산사 미륵전).
// 순천 낙안읍성 남문 쌍청루: 전남 순천시, 사적 제302호, 폭 약 17m x 10.5m, 높이 약 10.4m (안쪽으로 기울어진 자연석 성벽 석축, 화강암 인방 평거식 성문 통로와 이중 목조 성문, 양측 석조 여장, 소박한 소나무 기둥과 평난간을 갖춘 정면 3칸 측면 2칸 문루 쌍청루, 현판, 유려한 팔작 기와지붕과 야간 등롱 조명).
// 김제 금산사 미륵전: 전북 김제시, 국보 제62호, 폭 약 18m x 14m, 높이 약 18.5m (화강암 기단과 전면 중앙 돌계단, 국내 유일의 현존 3층 목조 불전, 위로 갈수록 우아하게 체감하는 1층 5칸, 2층 5칸, 3층 3칸 붉은 기둥과 회벽, 분합문과 고창 격자 창호, 3단 다포 단청 공포, 치켜올린 3중 기와지붕과 상층 팔작지붕, 야간 은은한 불전 조명).
// 치수, 외벽 비례, 석축, 공포, 창호와 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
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

function addTaperedBox(buckets, bx0, bx1, bz0, bz1, tx0, tx1, tz0, tz1, y0, y1, hex, topCap = true) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[0].push([[a, b, d, e], null, c]);
  q([bx0, y0, bz1], [tx0, y1, tz1], [tx1, y1, tz1], [bx1, y0, bz1]);
  q([bx1, y0, bz0], [tx1, y1, tz0], [tx0, y1, tz0], [bx0, y0, bz0]);
  q([bx1, y0, bz1], [tx1, y1, tz1], [tx1, y1, tz0], [bx1, y0, bz0]);
  q([bx0, y0, bz0], [tx0, y1, tz0], [tx0, y1, tz1], [bx0, y0, bz1]);
  if (topCap) q([tx0, y1, tz1], [tx0, y1, tz0], [tx1, y1, tz0], [tx1, y1, tz1]);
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
  eaveLift = 0.56, ridgeLift = 0.24, xSegs = 4, zSegs = 2,
  gableSplit = 0.44, glowHex = '#f6d486', addGlow = true,
  gableHex = '#dfd9cb',
}) {
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };
  const roofY = (lx, lzAbs) => {
    const uz = Math.min(1, lzAbs / eaveZ);
    const ux = Math.min(1, Math.abs(lx) / eaveX);
    const rh = ridgeH + ridgeLift * Math.pow(Math.min(1, Math.abs(lx) / ridgeX), 2);
    const eh = eaveH + eaveLift * ux * ux;
    const slope = Math.pow(1 - uz, 1.44);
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
      const tileHex = (ix + iz) % 2 === 0 ? '#343a42' : '#3e454e';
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
      const tileHex = j % 2 === 0 ? '#363c44' : '#404750';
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
    buckets[0].push([gablePts, null, new Color(gableHex).toArray()]);
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz + sideZ0], 0.13, '#272c33', 0);
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz - sideZ0], 0.13, '#272c33', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz + sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz + eaveZ], 0.15, '#252a30', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz - sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz - eaveZ], 0.15, '#252a30', 0);
  }

  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const lx1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    const y0 = roofY(lx0, eaveZ), y1 = roofY(lx1, eaveZ);
    pushQuad([cx + lx0, y0 - 0.24, cz + eaveZ], [cx + lx0, y0, cz + eaveZ], [cx + lx1, y1, cz + eaveZ], [cx + lx1, y1 - 0.24, cz + eaveZ], '#dad5ca', 0);
    pushQuad([cx + lx1, y1 - 0.24, cz - eaveZ], [cx + lx1, y1, cz - eaveZ], [cx + lx0, y0, cz - eaveZ], [cx + lx0, y0 - 0.24, cz - eaveZ], '#cec9be', 0);
    if (addGlow) {
      pushQuad([cx + lx0, y0 - 0.40, cz + eaveZ - 0.28], [cx + lx0, y0 - 0.22, cz + eaveZ - 0.28], [cx + lx1, y1 - 0.22, cz + eaveZ - 0.28], [cx + lx1, y1 - 0.40, cz + eaveZ - 0.28], glowHex, 1);
      pushQuad([cx + lx1, y1 - 0.40, cz - eaveZ + 0.28], [cx + lx1, y1 - 0.22, cz - eaveZ + 0.28], [cx + lx0, y0 - 0.22, cz - eaveZ + 0.28], [cx + lx0, y0 - 0.40, cz - eaveZ + 0.28], glowHex, 1);
    }
  }
  for (const sx of [-1, 1]) {
    const ye = roofY(sx * eaveX, eaveZ);
    if (sx > 0) {
      pushQuad([cx + eaveX, ye - 0.24, cz + eaveZ], [cx + eaveX, ye, cz + eaveZ], [cx + eaveX, ye, cz - eaveZ], [cx + eaveX, ye - 0.24, cz - eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx + eaveX - 0.28, ye - 0.40, cz + eaveZ - 0.28], [cx + eaveX - 0.28, ye - 0.22, cz + eaveZ - 0.28], [cx + eaveX - 0.28, ye - 0.22, cz - eaveZ + 0.28], [cx + eaveX - 0.28, ye - 0.40, cz - eaveZ + 0.28], glowHex, 1);
    } else {
      pushQuad([cx - eaveX, ye - 0.24, cz - eaveZ], [cx - eaveX, ye, cz - eaveZ], [cx - eaveX, ye, cz + eaveZ], [cx - eaveX, ye - 0.24, cz + eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx - eaveX + 0.28, ye - 0.40, cz - eaveZ + 0.28], [cx - eaveX + 0.28, ye - 0.22, cz - eaveZ + 0.28], [cx - eaveX + 0.28, ye - 0.22, cz + eaveZ - 0.28], [cx - eaveX + 0.28, ye - 0.40, cz + eaveZ - 0.28], glowHex, 1);
    }
  }

  for (let i = 0; i < 2; i++) {
    const lx0 = -ridgeX + (i / 2) * (ridgeX * 2);
    const lx1 = -ridgeX + ((i + 1) / 2) * (ridgeX * 2);
    addStrut(buckets, [cx + lx0, roofY(lx0, 0), cz], [cx + lx1, roofY(lx1, 0), cz], 0.18, '#262b32', 0);
  }
  for (const sx of [-1, 1]) {
    const lx = sx * (ridgeX - 0.08);
    const base = roofY(lx, 0);
    addBox(buckets, cx + lx - 0.18, cx + lx + 0.18, base, topH, cz - 0.14, cz + 0.14, '#363b42', 0);
  }
}

// 중층 불전 하층/중층용 치켜올린 차양 기와지붕 생성기 (사방 낙수면, 추녀마루, 처마 막새, 야간 처마 조명)
function addSkirtRoof(buckets, {
  eaveX, eaveZ, topX, topZ, eaveH, topH,
  eaveLift = 0.50, segsX = 4, segsZ = 2,
  glowHex = '#f6d486', addGlow = true,
}) {
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };
  const eaveYAtX = lx => eaveH + eaveLift * Math.pow(Math.min(1, Math.abs(lx) / eaveX), 2);
  const eaveYAtZ = lz => eaveH + eaveLift * Math.pow(Math.min(1, Math.abs(lz) / eaveZ), 2);

  // 전면(+Z), 후면(-Z) 경사면 및 처마 막새/야간 조명
  for (let ix = 0; ix < segsX; ix++) {
    const u0 = -1 + (ix / segsX) * 2;
    const u1 = -1 + ((ix + 1) / segsX) * 2;
    const ex0 = u0 * eaveX, ex1 = u1 * eaveX;
    const tx0 = u0 * topX, tx1 = u1 * topX;
    const ey0 = eaveYAtX(ex0), ey1 = eaveYAtX(ex1);
    const tileHex = ix % 2 === 0 ? '#343a42' : '#3e454e';
    pushQuad([ex0, ey0, eaveZ], [tx0, topH, topZ], [tx1, topH, topZ], [ex1, ey1, eaveZ], tileHex, 0);
    pushQuad([ex1, ey1, -eaveZ], [tx1, topH, -topZ], [tx0, topH, -topZ], [ex0, ey0, -eaveZ], tileHex, 0);
    pushQuad([ex0, ey0 - 0.24, eaveZ], [ex0, ey0, eaveZ], [ex1, ey1, eaveZ], [ex1, ey1 - 0.24, eaveZ], '#dad5ca', 0);
    pushQuad([ex1, ey1 - 0.24, -eaveZ], [ex1, ey1, -eaveZ], [ex0, ey0, -eaveZ], [ex0, ey0 - 0.24, -eaveZ], '#cec9be', 0);
    if (addGlow) {
      pushQuad([ex0, ey0 - 0.40, eaveZ - 0.28], [ex0, ey0 - 0.22, eaveZ - 0.28], [ex1, ey1 - 0.22, eaveZ - 0.28], [ex1, ey1 - 0.40, eaveZ - 0.28], glowHex, 1);
      pushQuad([ex1, ey1 - 0.40, -eaveZ + 0.28], [ex1, ey1 - 0.22, -eaveZ + 0.28], [ex0, ey0 - 0.22, -eaveZ + 0.28], [ex0, ey0 - 0.40, -eaveZ + 0.28], glowHex, 1);
    }
  }

  // 좌우(+-X) 경사면 및 처마 막새/야간 조명
  for (let iz = 0; iz < segsZ; iz++) {
    const v0 = -1 + (iz / segsZ) * 2;
    const v1 = -1 + ((iz + 1) / segsZ) * 2;
    const ez0 = v0 * eaveZ, ez1 = v1 * eaveZ;
    const tz0 = v0 * topZ, tz1 = v1 * topZ;
    const ey0 = eaveYAtZ(ez0), ey1 = eaveYAtZ(ez1);
    const tileHex = iz % 2 === 0 ? '#363c44' : '#404750';
    pushQuad([eaveX, ey0, ez0], [topX, topH, tz0], [topX, topH, tz1], [eaveX, ey1, ez1], tileHex, 0);
    pushQuad([-eaveX, ey1, ez1], [-topX, topH, tz1], [-topX, topH, tz0], [-eaveX, ey0, ez0], tileHex, 0);
    pushQuad([eaveX, ey1 - 0.24, ez1], [eaveX, ey1, ez1], [eaveX, ey0, ez0], [eaveX, ey0 - 0.24, ez0], '#d4cfc4', 0);
    pushQuad([-eaveX, ey0 - 0.24, ez0], [-eaveX, ey0, ez0], [-eaveX, ey1, ez1], [-eaveX, ey1 - 0.24, ez1], '#d4cfc4', 0);
    if (addGlow) {
      pushQuad([eaveX - 0.28, ey1 - 0.40, ez1], [eaveX - 0.28, ey1 - 0.22, ez1], [eaveX - 0.28, ey0 - 0.22, ez0], [eaveX - 0.28, ey0 - 0.40, ez0], glowHex, 1);
      pushQuad([-eaveX + 0.28, ey0 - 0.40, ez0], [-eaveX + 0.28, ey0 - 0.22, ez0], [-eaveX + 0.28, ey1 - 0.22, ez1], [-eaveX + 0.28, ey1 - 0.40, ez1], glowHex, 1);
    }
  }

  // 네 모서리 추녀마루
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addStrut(buckets, [sx * topX, topH, sz * topZ], [sx * eaveX, eaveH + eaveLift, sz * eaveZ], 0.14, '#252a30', 0);
    }
  }
}

// 1. 순천 낙안읍성 남문 쌍청루 (사적 제302호, 폭 17.0m x 10.5m, 높이 10.4m, 조선 읍성 자연석 석축 성문 + 3칸 소나무 문루)
async function buildNaganeupseongGate() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 안쪽으로 기울어진 자연석 성벽 석축 (육축, 폭 17.0m x 10.5m, y: 0 ~ 3.68m)
  const gateHW = 1.95;
  const lintelBotY = 2.86;
  const wallTopY = 3.68;

  // 하부 자연석 지대석 좌우
  addBox(buckets, -8.50, -gateHW, 0.0, 0.36, -5.25, 5.25, '#827c71', 0);
  addBox(buckets, gateHW, 8.50, 0.0, 0.36, -5.25, 5.25, '#827c71', 0);

  // 좌우 기울어진 자연석 석축 성벽 (2단 석재 톤으로 거친 성돌 쌓기 표현)
  addTaperedBox(buckets, -8.44, -gateHW, -5.16, 5.16, -8.20, -gateHW, -4.92, 4.92, 0.36, 2.00, '#8f887b', false);
  addTaperedBox(buckets, -8.20, -gateHW, -4.92, 4.92, -7.96, -gateHW, -4.68, 4.68, 2.00, wallTopY, '#9c9588', true);
  addTaperedBox(buckets, gateHW, 8.44, -5.16, 5.16, gateHW, 8.20, -4.92, 4.92, 0.36, 2.00, '#8f887b', false);
  addTaperedBox(buckets, gateHW, 8.20, -4.92, 4.92, gateHW, 7.96, -4.68, 4.68, 2.00, wallTopY, '#9c9588', true);

  // 중앙 평거식 화강암 인방(거대한 장대석 상인방)과 좌우 문설주, 상부 이마벽
  addBox(buckets, -gateHW - 0.32, -gateHW + 0.06, 0.0, lintelBotY, -4.96, 4.96, '#a9a295', 0);
  addBox(buckets, gateHW - 0.06, gateHW + 0.32, 0.0, lintelBotY, -4.96, 4.96, '#a9a295', 0);
  // 화강암 상인방 장대석 (전후면 돌출 강조)
  addBox(buckets, -gateHW - 0.56, gateHW + 0.56, lintelBotY, lintelBotY + 0.42, -4.94, 4.94, '#bcb5a8', 0);
  // 상인방 위 이마벽
  addTaperedBox(buckets, -gateHW, gateHW, -4.76, 4.76, -gateHW, gateHW, -4.68, 4.68, lintelBotY + 0.42, wallTopY, '#999285', true);

  // 성벽 상단 화강암 미석(덮개돌) 테두리
  addBox(buckets, -8.06, 8.06, wallTopY - 0.16, wallTopY + 0.04, -4.78, 4.78, '#b4ada0', 0);

  // 이중 목조 성문 (통로 중앙 깊이 z = 0.0, 짙은 적갈색 목판과 검은 쇠띠 장식)
  addBox(buckets, -gateHW + 0.08, -0.05, 0.0, lintelBotY - 0.04, -0.20, 0.20, '#622e22', 0);
  addBox(buckets, 0.05, gateHW - 0.08, 0.0, lintelBotY - 0.04, -0.20, 0.20, '#622e22', 0);
  for (const by of [0.62, 1.44, 2.26]) {
    addBox(buckets, -gateHW + 0.10, gateHW - 0.10, by - 0.05, by + 0.05, -0.24, 0.24, '#2d2f33', 0);
  }

  // 성문 통로 내부 야간 등롱 조명 및 성벽 양측 상향 조명 띠
  pushQuad([-gateHW + 0.10, 0.55, 4.50], [-gateHW + 0.10, 1.80, 4.50], [-gateHW + 0.10, 1.80, 0.55], [-gateHW + 0.10, 0.55, 0.55], '#f5d285', 1);
  pushQuad([gateHW - 0.10, 0.55, 0.55], [gateHW - 0.10, 1.80, 0.55], [gateHW - 0.10, 1.80, 4.50], [gateHW - 0.10, 0.55, 4.50], '#f5d285', 1);
  pushQuad([-7.1, 3.12, 4.76], [-7.1, 3.28, 4.76], [-2.9, 3.28, 4.76], [-2.9, 3.12, 4.76], '#f1cb7e', 1);
  pushQuad([2.9, 3.12, 4.76], [2.9, 3.28, 4.76], [7.1, 3.28, 4.76], [7.1, 3.12, 4.76], '#f1cb7e', 1);

  // 2) 성벽 상단 석조 여장(성가퀴)과 기와 덮개 (y: 3.72 ~ 4.58m)
  const addMerlon = (x0, x1, z0, z1) => {
    addBox(buckets, x0, x1, wallTopY + 0.04, 4.44, z0, z1, '#c5bfb3', 0);
    addBox(buckets, x0 - 0.04, x1 + 0.04, 4.44, 4.58, z0 - 0.05, z1 + 0.05, '#3a4048', 0);
  };
  addMerlon(-7.95, -5.85, 4.22, 4.70);
  addMerlon(-5.40, -3.40, 4.22, 4.70);
  addMerlon(3.40, 5.40, 4.22, 4.70);
  addMerlon(5.85, 7.95, 4.22, 4.70);
  addMerlon(-7.96, -7.48, -4.55, -1.60);
  addMerlon(-7.96, -7.48, -1.10, 1.10);
  addMerlon(-7.96, -7.48, 1.60, 4.55);
  addMerlon(7.48, 7.96, -4.55, -1.60);
  addMerlon(7.48, 7.96, -1.10, 1.10);
  addMerlon(7.48, 7.96, 1.60, 4.55);

  // 3) 정면 3칸 측면 2칸 쌍청루 목조 문루 (소박한 소나무 기둥, 우물마루와 평난간, y: 3.72 ~ 6.68m)
  const colXs = [-4.45, -1.48, 1.48, 4.45];
  const colZs = [-2.45, 0.0, 2.45];

  // 초석띠와 우물마루 바닥
  addBox(buckets, -4.72, 4.72, wallTopY + 0.04, 3.92, -2.72, 2.72, '#a8a195', 0);
  addBox(buckets, -4.64, 4.64, 3.92, 4.14, -2.64, 2.64, '#6e4e35', 0);

  // 목조 평난간 (상부 난간대와 하부 띠, y: 4.14 ~ 4.68m)
  addBox(buckets, -4.60, 4.60, 4.58, 4.68, 2.48, 2.62, '#6c4b34', 0);
  addBox(buckets, -4.60, 4.60, 4.58, 4.68, -2.62, -2.48, '#6c4b34', 0);
  addBox(buckets, 4.48, 4.62, 4.58, 4.68, -2.60, 2.60, '#6c4b34', 0);
  addBox(buckets, -4.62, -4.48, 4.58, 4.68, -2.60, 2.60, '#6c4b34', 0);
  addBox(buckets, -4.58, 4.58, 4.28, 4.35, 2.50, 2.60, '#5a3d29', 0);
  addBox(buckets, -4.58, 4.58, 4.28, 4.35, -2.60, -2.50, '#5a3d29', 0);

  // 외곽 자연 소나무 기둥 (y: 3.92 ~ 6.18m)
  for (let ix = 0; ix < colXs.length; ix++) {
    for (let iz = 0; iz < colZs.length; iz++) {
      const isPerimeter = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
      if (!isPerimeter) continue;
      const cx = colXs[ix];
      const cz = colZs[iz];
      addPillar(buckets, cx - 0.18, cx + 0.18, 3.92, 6.18, cz - 0.18, cz + 0.18, (ix + iz) % 2 === 0 ? '#74533a' : '#684932');
    }
  }

  // 문루 내부 중앙 목조 칸막이와 야간 은은한 등롱 발광
  addBox(buckets, -3.55, 3.55, 4.14, 6.02, -1.45, 1.45, '#dfd8cb', 0);
  for (let i = 0; i < 3; i++) {
    const x0 = colXs[i] + 0.34;
    const x1 = colXs[i + 1] - 0.34;
    const xm = (x0 + x1) * 0.5;
    pushQuad([x0, 4.70, 1.50], [x0, 5.84, 1.50], [x1, 5.84, 1.50], [x1, 4.70, 1.50], i === 1 ? '#f8da92' : '#efcd82', 1);
    pushQuad([xm - 0.05, 4.68, 1.54], [xm - 0.05, 5.86, 1.54], [xm + 0.05, 5.86, 1.54], [xm + 0.05, 4.68, 1.54], '#4e3322', 0);
    pushQuad([x1, 4.70, -1.50], [x1, 5.84, -1.50], [x0, 5.84, -1.50], [x0, 4.70, -1.50], '#e8c47a', 1);
  }

  // 간결한 익공/주심포 띠와 처마 도리 (단청 과장을 줄인 조선 지방 관아/읍성 문루 색감)
  addBox(buckets, -4.74, 4.74, 6.04, 6.24, -2.74, 2.74, '#6a4831', 0);
  addBox(buckets, -4.98, 4.98, 6.24, 6.46, -2.98, 2.98, '#466a58', 0);
  addBox(buckets, -5.22, 5.22, 6.46, 6.66, -3.22, 3.22, '#5c3f2b', 0);

  // 쌍청루 현판 (전면 중앙 처마 아래)
  addBox(buckets, -1.12, 1.12, 5.74, 6.44, 2.66, 2.84, '#24211e', 0);
  pushQuad([-1.00, 5.84, 2.86], [-1.00, 6.34, 2.86], [1.00, 6.34, 2.86], [1.00, 5.84, 2.86], '#f7e0a0', 1);

  // 4) 유려한 팔작 기와지붕 (높이 10.40m)
  addPaljakRoof(buckets, {
    eaveX: 6.55,
    eaveZ: 4.45,
    ridgeX: 3.65,
    eaveH: 6.58,
    ridgeH: 9.96,
    topH: 10.40,
    eaveLift: 0.54,
    ridgeLift: 0.22,
    xSegs: 4,
    zSegs: 2,
    gableSplit: 0.44,
    glowHex: '#f6d486',
  });

  await exportBuckets(
    buckets,
    ['SuncheonNaganeupseongGate_panel', 'SuncheonNaganeupseongGate_glow'],
    [0.72, 0.56, 0.28],
    'public/models/heroes/suncheon-naganeupseong-gate.glb',
    { rough: 0.72, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/suncheon-naganeupseong-gate.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 김제 금산사 미륵전 (국보 제62호, 폭 18.0m x 14.0m, 높이 18.5m, 국내 유일 현존 3층 다포 팔작지붕 목조 불전)
async function buildGeumsansaMireukjeon() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 화강암 장대석 기단과 전면 중앙 돌계단 (y: 0.0 ~ 1.45m)
  addBox(buckets, -8.25, 8.25, 0.0, 0.54, -6.25, 6.25, '#9a958a', 0);
  addBox(buckets, -7.85, 7.85, 0.54, 1.26, -5.85, 5.85, '#b2aca0', 0);
  addBox(buckets, -8.00, 8.00, 1.26, 1.45, -6.00, 6.00, '#c8c2b6', 0);

  // 전면(+Z) 중앙 돌계단(4단)과 소맷돌
  const stairHW = 1.65;
  for (let s = 0; s < 4; s++) {
    const y0 = (s / 4) * 1.44;
    const y1 = ((s + 1) / 4) * 1.44;
    const z0 = 5.85 + (3 - s) * 0.30;
    const z1 = 5.85 + (4 - s) * 0.30;
    addBox(buckets, -stairHW, stairHW, y0, y1, z0, z1, s % 2 === 0 ? '#c4beb2' : '#b1aba0', 0);
  }
  for (const sx of [-1, 1]) {
    const x0 = sx * stairHW;
    const x1 = sx * (stairHW + 0.28);
    addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 1.32, 5.85, 7.05, '#a39d91', 0);
  }

  // 기단 전면/측면 야간 상향 조명 띠
  pushQuad([-7.1, 1.04, 5.90], [-7.1, 1.22, 5.90], [-2.3, 1.22, 5.90], [-2.3, 1.04, 5.90], '#f3cf82', 1);
  pushQuad([2.3, 1.04, 5.90], [2.3, 1.22, 5.90], [7.1, 1.22, 5.90], [7.1, 1.04, 5.90], '#f3cf82', 1);
  pushQuad([7.90, 1.04, 4.4], [7.90, 1.22, 4.4], [7.90, 1.22, -4.4], [7.90, 1.04, -4.4], '#ecc87c', 1);
  pushQuad([-7.90, 1.04, -4.4], [-7.90, 1.22, -4.4], [-7.90, 1.22, 4.4], [-7.90, 1.04, 4.4], '#ecc87c', 1);

  // 중층 목조 불전 각 층(기둥, 회벽, 창호, 다포 단청 공포 띠) 공통 생성기
  const addTempleStory = ({
    y0, y1, wallX, wallZ, colXs, colZs,
    withPlinth = false, dapoCountX = 5, dapoCountZ = 4,
    windowY0, windowY1, plaqueW = 0, plaqueY0 = 0, plaqueY1 = 0,
  }) => {
    // 본체 회벽 및 하부 귀틀대 (1층은 화강암 초석띠 포함)
    addPillar(buckets, -wallX, wallX, y0, y1, -wallZ, wallZ, '#e6dfd2', 0);
    if (withPlinth) {
      addPillar(buckets, -wallX - 0.24, wallX + 0.24, y0, y0 + 0.26, -wallZ - 0.24, wallZ + 0.24, '#c2bcb0', 0);
    }

    // 외곽 붉은 기둥 (벽면에 접한 안쪽 면을 생략해 경량화)
    const addPilaster = (cx, cz, xSide, zSide, py0, py1, hw, hex) => {
      const c = new Color(hex).toArray();
      const q = (a, b, d, e) => buckets[0].push([[a, b, d, e], null, c]);
      const x0 = cx - hw, x1 = cx + hw, z0 = cz - hw, z1 = cz + hw;
      if (zSide >= 0) q([x0, py0, z1], [x0, py1, z1], [x1, py1, z1], [x1, py0, z1]);
      if (zSide <= 0) q([x1, py0, z0], [x1, py1, z0], [x0, py1, z0], [x0, py0, z0]);
      if (xSide >= 0) q([x1, py0, z1], [x1, py1, z1], [x1, py1, z0], [x1, py0, z0]);
      if (xSide <= 0) q([x0, py0, z0], [x0, py1, z0], [x0, py1, z1], [x0, py0, z1]);
    };
    for (let ix = 0; ix < colXs.length; ix++) {
      for (let iz = 0; iz < colZs.length; iz++) {
        const isPerim = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
        if (!isPerim) continue;
        const cx = colXs[ix], cz = colZs[iz];
        const xSide = ix === 0 ? -1 : ix === colXs.length - 1 ? 1 : 0;
        const zSide = iz === 0 ? -1 : iz === colZs.length - 1 ? 1 : 0;
        addPilaster(cx, cz, xSide, zSide, withPlinth ? y0 + 0.24 : y0, y1 - 0.08, 0.18, '#8d3629');
      }
    }

    // 전면/후면 격자 문과 고창 창호 + 야간 은은한 불전 발광
    for (let i = 0; i < colXs.length - 1; i++) {
      const x0 = colXs[i] + 0.24;
      const x1 = colXs[i + 1] - 0.24;
      const xm = (x0 + x1) * 0.5;
      const isCenter = i === Math.floor((colXs.length - 1) / 2);
      pushQuad([x0, windowY0, wallZ + 0.05], [x0, windowY1, wallZ + 0.05], [x1, windowY1, wallZ + 0.05], [x1, windowY0, wallZ + 0.05], isCenter ? '#f8da92' : '#eecc80', 1);
      if (withPlinth) {
        pushQuad([xm - 0.04, windowY0, wallZ + 0.09], [xm - 0.04, windowY1, wallZ + 0.09], [xm + 0.04, windowY1, wallZ + 0.09], [xm + 0.04, windowY0, wallZ + 0.09], '#523020', 0);
      }
      if (isCenter) {
        pushQuad([x1, windowY0, -wallZ - 0.05], [x1, windowY1, -wallZ - 0.05], [x0, windowY1, -wallZ - 0.05], [x0, windowY0, -wallZ - 0.05], '#e6c178', 1);
      }
    }

    // 좌우 측면 중앙 창호
    const sideW = wallZ * 0.42;
    pushQuad([wallX + 0.05, windowY0, sideW], [wallX + 0.05, windowY1, sideW], [wallX + 0.05, windowY1, -sideW], [wallX + 0.05, windowY0, -sideW], '#e8c47a', 1);
    pushQuad([-wallX - 0.05, windowY0, -sideW], [-wallX - 0.05, windowY1, -sideW], [-wallX - 0.05, windowY1, sideW], [-wallX - 0.05, windowY0, sideW], '#e8c47a', 1);

    // 다포(多包) 단청 공포 띠 (붉은 창방, 청록 평방, 외곽 돌출 공포 블록, 상부 도리)
    const cY = y1 - 0.16;
    addPillar(buckets, -wallX - 0.28, wallX + 0.28, cY, cY + 0.20, -wallZ - 0.28, wallZ + 0.28, '#8b3528', 0);
    addPillar(buckets, -wallX - 0.46, wallX + 0.46, cY + 0.20, cY + 0.38, -wallZ - 0.46, wallZ + 0.46, '#3e6d5a', 0);

    // 외곽 면만 그리는 경량 다포 공포 (전후면/좌우면 돌출 블록)
    for (let i = 0; i < dapoCountX; i++) {
      const bx = -wallX + (i / (dapoCountX - 1)) * (wallX * 2);
      const hex = i % 2 === 0 ? '#48755f' : '#9c3e2e';
      pushQuad([bx - 0.26, cY + 0.36, wallZ + 0.60], [bx - 0.26, cY + 0.68, wallZ + 0.60], [bx + 0.26, cY + 0.68, wallZ + 0.60], [bx + 0.26, cY + 0.36, wallZ + 0.60], hex, 0);
      pushQuad([bx + 0.26, cY + 0.36, -wallZ - 0.60], [bx + 0.26, cY + 0.68, -wallZ - 0.60], [bx - 0.26, cY + 0.68, -wallZ - 0.60], [bx - 0.26, cY + 0.36, -wallZ - 0.60], hex, 0);
    }
    for (let i = 1; i < dapoCountZ - 1; i++) {
      const bz = -wallZ + (i / (dapoCountZ - 1)) * (wallZ * 2);
      const hex = i % 2 === 0 ? '#9c3e2e' : '#48755f';
      pushQuad([wallX + 0.60, cY + 0.36, bz + 0.26], [wallX + 0.60, cY + 0.68, bz + 0.26], [wallX + 0.60, cY + 0.68, bz - 0.26], [wallX + 0.60, cY + 0.36, bz - 0.26], hex, 0);
      pushQuad([-wallX - 0.60, cY + 0.36, bz - 0.26], [-wallX - 0.60, cY + 0.68, bz - 0.26], [-wallX - 0.60, cY + 0.68, bz + 0.26], [-wallX - 0.60, cY + 0.36, bz + 0.26], hex, 0);
    }
    addPillar(buckets, -wallX - 0.72, wallX + 0.72, cY + 0.66, cY + 0.84, -wallZ - 0.72, wallZ + 0.72, '#5e3c28', 0);

    // 전면 중앙 현판 (대자보전 / 용화지회 / 미륵전)
    if (plaqueW > 0) {
      pushQuad([-plaqueW, plaqueY0, wallZ + 0.50], [-plaqueW, plaqueY1, wallZ + 0.50], [plaqueW, plaqueY1, wallZ + 0.50], [plaqueW, plaqueY0, wallZ + 0.50], '#23201d', 0);
      pushQuad([-plaqueW + 0.12, plaqueY0 + 0.08, wallZ + 0.54], [-plaqueW + 0.12, plaqueY1 - 0.08, wallZ + 0.54], [plaqueW - 0.12, plaqueY1 - 0.08, wallZ + 0.54], [plaqueW - 0.12, plaqueY0 + 0.08, wallZ + 0.54], '#f6df9e', 1);
    }
  };

  // 2) 1층 본체 (정면 5칸, 측면 4칸, y: 1.45 ~ 5.05m) + 1층 다포 공포 + 1층 차양 기와지붕
  addTempleStory({
    y0: 1.45,
    y1: 5.05,
    wallX: 7.05,
    wallZ: 5.10,
    colXs: [-7.10, -4.26, -1.42, 1.42, 4.26, 7.10],
    colZs: [-5.15, -2.58, 0.0, 2.58, 5.15],
    withPlinth: true,
    dapoCountX: 7,
    dapoCountZ: 5,
    windowY0: 1.95,
    windowY1: 4.55,
    plaqueW: 1.25,
    plaqueY0: 4.65,
    plaqueY1: 5.32,
  });
  addSkirtRoof(buckets, {
    eaveX: 9.00,
    eaveZ: 7.00,
    topX: 5.88,
    topZ: 4.22,
    eaveH: 5.66,
    topH: 7.68,
    eaveLift: 0.54,
    segsX: 2,
    segsZ: 2,
    glowHex: '#f6d486',
  });

  // 3) 2층 본체 (정면 5칸, 측면 4칸 체감, y: 7.45 ~ 10.15m) + 2층 다포 공포 + 2층 차양 기와지붕
  addTempleStory({
    y0: 7.45,
    y1: 10.15,
    wallX: 5.68,
    wallZ: 4.08,
    colXs: [-5.72, -3.43, -1.14, 1.14, 3.43, 5.72],
    colZs: [-4.12, -2.06, 0.0, 2.06, 4.12],
    withPlinth: false,
    dapoCountX: 6,
    dapoCountZ: 4,
    windowY0: 7.98,
    windowY1: 9.68,
    plaqueW: 1.12,
    plaqueY0: 9.74,
    plaqueY1: 10.36,
  });
  addSkirtRoof(buckets, {
    eaveX: 7.55,
    eaveZ: 5.85,
    topX: 4.50,
    topZ: 3.18,
    eaveH: 10.74,
    topH: 12.56,
    eaveLift: 0.48,
    segsX: 2,
    segsZ: 2,
    glowHex: '#f6d486',
  });

  // 4) 3층 본체 (정면 3칸, 측면 2칸 체감, y: 12.35 ~ 14.32m) + 3층 다포 공포 + 3층 팔작 기와지붕 (높이 18.50m)
  addTempleStory({
    y0: 12.35,
    y1: 14.32,
    wallX: 4.35,
    wallZ: 3.05,
    colXs: [-4.40, -1.46, 1.46, 4.40],
    colZs: [-3.10, 0.0, 3.10],
    withPlinth: false,
    dapoCountX: 5,
    dapoCountZ: 3,
    windowY0: 12.78,
    windowY1: 13.94,
    plaqueW: 1.04,
    plaqueY0: 13.98,
    plaqueY1: 14.56,
  });
  addPaljakRoof(buckets, {
    eaveX: 6.25,
    eaveZ: 4.80,
    ridgeX: 3.25,
    eaveH: 14.90,
    ridgeH: 18.02,
    topH: 18.50,
    eaveLift: 0.60,
    ridgeLift: 0.24,
    xSegs: 2,
    zSegs: 2,
    gableSplit: 0.44,
    glowHex: '#f6d486',
  });

  await exportBuckets(
    buckets,
    ['GimjeGeumsansaMireukjeon_panel', 'GimjeGeumsansaMireukjeon_glow'],
    [0.72, 0.56, 0.28],
    'public/models/heroes/gimje-geumsansa-mireukjeon.glb',
    { rough: 0.68, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/gimje-geumsansa-mireukjeon.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildNaganeupseongGate();
await buildGeumsansaMireukjeon();
