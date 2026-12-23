// 인천, 강원 지역 대표 문화유산 랜드마크 2종 (강화 전등사 대웅보전, 평창 월정사 팔각구층석탑).
// 강화 전등사 대웅보전: 인천 강화군, 보물 제178호, 폭 약 13m x 11m, 높이 약 10.2m (화강암 기단과 전면 중앙 돌계단, 초석 위 붉은 기둥 정면 3칸 측면 3칸 조선 초중기 목조 불전, 주심포와 주간포가 촘촘한 다포 공포와 네 모서리 조각 귀포, 전면 꽃살문과 야간 은은한 불전 조명, 처마가 유려하게 들린 팔작 기와지붕).
// 평창 월정사 팔각구층석탑은 scripts/gen-pyeongchang-woljeongsa-pagoda.mjs 에서 만든다.
// 치수, 외벽 비례, 공포, 창호, 상륜부와 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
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
  eaveLift = 0.62, ridgeLift = 0.24, xSegs = 4, zSegs = 3,
  gableSplit = 0.44, glowHex = '#f6d486', addGlow = true,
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
    buckets[0].push([gablePts, null, new Color('#dfd9cb').toArray()]);
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz + sideZ0], 0.13, '#272c33', 0);
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz - sideZ0], 0.13, '#272c33', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz + sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz + eaveZ], 0.15, '#252a30', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz - sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz - eaveZ], 0.15, '#252a30', 0);
  }

  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const lx1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    const y0 = roofY(lx0, eaveZ), y1 = roofY(lx1, eaveZ);
    pushQuad([cx + lx0, y0 - 0.25, cz + eaveZ], [cx + lx0, y0, cz + eaveZ], [cx + lx1, y1, cz + eaveZ], [cx + lx1, y1 - 0.25, cz + eaveZ], '#dad5ca', 0);
    pushQuad([cx + lx1, y1 - 0.25, cz - eaveZ], [cx + lx1, y1, cz - eaveZ], [cx + lx0, y0, cz - eaveZ], [cx + lx0, y0 - 0.25, cz - eaveZ], '#cec9be', 0);
    if (addGlow) {
      pushQuad([cx + lx0, y0 - 0.42, cz + eaveZ - 0.26], [cx + lx0, y0 - 0.23, cz + eaveZ - 0.26], [cx + lx1, y1 - 0.23, cz + eaveZ - 0.26], [cx + lx1, y1 - 0.42, cz + eaveZ - 0.26], glowHex, 1);
      pushQuad([cx + lx1, y1 - 0.42, cz - eaveZ + 0.26], [cx + lx1, y1 - 0.23, cz - eaveZ + 0.26], [cx + lx0, y0 - 0.23, cz - eaveZ + 0.26], [cx + lx0, y0 - 0.42, cz - eaveZ + 0.26], glowHex, 1);
    }
  }
  for (const sx of [-1, 1]) {
    const ye = roofY(sx * eaveX, eaveZ);
    if (sx > 0) {
      pushQuad([cx + eaveX, ye - 0.25, cz + eaveZ], [cx + eaveX, ye, cz + eaveZ], [cx + eaveX, ye, cz - eaveZ], [cx + eaveX, ye - 0.25, cz - eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx + eaveX - 0.26, ye - 0.42, cz + eaveZ - 0.28], [cx + eaveX - 0.26, ye - 0.23, cz + eaveZ - 0.28], [cx + eaveX - 0.26, ye - 0.23, cz - eaveZ + 0.28], [cx + eaveX - 0.26, ye - 0.42, cz - eaveZ + 0.28], glowHex, 1);
    } else {
      pushQuad([cx - eaveX, ye - 0.25, cz - eaveZ], [cx - eaveX, ye, cz - eaveZ], [cx - eaveX, ye, cz + eaveZ], [cx - eaveX, ye - 0.25, cz + eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx - eaveX + 0.26, ye - 0.42, cz - eaveZ + 0.28], [cx - eaveX + 0.26, ye - 0.23, cz - eaveZ + 0.28], [cx - eaveX + 0.26, ye - 0.23, cz + eaveZ - 0.28], [cx - eaveX + 0.26, ye - 0.42, cz + eaveZ - 0.28], glowHex, 1);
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

// 정다각형(기본 8각형) 기둥/절두체 생성기
function addPolyFrustum(buckets, {
  cx = 0, cz = 0, y0, y1, r0, r1, sides = 8,
  hex, altHex = null, lit = 0, capTop = true, capBot = false,
  angleOff = Math.PI / 8,
}) {
  const c0 = new Color(hex).toArray();
  const c1 = altHex ? new Color(altHex).toArray() : c0;
  const ring = (y, r) => {
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const a = angleOff + (i / sides) * Math.PI * 2;
      pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
    }
    return pts;
  };
  const bot = ring(y0, r0);
  const top = ring(y1, r1);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const col = i % 2 === 0 ? c0 : c1;
    buckets[lit].push([[bot[i], top[i], top[j], bot[j]], null, col]);
  }
  if (capTop && r1 > 1e-4) {
    const center = [cx, y1, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      buckets[lit].push([[center, top[j], top[i]], [0, 1, 0], c0]);
    }
  }
  if (capBot && r0 > 1e-4) {
    const center = [cx, y0, cz];
    for (let i = 0; i < sides; i++) {
      const j = (i + 1) % sides;
      buckets[lit].push([[center, bot[i], bot[j]], [0, -1, 0], c0]);
    }
  }
}

// 1. 강화 전등사 대웅보전 (보물 제178호, 폭 13m x 11m, 높이 10.2m, 조선 초중기 정면 3칸 측면 3칸 다포 팔작지붕 불전)
async function buildJeondeungsaDaeungbojeon() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 화강암 장대석 기단과 전면 중앙 돌계단 (y: 0 ~ 1.45m)
  addBox(buckets, -5.85, 5.85, 0.0, 0.56, -4.75, 4.75, '#9d988d', 0);
  addBox(buckets, -5.50, 5.50, 0.56, 1.28, -4.40, 4.40, '#b5afa3', 0);
  addBox(buckets, -5.64, 5.64, 1.28, 1.45, -4.54, 4.54, '#c9c3b7', 0);

  // 전면(+Z) 중앙 돌계단(4단)과 소맷돌
  const stairHW = 1.35;
  for (let s = 0; s < 4; s++) {
    const y0 = (s / 4) * 1.44;
    const y1 = ((s + 1) / 4) * 1.44;
    const z0 = 4.40 + (3 - s) * 0.27;
    const z1 = 4.40 + (4 - s) * 0.27;
    addBox(buckets, -stairHW, stairHW, y0, y1, z0, z1, s % 2 === 0 ? '#c4beb2' : '#b2aca0', 0);
  }
  for (const sx of [-1, 1]) {
    const x0 = sx * stairHW;
    const x1 = sx * (stairHW + 0.26);
    addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 1.32, 4.40, 5.48, '#a59f93', 0);
  }

  // 기단 전면/측면 야간 은은한 상향 조명 띠
  pushQuad([-4.9, 1.06, 4.46], [-4.9, 1.24, 4.46], [-1.95, 1.24, 4.46], [-1.95, 1.06, 4.46], '#f3cf82', 1);
  pushQuad([1.95, 1.06, 4.46], [1.95, 1.24, 4.46], [4.9, 1.24, 4.46], [4.9, 1.06, 4.46], '#f3cf82', 1);
  pushQuad([5.56, 1.06, 3.3], [5.56, 1.24, 3.3], [5.56, 1.24, -3.3], [5.56, 1.06, -3.3], '#ecc87c', 1);
  pushQuad([-5.56, 1.06, -3.3], [-5.56, 1.24, -3.3], [-5.56, 1.24, 3.3], [-5.56, 1.06, 3.3], '#ecc87c', 1);

  // 2) 정면 3칸 측면 3칸 조선 목조 불전: 화강암 초석, 붉은 기둥, 회벽 (y: 1.45 ~ 5.05m)
  const colXs = [-4.65, -1.55, 1.55, 4.65];
  const colZs = [-3.6, -1.2, 1.2, 3.6];

  // 본체 회벽 및 하부 목조 귀틀대
  addBox(buckets, -4.52, 4.52, 1.45, 5.06, -3.46, 3.46, '#e6dfd2', 0);
  addBox(buckets, -4.72, 4.72, 1.45, 1.66, -3.66, 3.66, '#7a5238', 0);

  // 외곽 화강암 초석 및 붉은 원기둥(각기둥 표현)
  for (let ix = 0; ix < colXs.length; ix++) {
    for (let iz = 0; iz < colZs.length; iz++) {
      const isPerimeter = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
      if (!isPerimeter) continue;
      const cx = colXs[ix], cz = colZs[iz];
      addBox(buckets, cx - 0.28, cx + 0.28, 1.45, 1.74, cz - 0.28, cz + 0.28, '#c3bdb1', 0);
      addPillar(buckets, cx - 0.20, cx + 0.20, 1.72, 4.92, cz - 0.20, cz + 0.20, '#8d372a');
    }
  }

  // 3) 화려한 다포(多包) 공포 띠와 네 모서리 조각 귀포 (y: 4.82 ~ 5.72m)
  // 붉은 창방, 청록 평방, 촘촘한 주심포/주간포 공포 군집, 상부 도리
  addBox(buckets, -4.92, 4.92, 4.80, 5.02, -3.86, 3.86, '#8b3528', 0);
  addBox(buckets, -5.12, 5.12, 5.02, 5.22, -4.06, 4.06, '#3e6d5a', 0);

  // 전면/후면 다포 공포 (기둥 위 + 주간 2개씩 배치)
  const dapoXs = [-4.65, -3.62, -2.58, -1.55, -0.52, 0.52, 1.55, 2.58, 3.62, 4.65];
  for (let i = 0; i < dapoXs.length; i++) {
    const bx = dapoXs[i];
    const hex = i % 2 === 0 ? '#48755f' : '#9c3e2e';
    addPillar(buckets, bx - 0.22, bx + 0.22, 5.20, 5.56, 3.72, 4.24, hex);
    addPillar(buckets, bx - 0.22, bx + 0.22, 5.20, 5.56, -4.24, -3.72, hex);
  }
  // 좌우 측면 다포 공포 (기둥 위 + 주간 1개씩 배치)
  const dapoZs = [-2.4, -1.2, 0.0, 1.2, 2.4];
  for (let i = 0; i < dapoZs.length; i++) {
    const bz = dapoZs[i];
    const hex = i % 2 === 0 ? '#9c3e2e' : '#48755f';
    addPillar(buckets, 4.78, 5.30, 5.20, 5.56, bz - 0.22, bz + 0.22, hex);
    addPillar(buckets, -5.30, -4.78, 5.20, 5.56, bz - 0.22, bz + 0.22, hex);
  }
  // 전등사 대웅보전 특징: 네 모서리 돌출 조각 귀포 (나부상 조각 공포를 상징하는 금빛/붉은 단청 모서리 공포)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const gx = sx * 4.92;
      const gz = sz * 3.88;
      addBox(buckets, gx - 0.34, gx + 0.34, 5.14, 5.58, gz - 0.34, gz + 0.34, '#b84933', 0);
      addBox(buckets, gx + sx * 0.16 - 0.16, gx + sx * 0.16 + 0.16, 4.94, 5.34, gz + sz * 0.16 - 0.16, gz + sz * 0.16 + 0.16, '#d6b05c', 0);
    }
  }
  // 처마 도리 띠
  addBox(buckets, -5.38, 5.38, 5.54, 5.74, -4.34, 4.34, '#5e3c28', 0);

  // 4) 전면(+Z) 3칸 꽃살문(화려한 격자/꽃무늬 분합문)과 야간 은은한 불전 발광, 측면/후면 창호
  for (let i = 0; i < 3; i++) {
    const x0 = colXs[i] + 0.28;
    const x1 = colXs[i + 1] - 0.28;
    const xm = (x0 + x1) * 0.5;
    const yLo = 1.94;
    const yHi = 4.54;
    const ym = (yLo + yHi) * 0.5;
    // 야간 한지 발광
    pushQuad([x0, yLo, 3.51], [x0, yHi, 3.51], [x1, yHi, 3.51], [x1, yLo, 3.51], i === 1 ? '#f8da92' : '#eecc80', 1);
    // 목조 문틀, 세로 문살, 가로 궁판 띠
    pushQuad([xm - 0.05, yLo - 0.02, 3.55], [xm - 0.05, yHi + 0.02, 3.55], [xm + 0.05, yHi + 0.02, 3.55], [xm + 0.05, yLo - 0.02, 3.55], '#523020', 0);
    pushQuad([x0, yLo + 0.62, 3.55], [x0, yLo + 0.72, 3.55], [x1, yLo + 0.72, 3.55], [x1, yLo + 0.62, 3.55], '#523020', 0);
    pushQuad([x0, ym - 0.04, 3.55], [x0, ym + 0.04, 3.55], [x1, ym + 0.04, 3.55], [x1, ym - 0.04, 3.55], '#8f392a', 0);
    // 꽃살문 특유의 빗살 마름모 장식 띠 (중앙칸과 좌우칸 상부)
    const r = 0.26;
    const fy = ym + 0.55;
    for (const fx of [xm - 0.58, xm + 0.58]) {
      pushQuad([fx, fy - r, 3.56], [fx + r, fy, 3.56], [fx, fy + r, 3.56], [fx - r, fy, 3.56], i === 1 ? '#a43f2d' : '#4a735c', 0);
    }
    // 후면 중앙 문
    if (i === 1) {
      pushQuad([x1, 2.02, -3.51], [x1, 4.46, -3.51], [x0, 4.46, -3.51], [x0, 2.02, -3.51], '#e6c178', 1);
      pushQuad([xm + 0.05, 2.00, -3.55], [xm + 0.05, 4.48, -3.55], [xm - 0.05, 4.48, -3.55], [xm - 0.05, 2.00, -3.55], '#523020', 0);
    }
  }
  // 좌우 측면 중앙 창호
  pushQuad([4.57, 2.55, 0.88], [4.57, 4.18, 0.88], [4.57, 4.18, -0.88], [4.57, 2.55, -0.88], '#e8c47a', 1);
  pushQuad([4.60, 2.55, 0.05], [4.60, 4.18, 0.05], [4.60, 4.18, -0.05], [4.60, 2.55, -0.05], '#523020', 0);
  pushQuad([-4.57, 2.55, -0.88], [-4.57, 4.18, -0.88], [-4.57, 4.18, 0.88], [-4.57, 2.55, 0.88], '#e8c47a', 1);
  pushQuad([-4.60, 2.55, -0.05], [-4.60, 4.18, -0.05], [-4.60, 4.18, 0.05], [-4.60, 2.55, 0.05], '#523020', 0);

  // 5) 처마가 유려하게 들린 팔작 기와지붕 (폭 13.0m x 11.0m, 높이 10.20m)
  addPaljakRoof(buckets, {
    eaveX: 6.50,
    eaveZ: 5.50,
    ridgeX: 3.35,
    eaveH: 5.66,
    ridgeH: 9.72,
    topH: 10.20,
    eaveLift: 0.62,
    ridgeLift: 0.24,
    xSegs: 4,
    zSegs: 3,
    glowHex: '#f6d486',
  });

  await exportBuckets(
    buckets,
    ['GanghwaJeondeungsaDaeungbojeon_panel', 'GanghwaJeondeungsaDaeungbojeon_glow'],
    [0.72, 0.56, 0.28],
    'public/models/heroes/ganghwa-jeondeungsa-daeungbojeon.glb',
    { rough: 0.68, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/ganghwa-jeondeungsa-daeungbojeon.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildJeondeungsaDaeungbojeon();
