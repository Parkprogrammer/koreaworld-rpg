// 경북 유네스코 세계유산 대표 문화유산 랜드마크 2종 (영주 소수서원 강학당, 경주 석굴암 석굴 전실).
// 영주 소수서원 강학당: 경북 영주시, 사적 제55호, 유네스코 세계유산 한국의 서원, 폭 약 15m x 10m, 높이 약 8.2m (낮은 화강암 장대석 기단과 전면 돌계단, 소박한 백골집 정면 4칸 측면 3칸 자연 소나무 기둥, 중앙 개방 대청마루와 좌우 백회벽 온돌방 및 한지 창호, 소수서원 사액 현판, 곡선이 유려한 팔작 기와지붕과 은은한 야간 등불 조명).
// 경주 석굴암 석굴 전실: 경북 경주시 토함산, 국보 제24호, 유네스코 세계유산, 폭 약 18m x 16m, 높이 약 10.6m (계단식 화강암 석축 기단과 넓은 전면 돌계단 및 석난간, 뒤편 화강암 호석 위에 솟은 둥근 잔디 봉분, 전면 붉은 기둥 3칸 목조 전실과 격자 유리목조 출입문, 단청 공포, 팔작 기와지붕과 경건한 야간 석굴 전실 조명).
// 치수, 외벽 비례, 공포, 창호, 봉분 곡률과 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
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

// 팔작 기와지붕 생성기 (지붕 곡선, 합각면, 내림마루, 추녀마루, 용마루, 처마 막새 및 야간 처마 조명)
function addPaljakRoof(buckets, {
  cx = 0, cz = 0, eaveX, eaveZ, ridgeX, eaveH, ridgeH, topH,
  eaveLift = 0.56, ridgeLift = 0.20, xSegs = 4, zSegs = 3,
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
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz + sideZ0], 0.12, '#272c33', 0);
    addStrut(buckets, [cx + gx, yPeak, cz], [cx + gx, yShoulder, cz - sideZ0], 0.12, '#272c33', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz + sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz + eaveZ], 0.14, '#252a30', 0);
    addStrut(buckets, [cx + gx, yShoulder, cz - sideZ0], [cx + sx * eaveX, roofY(sx * eaveX, eaveZ), cz - eaveZ], 0.14, '#252a30', 0);
  }

  for (let ix = 0; ix < xSegs; ix++) {
    const lx0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const lx1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    const y0 = roofY(lx0, eaveZ), y1 = roofY(lx1, eaveZ);
    pushQuad([cx + lx0, y0 - 0.24, cz + eaveZ], [cx + lx0, y0, cz + eaveZ], [cx + lx1, y1, cz + eaveZ], [cx + lx1, y1 - 0.24, cz + eaveZ], '#dad5ca', 0);
    pushQuad([cx + lx1, y1 - 0.24, cz - eaveZ], [cx + lx1, y1, cz - eaveZ], [cx + lx0, y0, cz - eaveZ], [cx + lx0, y0 - 0.24, cz - eaveZ], '#cec9be', 0);
    if (addGlow) {
      pushQuad([cx + lx0, y0 - 0.40, cz + eaveZ - 0.24], [cx + lx0, y0 - 0.22, cz + eaveZ - 0.24], [cx + lx1, y1 - 0.22, cz + eaveZ - 0.24], [cx + lx1, y1 - 0.40, cz + eaveZ - 0.24], glowHex, 1);
      pushQuad([cx + lx1, y1 - 0.40, cz - eaveZ + 0.24], [cx + lx1, y1 - 0.22, cz - eaveZ + 0.24], [cx + lx0, y0 - 0.22, cz - eaveZ + 0.24], [cx + lx0, y0 - 0.40, cz - eaveZ + 0.24], glowHex, 1);
    }
  }
  for (const sx of [-1, 1]) {
    const ye = roofY(sx * eaveX, eaveZ);
    if (sx > 0) {
      pushQuad([cx + eaveX, ye - 0.24, cz + eaveZ], [cx + eaveX, ye, cz + eaveZ], [cx + eaveX, ye, cz - eaveZ], [cx + eaveX, ye - 0.24, cz - eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx + eaveX - 0.24, ye - 0.40, cz + eaveZ - 0.26], [cx + eaveX - 0.24, ye - 0.22, cz + eaveZ - 0.26], [cx + eaveX - 0.24, ye - 0.22, cz - eaveZ + 0.26], [cx + eaveX - 0.24, ye - 0.40, cz - eaveZ + 0.26], glowHex, 1);
    } else {
      pushQuad([cx - eaveX, ye - 0.24, cz - eaveZ], [cx - eaveX, ye, cz - eaveZ], [cx - eaveX, ye, cz + eaveZ], [cx - eaveX, ye - 0.24, cz + eaveZ], '#d4cfc4', 0);
      if (addGlow) pushQuad([cx - eaveX + 0.24, ye - 0.40, cz - eaveZ + 0.26], [cx - eaveX + 0.24, ye - 0.22, cz - eaveZ + 0.26], [cx - eaveX + 0.24, ye - 0.22, cz + eaveZ - 0.26], [cx - eaveX + 0.24, ye - 0.40, cz + eaveZ - 0.26], glowHex, 1);
    }
  }

  for (let i = 0; i < 2; i++) {
    const lx0 = -ridgeX + (i / 2) * (ridgeX * 2);
    const lx1 = -ridgeX + ((i + 1) / 2) * (ridgeX * 2);
    addStrut(buckets, [cx + lx0, roofY(lx0, 0), cz], [cx + lx1, roofY(lx1, 0), cz], 0.16, '#262b32', 0);
  }
  for (const sx of [-1, 1]) {
    const lx = sx * (ridgeX - 0.08);
    const base = roofY(lx, 0);
    addBox(buckets, cx + lx - 0.16, cx + lx + 0.16, base, topH, cz - 0.12, cz + 0.12, '#363b42', 0);
  }
}

// 정다각형 기둥/절두체 생성기 (석굴암 둥근 잔디 봉분 및 호석 표현)
function addPolyFrustum(buckets, {
  cx = 0, cz = 0, y0, y1, r0, r1, sides = 12,
  hex, altHex = null, lit = 0, capTop = true, capBot = false,
  angleOff = 0,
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

// 1. 영주 소수서원 강학당 (사적 제55호, 폭 15m x 10m, 높이 8.2m, 최초 사액서원 명륜당/강학당)
async function buildSosuseowon() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 낮은 화강암 장대석 기단과 전면 돌계단 (y: 0.0 ~ 0.94m)
  addBox(buckets, -6.55, 6.55, 0.0, 0.42, -4.15, 4.15, '#9d978c', 0);
  addBox(buckets, -6.30, 6.30, 0.42, 0.80, -3.90, 3.90, '#b3ada1', 0);
  addBox(buckets, -6.42, 6.42, 0.80, 0.94, -4.02, 4.02, '#c8c2b6', 0);

  // 전면(+Z) 중앙 돌계단 (3단)과 소맷돌
  const stairHW = 1.65;
  for (let s = 0; s < 3; s++) {
    const y0 = (s / 3) * 0.92;
    const y1 = ((s + 1) / 3) * 0.92;
    const z0 = 3.92 + (2 - s) * 0.30;
    const z1 = 3.92 + (3 - s) * 0.30;
    addBox(buckets, -stairHW, stairHW, y0, y1, z0, z1, s % 2 === 0 ? '#c3bdb1' : '#b2aca0', 0);
  }
  for (const sx of [-1, 1]) {
    const x0 = sx * stairHW;
    const x1 = sx * (stairHW + 0.24);
    addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 0.84, 3.92, 4.82, '#a49e92', 0);
  }

  // 기단 전면/측면 은은한 야간 서원 경관 조명 띠
  pushQuad([-5.8, 0.62, 3.96], [-5.8, 0.76, 3.96], [-2.2, 0.76, 3.96], [-2.2, 0.62, 3.96], '#f3d28b', 1);
  pushQuad([2.2, 0.62, 3.96], [2.2, 0.76, 3.96], [5.8, 0.76, 3.96], [5.8, 0.62, 3.96], '#f3d28b', 1);

  // 2) 정면 4칸 측면 3칸 백골집 목조 구조: 자연 화강암 초석, 단청 없는 자연 소나무 기둥 (y: 0.94 ~ 4.18m)
  const colXs = [-5.70, -2.85, 0.0, 2.85, 5.70];
  const colZs = [-3.30, -1.10, 1.10, 3.30];

  // 대청마루 및 좌우 온돌방 하부 목조 툇마루 데크 (y: 0.94 ~ 1.38m)
  addBox(buckets, -5.82, 5.82, 0.94, 1.38, -3.42, 3.42, '#8b6a4b', 0);
  // 중앙 대청마루 우물마루 상판
  addBox(buckets, -2.85, 2.85, 1.38, 1.44, -3.28, 3.28, '#9d7a58', 0);

  // 좌우 백회벽 온돌방(동재/서재 협실) 본체 (x: -5.62..-2.86, +2.86..+5.62)
  addBox(buckets, -5.62, -2.86, 1.38, 4.16, -3.22, 3.16, '#ebe5d8', 0);
  addBox(buckets, 2.86, 5.62, 1.38, 4.16, -3.22, 3.16, '#ebe5d8', 0);

  // 중앙 개방 대청마루 후면 백회벽과 목조 판벽 (z: -3.26..-3.02)
  addBox(buckets, -2.86, 2.86, 1.38, 4.16, -3.26, -3.02, '#e6dfd1', 0);
  // 중앙 대청마루 상부 천장 반자 및 대들보
  addBox(buckets, -2.86, 2.86, 3.96, 4.18, -3.22, 3.22, '#795a3f', 0);

  // 외곽 자연 화강암 초석 및 자연 소나무 기둥 (4x3칸 외곽 + 중앙 마루 내부 기둥)
  for (let ix = 0; ix < colXs.length; ix++) {
    for (let iz = 0; iz < colZs.length; iz++) {
      const isPerimeter = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
      if (!isPerimeter) continue;
      const cx = colXs[ix], cz = colZs[iz];
      addBox(buckets, cx - 0.25, cx + 0.25, 0.94, 1.24, cz - 0.25, cz + 0.25, '#bdb7ab', 0);
      addPillar(buckets, cx - 0.16, cx + 0.16, 1.22, 4.16, cz - 0.16, cz + 0.16, '#846346');
    }
  }

  // 3) 좌우 온돌방 한지 격자 창호(창호문) 및 중앙 개방 마루 후면 창호 + 야간 은은한 등불 발광
  // 좌우 협실 전면 창호
  for (const [x0, x1] of [[-5.32, -3.18], [3.18, 5.32]]) {
    const xm = (x0 + x1) * 0.5;
    pushQuad([x0, 1.72, 3.20], [x0, 3.54, 3.20], [x1, 3.54, 3.20], [x1, 1.72, 3.20], '#f4d998', 1);
    // 창호 목조 테두리 및 세로/가로 격자 문살
    pushQuad([xm - 0.04, 1.70, 3.23], [xm - 0.04, 3.56, 3.23], [xm + 0.04, 3.56, 3.23], [xm + 0.04, 1.70, 3.23], '#5c412c', 0);
    pushQuad([x0, 2.58, 3.23], [x0, 2.66, 3.23], [x1, 2.66, 3.23], [x1, 2.58, 3.23], '#5c412c', 0);
    pushQuad([x0, 2.12, 3.23], [x0, 2.18, 3.23], [x1, 2.18, 3.23], [x1, 2.12, 3.23], '#6c4f37', 0);
    pushQuad([x0, 3.06, 3.23], [x0, 3.12, 3.23], [x1, 3.12, 3.23], [x1, 3.06, 3.23], '#6c4f37', 0);
    // 후면 창호
    pushQuad([x1, 2.08, -3.26], [x1, 3.46, -3.26], [x0, 3.46, -3.26], [x0, 2.08, -3.26], '#e9ca86', 1);
    pushQuad([xm + 0.04, 2.06, -3.29], [xm + 0.04, 3.48, -3.29], [xm - 0.04, 3.48, -3.29], [xm - 0.04, 2.06, -3.29], '#5c412c', 0);
  }
  // 좌우 측면 창호
  pushQuad([5.66, 2.12, 0.88], [5.66, 3.48, 0.88], [5.66, 3.48, -0.88], [5.66, 2.12, -0.88], '#edd08e', 1);
  pushQuad([5.69, 2.12, 0.04], [5.69, 3.48, 0.04], [5.69, 3.48, -0.04], [5.69, 2.12, -0.04], '#5c412c', 0);
  pushQuad([-5.66, 2.12, -0.88], [-5.66, 3.48, -0.88], [-5.66, 3.48, 0.88], [-5.66, 2.12, 0.88], '#edd08e', 1);
  pushQuad([-5.69, 2.12, -0.04], [-5.69, 3.48, -0.04], [-5.69, 3.48, 0.04], [-5.69, 2.12, 0.04], '#5c412c', 0);

  // 중앙 개방 대청마루 후면 판문 및 은은한 등불 발광
  for (const [x0, x1] of [[-2.45, -0.35], [0.35, 2.45]]) {
    pushQuad([x0, 1.66, -2.99], [x0, 3.46, -2.99], [x1, 3.46, -2.99], [x1, 1.66, -2.99], '#f5d996', 1);
    const xm = (x0 + x1) * 0.5;
    pushQuad([xm - 0.04, 1.66, -2.96], [xm - 0.04, 3.46, -2.96], [xm + 0.04, 3.46, -2.96], [xm + 0.04, 1.66, -2.96], '#5e432d', 0);
  }
  // 대청마루 처마 아래 걸린 은은한 전통 사각 등불 2개
  for (const lx of [-1.42, 1.42]) {
    addBox(buckets, lx - 0.14, lx + 0.14, 3.32, 3.74, 2.55, 2.83, '#fae09e', 1);
    addBox(buckets, lx - 0.17, lx + 0.17, 3.74, 3.82, 2.52, 2.86, '#4c3524', 0);
  }

  // 4) 소수서원 사액 현판 (전면 중앙 상인방 아래 걸린 명종 하사 현판)
  addBox(buckets, -1.16, 1.16, 3.44, 4.02, 3.36, 3.48, '#2f2219', 0);
  pushQuad([-1.02, 3.54, 3.50], [-1.02, 3.92, 3.50], [1.02, 3.92, 3.50], [1.02, 3.54, 3.50], '#e7dac0', 0);
  pushQuad([-0.82, 3.66, 3.52], [-0.82, 3.80, 3.52], [0.82, 3.80, 3.52], [0.82, 3.66, 3.52], '#382a1e', 0);

  // 5) 단청 없는 자연 소나무 창방, 익공 보머리, 처마 도리 (y: 4.08 ~ 4.56m)
  addBox(buckets, -5.96, 5.96, 4.08, 4.28, -3.56, 3.56, '#7b5c41', 0);
  for (const cx of colXs) {
    addPillar(buckets, cx - 0.18, cx + 0.18, 4.26, 4.46, 3.44, 3.88, '#6a4e36');
    addPillar(buckets, cx - 0.18, cx + 0.18, 4.26, 4.46, -3.88, -3.44, '#6a4e36');
  }
  addBox(buckets, -6.26, 6.26, 4.42, 4.58, -3.86, 3.86, '#624630', 0);

  // 6) 곡선이 유려한 팔작 기와지붕 (폭 15.0m x 10.0m, 높이 8.20m)
  addPaljakRoof(buckets, {
    eaveX: 7.50,
    eaveZ: 5.00,
    ridgeX: 4.15,
    eaveH: 4.52,
    ridgeH: 7.74,
    topH: 8.20,
    eaveLift: 0.56,
    ridgeLift: 0.20,
    xSegs: 4,
    zSegs: 3,
    glowHex: '#f5d690',
    gableHex: '#e6dfd2',
  });

  await exportBuckets(
    buckets,
    ['YeongjuSosuseowon_panel', 'YeongjuSosuseowon_glow'],
    [0.68, 0.54, 0.28],
    'public/models/heroes/yeongju-sosuseowon.glb',
    { rough: 0.72, metal: 0.04 }
  );
  console.log('Generated public/models/heroes/yeongju-sosuseowon.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 경주 석굴암 석굴 전실 (국보 제24호, 폭 18m x 16m, 높이 10.6m, 통일신라 석굴 사원, 화강암 석축 기단과 계단, 잔디 봉분, 목조 전실)
async function buildSeokguram() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 계단식 화강암 석축 기단 및 넓은 전면 돌계단, 석난간 (y: 0.0 ~ 2.15m)
  // 하단 석축 기단 (폭 17.6m x 깊이 13.0m)
  addBox(buckets, -8.80, 8.80, 0.0, 1.15, -7.80, 5.20, '#999387', 0);
  // 상단 화강암 테라스 (폭 16.0m x 깊이 11.8m)
  addBox(buckets, -8.00, 8.00, 1.15, 2.00, -7.20, 4.60, '#b0aa9e', 0);
  // 테라스 갑석
  addBox(buckets, -8.14, 8.14, 2.00, 2.15, -7.32, 4.72, '#c8c2b6', 0);

  // 전면(+Z) 넓은 화강암 돌계단 (6단, z: 4.60 ~ 7.60)
  const stairHW = 2.45;
  for (let s = 0; s < 6; s++) {
    const y0 = (s / 6) * 2.14;
    const y1 = ((s + 1) / 6) * 2.14;
    const z0 = 4.60 + (5 - s) * 0.50;
    const z1 = 4.60 + (6 - s) * 0.50;
    addBox(buckets, -stairHW, stairHW, y0, y1, z0, z1, s % 2 === 0 ? '#c3bdb1' : '#b2aca0', 0);
  }
  // 돌계단 좌우 소맷돌(난간석)
  for (const sx of [-1, 1]) {
    const x0 = sx * stairHW;
    const x1 = sx * (stairHW + 0.34);
    addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 2.05, 4.60, 7.60, '#a49e92', 0);
  }

  // 상단 테라스 전면 화강암 석난간 (좌우 동자석 기둥 + 난간 상부 돌대)
  for (const [rx0, rx1] of [[-7.80, -2.85], [2.85, 7.80]]) {
    addBox(buckets, rx0, rx1, 2.74, 2.94, 4.38, 4.62, '#c5bfb3', 0);
    for (let k = 0; k < 3; k++) {
      const px = rx0 + 0.25 + (k / 2) * (rx1 - rx0 - 0.50);
      addPillar(buckets, px - 0.15, px + 0.15, 2.15, 2.76, 4.36, 4.64, '#b4aea2');
    }
  }

  // 기단 전면 은은한 야간 문화재 경관 조명 띠
  pushQuad([-7.2, 1.56, 4.66], [-7.2, 1.76, 4.66], [-3.1, 1.76, 4.66], [-3.1, 1.56, 4.66], '#f3d184', 1);
  pushQuad([3.1, 1.56, 4.66], [3.1, 1.76, 4.66], [7.2, 1.76, 4.66], [7.2, 1.56, 4.66], '#f3d184', 1);

  // 2) 뒤편 원형 화강암 석굴을 감싸는 둥근 잔디 봉분과 화강암 호석 (cz = -2.2, y: 2.15 ~ 10.60m)
  const domeZ = -2.20;
  // 하부 화강암 호석 (원형 석축 테두리)
  addPolyFrustum(buckets, {
    cx: 0, cz: domeZ, y0: 2.15, y1: 3.35, r0: 6.20, r1: 5.95, sides: 12,
    hex: '#a59f93', altHex: '#9c968a', capTop: true,
  });
  // 다단 반구형 잔디 봉분 (부드러운 곡률의 6단 절두체)
  const domeRings = [
    { y0: 3.35, y1: 4.85, r0: 5.88, r1: 5.50, hex: '#4f6c42', altHex: '#48643c' },
    { y0: 4.85, y1: 6.35, r0: 5.50, r1: 4.85, hex: '#577449', altHex: '#506c43' },
    { y0: 6.35, y1: 7.75, r0: 4.85, r1: 3.92, hex: '#5e7b4f', altHex: '#567348' },
    { y0: 7.75, y1: 8.95, r0: 3.92, r1: 2.75, hex: '#638053', altHex: '#5b784c' },
    { y0: 8.95, y1: 9.85, r0: 2.75, r1: 1.48, hex: '#688557', altHex: '#607d50' },
    { y0: 9.85, y1: 10.42, r0: 1.48, r1: 0.45, hex: '#6d8a5c', altHex: '#658255' },
  ];
  for (let i = 0; i < domeRings.length; i++) {
    const r = domeRings[i];
    addPolyFrustum(buckets, {
      cx: 0, cz: domeZ,
      y0: r.y0, y1: r.y1, r0: r.r0, r1: r.r1, sides: 12,
      hex: r.hex, altHex: r.altHex, capTop: i === domeRings.length - 1,
    });
  }
  // 봉분 정상 화강암 덮개돌 (topH = 10.60m)
  addPolyFrustum(buckets, {
    cx: 0, cz: domeZ, y0: 10.40, y1: 10.60, r0: 0.46, r1: 0.34, sides: 8,
    hex: '#a9a397', altHex: '#9e988c', capTop: true,
  });

  // 3) 전면 3칸 목조 전실 (석굴 출입 보호각, z: 0.40 ~ 3.90, y: 2.15 ~ 5.85m)
  const colXs = [-4.05, -1.35, 1.35, 4.05];
  const colZs = [0.45, 2.15, 3.85];

  // 목조 전실 본체 백회벽 및 내부 석굴 연결 통로벽
  addBox(buckets, -3.96, 3.96, 2.15, 5.18, 0.55, 3.74, '#e5dfd2', 0);
  addBox(buckets, -4.16, 4.16, 2.15, 2.38, 0.38, 3.94, '#7a5238', 0);

  // 화강암 초석 및 붉은 기둥 (전실 외곽)
  for (let ix = 0; ix < colXs.length; ix++) {
    for (let iz = 0; iz < colZs.length; iz++) {
      const isPerimeter = ix === 0 || ix === colXs.length - 1 || iz === 0 || iz === colZs.length - 1;
      if (!isPerimeter) continue;
      const cx = colXs[ix], cz = colZs[iz];
      addBox(buckets, cx - 0.26, cx + 0.26, 2.15, 2.44, cz - 0.26, cz + 0.26, '#c3bdb1', 0);
      addPillar(buckets, cx - 0.18, cx + 0.18, 2.42, 5.14, cz - 0.18, cz + 0.18, '#8d3629');
    }
  }

  // 전면 3칸 격자 유리목조 출입문과 경건한 야간 석굴 내부 발광
  for (let i = 0; i < 3; i++) {
    const x0 = colXs[i] + 0.24;
    const x1 = colXs[i + 1] - 0.24;
    const xm = (x0 + x1) * 0.5;
    const yLo = 2.46;
    const yHi = 4.78;
    const ym = (yLo + yHi) * 0.5;
    // 중앙 출입 포털과 좌우 격자창의 따뜻한 경건 발광
    pushQuad([x0, yLo, 3.79], [x0, yHi, 3.79], [x1, yHi, 3.79], [x1, yLo, 3.79], i === 1 ? '#fae09a' : '#edd086', 1);
    // 목조 격자 문틀 및 세로/가로 문살
    pushQuad([xm - 0.05, yLo - 0.02, 3.83], [xm - 0.05, yHi + 0.02, 3.83], [xm + 0.05, yHi + 0.02, 3.83], [xm + 0.05, yLo - 0.02, 3.83], '#4f2f20', 0);
    pushQuad([x0, yLo + 0.52, 3.83], [x0, yLo + 0.60, 3.83], [x1, yLo + 0.60, 3.83], [x1, yLo + 0.52, 3.83], '#4f2f20', 0);
    pushQuad([x0, ym - 0.04, 3.83], [x0, ym + 0.04, 3.83], [x1, ym + 0.04, 3.83], [x1, ym - 0.04, 3.83], '#7a3527', 0);
    pushQuad([x0, ym + 0.62, 3.83], [x0, ym + 0.68, 3.83], [x1, ym + 0.68, 3.83], [x1, ym + 0.62, 3.83], '#4f2f20', 0);
  }
  // 전실 좌우 측면 격자창
  pushQuad([4.01, 2.95, 2.95], [4.01, 4.45, 2.95], [4.01, 4.45, 1.35], [4.01, 2.95, 1.35], '#e9c880', 1);
  pushQuad([4.04, 2.95, 2.19], [4.04, 4.45, 2.19], [4.04, 4.45, 2.11], [4.04, 2.95, 2.11], '#4f2f20', 0);
  pushQuad([-4.01, 2.95, 1.35], [-4.01, 4.45, 1.35], [-4.01, 4.45, 2.95], [-4.01, 2.95, 2.95], '#e9c880', 1);
  pushQuad([-4.04, 2.95, 2.11], [-4.04, 4.45, 2.11], [-4.04, 4.45, 2.19], [-4.04, 2.95, 2.19], '#4f2f20', 0);

  // 단청 공포 띠 (붉은 창방, 청록 평방, 주심포/주간포 공포, 도리)
  addBox(buckets, -4.32, 4.32, 5.06, 5.26, 0.25, 4.08, '#8c3528', 0);
  addBox(buckets, -4.52, 4.52, 5.26, 5.44, 0.10, 4.24, '#3e6e5a', 0);
  const bracketXs = [-4.05, -2.70, -1.35, 0.0, 1.35, 2.70, 4.05];
  for (let i = 0; i < bracketXs.length; i++) {
    const bx = bracketXs[i];
    const hex = i % 2 === 0 ? '#47745e' : '#9c3d2d';
    addPillar(buckets, bx - 0.20, bx + 0.20, 5.42, 5.74, 3.92, 4.40, hex);
  }
  addBox(buckets, -4.76, 4.76, 5.72, 5.90, -0.04, 4.48, '#5d3b28', 0);

  // 4) 목조 전실 팔작 기와지붕 (cz = 2.15, 폭 11.5m x 깊이 6.1m, 지붕 마루 높이 8.75m)
  addPaljakRoof(buckets, {
    cx: 0,
    cz: 2.15,
    eaveX: 5.75,
    eaveZ: 3.05,
    ridgeX: 2.95,
    eaveH: 5.82,
    ridgeH: 8.32,
    topH: 8.75,
    eaveLift: 0.50,
    ridgeLift: 0.18,
    xSegs: 4,
    zSegs: 3,
    glowHex: '#f6d488',
    gableHex: '#e1dbd0',
  });

  await exportBuckets(
    buckets,
    ['GyeongjuSeokguram_panel', 'GyeongjuSeokguram_glow'],
    [0.72, 0.56, 0.28],
    'public/models/heroes/gyeongju-seokguram.glb',
    { rough: 0.72, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/gyeongju-seokguram.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildSosuseowon();
await buildSeokguram();
