// 여수 진남관 랜드마크 생성기. 강릉 오죽헌은 gen-gangneung-ojukheon.mjs가 만든다.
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

// 여수 진남관 (54m x 14m x 14m, 국보 제304호, 정면 15칸 측면 5칸 단층 팔작지붕)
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

await buildYeosuJinnamgwan();
