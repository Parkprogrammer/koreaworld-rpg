// 경북, 충남 지역 대표 문화유산 랜드마크 2종 (안동 병산서원 만대루, 서산 해미읍성 진남문).
// 안동 병산서원 만대루: 경북 안동시, 보물 제2104호, 폭 약 24m x 7.5m, 높이 약 8.4m (자연석 초석, 자연 목재를 살린 휘어진 누하주, 정면 7칸 측면 2칸 2층 누각, 탁 트인 우물마루와 간결한 평난간, 단청 없는 소박한 소나무 누상주와 가구, 길고 유려한 팔작 기와지붕과 야간 처마 은은한 등롱 조명).
// 서산 해미읍성 진남문: 충남 서산시, 사적 제116호, 폭 약 18m x 11m, 높이 약 11.5m (안쪽으로 기울어진 자연석, 화강암 석축 성벽, 중앙 홍예문 석조 아치와 이중 목조 성문, 양측 석조 여장, 정면 3칸 측면 2칸 붉은 기둥 문루와 단청 처마, 진남문 현판, 유려한 팔작 기와지붕과 야간 은은한 조명).
// 치수, 외벽 비례, 석축, 공포와 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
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

// 안쪽으로 기울어진 사다리꼴 석축 블록 (성벽/기단용)
function addTaperedBox(buckets, bx0, bx1, bz0, bz1, tx0, tx1, tz0, tz1, y0, y1, hex, topCap = true) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[0].push([[a, b, d, e], null, c]);
  q([bx0, y0, bz1], [tx0, y1, tz1], [tx1, y1, tz1], [bx1, y0, bz1]);
  q([bx1, y0, bz0], [tx1, y1, tz0], [tx0, y1, tz0], [bx0, y0, bz0]);
  q([bx1, y0, bz1], [tx1, y1, tz1], [tx1, y1, tz0], [bx1, y0, bz0]);
  q([bx0, y0, bz0], [tx0, y1, tz0], [tx0, y1, tz1], [bx0, y0, bz1]);
  if (topCap) q([tx0, y1, tz1], [tx0, y1, tz0], [tx1, y1, tz0], [tx1, y1, tz1]);
}

// 자연 목재를 살린 휘어진 누하주 (만대루 하부 기둥)
function addCurvedLogPillar(buckets, cx, cz, y0, y1, rBase, rTop, bendX, bendZ, hex) {
  const c = new Color(hex).toArray();
  const ym = y0 + (y1 - y0) * 0.52;
  const rm = (rBase + rTop) * 0.52;
  const ring = (x, y, z, r) => [
    [x - r, y, z + r],
    [x + r, y, z + r],
    [x + r, y, z - r],
    [x - r, y, z - r],
  ];
  const r0 = ring(cx, y0, cz, rBase);
  const r1 = ring(cx + bendX, ym, cz + bendZ, rm);
  const r2 = ring(cx, y1, cz, rTop);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    buckets[0].push([[r0[i], r1[i], r1[j], r0[j]], null, c]);
    buckets[0].push([[r1[i], r2[i], r2[j], r1[j]], null, c]);
  }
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
  eaveLift = 0.50, ridgeLift = 0.22, xSegs = 4, zSegs = 2,
  gableSplit = 0.44, glowHex = '#f5d285', addGlow = true,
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

// 1. 안동 병산서원 만대루 (보물 제2104호, 폭 24.0m x 7.5m, 높이 8.4m, 정면 7칸 측면 2칸 개방형 누각)
async function buildByeongsanseowonMandaeru() {
  const buckets = [[], []];

  // 1) 낮은 자연석 지대석 기단 (y: 0 ~ 0.34m) 및 8x3 열 화강암 초석 (덤벙주초)
  addBox(buckets, -10.85, 10.85, 0.0, 0.34, -3.15, 3.15, '#9d978c', 0);

  const colXs = [-9.8, -7.0, -4.2, -1.4, 1.4, 4.2, 7.0, 9.8];
  const colZs = [-2.45, 0.0, 2.45];

  for (let ix = 0; ix < colXs.length; ix++) {
    for (let iz = 0; iz < colZs.length; iz++) {
      const cx = colXs[ix];
      const cz = colZs[iz];
      const isPerimeter = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
      if (!isPerimeter && ix !== 2 && ix !== 5) continue;
      const woodHex = (ix + iz) % 2 === 0 ? '#674c36' : '#5c432f';
      if (isPerimeter) {
        // 자연석 덤벙주초 (위치별 미세 높이/폭 변화로 자연스러움 표현)
        const hOff = ((ix * 7 + iz * 13) % 5) * 0.025;
        const sw = 0.34 + ((ix + iz) % 2) * 0.05;
        addPillar(buckets, cx - sw, cx + sw, 0.34, 0.68 + hOff, cz - sw, cz + sw, (ix + iz) % 2 === 0 ? '#aba599' : '#969084', 0);
      }
      // 2) 만대루의 상징: 휘어진 자연목 누하주 (y: 0.64 ~ 2.96m)
      if (iz === 2) {
        const bendX = (((ix * 3 + iz * 5) % 7) - 3) * 0.045;
        const bendZ = (((ix * 5 + iz * 2) % 5) - 2) * 0.036;
        addCurvedLogPillar(buckets, cx, cz, 0.64, 2.96, 0.19, 0.17, bendX, bendZ, woodHex);
      } else {
        const tilt = (((ix * 3 + iz * 5) % 5) - 2) * 0.032;
        addTaperedBox(buckets, cx - 0.18, cx + 0.18, cz - 0.18, cz + 0.18, cx - 0.16 + tilt, cx + 0.16 + tilt, cz - 0.16, cz + 0.16, isPerimeter ? 0.64 : 0.34, 2.96, woodHex, false);
      }
    }
  }

  // 하부 통나무 계단 (후면 -Z 중앙, 마루로 올라가는 3단 목조 계단)
  for (let s = 0; s < 3; s++) {
    const sy0 = 0.34 + (s / 3) * 2.30;
    const sy1 = sy0 + 0.20;
    const sz0 = -3.65 + s * 0.40;
    const sz1 = sz0 + 0.42;
    addBox(buckets, -0.78, 0.78, sy0, sy1, sz0, sz1, s % 2 === 0 ? '#73553c' : '#654933', 0);
  }

  // 3) 누하주 상단 귀틀/멍에 보 및 탁 트인 2층 우물마루 바닥 (y: 2.74 ~ 3.26m)
  for (const cz of [-2.45, 2.45]) {
    addPillar(buckets, -10.30, 10.30, 2.72, 2.98, cz - 0.16, cz + 0.16, '#5a412d', 0);
  }
  for (const cx of [-9.8, 9.8]) {
    addPillar(buckets, cx - 0.14, cx + 0.14, 2.80, 3.04, -2.80, 2.80, '#624732', 0);
  }
  // 넓은 마루 바닥판 (전면 낙동강과 병산을 액자처럼 담는 개방형 대청)
  addBox(buckets, -10.38, 10.38, 3.02, 3.26, -2.86, 2.86, '#87684a', 0);

  // 4) 간결한 소나무 평난간 (y: 3.26 ~ 3.86m)
  const railY = 3.80;
  addBox(buckets, -10.32, 10.32, railY, railY + 0.08, 2.72, 2.86, '#6d5038', 0);
  addPillar(buckets, -10.32, -1.05, railY, railY + 0.08, -2.86, -2.72, '#6d5038', 0);
  addPillar(buckets, 1.05, 10.32, railY, railY + 0.08, -2.86, -2.72, '#6d5038', 0);
  addPillar(buckets, 10.22, 10.36, railY, railY + 0.08, -2.84, 2.84, '#6d5038', 0);
  addPillar(buckets, -10.36, -10.22, railY, railY + 0.08, -2.84, 2.84, '#6d5038', 0);
  // 전면 간결한 난간 동자주
  for (let i = 0; i < 7; i += 2) {
    const mx = (colXs[i] + colXs[i + 1]) * 0.5;
    addPillar(buckets, mx - 0.06, mx + 0.06, 3.26, railY, 2.73, 2.85, '#604530');
  }

  // 5) 단청 없는 소박한 소나무 누상주 (백골집, y: 3.26 ~ 5.52m) 및 상부 가구
  for (let ix = 0; ix < colXs.length; ix++) {
    for (let iz = 0; iz < colZs.length; iz++) {
      const isPerimeter = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
      if (!isPerimeter) continue;
      const cx = colXs[ix];
      const cz = colZs[iz];
      addPillar(buckets, cx - 0.16, cx + 0.16, 3.26, 5.48, cz - 0.16, cz + 0.16, '#75563c');
    }
  }
  // 처마 창방, 대들보 및 도리 (단청을 배제한 고졸한 목재 톤)
  addPillar(buckets, -10.32, 10.32, 5.34, 5.54, 2.30, 2.60, '#624631', 0);
  addPillar(buckets, -10.32, 10.32, 5.34, 5.54, -2.60, -2.30, '#624631', 0);
  for (const cx of [-9.8, 9.8]) {
    addPillar(buckets, cx - 0.14, cx + 0.14, 5.42, 5.66, -2.68, 2.68, '#593f2b', 0);
  }
  addBox(buckets, -10.62, 10.62, 5.52, 5.72, -2.82, 2.82, '#513927', 0);

  // 마루 천장 은은한 한지 등롱 3개 (야간 개방형 누각의 온화한 불빛)
  for (const lx of [-5.6, 0.0, 5.6]) {
    addPillar(buckets, lx - 0.18, lx + 0.18, 4.78, 5.18, -0.18, 0.18, '#f6d68e', 1);
  }

  // 6) 길고 유려한 팔작 기와지붕 (폭 24.0m x 7.5m, 높이 8.40m)
  addPaljakRoof(buckets, {
    eaveX: 12.0,
    eaveZ: 3.75,
    ridgeX: 8.65,
    eaveH: 5.64,
    ridgeH: 8.04,
    topH: 8.40,
    eaveLift: 0.42,
    ridgeLift: 0.18,
    xSegs: 4,
    zSegs: 2,
    gableSplit: 0.44,
    glowHex: '#f5d184',
    gableHex: '#d9d2c3',
  });

  await exportBuckets(
    buckets,
    ['AndongByeongsanseowonMandaeru_panel', 'AndongByeongsanseowonMandaeru_glow'],
    [0.70, 0.54, 0.26],
    'public/models/heroes/andong-byeongsanseowon-mandaeru.glb',
    { rough: 0.72, metal: 0.04 }
  );
  console.log('Generated public/models/heroes/andong-byeongsanseowon-mandaeru.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 서산 해미읍성 진남문 (사적 제116호, 폭 18.0m x 11.0m, 높이 11.5m, 석축 성벽, 홍예문 아치, 여장, 정면 3칸 문루, 팔작지붕)
async function buildHaemieupseongJinnammun() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 안쪽으로 기울어진 자연석, 화강암 석축 성벽 (육축, 폭 18.0m x 10.4m, y: 0 ~ 4.18m)
  // 중앙 홍예문 통로 (X: -2.10 ~ 2.10) 좌우에 대칭 석축 날개벽을 쌓고, 상부 인방/이마벽으로 연결
  const archHW = 2.10;
  const archSpringY = 2.02;
  const archCrownY = 3.46;
  const wallTopY = 4.18;

  // 하부 지대석(기초 띠) 좌우
  addBox(buckets, -9.00, -archHW, 0.0, 0.36, -5.20, 5.20, '#857f74', 0);
  addBox(buckets, archHW, 9.00, 0.0, 0.36, -5.20, 5.20, '#857f74', 0);

  // 좌우 기울어진 석축 성벽 (2단 석재 톤으로 성돌 쌓기 표현)
  // 좌측 (-X)
  addTaperedBox(buckets, -8.92, -archHW, -5.12, 5.12, -8.68, -archHW, -4.90, 4.90, 0.36, 2.24, '#928c80', false);
  addTaperedBox(buckets, -8.68, -archHW, -4.90, 4.90, -8.42, -archHW, -4.66, 4.66, 2.24, wallTopY, '#9f988c', true);
  // 우측 (+X)
  addTaperedBox(buckets, archHW, 8.92, -5.12, 5.12, archHW, 8.68, -4.90, 4.90, 0.36, 2.24, '#928c80', false);
  addTaperedBox(buckets, archHW, 8.68, -4.90, 4.90, archHW, 8.42, -4.66, 4.66, 2.24, wallTopY, '#9f988c', true);

  // 중앙 홍예문 상부 석축 이마벽 (y: 3.46 ~ 4.18m) 및 아치 모서리 스팬드럴
  addTaperedBox(buckets, -archHW, archHW, -4.76, 4.76, -archHW, archHW, -4.66, 4.66, archCrownY, wallTopY, '#9a9387', true);

  // 성벽 상단 화강암 미석(덮개돌) 테두리
  addBox(buckets, -8.52, 8.52, wallTopY - 0.16, wallTopY + 0.04, -4.76, 4.76, '#b5aea2', 0);

  // 2) 중앙 홍예문 (반원형 무지개 석조 아치, 전면 +Z 및 후면 -Z 홍예석과 내부 아치 천장)
  const archSegs = 6;
  const rIn = archHW;
  const rOut = archHW + 0.42;
  const archR = archCrownY - archSpringY; // 1.44m
  for (let i = 0; i < archSegs; i++) {
    const a0 = (i / archSegs) * Math.PI;
    const a1 = ((i + 1) / archSegs) * Math.PI;
    const ix0 = Math.cos(a0) * rIn, iy0 = archSpringY + Math.sin(a0) * archR;
    const ix1 = Math.cos(a1) * rIn, iy1 = archSpringY + Math.sin(a1) * archR;
    const ox0 = Math.cos(a0) * rOut, oy0 = archSpringY + Math.sin(a0) * (archR + 0.38);
    const ox1 = Math.cos(a1) * rOut, oy1 = archSpringY + Math.sin(a1) * (archR + 0.38);
    const vHex = i % 2 === 0 ? '#b7b0a4' : '#a39c90';
    // 전면(+Z) 홍예석
    pushQuad([ix0, iy0, 4.86], [ox0, oy0, 4.86], [ox1, oy1, 4.86], [ix1, iy1, 4.86], vHex, 0);
    // 후면(-Z) 홍예석
    pushQuad([ix1, iy1, -4.86], [ox1, oy1, -4.86], [ox0, oy0, -4.86], [ix0, iy0, -4.86], vHex, 0);
    // 홍예문 내부 원통형 천장(소피트)
    pushQuad([ix0, iy0, 4.84], [ix1, iy1, 4.84], [ix1, iy1, -4.84], [ix0, iy0, -4.84], '#757068', 0);
    // 아치와 직사각 이마벽 사이 스팬드럴 채움 (전면/후면)
    const sx0 = ix0 >= 0 ? archHW : -archHW;
    const sx1 = ix1 >= 0 ? archHW : -archHW;
    if (Math.abs(ix0) > 0.05 && Math.abs(ix1) > 0.05 && Math.sign(ix0) === Math.sign(ix1)) {
      pushQuad([ox0, oy0, 4.78], [sx0, archCrownY, 4.78], [sx1, archCrownY, 4.78], [ox1, oy1, 4.78], '#968f83', 0);
      pushQuad([ox1, oy1, -4.78], [sx1, archCrownY, -4.78], [sx0, archCrownY, -4.78], [ox0, oy0, -4.78], '#968f83', 0);
    }
  }

  // 이중 목조 성문 (홍예문 중앙 깊이 z = 0.0, 붉은 목판과 검은 쇠띠 장식)
  addBox(buckets, -archHW + 0.06, -0.05, 0.0, archCrownY - 0.05, -0.22, 0.22, '#692b21', 0);
  addBox(buckets, 0.05, archHW - 0.06, 0.0, archCrownY - 0.05, -0.22, 0.22, '#692b21', 0);
  for (const by of [0.65, 1.55, 2.45]) {
    addBox(buckets, -archHW + 0.08, archHW - 0.08, by - 0.06, by + 0.06, -0.26, 0.26, '#2e3034', 0);
  }
  // 홍예문 통로 내부 은은한 야간 석조 조명 띠
  pushQuad([-archHW + 0.04, 0.45, 4.55], [-archHW + 0.04, 1.85, 4.55], [-archHW + 0.04, 1.85, 0.45], [-archHW + 0.04, 0.45, 0.45], '#f3ce82', 1);
  pushQuad([archHW - 0.04, 0.45, 0.45], [archHW - 0.04, 1.85, 0.45], [archHW - 0.04, 1.85, 4.55], [archHW - 0.04, 0.45, 4.55], '#f3ce82', 1);

  // 성벽 전면 양측 은은한 상향 조명 띠
  pushQuad([-7.4, 3.62, 4.74], [-7.4, 3.80, 4.74], [-3.2, 3.80, 4.74], [-3.2, 3.62, 4.74], '#f1cb7e', 1);
  pushQuad([3.2, 3.62, 4.74], [3.2, 3.80, 4.74], [7.4, 3.80, 4.74], [7.4, 3.62, 4.74], '#f1cb7e', 1);

  // 3) 성벽 상단 석조 여장(성가퀴)과 덮개기와 (y: 4.22 ~ 5.14m)
  const addMerlon = (x0, x1, z0, z1) => {
    addBox(buckets, x0, x1, wallTopY + 0.04, 5.00, z0, z1, '#c8c2b6', 0);
    addBox(buckets, x0 - 0.04, x1 + 0.04, 5.00, 5.14, z0 - 0.05, z1 + 0.05, '#3a4048', 0);
  };
  // 전면(+Z) 좌우 여장
  addMerlon(-8.40, -6.10, 4.18, 4.68);
  addMerlon(-5.65, -3.55, 4.18, 4.68);
  addMerlon(3.55, 5.65, 4.18, 4.68);
  addMerlon(6.10, 8.40, 4.18, 4.68);
  // 좌우 측면(+-X) 여장
  addMerlon(-8.42, -7.92, -4.55, -1.65);
  addMerlon(-8.42, -7.92, -1.15, 1.15);
  addMerlon(-8.42, -7.92, 1.65, 4.55);
  addMerlon(7.92, 8.42, -4.55, -1.65);
  addMerlon(7.92, 8.42, -1.15, 1.15);
  addMerlon(7.92, 8.42, 1.65, 4.55);

  // 4) 정면 3칸 측면 2칸 조선 문루 (y: 4.22 ~ 7.45m)
  const colXs = [-4.65, -1.55, 1.55, 4.65];
  const colZs = [-2.55, 0.0, 2.55];

  // 문루 기단 초석띠, 마루 바닥, 목조 난간
  addBox(buckets, -4.92, 4.92, wallTopY + 0.04, 4.44, -2.82, 2.82, '#aba498', 0);
  addBox(buckets, -4.82, 4.82, 4.44, 4.66, -2.72, 2.72, '#6d4a33', 0);

  // 문루 외곽 평난간 (y: 4.66 ~ 5.18m)
  addBox(buckets, -4.80, 4.80, 5.10, 5.18, 2.56, 2.70, '#783426', 0);
  addBox(buckets, -4.80, 4.80, 5.10, 5.18, -2.70, -2.56, '#783426', 0);
  addBox(buckets, 4.66, 4.80, 5.10, 5.18, -2.68, 2.68, '#783426', 0);
  addBox(buckets, -4.80, -4.66, 5.10, 5.18, -2.68, 2.68, '#783426', 0);

  // 문루 외곽 붉은 기둥 (y: 4.44 ~ 6.84m)
  for (let ix = 0; ix < colXs.length; ix++) {
    for (let iz = 0; iz < colZs.length; iz++) {
      const isPerimeter = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
      if (!isPerimeter) continue;
      const cx = colXs[ix];
      const cz = colZs[iz];
      addPillar(buckets, cx - 0.19, cx + 0.19, 4.44, 6.84, cz - 0.19, cz + 0.19, '#8f3326');
    }
  }

  // 문루 내부 중앙 격자 칸막이 및 야간 온화한 문루 조명
  addBox(buckets, -3.90, 3.90, 4.66, 6.68, -1.65, 1.65, '#dcd6c9', 0);
  for (let i = 0; i < 3; i++) {
    const x0 = colXs[i] + 0.34;
    const x1 = colXs[i + 1] - 0.34;
    const xm = (x0 + x1) * 0.5;
    pushQuad([x0, 5.18, 1.70], [x0, 6.46, 1.70], [x1, 6.46, 1.70], [x1, 5.18, 1.70], i === 1 ? '#f8da92' : '#efcd82', 1);
    pushQuad([xm - 0.05, 5.16, 1.74], [xm - 0.05, 6.48, 1.74], [xm + 0.05, 6.48, 1.74], [xm + 0.05, 5.16, 1.74], '#4d2f20', 0);
    pushQuad([x1, 5.18, -1.70], [x1, 6.46, -1.70], [x0, 6.46, -1.70], [x0, 5.18, -1.70], '#e8c47a', 1);
  }

  // 단청 공포 띠 (붉은 창방, 청록 평방/공포, 황금 띠, 갈색 도리)
  addBox(buckets, -4.96, 4.96, 6.68, 6.90, -2.86, 2.86, '#8b3527', 0);
  addBox(buckets, -5.24, 5.24, 6.90, 7.18, -3.14, 3.14, '#3e6c59', 0);
  addBox(buckets, -5.36, 5.36, 7.18, 7.28, -3.26, 3.26, '#b3873f', 0);
  addBox(buckets, -5.52, 5.52, 7.28, 7.46, -3.42, 3.42, '#62412c', 0);

  // 진남문 현판 (전면 중앙 처마 아래, y: 6.42 ~ 7.16m, z: 2.92m)
  addBox(buckets, -1.16, 1.16, 6.42, 7.16, 2.78, 2.96, '#23211f', 0);
  pushQuad([-1.04, 6.52, 2.98], [-1.04, 7.06, 2.98], [1.04, 7.06, 2.98], [1.04, 6.52, 2.98], '#f6df9e', 1);

  // 5) 유려한 팔작 기와지붕 (높이 11.50m)
  addPaljakRoof(buckets, {
    eaveX: 6.85,
    eaveZ: 4.65,
    ridgeX: 3.85,
    eaveH: 7.36,
    ridgeH: 11.04,
    topH: 11.50,
    eaveLift: 0.56,
    ridgeLift: 0.24,
    xSegs: 4,
    zSegs: 2,
    gableSplit: 0.44,
    glowHex: '#f6d486',
  });

  await exportBuckets(
    buckets,
    ['SeosanHaemieupseongJinnammun_panel', 'SeosanHaemieupseongJinnammun_glow'],
    [0.72, 0.56, 0.28],
    'public/models/heroes/seosan-haemieupseong-jinnammun.glb',
    { rough: 0.70, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/seosan-haemieupseong-jinnammun.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildByeongsanseowonMandaeru();
await buildHaemieupseongJinnammun();
