// 경기 여주 및 전남 강진 대표 문화유산 랜드마크 2종 (여주 세종대왕릉 영릉 정자각, 강진 다산초당).
// 여주 세종대왕릉 영릉 정자각: 경기 여주시, 사적 제195호, 유네스코 세계유산 조선왕릉, 폭 약 17m x 15m, 높이 약 9.4m (화강암 장대석 월대 기단과 동입서출 돌계단, 丁자형 붉은 기둥 목조 전각과 격자 창호, 단청 공포, 교차 맞배 기와지붕과 용두 및 잡상, 전면 홍살문과 경건한 야간 조명).
// 강진 다산초당: 전남 강진군, 사적 제107호, 다산 정약용 유배지 서실, 폭 약 13m x 8m, 높이 약 6.8m (자연석 계단식 축대 기단과 전면 돌계단, 소박한 정면 5칸 자연 소나무 기둥 목조 초당과 전면 툇마루, 백회벽과 한지 격자 창호, 다산초당 현판, 유려한 곡선의 팔작 기와지붕과 은은한 야간 서재 등불 조명).
// 치수, 외벽 비례, 공포, 창호, 홍살문 비례와 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.72))
      .setMetallicFactor(lit ? 0.05 : (matOpts.metal ?? 0.05))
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

// 맞배 기와지붕 생성기 (정자각 丁자형 교차 맞배지붕용, X축 또는 Z축 용마루 방향 지원)
function addMatbaeRoof(buckets, {
  cx = 0, cz = 0, ridgeHalf, slopeHalf, eaveH, ridgeH, topH,
  axis = 'x', ridgeLift = 0.18, eaveLift = 0.24, rSegs = 4, sSegs = 3,
  glowHex = '#f5d48a', addGlow = true, gableHex = '#dfd9cb',
  capPos = true, capNeg = true, addJapsang = true,
}) {
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };
  const toWorld = (lr, ls, y) => (axis === 'x' ? [cx + lr, y, cz + ls] : [cx + ls, y, cz + lr]);
  const roofY = (lr, lsAbs) => {
    const ur = Math.min(1, Math.abs(lr) / Math.max(0.01, ridgeHalf));
    const us = Math.min(1, lsAbs / Math.max(0.01, slopeHalf));
    const rh = ridgeH + ridgeLift * ur * ur;
    const eh = eaveH + eaveLift * ur * ur;
    const slope = Math.pow(1 - us, 1.38);
    return eh + (rh - eh) * slope;
  };

  for (let is = 0; is < sSegs; is++) {
    const s0 = (is / sSegs) * slopeHalf;
    const s1 = ((is + 1) / sSegs) * slopeHalf;
    for (let ir = 0; ir < rSegs; ir++) {
      const r0 = -ridgeHalf + (ir / rSegs) * (ridgeHalf * 2);
      const r1 = -ridgeHalf + ((ir + 1) / rSegs) * (ridgeHalf * 2);
      const y00 = roofY(r0, s0), y10 = roofY(r1, s0);
      const y01 = roofY(r0, s1), y11 = roofY(r1, s1);
      const tileHex = (ir + is) % 2 === 0 ? '#323840' : '#3c434c';
      pushQuad(toWorld(r0, s1, y01), toWorld(r0, s0, y00), toWorld(r1, s0, y10), toWorld(r1, s1, y11), tileHex, 0);
      pushQuad(toWorld(r1, -s1, y11), toWorld(r1, -s0, y10), toWorld(r0, -s0, y00), toWorld(r0, -s1, y01), tileHex, 0);
    }
  }

  // 처마 막새 및 야간 처마 조명
  for (let ir = 0; ir < rSegs; ir++) {
    const r0 = -ridgeHalf + (ir / rSegs) * (ridgeHalf * 2);
    const r1 = -ridgeHalf + ((ir + 1) / rSegs) * (ridgeHalf * 2);
    const y0 = roofY(r0, slopeHalf), y1 = roofY(r1, slopeHalf);
    pushQuad(toWorld(r0, slopeHalf, y0 - 0.22), toWorld(r0, slopeHalf, y0), toWorld(r1, slopeHalf, y1), toWorld(r1, slopeHalf, y1 - 0.22), '#dad5ca', 0);
    pushQuad(toWorld(r1, -slopeHalf, y1 - 0.22), toWorld(r1, -slopeHalf, y1), toWorld(r0, -slopeHalf, y0), toWorld(r0, -slopeHalf, y0 - 0.22), '#cfc9be', 0);
    if (addGlow) {
      pushQuad(toWorld(r0, slopeHalf - 0.20, y0 - 0.36), toWorld(r0, slopeHalf - 0.20, y0 - 0.20), toWorld(r1, slopeHalf - 0.20, y1 - 0.20), toWorld(r1, slopeHalf - 0.20, y1 - 0.36), glowHex, 1);
      pushQuad(toWorld(r1, -slopeHalf + 0.20, y1 - 0.36), toWorld(r1, -slopeHalf + 0.20, y1 - 0.20), toWorld(r0, -slopeHalf + 0.20, y0 - 0.20), toWorld(r0, -slopeHalf + 0.20, y0 - 0.36), glowHex, 1);
    }
  }

  // 용마루
  addStrut(buckets, toWorld(-ridgeHalf, 0, roofY(-ridgeHalf, 0)), toWorld(ridgeHalf, 0, roofY(ridgeHalf, 0)), 0.16, '#252a31', 0);

  // 양측 박공 합각면, 내림마루, 용두 및 잡상
  for (const sr of [-1, 1]) {
    if (sr > 0 && !capPos) continue;
    if (sr < 0 && !capNeg) continue;
    const gr = sr * ridgeHalf;
    const yPeak = roofY(gr, 0);
    const yEave = roofY(gr, slopeHalf);
    const gablePts = sr > 0
      ? [toWorld(gr, -slopeHalf, yEave), toWorld(gr, 0, yPeak), toWorld(gr, slopeHalf, yEave)]
      : [toWorld(gr, slopeHalf, yEave), toWorld(gr, 0, yPeak), toWorld(gr, -slopeHalf, yEave)];
    buckets[0].push([gablePts, null, new Color(gableHex).toArray()]);
    // 박공판(방풍판) 및 내림마루
    addStrut(buckets, toWorld(gr, 0, yPeak), toWorld(gr, slopeHalf, yEave), 0.14, '#242930', 0);
    addStrut(buckets, toWorld(gr, 0, yPeak), toWorld(gr, -slopeHalf, yEave), 0.14, '#242930', 0);
    // 용두(치미) 장식
    const pTop = toWorld(gr - sr * 0.10, 0, yPeak);
    addBox(buckets, pTop[0] - 0.16, pTop[0] + 0.16, yPeak, topH, pTop[2] - 0.14, pTop[2] + 0.14, '#343a42', 0);
    // 내림마루 위 잡상 장식 (소형 기와상)
    if (addJapsang) {
      for (const side of [-1, 1]) {
        const js = side * slopeHalf * 0.68;
        const jy = roofY(gr, Math.abs(js));
        const jp = toWorld(gr, js, jy);
        addPillar(buckets, jp[0] - 0.10, jp[0] + 0.10, jy + 0.04, jy + 0.34, jp[2] - 0.10, jp[2] + 0.10, '#444b54', 0);
      }
    }
  }
}

// 팔작 기와지붕 생성기 (지붕 곡선, 합각면, 내림마루, 추녀마루, 용마루, 처마 막새 및 야간 처마 조명)
function addPaljakRoof(buckets, {
  cx = 0, cz = 0, eaveX, eaveZ, ridgeX, eaveH, ridgeH, topH,
  eaveLift = 0.50, ridgeLift = 0.18, xSegs = 4, zSegs = 3,
  gableSplit = 0.44, glowHex = '#f5d48a', addGlow = true,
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
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz + sideZ0], 0.11, '#272c33', 0);
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz - sideZ0], 0.11, '#272c33', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz + sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz + eaveZ], 0.13, '#252a30', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz - sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz - eaveZ], 0.13, '#252a30', 0);
  }

  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const lx1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    const y0 = roofY(lx0, eaveZ), y1 = roofY(lx1, eaveZ);
    pushQuad([cx + lx0, y0 - 0.22, cz + eaveZ], [cx + lx0, y0, cz + eaveZ], [cx + lx1, y1, cz + eaveZ], [cx + lx1, y1 - 0.22, cz + eaveZ], '#dad5ca', 0);
    pushQuad([cx + lx1, y1 - 0.22, cz - eaveZ], [cx + lx1, y1, cz - eaveZ], [cx + lx0, y0, cz - eaveZ], [cx + lx0, y0 - 0.22, cz - eaveZ], '#cec9be', 0);
    if (addGlow) {
      pushQuad([cx + lx0, y0 - 0.36, cz + eaveZ - 0.22], [cx + lx0, y0 - 0.20, cz + eaveZ - 0.22], [cx + lx1, y1 - 0.20, cz + eaveZ - 0.22], [cx + lx1, y1 - 0.36, cz + eaveZ - 0.22], glowHex, 1);
      pushQuad([cx + lx1, y1 - 0.36, cz - eaveZ + 0.22], [cx + lx1, y1 - 0.20, cz - eaveZ + 0.22], [cx + lx0, y0 - 0.20, cz - eaveZ + 0.22], [cx + lx0, y0 - 0.36, cz - eaveZ + 0.22], glowHex, 1);
    }
  }
  for (const sx of [-1, 1]) {
    const ye = roofY(sx * eaveX, eaveZ);
    if (sx > 0) {
      pushQuad([cx + eaveX, ye - 0.22, cz + eaveZ], [cx + eaveX, ye, cz + eaveZ], [cx + eaveX, ye, cz - eaveZ], [cx + eaveX, ye - 0.22, cz - eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx + eaveX - 0.22, ye - 0.36, cz + eaveZ - 0.24], [cx + eaveX - 0.22, ye - 0.20, cz + eaveZ - 0.24], [cx + eaveX - 0.22, ye - 0.20, cz - eaveZ + 0.24], [cx + eaveX - 0.22, ye - 0.36, cz - eaveZ + 0.24], glowHex, 1);
    } else {
      pushQuad([cx - eaveX, ye - 0.22, cz - eaveZ], [cx - eaveX, ye, cz - eaveZ], [cx - eaveX, ye, cz + eaveZ], [cx - eaveX, ye - 0.22, cz + eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx - eaveX + 0.22, ye - 0.36, cz - eaveZ + 0.24], [cx - eaveX + 0.22, ye - 0.20, cz - eaveZ + 0.24], [cx - eaveX + 0.22, ye - 0.20, cz + eaveZ - 0.24], [cx - eaveX + 0.22, ye - 0.36, cz + eaveZ - 0.24], glowHex, 1);
    }
  }

  for (let i = 0; i < 2; i++) {
    const lx0 = -ridgeX + (i / 2) * (ridgeX * 2);
    const lx1 = -ridgeX + ((i + 1) / 2) * (ridgeX * 2);
    addStrut(buckets, [cx + lx0, roofY(lx0, 0), cz], [cx + lx1, roofY(lx1, 0), cz], 0.14, '#262b32', 0);
  }
  for (const sx of [-1, 1]) {
    const lx = sx * (ridgeX - 0.08);
    const base = roofY(lx, 0);
    addBox(buckets, cx + lx - 0.14, cx + lx + 0.14, base, topH, cz - 0.11, cz + 0.11, '#363b42', 0);
  }
}

// 2. 강진 다산초당 (사적 제107호, 폭 13m x 8m, 높이 6.8m, 다산 정약용 유배지 서실)
async function buildDasanchodang() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 계단식 자연석 축대 기단과 전면 돌계단 (y: 0.0 ~ 1.24m)
  // 하단 산비탈 자연석 축대 (만덕산 기슭의 단차 지형 반영)
  addBox(buckets, -6.15, 6.15, 0.0, 0.58, -3.55, 3.55, '#8c867b', 0);
  addBox(buckets, -5.82, 5.82, 0.58, 1.08, -3.26, 3.26, '#a39d91', 0);
  addBox(buckets, -5.94, 5.94, 1.08, 1.24, -3.38, 3.38, '#bbb5a8', 0);

  // 자연석 축대 질감 포인트 돌덩이 띠 (전면 축대)
  for (const [bx0, bx1, by0, by1, hex] of [
    [-5.4, -3.2, 0.10, 0.52, '#999286'],
    [-2.8, -1.6, 0.62, 1.02, '#918b7f'],
    [1.7, 3.3, 0.12, 0.54, '#9a9387'],
    [3.6, 5.3, 0.64, 1.02, '#8f897d'],
  ]) {
    addBox(buckets, bx0, bx1, by0, by1, 3.24, 3.60, hex, 0);
  }

  // 전면(+Z) 중앙 자연석 돌계단 (4단)과 소맷돌
  const stairHW = 1.25;
  for (let s = 0; s < 4; s++) {
    const y0 = (s / 4) * 1.22;
    const y1 = ((s + 1) / 4) * 1.22;
    const z0 = 3.28 + (3 - s) * 0.28;
    const z1 = 3.28 + (4 - s) * 0.28;
    addBox(buckets, -stairHW, stairHW, y0, y1, z0, z1, s % 2 === 0 ? '#bdb7ab' : '#aca69a', 0);
  }
  for (const sx of [-1, 1]) {
    const x0 = sx * stairHW;
    const x1 = sx * (stairHW + 0.22);
    addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 1.12, 3.28, 4.40, '#9c968a', 0);
  }

  // 축대 전면 은은한 야간 서재 경관 조명 띠
  pushQuad([-5.1, 0.78, 3.30], [-5.1, 0.90, 3.30], [-1.9, 0.90, 3.30], [-1.9, 0.78, 3.30], '#f2d38d', 1);
  pushQuad([1.9, 0.78, 3.30], [1.9, 0.90, 3.30], [5.1, 0.90, 3.30], [5.1, 0.78, 3.30], '#f2d38d', 1);

  // 2) 소박한 정면 5칸 측면 2칸 조선 선비 초당: 자연 화강암 초석, 단청 없는 자연 소나무 기둥, 전면 툇마루 (y: 1.24 ~ 3.66m)
  const colXs = [-5.00, -3.00, -1.00, 1.00, 3.00, 5.00];
  const colZs = [-2.45, 1.45, 2.55];

  // 툇마루 및 방 하부 목조 데크 (y: 1.24 ~ 1.66m)
  addBox(buckets, -5.14, 5.14, 1.24, 1.62, -2.56, 2.66, '#876648', 0);
  // 전면 툇마루 마루판 (z: 1.45..2.64)
  addBox(buckets, -5.06, 5.06, 1.62, 1.70, 1.42, 2.64, '#9b7857', 0);

  // 5칸 백회벽 서실 본체 (z: -2.42..1.48, y: 1.62..3.64m)
  addBox(buckets, -4.92, 4.92, 1.62, 3.64, -2.42, 1.48, '#ede7da', 0);
  // 백회벽 하부 머름 목조 띠 및 상부 인방 목조 틀
  addBox(buckets, -4.98, 4.98, 1.62, 1.98, -2.46, 1.52, '#7d5d41', 0);
  addBox(buckets, -4.98, 4.98, 3.46, 3.64, -2.46, 1.52, '#75563b', 0);

  // 자연 화강암 초석 및 자연 소나무 기둥 (5칸 전면 툇기둥 + 본체 외곽 기둥)
  for (let ix = 0; ix < colXs.length; ix++) {
    for (let iz = 0; iz < colZs.length; iz++) {
      const cx = colXs[ix], cz = colZs[iz];
      // 내부 중간열은 양 끝단과 중앙만 배치해 절약
      if (iz === 1 && ix > 0 && ix < colXs.length - 1 && ix !== 2 && ix !== 3) continue;
      addBox(buckets, cx - 0.20, cx + 0.20, 1.24, 1.50, cz - 0.20, cz + 0.20, '#b9b3a7', 0);
      addPillar(buckets, cx - 0.13, cx + 0.13, 1.48, 3.64, cz - 0.13, cz + 0.13, '#836245');
    }
  }

  // 3) 5칸 전면 한지 격자 창호문과 은은한 야간 서재 등불 발광
  for (let i = 0; i < 5; i++) {
    const x0 = colXs[i] + 0.22;
    const x1 = colXs[i + 1] - 0.22;
    const xm = (x0 + x1) * 0.5;
    const isCenterStudy = i === 1 || i === 2 || i === 3;
    const yLo = isCenterStudy ? 1.82 : 2.04;
    const yHi = 3.30;
    pushQuad([x0, yLo, 1.53], [x0, yHi, 1.53], [x1, yHi, 1.53], [x1, yLo, 1.53], isCenterStudy ? '#f7dc98' : '#edd08b', 1);
    // 창호 세로 및 가로 격자 문살
    pushQuad([xm - 0.035, yLo - 0.02, 1.56], [xm - 0.035, yHi + 0.02, 1.56], [xm + 0.035, yHi + 0.02, 1.56], [xm + 0.035, yLo - 0.02, 1.56], '#5c412c', 0);
    pushQuad([x0, 2.54, 1.56], [x0, 2.61, 1.56], [x1, 2.61, 1.56], [x1, 2.54, 1.56], '#5c412c', 0);
    pushQuad([x0, 2.94, 1.56], [x0, 2.99, 1.56], [x1, 2.99, 1.56], [x1, 2.94, 1.56], '#6d5037', 0);
  }
  // 후면 및 좌우 측면 소형 한지 격자창
  for (const [x0, x1] of [[-3.65, -2.25], [-0.70, 0.70], [2.25, 3.65]]) {
    pushQuad([x1, 2.15, -2.47], [x1, 3.22, -2.47], [x0, 3.22, -2.47], [x0, 2.15, -2.47], '#ebd08c', 1);
    const xm = (x0 + x1) * 0.5;
    pushQuad([xm + 0.035, 2.15, -2.50], [xm + 0.035, 3.22, -2.50], [xm - 0.035, 3.22, -2.50], [xm - 0.035, 2.15, -2.50], '#5c412c', 0);
  }
  pushQuad([4.96, 2.12, 0.45], [4.96, 3.20, 0.45], [4.96, 3.20, -1.35], [4.96, 2.12, -1.35], '#edd08c', 1);
  pushQuad([4.99, 2.12, -0.42], [4.99, 3.20, -0.42], [4.99, 3.20, -0.48], [4.99, 2.12, -0.48], '#5c412c', 0);
  pushQuad([-4.96, 2.12, -1.35], [-4.96, 3.20, -1.35], [-4.96, 3.20, 0.45], [-4.96, 2.12, 0.45], '#edd08c', 1);
  pushQuad([-4.99, 2.12, -0.48], [-4.99, 3.20, -0.48], [-4.99, 3.20, -0.42], [-4.99, 2.12, -0.42], '#5c412c', 0);

  // 전면 툇마루 처마 아래 은은한 전통 사각 등불 2개
  for (const lx of [-1.95, 1.95]) {
    addBox(buckets, lx - 0.12, lx + 0.12, 2.94, 3.30, 2.02, 2.26, '#fae09e', 1);
    addBox(buckets, lx - 0.15, lx + 0.15, 3.30, 3.37, 1.99, 2.29, '#4c3524', 0);
  }

  // 4) 다산초당 현판 (전면 중앙 툇마루 상인방 아래 걸린 추사 김정희 글씨 모각 현판)
  addBox(buckets, -0.96, 0.96, 3.06, 3.54, 2.58, 2.69, '#2e2118', 0);
  pushQuad([-0.84, 3.14, 2.71], [-0.84, 3.46, 2.71], [0.84, 3.46, 2.71], [0.84, 3.14, 2.71], '#e6d8be', 0);
  pushQuad([-0.68, 3.24, 2.73], [-0.68, 3.36, 2.73], [0.68, 3.36, 2.73], [0.68, 3.24, 2.73], '#37291d', 0);

  // 5) 단청 없는 자연 소나무 창방 및 민도리 처마 도리 (y: 3.56 ~ 3.92m)
  addBox(buckets, -5.24, 5.24, 3.56, 3.74, -2.68, 2.78, '#7a5b40', 0);
  addBox(buckets, -5.48, 5.48, 3.74, 3.90, -2.92, 3.02, '#624630', 0);

  // 6) 곡선이 유려한 팔작 기와지붕 (폭 12.9m x 7.9m, 높이 6.80m)
  addPaljakRoof(buckets, {
    cx: 0,
    cz: 0.05,
    eaveX: 6.45,
    eaveZ: 3.95,
    ridgeX: 3.65,
    eaveH: 3.84,
    ridgeH: 6.42,
    topH: 6.80,
    eaveLift: 0.46,
    ridgeLift: 0.16,
    xSegs: 4,
    zSegs: 3,
    glowHex: '#f5d690',
    gableHex: '#e6dfd2',
  });

  await exportBuckets(
    buckets,
    ['GangjinDasanchodang_panel', 'GangjinDasanchodang_glow'],
    [0.68, 0.54, 0.28],
    'public/models/heroes/gangjin-dasanchodang.glb',
    { rough: 0.72, metal: 0.04 }
  );
  console.log('Generated public/models/heroes/gangjin-dasanchodang.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildDasanchodang();
