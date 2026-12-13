// 경주 지역 문화유산 랜드마크 2종 (경주 분황사 모전석탑, 경주 동궁과 월지 임해전).
// 경주 분황사 모전석탑: 경북 경주시, 국보 제30호, 높이 약 9.3m, 기단 약 13m x 13m (넓은 화강암 기단, 네 모서리 사자상, 3층 안산암 모전석 탑신과 층급받침, 1층 사방 감실과 문주, 상륜부 노반과 복발, 야간 은은한 조명).
// 경주 동궁과 월지 임해전: 경북 경주시, 사적 제18호, 폭 약 22m x 15m, 높이 약 11.5m (화강암 기단과 돌계단, 주칠 목조 기둥과 다포 단청, 전통 창호, 팔작 기와지붕과 치미, 월지 수면 반영용 야간 황금빛 조명).
// 치수, 외벽 비례, 모전석 단수, 단청과 야간 조명은 공개 문화재 정보에 맞춘 추정(est, approxFacade, approxDims).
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

function addTaperedBox(buckets, hw0, hw1, y0, y1, hex, lit = 0) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[lit].push([[a, b, d, e], null, c]);
  q([-hw0, y0, hw0], [-hw1, y1, hw1], [hw1, y1, hw1], [hw0, y0, hw0]);
  q([hw0, y0, -hw0], [hw1, y1, -hw1], [-hw1, y1, -hw1], [-hw0, y0, -hw0]);
  q([hw0, y0, hw0], [hw1, y1, hw1], [hw1, y1, -hw1], [hw0, y0, -hw0]);
  q([-hw0, y0, -hw0], [-hw1, y1, -hw1], [-hw1, y1, hw1], [-hw0, y0, hw0]);
  q([-hw1, y1, hw1], [-hw1, y1, -hw1], [hw1, y1, -hw1], [hw1, y1, hw1]);
}

function addOctPrism(buckets, cx, cz, r0, r1, y0, y1, hex, lit = 0) {
  const c = new Color(hex).toArray();
  const segs = 8;
  const ring = (r, y) => {
    const pts = [];
    for (let i = 0; i < segs; i++) {
      const a = (i / segs) * Math.PI * 2 + Math.PI / 8;
      pts.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r]);
    }
    return pts;
  };
  const b = ring(r0, y0);
  const t = ring(r1, y1);
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    buckets[lit].push([[b[i], t[i], t[j], b[j]], null, c]);
  }
  const topCenter = [cx, y1, cz];
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % segs;
    buckets[lit].push([[topCenter, t[j], t[i]], null, c]);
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

// 1. 경주 분황사 모전석탑 (높이 9.3m, 기단 13m x 13m)
async function buildBunhwangsaPagoda() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 넓은 화강암 지대석과 단층 기단 (0 ~ 1.45m, 13m x 13m)
  addBox(buckets, -6.5, 6.5, 0.0, 0.34, -6.5, 6.5, '#b6b1a6', 0);
  addBox(buckets, -6.15, 6.15, 0.34, 1.18, -6.15, 6.15, '#969186', 0);
  // 기단 측면 자연석/화강암 결을 살린 수평 띠
  addBox(buckets, -6.22, 6.22, 0.68, 0.84, -6.22, 6.22, '#a39e93', 0);
  addBox(buckets, -6.28, 6.28, 1.18, 1.45, -6.28, 6.28, '#c5c0b5', 0);

  // 기단 하부 사방 은은한 야간 상향 조명 띠
  pushQuad([-4.6, 0.38, 6.24], [-4.6, 0.62, 6.24], [4.6, 0.62, 6.24], [4.6, 0.38, 6.24], '#f2d399', 1);
  pushQuad([4.6, 0.38, -6.24], [4.6, 0.62, -6.24], [-4.6, 0.62, -6.24], [-4.6, 0.38, -6.24], '#f2d399', 1);
  pushQuad([6.24, 0.38, 4.6], [6.24, 0.62, 4.6], [6.24, 0.62, -4.6], [6.24, 0.38, -4.6], '#f2d399', 1);
  pushQuad([-6.24, 0.38, -4.6], [-6.24, 0.62, -4.6], [-6.24, 0.62, 4.6], [-6.24, 0.38, 4.6], '#f2d399', 1);

  // 네 모서리 석사자상 (사자상 4구, 기단 모서리 위 y: 1.45 ~ 2.48m)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const lx = sx * 5.25;
      const lz = sz * 5.25;
      // 사자상 좌대
      addBox(buckets, lx - 0.52, lx + 0.52, 1.45, 1.72, lz - 0.52, lz + 0.52, '#b2ada2', 0);
      // 앉은 몸통 (뒷다리 및 등)
      addBox(buckets, lx - 0.34, lx + 0.34, 1.72, 2.14, lz - 0.34, lz + 0.34, '#a6a196', 0);
      // 가슴과 앞다리 (바깥 대각선 방향으로 살짝 돌출)
      const cx = lx + sx * 0.14;
      const cz = lz + sz * 0.14;
      addBox(buckets, cx - 0.24, cx + 0.24, 1.72, 2.26, cz - 0.24, cz + 0.24, '#b0aba0', 0);
      // 머리와 갈기
      addBox(buckets, cx - 0.20, cx + 0.20, 2.22, 2.52, cz - 0.20, cz + 0.20, '#bcb7ac', 0);
    }
  }

  // 2) 1층 탑신 (안산암 모전석 적층, y: 1.45 ~ 4.45m)
  // 1층 탑신 화강암 괴임석
  addBox(buckets, -3.72, 3.72, 1.45, 1.72, -3.72, 3.72, '#aca79c', 0);
  // 6단 수평 적층 모전석 블록 (미세한 테이퍼와 짙은 회흑색 안산암 톤 변화)
  const brickTones = ['#42454a', '#393c41', '#4a4d52', '#3d4045', '#46494e', '#3a3d42'];
  for (let i = 0; i < 6; i++) {
    const y0 = 1.72 + i * 0.455;
    const y1 = y0 + 0.455;
    const hw0 = 3.45 - i * 0.025;
    const hw1 = 3.45 - (i + 1) * 0.025;
    addTaperedBox(buckets, hw0, hw1, y0, y1, brickTones[i], 0);
  }

  // 1층 사방 감실(문비, 문주, 인방석, 돌계단, 인왕상 부조 판, 내부 은은한 야간 조명)
  for (const [axis, sign] of [['z', 1], ['z', -1], ['x', 1], ['x', -1]]) {
    const wallOut = 3.44;
    if (axis === 'z') {
      const zFace = sign * wallOut;
      const zOut = sign * (wallOut + 0.28);
      const zIn = sign * (wallOut + 0.06);
      // 좌우 화강암 문주 및 인왕상 부조면
      addBox(buckets, -1.06, -0.68, 1.72, 3.48, Math.min(zFace, zOut), Math.max(zFace, zOut), '#b8b3a8', 0);
      addBox(buckets, 0.68, 1.06, 1.72, 3.48, Math.min(zFace, zOut), Math.max(zFace, zOut), '#b8b3a8', 0);
      // 상부 화강암 인방석 (문미)
      addBox(buckets, -1.24, 1.24, 3.44, 3.80, Math.min(zFace, zOut + sign * 0.08), Math.max(zFace, zOut + sign * 0.08), '#c5c0b5', 0);
      // 하부 문지방과 돌계단 2단
      addBox(buckets, -1.20, 1.20, 1.45, 1.76, Math.min(zFace, zOut + sign * 0.35), Math.max(zFace, zOut + sign * 0.35), '#b6b1a6', 0);
      addBox(buckets, -1.05, 1.05, 1.45, 1.62, Math.min(zOut + sign * 0.35, zOut + sign * 0.85), Math.max(zOut + sign * 0.35, zOut + sign * 0.85), '#aba69b', 0);
      // 감실 내부 어두운 석실 문비 및 야간 내부 조명
      addBox(buckets, -0.68, 0.68, 1.76, 3.44, Math.min(zFace, zIn), Math.max(zFace, zIn), '#272524', 0);
      const zg = sign * (wallOut + 0.08);
      if (sign > 0) {
        pushQuad([-0.54, 1.92, zg], [-0.54, 3.28, zg], [0.54, 3.28, zg], [0.54, 1.92, zg], '#ecc684', 1);
      } else {
        pushQuad([0.54, 1.92, zg], [0.54, 3.28, zg], [-0.54, 3.28, zg], [-0.54, 1.92, zg], '#ecc684', 1);
      }
    } else {
      const xFace = sign * wallOut;
      const xOut = sign * (wallOut + 0.28);
      const xIn = sign * (wallOut + 0.06);
      addBox(buckets, Math.min(xFace, xOut), Math.max(xFace, xOut), 1.72, 3.48, -1.06, -0.68, '#b8b3a8', 0);
      addBox(buckets, Math.min(xFace, xOut), Math.max(xFace, xOut), 1.72, 3.48, 0.68, 1.06, '#b8b3a8', 0);
      addBox(buckets, Math.min(xFace, xOut + sign * 0.08), Math.max(xFace, xOut + sign * 0.08), 3.44, 3.80, -1.24, 1.24, '#c5c0b5', 0);
      addBox(buckets, Math.min(xFace, xOut + sign * 0.35), Math.max(xFace, xOut + sign * 0.35), 1.45, 1.76, -1.20, 1.20, '#b6b1a6', 0);
      addBox(buckets, Math.min(xOut + sign * 0.35, xOut + sign * 0.85), Math.max(xOut + sign * 0.35, xOut + sign * 0.85), 1.45, 1.62, -1.05, 1.05, '#aba69b', 0);
      addBox(buckets, Math.min(xFace, xIn), Math.max(xFace, xIn), 1.76, 3.44, -0.68, 0.68, '#272524', 0);
      const xg = sign * (wallOut + 0.08);
      if (sign > 0) {
        pushQuad([xg, 1.92, 0.54], [xg, 3.28, 0.54], [xg, 3.28, -0.54], [xg, 1.92, -0.54], '#ecc684', 1);
      } else {
        pushQuad([xg, 1.92, -0.54], [xg, 3.28, -0.54], [xg, 3.28, 0.54], [xg, 1.92, 0.54], '#ecc684', 1);
      }
    }
  }

  // 3) 1층 옥개석 (층급받침 4단 + 계단형 낙수면 5단, y: 4.45 ~ 5.58m)
  const eave1Out = [3.52, 3.74, 3.96, 4.18];
  for (let i = 0; i < eave1Out.length; i++) {
    const hw = eave1Out[i];
    const y0 = 4.45 + i * 0.125;
    addBox(buckets, -hw, hw, y0, y0 + 0.125, -hw, hw, i % 2 === 0 ? '#36393e' : '#43464c', 0);
  }
  const eave1In = [4.08, 3.76, 3.44, 3.12, 2.80];
  for (let i = 0; i < eave1In.length; i++) {
    const hw = eave1In[i];
    const y0 = 4.95 + i * 0.126;
    addBox(buckets, -hw, hw, y0, y0 + 0.126, -hw, hw, i % 2 === 0 ? '#494c52' : '#3d4045', 0);
  }

  // 4) 2층 탑신과 옥개석 (y: 5.58 ~ 7.38m)
  addTaperedBox(buckets, 2.38, 2.34, 5.58, 6.02, '#414449', 0);
  addTaperedBox(buckets, 2.34, 2.28, 6.02, 6.46, '#393c41', 0);
  const eave2Out = [2.46, 2.68, 2.90];
  for (let i = 0; i < eave2Out.length; i++) {
    const hw = eave2Out[i];
    const y0 = 6.46 + i * 0.115;
    addBox(buckets, -hw, hw, y0, y0 + 0.115, -hw, hw, i % 2 === 0 ? '#373a3f' : '#44474d', 0);
  }
  const eave2In = [2.80, 2.52, 2.24, 1.98];
  for (let i = 0; i < eave2In.length; i++) {
    const hw = eave2In[i];
    const y0 = 6.805 + i * 0.144;
    addBox(buckets, -hw, hw, y0, y0 + 0.144, -hw, hw, i % 2 === 0 ? '#4a4d53' : '#3d4046', 0);
  }

  // 5) 3층 탑신과 옥개석 (y: 7.38 ~ 8.66m)
  addTaperedBox(buckets, 1.70, 1.64, 7.38, 7.96, '#404348', 0);
  const eave3Out = [1.80, 2.02];
  for (let i = 0; i < eave3Out.length; i++) {
    const hw = eave3Out[i];
    const y0 = 7.96 + i * 0.12;
    addBox(buckets, -hw, hw, y0, y0 + 0.12, -hw, hw, i % 2 === 0 ? '#373a3f' : '#45484e', 0);
  }
  const eave3In = [1.92, 1.66, 1.40];
  for (let i = 0; i < eave3In.length; i++) {
    const hw = eave3In[i];
    const y0 = 8.20 + i * 0.153;
    addBox(buckets, -hw, hw, y0, y0 + 0.153, -hw, hw, i % 2 === 0 ? '#4b4e54' : '#3e4147', 0);
  }

  // 6) 상륜부 노반과 연화좌 복발 (y: 8.66 ~ 9.30m)
  addBox(buckets, -1.02, 1.02, 8.66, 8.94, -1.02, 1.02, '#aba69b', 0);
  addOctPrism(buckets, 0, 0, 0.78, 0.62, 8.94, 9.14, '#bcb7ac', 0);
  addOctPrism(buckets, 0, 0, 0.56, 0.34, 9.14, 9.30, '#c6c1b6', 0);

  await exportBuckets(
    buckets,
    ['GyeongjuBunhwangsaPagoda_panel', 'GyeongjuBunhwangsaPagoda_glow'],
    [0.64, 0.52, 0.30],
    'public/models/heroes/gyeongju-bunhwangsa-pagoda.glb',
    { rough: 0.78, metal: 0.05 }
  );
  console.log('Generated public/models/heroes/gyeongju-bunhwangsa-pagoda.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 경주 동궁과 월지 임해전 (폭 22m x 15m, 높이 11.5m)
async function buildDonggungWolji() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 화강암 호안 기단과 돌계단, 소맷돌 (y: 0 ~ 1.92m)
  addBox(buckets, -10.8, 10.8, 0.0, 0.92, -7.2, 7.2, '#b4afa4', 0);
  addBox(buckets, -10.1, 10.1, 0.92, 1.74, -6.5, 6.5, '#c2bdb2', 0);
  addBox(buckets, -10.35, 10.35, 1.74, 1.92, -6.75, 6.75, '#d2cdc2', 0);

  // 전면(+Z, 월지 방향)과 후면(-Z) 중앙 화강암 돌계단 및 소맷돌
  for (const sz of [1, -1]) {
    for (let s = 0; s < 3; s++) {
      const y0 = s * 0.60;
      const y1 = Math.min(1.88, (s + 1) * 0.60);
      const zNear = sz * (6.5 + (2 - s) * 0.42);
      const zFar = sz * (6.5 + (3 - s) * 0.42);
      addBox(buckets, -2.2, 2.2, y0, y1, Math.min(zNear, zFar), Math.max(zNear, zFar), s % 2 === 0 ? '#cbc6bb' : '#bfbab0', 0);
    }
    // 좌우 소맷돌 (계단 난간석)
    for (const sx of [-1, 1]) {
      const x0 = sx * 2.20;
      const x1 = sx * 2.62;
      addBox(buckets, Math.min(x0, x1), Math.max(x0, x1), 0.0, 1.55, Math.min(sz * 6.5, sz * 7.80), Math.max(sz * 6.5, sz * 7.80), '#b8b3a8', 0);
    }
  }

  // 기단 전면/측면 월지 수면 반영용 야간 상향 조명 띠
  pushQuad([-9.6, 1.56, 6.56], [-9.6, 1.74, 6.56], [-2.8, 1.74, 6.56], [-2.8, 1.56, 6.56], '#f5d288', 1);
  pushQuad([2.8, 1.56, 6.56], [2.8, 1.74, 6.56], [9.6, 1.74, 6.56], [9.6, 1.56, 6.56], '#f5d288', 1);
  pushQuad([10.16, 1.56, 5.8], [10.16, 1.74, 5.8], [10.16, 1.74, -5.8], [10.16, 1.56, -5.8], '#f2ce82', 1);
  pushQuad([-10.16, 1.56, -5.8], [-10.16, 1.74, -5.8], [-10.16, 1.74, 5.8], [-10.16, 1.56, 5.8], '#f2ce82', 1);

  const addPillar = (x0, x1, y0, y1, z0, z1, hex) => {
    const c = new Color(hex).toArray();
    const q = (a, b, d, e) => buckets[0].push([[a, b, d, e], null, c]);
    q([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]);
    q([x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0]);
    q([x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]);
    q([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]);
  };

  // 2) 주칠 목조 기둥(정면 5칸, 측면 3칸), 초석, 다포 공포 받침 (y: 1.92 ~ 5.95m)
  const colXs = [-8.4, -5.04, -1.68, 1.68, 5.04, 8.4];
  const colZs = [-4.8, -1.6, 1.6, 4.8];
  for (const cx of colXs) {
    for (const cz of colZs) {
      const isPerimeter = Math.abs(cx) > 8.0 || Math.abs(cz) > 4.5;
      if (!isPerimeter) continue;
      // 화강암 초석
      addPillar(cx - 0.34, cx + 0.34, 1.92, 2.18, cz - 0.34, cz + 0.34, '#cdc8be');
      // 주칠(붉은색) 목조 기둥
      addPillar(cx - 0.22, cx + 0.22, 2.18, 5.50, cz - 0.22, cz + 0.22, '#8b2e27');
      // 네 모서리 다포 공포 받침 (청록 단청)
      if (Math.abs(cx) > 8.0 && Math.abs(cz) > 4.5) {
        addPillar(cx - 0.44, cx + 0.44, 5.50, 5.92, cz - 0.44, cz + 0.44, '#2d7a69');
      }
    }
  }

  // 둘레 목조 계자각 난간 (중앙 계단 입구 제외)
  addBox(buckets, -9.3, -2.4, 2.52, 2.74, 5.55, 5.78, '#6a3925', 0);
  addBox(buckets, 2.4, 9.3, 2.52, 2.74, 5.55, 5.78, '#6a3925', 0);
  addBox(buckets, -9.3, -2.4, 2.52, 2.74, -5.78, -5.55, '#6a3925', 0);
  addBox(buckets, 2.4, 9.3, 2.52, 2.74, -5.78, -5.55, '#6a3925', 0);
  addBox(buckets, 9.1, 9.32, 2.52, 2.74, -5.78, 5.78, '#6a3925', 0);
  addBox(buckets, -9.32, -9.1, 2.52, 2.74, -5.78, 5.78, '#6a3925', 0);

  // 3) 전각 본체 벽면, 전통 창호, 내부 야간 황금빛 조명 (y: 1.92 ~ 6.12m)
  addBox(buckets, -8.25, 8.25, 1.92, 5.45, -4.65, 4.65, '#ded8ca', 0);
  // 상부 목조 창방, 평방, 단청 띠 (주홍, 청록, 황금)
  addBox(buckets, -8.75, 8.75, 5.18, 5.52, -5.15, 5.15, '#8f3028', 0);
  addBox(buckets, -9.05, 9.05, 5.52, 5.84, -5.45, 5.45, '#2b7766', 0);
  addBox(buckets, -9.30, 9.30, 5.84, 6.12, -5.70, 5.70, '#c69948', 0);

  // 전면/후면 5칸 전통 창호 (한지 발광면 + 어두운 목조 격자 살)
  for (let i = 0; i < 5; i++) {
    const x0 = colXs[i] + 0.34;
    const x1 = colXs[i + 1] - 0.34;
    const xm = (x0 + x1) * 0.5;
    pushQuad([x0, 2.48, 4.70], [x0, 4.92, 4.70], [x1, 4.92, 4.70], [x1, 2.48, 4.70], '#f8db92', 1);
    pushQuad([x1, 2.48, -4.70], [x1, 4.92, -4.70], [x0, 4.92, -4.70], [x0, 2.48, -4.70], '#f4d386', 1);
    pushQuad([xm - 0.06, 2.46, 4.74], [xm - 0.06, 4.94, 4.74], [xm + 0.06, 4.94, 4.74], [xm + 0.06, 2.46, 4.74], '#4e2f20', 0);
    pushQuad([x0, 3.64, 4.74], [x0, 3.76, 4.74], [x1, 3.76, 4.74], [x1, 3.64, 4.74], '#4e2f20', 0);
    pushQuad([xm + 0.06, 2.46, -4.74], [xm + 0.06, 4.94, -4.74], [xm - 0.06, 4.94, -4.74], [xm - 0.06, 2.46, -4.74], '#4e2f20', 0);
    pushQuad([x1, 3.64, -4.74], [x1, 3.76, -4.74], [x0, 3.76, -4.74], [x0, 3.64, -4.74], '#4e2f20', 0);
  }
  // 측면 3칸 전통 창호
  for (let j = 0; j < 3; j++) {
    const z0 = colZs[j] + 0.34;
    const z1 = colZs[j + 1] - 0.34;
    const zm = (z0 + z1) * 0.5;
    pushQuad([8.30, 2.48, z1], [8.30, 4.92, z1], [8.30, 4.92, z0], [8.30, 2.48, z0], '#f6d68b', 1);
    pushQuad([-8.30, 2.48, z0], [-8.30, 4.92, z0], [-8.30, 4.92, z1], [-8.30, 2.48, z1], '#f6d68b', 1);
    pushQuad([8.34, 2.46, zm + 0.06], [8.34, 4.94, zm + 0.06], [8.34, 4.94, zm - 0.06], [8.34, 2.46, zm - 0.06], '#4e2f20', 0);
    pushQuad([-8.34, 2.46, zm - 0.06], [-8.34, 4.94, zm - 0.06], [-8.34, 4.94, zm + 0.06], [-8.34, 2.46, zm + 0.06], '#4e2f20', 0);
  }

  // 4) 전통 팔작 기와지붕 (y: 6.02 ~ 11.50m, 귀솟음 반전 + 합각면 + 용마루 + 치미)
  const eaveX = 11.0;
  const eaveZ = 7.5;
  const ridgeX = 6.7;

  const frontBackY = (x, zAbs) => {
    const uz = Math.min(1, zAbs / eaveZ);
    const ux = Math.min(1, Math.abs(x) / eaveX);
    const ridgeH = 10.85 + 0.30 * Math.pow(Math.min(1, Math.abs(x) / ridgeX), 2);
    const eaveH = 6.02 + 0.72 * ux * ux;
    const slope = Math.pow(1 - uz, 1.42);
    return eaveH + (ridgeH - eaveH) * slope;
  };

  // 전면/후면 경사 지붕 (팔작 사다리꼴)
  const xSegs = 6;
  const zSegs = 3;
  for (let iz = 0; iz < zSegs; iz++) {
    const t0 = iz / zSegs;
    const t1 = (iz + 1) / zSegs;
    const z0 = t0 * eaveZ;
    const z1 = t1 * eaveZ;
    const halfSpan = t => (t < 0.45 ? ridgeX : ridgeX + ((t - 0.45) / 0.55) * (eaveX - ridgeX));
    const hs0 = halfSpan(t0);
    const hs1 = halfSpan(t1);
    for (let ix = 0; ix < xSegs; ix++) {
      const u0 = -1 + (ix / xSegs) * 2;
      const u1 = -1 + ((ix + 1) / xSegs) * 2;
      const x00 = u0 * hs0, x10 = u1 * hs0;
      const x01 = u0 * hs1, x11 = u1 * hs1;
      const y00 = frontBackY(x00, z0), y10 = frontBackY(x10, z0);
      const y01 = frontBackY(x01, z1), y11 = frontBackY(x11, z1);
      const tileHex = (ix + iz) % 2 === 0 ? '#353c45' : '#3e4650';
      pushQuad([x01, y01, z1], [x00, y00, z0], [x10, y10, z0], [x11, y11, z1], tileHex, 0);
      pushQuad([x11, y11, -z1], [x10, y10, -z0], [x00, y00, -z0], [x01, y01, -z1], tileHex, 0);
    }
  }

  // 좌우 측면 우진각 하부 지붕
  const sideZ0 = 0.45 * eaveZ;
  const sideSegs = 2;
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
        const y0 = frontBackY(x0, sideZ0 + f0 * (eaveZ - sideZ0));
        const y1 = frontBackY(x1, sideZ0 + f1 * (eaveZ - sideZ0));
        const tileHex = (is + j) % 2 === 0 ? '#373e47' : '#404852';
        if (sx > 0) {
          pushQuad([x1, y1, z01], [x0, y0, z00], [x0, y0, z10], [x1, y1, z11], tileHex, 0);
        } else {
          pushQuad([x1, y1, z11], [x0, y0, z10], [x0, y0, z00], [x1, y1, z01], tileHex, 0);
        }
      }
    }
    // 좌우 상부 합각면 (삼각 박공벽)
    const gx = sx * ridgeX;
    const yPeak = frontBackY(gx, 0);
    const yShoulder = frontBackY(gx, sideZ0);
    const gablePts = sx > 0
      ? [[gx, yShoulder, -sideZ0], [gx, yPeak, 0], [gx, yShoulder, sideZ0]]
      : [[gx, yShoulder, sideZ0], [gx, yPeak, 0], [gx, yShoulder, -sideZ0]];
    buckets[0].push([gablePts, null, new Color('#ded8ca').toArray()]);
    addStrut(buckets, [gx, yPeak, 0], [gx, yShoulder, sideZ0], 0.18, '#282d34', 0);
    addStrut(buckets, [gx, yPeak, 0], [gx, yShoulder, -sideZ0], 0.18, '#282d34', 0);
    addStrut(buckets, [gx, yShoulder, sideZ0], [sx * eaveX, frontBackY(sx * eaveX, eaveZ), eaveZ], 0.20, '#272c33', 0);
    addStrut(buckets, [gx, yShoulder, -sideZ0], [sx * eaveX, frontBackY(sx * eaveX, eaveZ), -eaveZ], 0.20, '#272c33', 0);
  }

  // 처마 끝단 흰색 막새 띠 및 야간 처마 하부 황금빛 조명 띠
  for (let ix = 0; ix < xSegs; ix++) {
    const x0 = -eaveX + (ix / xSegs) * (eaveX * 2);
    const x1 = -eaveX + ((ix + 1) / xSegs) * (eaveX * 2);
    const y0 = frontBackY(x0, eaveZ), y1 = frontBackY(x1, eaveZ);
    pushQuad([x0, y0 - 0.34, eaveZ], [x0, y0, eaveZ], [x1, y1, eaveZ], [x1, y1 - 0.34, eaveZ], '#dcd7cc', 0);
    pushQuad([x1, y1 - 0.34, -eaveZ], [x1, y1, -eaveZ], [x0, y0, -eaveZ], [x0, y0 - 0.34, -eaveZ], '#d0cbc0', 0);
    pushQuad([x0, y0 - 0.56, eaveZ - 0.35], [x0, y0 - 0.30, eaveZ - 0.35], [x1, y1 - 0.30, eaveZ - 0.35], [x1, y1 - 0.56, eaveZ - 0.35], '#f6d58a', 1);
    pushQuad([x1, y1 - 0.56, -eaveZ + 0.35], [x1, y1 - 0.30, -eaveZ + 0.35], [x0, y0 - 0.30, -eaveZ + 0.35], [x0, y0 - 0.56, -eaveZ + 0.35], '#f6d58a', 1);
  }
  for (const sx of [-1, 1]) {
    const ye = frontBackY(sx * eaveX, eaveZ);
    if (sx > 0) {
      pushQuad([eaveX, ye - 0.34, eaveZ], [eaveX, ye, eaveZ], [eaveX, ye, -eaveZ], [eaveX, ye - 0.34, -eaveZ], '#d6d1c6', 0);
      pushQuad([eaveX - 0.35, ye - 0.56, eaveZ - 0.4], [eaveX - 0.35, ye - 0.30, eaveZ - 0.4], [eaveX - 0.35, ye - 0.30, -eaveZ + 0.4], [eaveX - 0.35, ye - 0.56, -eaveZ + 0.4], '#f5d388', 1);
    } else {
      pushQuad([-eaveX, ye - 0.34, -eaveZ], [-eaveX, ye, -eaveZ], [-eaveX, ye, eaveZ], [-eaveX, ye - 0.34, eaveZ], '#d6d1c6', 0);
      pushQuad([-eaveX + 0.35, ye - 0.56, -eaveZ + 0.4], [-eaveX + 0.35, ye - 0.30, -eaveZ + 0.4], [-eaveX + 0.35, ye - 0.30, eaveZ - 0.4], [-eaveX + 0.35, ye - 0.56, eaveZ - 0.4], '#f5d388', 1);
    }
  }

  // 최상단 용마루 띠 및 양 끝 통일신라 치미 (Chimi, 높이 11.5m)
  for (let i = 0; i < 4; i++) {
    const x0 = -ridgeX + (i / 4) * (ridgeX * 2);
    const x1 = -ridgeX + ((i + 1) / 4) * (ridgeX * 2);
    addStrut(buckets, [x0, frontBackY(x0, 0), 0], [x1, frontBackY(x1, 0), 0], 0.24, '#262b32', 0);
  }
  for (const sx of [-1, 1]) {
    const cx = sx * (ridgeX - 0.15);
    const base = frontBackY(cx, 0);
    addBox(buckets, cx - 0.28, cx + 0.28, base, base + 0.55, -0.22, 0.22, '#4a4745', 0);
    addBox(buckets, cx - 0.20 + sx * 0.08, cx + 0.20 + sx * 0.08, base + 0.55, 11.50, -0.18, 0.18, '#5c5854', 0);
  }

  await exportBuckets(
    buckets,
    ['GyeongjuDonggungWolji_panel', 'GyeongjuDonggungWolji_glow'],
    [0.74, 0.58, 0.28],
    'public/models/heroes/gyeongju-donggung-wolji.glb',
    { rough: 0.58, metal: 0.10 }
  );
  console.log('Generated public/models/heroes/gyeongju-donggung-wolji.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildBunhwangsaPagoda();
await buildDonggungWolji();
