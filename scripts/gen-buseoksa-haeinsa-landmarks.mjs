// 영주, 합천 지역 국보 문화유산 랜드마크 2종 (영주 부석사 무량수전, 합천 해인사 장경판전).
// 영주 부석사 무량수전: 경북 영주시, 국보 제18호, 폭 약 19m x 12m, 높이 약 11.2m (화강암 석축 기단과 돌계단, 정면 5칸 측면 3칸 배흘림기둥, 회벽과 전통 창호, 주심포 공포, 깊은 처마의 팔작 기와지붕과 용마루, 야간 은은한 불전과 처마 조명).
// 합천 해인사 장경판전: 경남 합천군, 국보 제52호, 폭 약 38m x 9m, 높이 약 8.5m (화강암 기단과 중앙 돌계단, 정면 15칸 소박한 무채색 목조 기둥, 남북 상하 크기가 다른 통풍용 세로 살창, 맞배 기와지붕과 박공판, 은은한 야간 박물관급 마당 조명).
// 치수, 외벽 비례, 살창 구성, 공포와 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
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

// 배흘림기둥(하부 1/3 지점이 가장 굵고 상부로 갈수록 가늘어지는 4각 배흘림 기둥)
function addEntasisColumn(buckets, cx, cz, y0, y1, rBot, rMid, rTop, hex) {
  const c = new Color(hex).toArray();
  const segs = 4;
  const yMid = y0 + (y1 - y0) * 0.34;
  const ring = (r, y) => {
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2 + Math.PI / 4;
      pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
    }
    return pts;
  };
  const b = ring(rBot, y0);
  const m = ring(rMid, yMid);
  const t = ring(rTop, y1);
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    buckets[0].push([[b[i], m[i], m[j], b[j]], null, c]);
    buckets[0].push([[m[i], t[i], t[j], m[j]], null, c]);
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

// 1. 영주 부석사 무량수전 (폭 19m x 12m, 높이 11.2m, 고려 주심포 팔작지붕)
async function buildBuseoksaMuryangsujeon() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 화강암 석축 기단과 전후면 돌계단, 소맷돌 (y: 0 ~ 1.56m)
  addBox(buckets, -8.85, 8.85, 0.0, 0.72, -5.35, 5.35, '#a8a296', 0);
  addBox(buckets, -8.35, 8.35, 0.72, 1.38, -4.90, 4.90, '#b9b3a7', 0);
  addBox(buckets, -8.52, 8.52, 1.38, 1.56, -5.08, 5.08, '#cac4b8', 0);

  // 전면(+Z)과 후면(-Z) 중앙 돌계단 (3단) 및 소맷돌
  for (const sz of [1, -1]) {
    const stairW = sz > 0 ? 2.15 : 1.55;
    for (let s = 0; s < 3; s++) {
      const y0 = s * 0.50;
      const y1 = Math.min(1.54, (s + 1) * 0.50);
      const zNear = sz * (4.90 + (2 - s) * 0.36);
      const zFar = sz * (4.90 + (3 - s) * 0.36);
      addBox(buckets, -stairW, stairW, y0, y1, Math.min(zNear, zFar), Math.max(zNear, zFar), s % 2 === 0 ? '#c3bdb1' : '#b5afa3', 0);
    }
    for (const sx of [-1, 1]) {
      const x0 = sx * stairW;
      const x1 = sx * (stairW + 0.34);
      addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 1.32, Math.min(sz * 4.90, sz * 6.02), Math.max(sz * 4.90, sz * 6.02), '#aba599', 0);
    }
  }

  // 기단 전면/측면 은은한 야간 상향 조명 띠
  pushQuad([-7.8, 1.20, 4.96], [-7.8, 1.36, 4.96], [-2.7, 1.36, 4.96], [-2.7, 1.20, 4.96], '#f2ce85', 1);
  pushQuad([2.7, 1.20, 4.96], [2.7, 1.36, 4.96], [7.8, 1.36, 4.96], [7.8, 1.20, 4.96], '#f2ce85', 1);
  pushQuad([8.40, 1.20, 4.2], [8.40, 1.36, 4.2], [8.40, 1.36, -4.2], [8.40, 1.20, -4.2], '#eec87e', 1);
  pushQuad([-8.40, 1.20, -4.2], [-8.40, 1.36, -4.2], [-8.40, 1.36, 4.2], [-8.40, 1.20, 4.2], '#eec87e', 1);

  // 2) 정면 5칸, 측면 3칸 배흘림기둥(엔타시스)과 주초석, 주심포 공포 (y: 1.56 ~ 5.88m)
  const colXs = [-7.2, -4.32, -1.44, 1.44, 4.32, 7.2];
  const colZs = [-3.9, -1.3, 1.3, 3.9];
  for (const cx of colXs) {
    for (const cz of colZs) {
      const isPerimeter = Math.abs(cx) > 7.0 || Math.abs(cz) > 3.7;
      if (!isPerimeter) continue;
      // 화강암 주초석
      addPillar(buckets, cx - 0.32, cx + 0.32, 1.56, 1.82, cz - 0.32, cz + 0.32, '#c5bfb4');
      // 배흘림기둥 (고려 고목 톤, 하부 1/3이 굵은 엔타시스)
      addEntasisColumn(buckets, cx, cz, 1.82, 5.20, 0.25, 0.32, 0.22, '#764d36');
      // 주심포 공포 (기둥 머리 위 주두와 첨차 받침)
      addPillar(buckets, cx - 0.42, cx + 0.42, 5.20, 5.66, cz - 0.42, cz + 0.42, '#4c695a');
    }
  }

  // 3) 회벽 본체, 상부 창방과 고식 단청 띠, 전통 창호 (y: 1.56 ~ 5.90m)
  addBox(buckets, -7.02, 7.02, 1.56, 5.15, -3.72, 3.72, '#e2dcd0', 0);
  // 하부 목조 귀틀(머름/인방) 띠
  addBox(buckets, -7.12, 7.12, 1.56, 1.90, -3.82, 3.82, '#62402d', 0);
  // 상부 창방 및 고려 주심포 처마 도리 띠 (차분한 고색 주홍, 청록)
  addBox(buckets, -7.48, 7.48, 4.98, 5.26, -4.18, 4.18, '#7c3f31', 0);
  addBox(buckets, -7.76, 7.76, 5.26, 5.60, -4.46, 4.46, '#486657', 0);
  addBox(buckets, -8.02, 8.02, 5.60, 5.90, -4.72, 4.72, '#6c4832', 0);

  // 전면(+Z) 5칸: 중앙 3칸은 전통 띠살문 창호(야간 불전 한지 발광), 양 끝 협칸은 상부 살창
  for (let i = 0; i < 5; i++) {
    const x0 = colXs[i] + 0.30;
    const x1 = colXs[i + 1] - 0.30;
    const xm = (x0 + x1) * 0.5;
    const isDoor = i >= 1 && i <= 3;
    const yLo = isDoor ? 2.02 : 3.22;
    const yHi = 4.68;
    // 전면 한지 발광면 및 목조 창살
    pushQuad([x0, yLo, 3.77], [x0, yHi, 3.77], [x1, yHi, 3.77], [x1, yLo, 3.77], isDoor ? '#f7d88f' : '#e8c77f', 1);
    pushQuad([xm - 0.05, yLo - 0.02, 3.81], [xm - 0.05, yHi + 0.02, 3.81], [xm + 0.05, yHi + 0.02, 3.81], [xm + 0.05, yLo - 0.02, 3.81], '#4e3121', 0);
    const ym = (yLo + yHi) * 0.5;
    pushQuad([x0, ym - 0.05, 3.81], [x0, ym + 0.05, 3.81], [x1, ym + 0.05, 3.81], [x1, ym - 0.05, 3.81], '#4e3121', 0);
    // 후면(-Z) 중앙 어칸 창호
    if (i === 2) {
      pushQuad([x1, 2.10, -3.77], [x1, 4.62, -3.77], [x0, 4.62, -3.77], [x0, 2.10, -3.77], '#ecc880', 1);
      pushQuad([xm + 0.05, 2.08, -3.81], [xm + 0.05, 4.64, -3.81], [xm - 0.05, 4.64, -3.81], [xm - 0.05, 2.08, -3.81], '#4e3121', 0);
    }
  }
  // 측면 3칸 중 중앙 칸 전통 창호
  const z0 = colZs[1] + 0.28;
  const z1 = colZs[2] - 0.28;
  const zm = (z0 + z1) * 0.5;
  pushQuad([7.07, 2.95, z1], [7.07, 4.58, z1], [7.07, 4.58, z0], [7.07, 2.95, z0], '#e6c37b', 1);
  pushQuad([-7.07, 2.95, z0], [-7.07, 4.58, z0], [-7.07, 4.58, z1], [-7.07, 2.95, z1], '#e6c37b', 1);
  pushQuad([7.11, 2.93, zm + 0.05], [7.11, 4.60, zm + 0.05], [7.11, 4.60, zm - 0.05], [7.11, 2.93, zm - 0.05], '#4e3121', 0);
  pushQuad([-7.11, 2.93, zm - 0.05], [-7.11, 4.60, zm - 0.05], [-7.11, 4.60, zm + 0.05], [-7.11, 2.93, zm + 0.05], '#4e3121', 0);

  // 4) 깊은 처마의 고려 팔작 기와지붕 (폭 19m x 12m, 높이 11.2m)
  const eaveX = 9.5;
  const eaveZ = 6.0;
  const ridgeX = 5.6;

  const roofY = (x, zAbs) => {
    const uz = Math.min(1, zAbs / eaveZ);
    const ux = Math.min(1, Math.abs(x) / eaveX);
    const ridgeH = 10.62 + 0.34 * Math.pow(Math.min(1, Math.abs(x) / ridgeX), 2);
    const eaveH = 5.82 + 0.68 * ux * ux;
    const slope = Math.pow(1 - uz, 1.44);
    return eaveH + (ridgeH - eaveH) * slope;
  };

  // 전면/후면 기와 경사면
  const xSegs = 4;
  const zSegs = 3;
  for (let iz = 0; iz < zSegs; iz++) {
    const t0 = iz / zSegs;
    const t1 = (iz + 1) / zSegs;
    const z0 = t0 * eaveZ;
    const z1 = t1 * eaveZ;
    const halfSpan = t => (t < 0.44 ? ridgeX : ridgeX + ((t - 0.44) / 0.56) * (eaveX - ridgeX));
    const hs0 = halfSpan(t0);
    const hs1 = halfSpan(t1);
    for (let ix = 0; ix < xSegs; ix++) {
      const u0 = -1 + (ix / xSegs) * 2;
      const u1 = -1 + ((ix + 1) / xSegs) * 2;
      const x00 = u0 * hs0, x10 = u1 * hs0;
      const x01 = u0 * hs1, x11 = u1 * hs1;
      const y00 = roofY(x00, z0), y10 = roofY(x10, z0);
      const y01 = roofY(x01, z1), y11 = roofY(x11, z1);
      const tileHex = (ix + iz) % 2 === 0 ? '#363c44' : '#404750';
      pushQuad([x01, y01, z1], [x00, y00, z0], [x10, y10, z0], [x11, y11, z1], tileHex, 0);
      pushQuad([x11, y11, -z1], [x10, y10, -z0], [x00, y00, -z0], [x01, y01, -z1], tileHex, 0);
    }
  }

  // 좌우 측면 우진각 하부 지붕 및 상부 합각면
  const sideZ0 = 0.44 * eaveZ;
  const sideSegs = 1;
  for (const sx of [-1, 1]) {
    for (let is = 0; is < sideSegs; is++) {
      const f0 = is / sideSegs;
      const f1 = (is + 1) / sideSegs;
      const x0 = sx * (ridgeX + f0 * (eaveX - ridgeX));
      const x1 = sx * (ridgeX + f1 * (eaveX - ridgeX));
      const zSpan0 = sideZ0 + f0 * (eaveZ - sideZ0);
      const zSpan1 = sideZ0 + f1 * (eaveZ - sideZ0);
      for (let j = 0; j < 2; j++) {
        const v0 = -1 + (j / 2) * 2;
        const v1 = -1 + ((j + 1) / 2) * 2;
        const z00 = v0 * zSpan0, z10 = v1 * zSpan0;
        const z01 = v0 * zSpan1, z11 = v1 * zSpan1;
        const y0 = roofY(x0, zSpan0);
        const y1 = roofY(x1, zSpan1);
        const tileHex = (is + j) % 2 === 0 ? '#383e46' : '#424952';
        if (sx > 0) {
          pushQuad([x1, y1, z01], [x0, y0, z00], [x0, y0, z10], [x1, y1, z11], tileHex, 0);
        } else {
          pushQuad([x1, y1, z11], [x0, y0, z10], [x0, y0, z00], [x1, y1, z01], tileHex, 0);
        }
      }
    }
    // 합각면 (삼각 박공벽)과 내림마루, 추녀마루
    const gx = sx * ridgeX;
    const yPeak = roofY(gx, 0);
    const yShoulder = roofY(gx, sideZ0);
    const gablePts = sx > 0
      ? [[gx, yShoulder, -sideZ0], [gx, yPeak, 0], [gx, yShoulder, sideZ0]]
      : [[gx, yShoulder, sideZ0], [gx, yPeak, 0], [gx, yShoulder, -sideZ0]];
    buckets[0].push([gablePts, null, new Color('#ded8ca').toArray()]);
    addStrut(buckets, [gx, yPeak, 0], [gx, yShoulder, sideZ0], 0.16, '#282d33', 0);
    addStrut(buckets, [gx, yPeak, 0], [gx, yShoulder, -sideZ0], 0.16, '#282d33', 0);
    addStrut(buckets, [gx, yShoulder, sideZ0], [sx * eaveX, roofY(sx * eaveX, eaveZ), eaveZ], 0.18, '#262b31', 0);
    addStrut(buckets, [gx, yShoulder, -sideZ0], [sx * eaveX, roofY(sx * eaveX, eaveZ), -eaveZ], 0.18, '#262b31', 0);
  }

  // 처마 끝 막새 띠 및 야간 처마 하부 은은한 조명 띠
  for (let ix = 0; ix < xSegs; ix++) {
    const x0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const x1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    const y0 = roofY(x0, eaveZ), y1 = roofY(x1, eaveZ);
    pushQuad([x0, y0 - 0.30, eaveZ], [x0, y0, eaveZ], [x1, y1, eaveZ], [x1, y1 - 0.30, eaveZ], '#dad5ca', 0);
    pushQuad([x1, y1 - 0.30, -eaveZ], [x1, y1, -eaveZ], [x0, y0, -eaveZ], [x0, y0 - 0.30, -eaveZ], '#cec9be', 0);
    pushQuad([x0, y0 - 0.50, eaveZ - 0.32], [x0, y0 - 0.28, eaveZ - 0.32], [x1, y1 - 0.28, eaveZ - 0.32], [x1, y1 - 0.50, eaveZ - 0.32], '#f4d186', 1);
    pushQuad([x1, y1 - 0.50, -eaveZ + 0.32], [x1, y1 - 0.28, -eaveZ + 0.32], [x0, y0 - 0.28, -eaveZ + 0.32], [x0, y0 - 0.50, -eaveZ + 0.32], '#f0cb7f', 1);
  }
  for (const sx of [-1, 1]) {
    const ye = roofY(sx * eaveX, eaveZ);
    if (sx > 0) {
      pushQuad([eaveX, ye - 0.30, eaveZ], [eaveX, ye, eaveZ], [eaveX, ye, -eaveZ], [eaveX, ye - 0.30, -eaveZ], '#d4cfc4', 0);
      pushQuad([eaveX - 0.32, ye - 0.50, eaveZ - 0.35], [eaveX - 0.32, ye - 0.28, eaveZ - 0.35], [eaveX - 0.32, ye - 0.28, -eaveZ + 0.35], [eaveX - 0.32, ye - 0.50, -eaveZ + 0.35], '#f1cd81', 1);
    } else {
      pushQuad([-eaveX, ye - 0.30, -eaveZ], [-eaveX, ye, -eaveZ], [-eaveX, ye, eaveZ], [-eaveX, ye - 0.30, eaveZ], '#d4cfc4', 0);
      pushQuad([-eaveX + 0.32, ye - 0.50, -eaveZ + 0.35], [-eaveX + 0.32, ye - 0.28, -eaveZ + 0.35], [-eaveX + 0.32, ye - 0.28, eaveZ - 0.35], [-eaveX + 0.32, ye - 0.50, eaveZ - 0.35], '#f1cd81', 1);
    }
  }

  // 최상단 용마루 및 양 끝 마루 장식 (높이 11.2m)
  for (let i = 0; i < 2; i++) {
    const x0 = -ridgeX + (i / 2) * (ridgeX * 2);
    const x1 = -ridgeX + ((i + 1) / 2) * (ridgeX * 2);
    addStrut(buckets, [x0, roofY(x0, 0), 0], [x1, roofY(x1, 0), 0], 0.22, '#272c33', 0);
  }
  for (const sx of [-1, 1]) {
    const cx = sx * (ridgeX - 0.10);
    const base = roofY(cx, 0);
    addBox(buckets, cx - 0.22, cx + 0.22, base, 11.20, -0.18, 0.18, '#383c42', 0);
  }

  await exportBuckets(
    buckets,
    ['YeongjuBuseoksaMuryangsujeon_panel', 'YeongjuBuseoksaMuryangsujeon_glow'],
    [0.70, 0.55, 0.28],
    'public/models/heroes/yeongju-buseoksa-muryangsujeon.glb',
    { rough: 0.66, metal: 0.06 }
  );
  console.log('Generated public/models/heroes/yeongju-buseoksa-muryangsujeon.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 합천 해인사 장경판전 (폭 38m x 9m, 높이 8.5m, 15칸 맞배지붕과 통풍 살창)
async function buildHaeinsaJanggyeong() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 화강암 기단과 중앙 돌계단 (y: 0 ~ 1.35m)
  addBox(buckets, -18.4, 18.4, 0.0, 0.68, -4.10, 4.10, '#aba59a', 0);
  addBox(buckets, -18.0, 18.0, 0.68, 1.20, -3.82, 3.82, '#bcb6ab', 0);
  addBox(buckets, -18.18, 18.18, 1.20, 1.35, -3.96, 3.96, '#cbc5ba', 0);

  // 전면(+Z)과 후면(-Z) 중앙 출입구 돌계단 (3단) 및 소맷돌
  for (const sz of [1, -1]) {
    for (let s = 0; s < 3; s++) {
      const y0 = s * 0.44;
      const y1 = Math.min(1.33, (s + 1) * 0.44);
      const zNear = sz * (3.82 + (2 - s) * 0.30);
      const zFar = sz * (3.82 + (3 - s) * 0.30);
      addBox(buckets, -1.35, 1.35, y0, y1, Math.min(zNear, zFar), Math.max(zNear, zFar), s % 2 === 0 ? '#c4beb3' : '#b7b1a6', 0);
    }
    for (const sx of [-1, 1]) {
      const x0 = sx * 1.35;
      const x1 = sx * 1.65;
      addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 1.12, Math.min(sz * 3.82, sz * 4.74), Math.max(sz * 3.82, sz * 4.74), '#aea89d', 0);
    }
  }

  // 기단 전면 은은한 박물관급 마당 야간 조명 띠
  pushQuad([-17.2, 1.02, 3.88], [-17.2, 1.18, 3.88], [-2.2, 1.18, 3.88], [-2.2, 1.02, 3.88], '#efd092', 1);
  pushQuad([2.2, 1.02, 3.88], [2.2, 1.18, 3.88], [17.2, 1.18, 3.88], [17.2, 1.02, 3.88], '#efd092', 1);

  // 2) 15칸 무채색 자연 목조 기둥 (y: 1.35 ~ 4.72m)
  const bayCount = 15;
  const xStart = -17.25;
  const bayW = 34.5 / bayCount; // 2.30m
  const colXs = [];
  for (let i = 0; i <= bayCount; i++) colXs.push(xStart + i * bayW);
  const colZs = [-3.2, 0.0, 3.2];

  for (let ix = 0; ix <= bayCount; ix++) {
    const cx = colXs[ix];
    for (const cz of colZs) {
      const isPerimeter = ix === 0 || ix === bayCount || Math.abs(cz) > 2.5;
      if (!isPerimeter) continue;
      // 단청 없는 소박한 원목 기둥
      addPillar(buckets, cx - 0.16, cx + 0.16, 1.54, 4.54, cz - 0.16, cz + 0.16, '#7c5d42');
    }
  }

  // 3) 본체 회벽, 화강암 초석띠, 창방, 남북 크기가 다른 15칸 통풍용 세로 살창 (y: 1.35 ~ 4.78m)
  addBox(buckets, -17.12, 17.12, 1.35, 4.65, -3.08, 3.08, '#dfd8ca', 0);
  // 하부 화강암 초석 띠 및 목조 귀틀, 상부 창방과 처마 도리 (무채색 고목 톤)
  addBox(buckets, -17.44, 17.44, 1.35, 1.56, -3.32, 3.32, '#c4beb3', 0);
  addBox(buckets, -17.52, 17.52, 4.48, 4.78, -3.40, 3.40, '#6e5139', 0);

  // 남측(전면 +Z): 아래 살창이 크고 위 살창이 작음 / 북측(후면 -Z): 아래 살창이 작고 위 살창이 큼
  const drawSlattedWindow = (x0, x1, y0, y1, zFace, sign) => {
    const zBack = zFace + sign * 0.03;
    const zSlat = zFace + sign * 0.07;
    if (sign > 0) {
      pushQuad([x0, y0, zBack], [x0, y1, zBack], [x1, y1, zBack], [x1, y0, zBack], '#2d231b', 0);
    } else {
      pushQuad([x1, y0, zBack], [x1, y1, zBack], [x0, y1, zBack], [x0, y0, zBack], '#2d231b', 0);
    }
    // 세로 나무 살 2개 (통풍 살창 리듬)
    for (let k = 1; k <= 2; k++) {
      const sx = x0 + (k / 3) * (x1 - x0);
      const sw = 0.06;
      if (sign > 0) {
        pushQuad([sx - sw, y0, zSlat], [sx - sw, y1, zSlat], [sx + sw, y1, zSlat], [sx + sw, y0, zSlat], '#684c35', 0);
      } else {
        pushQuad([sx + sw, y0, zSlat], [sx + sw, y1, zSlat], [sx - sw, y1, zSlat], [sx - sw, y0, zSlat], '#684c35', 0);
      }
    }
  };

  for (let i = 0; i < bayCount; i++) {
    const x0 = colXs[i] + 0.24;
    const x1 = colXs[i + 1] - 0.24;
    if (i === 7) {
      // 중앙 어칸: 목조 판장문 출입구 및 은은한 박물관급 출입구 조명
      const xm = (x0 + x1) * 0.5;
      pushQuad([x0, 1.56, 3.14], [x0, 4.18, 3.14], [x1, 4.18, 3.14], [x1, 1.56, 3.14], '#5c412c', 0);
      pushQuad([xm - 0.04, 1.56, 3.18], [xm - 0.04, 4.18, 3.18], [xm + 0.04, 4.18, 3.18], [xm + 0.04, 1.56, 3.18], '#3b281a', 0);
      pushQuad([x0 + 0.12, 4.24, 3.16], [x0 + 0.12, 4.44, 3.16], [x1 - 0.12, 4.44, 3.16], [x1 - 0.12, 4.24, 3.16], '#f3d38e', 1);
      // 후면 중앙 문
      pushQuad([x1, 1.56, -3.14], [x1, 4.18, -3.14], [x0, 4.18, -3.14], [x0, 1.56, -3.14], '#5c412c', 0);
      continue;
    }
    // 전면(+Z): 하부 큰 살창(1.92 ~ 3.32m), 상부 작은 살창(3.66 ~ 4.26m)
    drawSlattedWindow(x0, x1, 1.92, 3.32, 3.09, 1);
    drawSlattedWindow(x0, x1, 3.66, 4.26, 3.09, 1);
    // 후면(-Z): 하부 작은 살창(1.92 ~ 2.58m), 상부 큰 살창(2.96 ~ 4.30m)
    drawSlattedWindow(x0, x1, 1.92, 2.58, -3.09, -1);
    drawSlattedWindow(x0, x1, 2.96, 4.30, -3.09, -1);
  }

  // 좌우 측면 2칸 살창
  for (const sx of [-1, 1]) {
    const xBack = sx * 17.16;
    const xSlat = sx * 17.20;
    for (let j = 0; j < 2; j++) {
      const z0 = colZs[j] + 0.34;
      const z1 = colZs[j + 1] - 0.34;
      const zm = (z0 + z1) * 0.5;
      if (sx > 0) {
        pushQuad([xBack, 2.25, z1], [xBack, 3.95, z1], [xBack, 3.95, z0], [xBack, 2.25, z0], '#2d231b', 0);
        pushQuad([xSlat, 2.25, zm + 0.06], [xSlat, 3.95, zm + 0.06], [xSlat, 3.95, zm - 0.06], [xSlat, 2.25, zm - 0.06], '#684c35', 0);
      } else {
        pushQuad([xBack, 2.25, z0], [xBack, 3.95, z0], [xBack, 3.95, z1], [xBack, 2.25, z1], '#2d231b', 0);
        pushQuad([xSlat, 2.25, zm - 0.06], [xSlat, 3.95, zm - 0.06], [xSlat, 3.95, zm + 0.06], [xSlat, 2.25, zm + 0.06], '#684c35', 0);
      }
    }
  }

  // 4) 맞배 기와지붕과 양 끝 박공판(풍판) (폭 38m x 9m, 높이 8.5m)
  const eaveX = 19.0;
  const eaveZ = 4.5;
  const ridgeY = 8.26;
  const eaveY = 4.74;

  const gableRoofY = zAbs => {
    const uz = Math.min(1, zAbs / eaveZ);
    return eaveY + (ridgeY - eaveY) * Math.pow(1 - uz, 1.32);
  };

  // 전면/후면 길게 뻗은 맞배 기와 경사면
  const xSegs = 4;
  const zSegs = 2;
  for (let iz = 0; iz < zSegs; iz++) {
    const z0 = (iz / zSegs) * eaveZ;
    const z1 = ((iz + 1) / zSegs) * eaveZ;
    const y0 = gableRoofY(z0);
    const y1 = gableRoofY(z1);
    for (let ix = 0; ix < xSegs; ix++) {
      const x0 = -eaveX + (ix / xSegs) * (eaveX * 2);
      const x1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
      const tileHex = (ix + iz) % 2 === 0 ? '#3a4048' : '#434a53';
      pushQuad([x0, y1, z1], [x0, y0, z0], [x1, y0, z0], [x1, y1, z1], tileHex, 0);
      pushQuad([x1, y1, -z1], [x1, y0, -z0], [x0, y0, -z0], [x0, y1, -z1], tileHex, 0);
    }
  }

  // 양 끝 삼각 박공벽(회벽)과 맞배지붕 박공판(목조 풍판)
  for (const sx of [-1, 1]) {
    // 내부 박공 회벽 (x = +-17.12m)
    const wx = sx * 17.12;
    const wGable = sx > 0
      ? [[wx, 4.65, -3.08], [wx, ridgeY - 0.15, 0], [wx, 4.65, 3.08]]
      : [[wx, 4.65, 3.08], [wx, ridgeY - 0.15, 0], [wx, 4.65, -3.08]];
    buckets[0].push([wGable, null, new Color('#ded7c9').toArray()]);

    // 처마 끝 목조 박공판(풍판, x = +-18.96m) 및 내림마루
    const bx = sx * 18.96;
    const bPts = sx > 0
      ? [[bx, eaveY - 0.18, -eaveZ], [bx, ridgeY, 0], [bx, eaveY - 0.18, eaveZ]]
      : [[bx, eaveY - 0.18, eaveZ], [bx, ridgeY, 0], [bx, eaveY - 0.18, -eaveZ]];
    buckets[0].push([bPts, null, new Color('#58412f').toArray()]);
    addStrut(buckets, [bx, ridgeY, 0], [bx, eaveY, eaveZ], 0.16, '#282d34', 0);
    addStrut(buckets, [bx, ridgeY, 0], [bx, eaveY, -eaveZ], 0.16, '#282d34', 0);
  }

  // 처마 끝 흰색 막새 띠 및 야간 처마 하부 은은한 조명 띠
  for (let ix = 0; ix < xSegs; ix++) {
    const x0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const x1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    pushQuad([x0, eaveY - 0.26, eaveZ], [x0, eaveY, eaveZ], [x1, eaveY, eaveZ], [x1, eaveY - 0.26, eaveZ], '#dad5ca', 0);
    pushQuad([x1, eaveY - 0.26, -eaveZ], [x1, eaveY, -eaveZ], [x0, eaveY, -eaveZ], [x0, eaveY - 0.26, -eaveZ], '#cfc9be', 0);
    pushQuad([x0, eaveY - 0.44, eaveZ - 0.30], [x0, eaveY - 0.26, eaveZ - 0.30], [x1, eaveY - 0.26, eaveZ - 0.30], [x1, eaveY - 0.44, eaveZ - 0.30], '#f0d090', 1);
    pushQuad([x1, eaveY - 0.44, -eaveZ + 0.30], [x1, eaveY - 0.26, -eaveZ + 0.30], [x0, eaveY - 0.26, -eaveZ + 0.30], [x0, eaveY - 0.44, -eaveZ + 0.30], '#ebd08a', 1);
  }

  // 최상단 긴 용마루 (높이 8.50m)
  addBox(buckets, -eaveX + 0.05, eaveX - 0.05, ridgeY - 0.06, 8.50, -0.20, 0.20, '#2a2f36', 0);

  await exportBuckets(
    buckets,
    ['HapcheonHaeinsaJanggyeong_panel', 'HapcheonHaeinsaJanggyeong_glow'],
    [0.64, 0.52, 0.30],
    'public/models/heroes/hapcheon-haeinsa-janggyeong.glb',
    { rough: 0.70, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/hapcheon-haeinsa-janggyeong.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildBuseoksaMuryangsujeon();
await buildHaeinsaJanggyeong();
