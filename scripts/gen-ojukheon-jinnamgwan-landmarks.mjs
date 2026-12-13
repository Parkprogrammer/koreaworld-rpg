// 강릉 오죽헌과 여수 진남관 지역 문화유산 랜드마크 2종 생성기.
// 강릉 오죽헌: 강원 강릉시, 보물 제165호, 폭 약 14m x 깊이 10m, 높이 약 7.8m (정면 3칸 측면 2칸 주심포 팔작지붕, 화강암 기단과 디딤돌, 자연 목재 기둥과 우측 대청마루, 좌측 몽룡실 회벽과 한지 창호, 곡선 기와 팔작지붕, 후면 모서리 오죽 군락, 야간 조명).
// 여수 진남관: 전남 여수시, 국보 제304호, 폭 약 54m x 깊이 14m, 높이 약 14m (정면 15칸 측면 5칸 단층 팔작지붕, 전라좌수영 객사, 넓은 화강암 기단과 중앙, 좌우 돌계단, 15칸 주칠 목조 기둥 열주와 화강암 주춧돌, 다포 단청 공포대, 진남관 현판, 웅장한 곡선 팔작 기와지붕, 야간 황금빛 조명).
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.65))
      .setMetallicFactor(lit ? 0.06 : (matOpts.metal ?? 0.08))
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

function addPaljakRoof(buckets, { halfX, halfZ, gableX, eaveY, ridgeY, peakY, nx = 5, nz = 2, cornerLiftScale = 0.55, eaveGlow = true }) {
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };
  const roofH = (x, z) => {
    const ax = Math.abs(x);
    const az = Math.abs(z);
    const dxGable = Math.max(0, ax - gableX);
    const ux = dxGable / (halfX - gableX);
    const uz = az / halfZ;
    const d = Math.min(1.0, Math.max(ux, uz));
    const slope = Math.pow(1 - d, 1.44);
    const cornerLift = cornerLiftScale * Math.pow((ax / halfX) * (az / halfZ), 1.25) + (cornerLiftScale * 0.45) * Math.pow(ax / halfX, 2.2);
    return eaveY + (ridgeY - eaveY) * slope + cornerLift;
  };

  for (let ix = 0; ix < nx; ix++) {
    const x0 = -halfX + (ix / nx) * (halfX * 2);
    const x1 = -halfX + ((ix + 1) / nx) * (halfX * 2);
    for (let iz = 0; iz < nz; iz++) {
      const z0 = (iz / nz) * halfZ;
      const z1 = ((iz + 1) / nz) * halfZ;
      const tileHex = (ix + iz) % 2 === 0 ? '#30363e' : '#3b424c';
      pushQuad([x0, roofH(x0, z1), z1], [x0, roofH(x0, z0), z0], [x1, roofH(x1, z0), z0], [x1, roofH(x1, z1), z1], tileHex, 0);
      pushQuad([x1, roofH(x1, -z1), -z1], [x1, roofH(x1, -z0), -z0], [x0, roofH(x0, -z0), -z0], [x0, roofH(x0, -z1), -z1], tileHex, 0);
    }
    const yf0 = roofH(x0, halfZ), yf1 = roofH(x1, halfZ);
    pushQuad([x0, yf0 - 0.32, halfZ], [x0, yf0, halfZ], [x1, yf1, halfZ], [x1, yf1 - 0.32, halfZ], '#cbc6bc', 0);
    pushQuad([x1, yf1 - 0.32, -halfZ], [x1, yf1, -halfZ], [x0, yf0, -halfZ], [x0, yf0 - 0.32, -halfZ], '#beb9af', 0);
    if (eaveGlow && Math.abs((x0 + x1) * 0.5) < halfX * 0.90) {
      pushQuad([x0, yf0 - 0.48, halfZ - 0.38], [x0, yf0 - 0.28, halfZ - 0.38], [x1, yf1 - 0.28, halfZ - 0.38], [x1, yf1 - 0.48, halfZ - 0.38], '#f6da9c', 1);
      pushQuad([x1, yf1 - 0.48, -halfZ + 0.38], [x1, yf1 - 0.28, -halfZ + 0.38], [x0, yf0 - 0.28, -halfZ + 0.38], [x0, yf0 - 0.48, -halfZ + 0.38], '#f3d494', 1);
    }
  }

  for (let iz = 0; iz < nz; iz++) {
    const z0 = -halfZ + (iz / nz) * (halfZ * 2);
    const z1 = -halfZ + ((iz + 1) / nz) * (halfZ * 2);
    const yr0 = roofH(halfX, z0), yr1 = roofH(halfX, z1);
    pushQuad([halfX, yr1 - 0.32, z1], [halfX, yr1, z1], [halfX, yr0, z0], [halfX, yr0 - 0.32, z0], '#c4bfb5', 0);
    pushQuad([-halfX, yr0 - 0.32, z0], [-halfX, yr0, z0], [-halfX, yr1, z1], [-halfX, yr1 - 0.32, z1], '#c4bfb5', 0);
  }

  for (const sx of [-1, 1]) {
    const gx = sx * gableX;
    const yPeak = roofH(gx, 0);
    const zSpan = halfZ * 0.48;
    const yBaseG = roofH(gx, zSpan);
    const gablePts = sx > 0
      ? [[gx, yBaseG, -zSpan], [gx, yPeak - 0.06, 0], [gx, yBaseG, zSpan]]
      : [[gx, yBaseG, zSpan], [gx, yPeak - 0.06, 0], [gx, yBaseG, -zSpan]];
    buckets[0].push([gablePts, null, new Color('#e1dcd0').toArray()]);
    addStrut(buckets, [gx, yPeak + 0.05, 0], [gx, yBaseG, zSpan], 0.16, '#242930', 0);
    addStrut(buckets, [gx, yPeak + 0.05, 0], [gx, yBaseG, -zSpan], 0.16, '#242930', 0);
    addStrut(buckets, [gx, yBaseG, zSpan], [sx * halfX, roofH(sx * halfX, halfZ), halfZ], 0.17, '#262b32', 0);
    addStrut(buckets, [gx, yBaseG, -zSpan], [sx * halfX, roofH(sx * halfX, -halfZ), -halfZ], 0.17, '#262b32', 0);
  }

  addStrut(buckets, [-gableX, roofH(-gableX, 0) + 0.14, 0], [gableX, roofH(gableX, 0) + 0.14, 0], 0.24, '#23282f', 0);
  for (const sx of [-1, 1]) {
    const endY = roofH(sx * gableX, 0);
    addBox(buckets, sx * gableX - 0.22, sx * gableX + 0.22, endY, peakY, -0.22, 0.22, '#2d323a', 0);
  }
}

// 1. 강릉 오죽헌 (14m x 10m x 7.8m, 보물 제165호)
async function buildGangneungOjukheon() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 낮은 화강암 기단(0 ~ 0.96m, 12.6m x 8.4m)과 전면 디딤돌 계단
  addBox(buckets, -6.30, 6.30, 0.0, 0.42, -4.20, 4.20, '#aba69a', 0);
  addBox(buckets, -5.95, 5.95, 0.42, 0.82, -3.85, 3.85, '#b8b3a7', 0);
  addBox(buckets, -6.08, 6.08, 0.82, 0.96, -3.98, 3.98, '#c7c2b6', 0);

  // 전면(+Z) 디딤돌 돌계단 2개소 (좌측 몽룡실 툇마루, 우측 대청마루)
  for (const sx of [-3.05, 1.55]) {
    addBox(buckets, sx - 0.95, sx + 0.95, 0.0, 0.46, 3.98, 4.72, '#bfb9ad', 0);
    addBox(buckets, sx - 0.85, sx + 0.85, 0.46, 0.92, 3.98, 4.38, '#cbc6ba', 0);
  }
  pushQuad([-5.3, 0.46, 3.88], [-5.3, 0.64, 3.88], [-4.2, 0.64, 3.88], [-4.2, 0.46, 3.88], '#f3d494', 1);
  pushQuad([3.0, 0.46, 3.88], [3.0, 0.64, 3.88], [5.3, 0.64, 3.88], [5.3, 0.46, 3.88], '#f3d494', 1);

  // 2) 자연 고재 기둥과 화강암 주춧돌 (정면 3칸 x 측면 2칸, y: 0.96 ~ 4.18m)
  const colXs = [-4.65, -1.55, 1.55, 4.65];
  const colZs = [-2.85, 0.0, 2.85];
  for (const cx of colXs) {
    for (const cz of colZs) {
      const isPerimeter = Math.abs(cx) > 4.5 || Math.abs(cz) > 2.5 || cx === -1.55;
      if (!isPerimeter) continue;
      addSideBox(buckets, cx - 0.24, cx + 0.24, 0.96, 1.18, cz - 0.24, cz + 0.24, '#c3beb2', 0);
      addSideBox(buckets, cx - 0.15, cx + 0.15, 1.18, 4.18, cz - 0.15, cz + 0.15, '#684a34', 0);
      if (Math.abs(cx) > 4.5 || Math.abs(cz) > 2.5) {
        addBox(buckets, cx - 0.28, cx + 0.28, 4.02, 4.26, cz - 0.28, cz + 0.28, '#583d2a', 0);
      }
    }
  }

  // 3) 우측 2칸 개방형 대청마루 (x: -1.55 ~ 4.65)
  addBox(buckets, -1.55, 4.75, 1.24, 1.48, -2.85, 2.95, '#8c6a4a', 0);
  addSideBox(buckets, -1.50, 4.65, 0.96, 1.24, -2.75, 2.75, '#4d3726', 0);
  addSideBox(buckets, -1.55, 4.65, 1.48, 3.92, -2.88, -2.68, '#7a593d', 0);
  addSideBox(buckets, 4.52, 4.70, 1.48, 3.92, -2.85, 2.85, '#e7e2d5', 0);
  addSideBox(buckets, 4.56, 4.74, 2.38, 2.52, -2.85, 2.85, '#593e2b', 0);
  pushQuad([4.73, 2.54, 1.25], [4.73, 3.46, 1.25], [4.73, 3.46, -1.25], [4.73, 2.54, -1.25], '#f5da9b', 1);
  pushQuad([4.76, 2.52, 0.05], [4.76, 3.48, 0.05], [4.76, 3.48, -0.05], [4.76, 2.52, -0.05], '#4b3322', 0);
  for (const bx of [0.0, 3.1]) {
    pushQuad([bx - 1.15, 1.95, -2.64], [bx - 1.15, 3.55, -2.64], [bx + 1.15, 3.55, -2.64], [bx + 1.15, 1.95, -2.64], '#f4d38d', 1);
    pushQuad([bx - 0.05, 1.95, -2.60], [bx - 0.05, 3.55, -2.60], [bx + 0.05, 3.55, -2.60], [bx + 0.05, 1.95, -2.60], '#543926', 0);
    pushQuad([bx - 1.15, 2.72, -2.60], [bx - 1.15, 2.82, -2.60], [bx + 1.15, 2.82, -2.60], [bx + 1.15, 2.72, -2.60], '#543926', 0);
  }
  addBox(buckets, -1.40, 4.50, 3.74, 3.92, 2.68, 2.94, '#6e4e36', 0);

  // 4) 좌측 1칸 몽룡실 (x: -4.65 ~ -1.55, 백색 회벽 + 한지 창호 + 전면 툇마루)
  addBox(buckets, -4.75, -1.55, 1.24, 1.46, 2.18, 2.98, '#876546', 0);
  addSideBox(buckets, -4.68, -1.52, 0.96, 3.98, -2.85, 2.22, '#ebe6da', 0);
  addSideBox(buckets, -4.72, -1.48, 1.44, 1.58, -2.88, 2.26, '#563c29', 0);
  addSideBox(buckets, -4.72, -1.48, 3.68, 3.84, -2.88, 2.26, '#563c29', 0);

  pushQuad([-4.18, 1.62, 2.25], [-4.18, 3.62, 2.25], [-2.02, 3.62, 2.25], [-2.02, 1.62, 2.25], '#f9dfa2', 1);
  for (const vx of [-3.64, -3.10, -2.56]) {
    pushQuad([vx - 0.04, 1.60, 2.29], [vx - 0.04, 3.64, 2.29], [vx + 0.04, 3.64, 2.29], [vx + 0.04, 1.60, 2.29], '#4a3222', 0);
  }
  for (const hy of [2.12, 2.62, 3.12]) {
    pushQuad([-4.20, hy - 0.035, 2.29], [-4.20, hy + 0.035, 2.29], [-2.00, hy + 0.035, 2.29], [-2.00, hy - 0.035, 2.29], '#4a3222', 0);
  }
  pushQuad([-4.71, 2.28, -1.45], [-4.71, 3.45, -1.45], [-4.71, 3.45, 1.15], [-4.71, 2.28, 1.15], '#f7dc9c', 1);
  pushQuad([-4.74, 2.26, -0.20], [-4.74, 3.47, -0.20], [-4.74, 3.47, -0.10], [-4.74, 2.26, -0.10], '#4a3222', 0);
  pushQuad([-4.74, 2.84, -1.47], [-4.74, 2.92, -1.47], [-4.74, 2.92, 1.17], [-4.74, 2.84, 1.17], '#4a3222', 0);
  pushQuad([-2.15, 2.28, -2.88], [-2.15, 3.42, -2.88], [-4.05, 3.42, -2.88], [-4.05, 2.28, -2.88], '#f5d896', 1);

  addSideBox(buckets, -4.95, 4.95, 3.98, 4.24, -3.15, 3.15, '#5b3f2b', 0);
  addBox(buckets, -5.25, 5.25, 4.24, 4.46, -3.45, 3.45, '#6c4d36', 0);

  // 5) 곡선 기와 팔작지붕 (14m x 10m, y: 4.42 ~ 7.80m)
  addPaljakRoof(buckets, {
    halfX: 7.0,
    halfZ: 5.0,
    gableX: 3.85,
    eaveY: 4.42,
    ridgeY: 7.56,
    peakY: 7.80,
    nx: 5,
    nz: 2,
    cornerLiftScale: 0.48,
    eaveGlow: true
  });

  // 6) 오죽(검은 대나무) 군락 (후면 좌우 모서리)
  const bambooStalks = [
    [-6.15, -4.55, 4.9, -0.22, -0.18],
    [-5.65, -4.75, 5.3, -0.10, -0.25],
    [-6.45, -4.15, 4.3, -0.28, -0.08],
    [5.85, -4.60, 4.7, 0.20, -0.18],
    [6.28, -4.35, 5.1, 0.26, -0.12],
  ];
  for (const [bx, bz, bh, lx, lz] of bambooStalks) {
    const top = [bx + lx, bh, bz + lz];
    addStrut(buckets, [bx, 0.0, bz], top, 0.05, '#251f23', 0);
    addBox(buckets, top[0] - 0.45, top[0] + 0.45, top[1] - 0.42, top[1] + 0.20, top[2] - 0.45, top[2] + 0.45, '#2d4e35', 0);
  }

  await exportBuckets(
    buckets,
    ['GangneungOjukheon_panel', 'GangneungOjukheon_glow'],
    [0.72, 0.58, 0.32],
    'public/models/heroes/gangneung-ojukheon.glb',
    { rough: 0.68, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/gangneung-ojukheon.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 여수 진남관 (54m x 14m x 14m, 국보 제304호, 정면 15칸 측면 5칸 단층 팔작지붕)
async function buildYeosuJinnamgwan() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 넓은 화강암 2단 기단 (y: 0 ~ 2.10m, 53m x 13.4m)
  addBox(buckets, -26.5, 26.5, 0.0, 1.05, -6.70, 6.70, '#a8a398', 0);
  addBox(buckets, -25.8, 25.8, 1.05, 1.88, -6.15, 6.15, '#b8b3a8', 0);
  addBox(buckets, -26.05, 26.05, 1.88, 2.10, -6.38, 6.38, '#c9c4b9', 0);

  // 전면(+Z) 중앙 및 좌우 화강암 돌계단 3개소 + 소맷돌 난간석
  for (const sx of [-16.5, 0.0, 16.5]) {
    const hw = sx === 0 ? 2.45 : 1.75;
    for (let s = 0; s < 3; s++) {
      const y0 = s * 0.68;
      const y1 = Math.min(2.06, (s + 1) * 0.68);
      const z0 = 6.38 + (2 - s) * 0.44;
      const z1 = 6.38 + (3 - s) * 0.44;
      addBox(buckets, sx - hw, sx + hw, y0, y1, z0, z1, s % 2 === 0 ? '#c4bfb4' : '#b7b2a7', 0);
    }
    for (const side of [-1, 1]) {
      const x0 = sx + side * hw;
      const x1 = sx + side * (hw + 0.36);
      addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 1.65, 6.38, 7.75, '#b2ada2', 0);
    }
  }

  // 기단 전면/후면 은은한 야간 상향 조명 띠
  pushQuad([-24.6, 1.64, 6.20], [-24.6, 1.84, 6.20], [-19.2, 1.84, 6.20], [-19.2, 1.64, 6.20], '#f6d68f', 1);
  pushQuad([-13.8, 1.64, 6.20], [-13.8, 1.84, 6.20], [-3.2, 1.84, 6.20], [-3.2, 1.64, 6.20], '#f6d68f', 1);
  pushQuad([3.2, 1.64, 6.20], [3.2, 1.84, 6.20], [13.8, 1.84, 6.20], [13.8, 1.64, 6.20], '#f6d68f', 1);
  pushQuad([19.2, 1.64, 6.20], [19.2, 1.84, 6.20], [24.6, 1.84, 6.20], [24.6, 1.64, 6.20], '#f6d68f', 1);
  pushQuad([24.2, 1.64, -6.20], [24.2, 1.84, -6.20], [-24.2, 1.84, -6.20], [-24.2, 1.64, -6.20], '#f3d086', 1);

  // 2) 정면 15칸 x 측면 5칸 웅장한 개방형 주칠 목조 열주 (y: 2.10 ~ 7.75m)
  // 16개 기둥 X좌표 (-23.25 ~ +23.25, 칸 너비 3.10m)
  const colXs = [];
  for (let i = 0; i <= 15; i++) colXs.push(-23.25 + i * 3.10);
  const sideZs = [-2.50, 0.0, 2.50];

  // 전면 16개 주칠 기둥과 개별 화강암 주춧돌, 후면 16개 기둥과 연속 화강암 주춧돌 띠
  addBox(buckets, -23.65, 23.65, 2.10, 2.40, -5.36, -4.64, '#cbc6bc', 0);
  addBox(buckets, -23.65, -22.85, 2.10, 2.40, -5.0, 5.0, '#cbc6bc', 0);
  addBox(buckets, 22.85, 23.65, 2.10, 2.40, -5.0, 5.0, '#cbc6bc', 0);
  for (const cx of colXs) {
    addSideBox(buckets, cx - 0.34, cx + 0.34, 2.10, 2.40, 5.0 - 0.34, 5.0 + 0.34, '#cbc6bc', 0);
    for (const cz of [-5.0, 5.0]) {
      addSideBox(buckets, cx - 0.23, cx + 0.23, 2.40, 7.62, cz - 0.23, cz + 0.23, '#8d2c22', 0);
    }
  }
  // 좌우 측면 내부 기둥 (측면 5칸 완성)
  for (const cx of [-23.25, 23.25]) {
    for (const cz of sideZs) {
      addSideBox(buckets, cx - 0.23, cx + 0.23, 2.40, 7.62, cz - 0.23, cz + 0.23, '#8d2c22', 0);
    }
  }

  // 내부 목조 마루바닥과 개방형 열주 안쪽 목조 대들보, 벽체 코어 (야간 황금빛 내부 조명)
  addBox(buckets, -23.4, 23.4, 2.10, 2.34, -5.1, 5.1, '#755338', 0);
  addSideBox(buckets, -21.2, 21.2, 2.34, 7.35, -2.6, 2.6, '#5c3c28', 0);
  // 개방형 열주 안쪽 따뜻한 야간 조명 패널 (전면/후면/측면)
  for (let i = 0; i < 5; i++) {
    const x0 = -20.5 + i * 8.2;
    const x1 = x0 + 7.4;
    pushQuad([x0, 3.10, 2.65], [x0, 6.65, 2.65], [x1, 6.65, 2.65], [x1, 3.10, 2.65], '#f8db96', 1);
    pushQuad([x1, 3.10, -2.65], [x1, 6.65, -2.65], [x0, 6.65, -2.65], [x0, 3.10, -2.65], '#f5d58c', 1);
  }
  pushQuad([21.25, 3.10, 2.1], [21.25, 6.65, 2.1], [21.25, 6.65, -2.1], [21.25, 3.10, -2.1], '#f5d58c', 1);
  pushQuad([-21.25, 3.10, -2.1], [-21.25, 6.65, -2.1], [-21.25, 6.65, 2.1], [-21.25, 3.10, 2.1], '#f5d58c', 1);

  // 3) 다포 단청 공포대 (주홍, 청록, 황금 띠, y: 7.35 ~ 8.38m)
  addSideBox(buckets, -23.75, 23.75, 7.35, 7.72, -5.35, 5.35, '#922f24', 0);
  addSideBox(buckets, -24.15, 24.15, 7.72, 8.08, -5.65, 5.65, '#266f5e', 0);
  addBox(buckets, -24.45, 24.45, 8.08, 8.38, -5.90, 5.90, '#c89a48', 0);

  // 진남관 현판 (전면 중앙 상부)
  addBox(buckets, -1.90, 1.90, 6.42, 7.62, 5.20, 5.45, '#231914', 0);
  pushQuad([-1.72, 6.56, 5.48], [-1.72, 7.48, 5.48], [1.72, 7.48, 5.48], [1.72, 6.56, 5.48], '#fae5aa', 1);

  // 4) 웅장한 곡선 팔작 기와지붕 (54m x 14m, y: 8.26 ~ 14.00m)
  addPaljakRoof(buckets, {
    halfX: 27.0,
    halfZ: 7.0,
    gableX: 19.5,
    eaveY: 8.26,
    ridgeY: 13.56,
    peakY: 14.00,
    nx: 6,
    nz: 2,
    cornerLiftScale: 0.65,
    eaveGlow: true
  });

  await exportBuckets(
    buckets,
    ['YeosuJinnamgwan_panel', 'YeosuJinnamgwan_glow'],
    [0.74, 0.58, 0.30],
    'public/models/heroes/yeosu-jinnamgwan.glb',
    { rough: 0.58, metal: 0.08 }
  );
  console.log('Generated public/models/heroes/yeosu-jinnamgwan.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildGangneungOjukheon();
await buildYeosuJinnamgwan();
