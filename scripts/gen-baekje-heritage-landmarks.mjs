// 백제 유네스코 세계유산 지역 문화재 2종 (익산 미륵사지 석탑, 공주 공산성 금서루).
// 익산 미륵사지 석탑: 전북 익산시 금마면, 국보 제11호, 높이 약 14.5m, 기단 폭 약 12.5m (낮고 넓은 화강암 기단, 1층 십자형 통로와 배흘림 석주 및 인방석, 얇고 넓은 반전 옥개석을 갖춘 6층 현존 석탑, 북동측 계단형 석축 보존 윤곽).
// 공주 공산성 금서루: 충남 공주시 금성동, 사적 제12호, 폭 약 18m x 깊이 12m x 높이 12.5m (경사 화강암 성벽 석축, 중앙 홍예문 아치, 좌우 여장, 2층 주홍 기둥 누각과 누마루 난간, 금서루 현판, 곡선 팔작 기와 지붕, 야간 조명).
// 치수, 옥개 반전 곡률, 석축 비례, 단청과 야간 조명은 공개 문화재 자료에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.62))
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

function addFrustumSides(buckets, x0b, x1b, z0b, z1b, x0t, x1t, z0t, z1t, y0, y1, hex, lit = 0, withTop = false) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[lit].push([[a, b, d, e], null, c]);
  q([x0b, y0, z1b], [x0t, y1, z1t], [x1t, y1, z1t], [x1b, y0, z1b]);
  q([x1b, y0, z0b], [x1t, y1, z0t], [x0t, y1, z0t], [x0b, y0, z0b]);
  q([x1b, y0, z1b], [x1t, y1, z1t], [x1t, y1, z0t], [x1b, y0, z0b]);
  q([x0b, y0, z0b], [x0t, y1, z0t], [x0t, y1, z1t], [x0b, y0, z1b]);
  if (withTop) q([x0t, y1, z1t], [x0t, y1, z0t], [x1t, y1, z0t], [x1t, y1, z1t]);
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

// 배흘림 석주 (하부 좁음 -> 중단 볼록 -> 상부 좁음, 상하면 생략으로 경량화)
function addEntasisPillar(buckets, cx, cz, y0, y1, rBase, rMid, rTop, hex) {
  const ym = y0 + (y1 - y0) * 0.45;
  addFrustumSides(buckets, cx - rBase, cx + rBase, cz - rBase, cz + rBase, cx - rMid, cx + rMid, cz - rMid, cz + rMid, y0, ym, hex, 0, false);
  addFrustumSides(buckets, cx - rMid, cx + rMid, cz - rMid, cz + rMid, cx - rTop, cx + rTop, cz - rTop, cz + rTop, ym, y1, hex, 0, false);
}

// 1. 익산 미륵사지 석탑 (14.5m, 기단 12.5m x 12.5m, 1층 십자형 통로 + 배흘림 석주 + 6층 백제 반전 옥개석 + 북동측 계단형 석축 보존 윤곽)
async function buildIksanMireuksaPagoda() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 낮고 넓은 화강암 기단 (0 ~ 1.72m, 12.5m x 12.5m)
  addBox(buckets, -6.25, 6.25, 0.0, 0.62, -6.25, 6.25, '#adaaa2', 0);
  addSideBox(buckets, -5.85, 5.85, 0.62, 1.48, -5.85, 5.85, '#bebbb2', 0);
  // 기단 갑석 (넓은 상단 화강암 덮개돌)
  addBox(buckets, -5.98, 5.98, 1.48, 1.72, -5.98, 5.98, '#cbc8bf', 0);

  // 기단 면석 기둥(탱주, 우주) 부조 띠
  for (const p of [-5.65, -2.1, 2.1, 5.65]) {
    pushQuad([p - 0.16, 0.62, 5.88], [p - 0.16, 1.48, 5.88], [p + 0.16, 1.48, 5.88], [p + 0.16, 0.62, 5.88], '#9e9b93', 0);
    pushQuad([p + 0.16, 0.62, -5.88], [p + 0.16, 1.48, -5.88], [p - 0.16, 1.48, -5.88], [p - 0.16, 0.62, -5.88], '#9e9b93', 0);
    pushQuad([5.88, 0.62, p + 0.16], [5.88, 1.48, p + 0.16], [5.88, 1.48, p - 0.16], [5.88, 0.62, p - 0.16], '#9e9b93', 0);
    pushQuad([-5.88, 0.62, p - 0.16], [-5.88, 1.48, p - 0.16], [-5.88, 1.48, p + 0.16], [-5.88, 0.62, p + 0.16], '#9e9b93', 0);
  }

  // 4방 중앙 돌계단 (십자형 통로 진입 계단)
  for (const [y0, y1, dist] of [[0.0, 0.85, 6.75]]) {
    addBox(buckets, -1.45, 1.45, y0, y1, 5.85, dist, '#b9b6ae', 0);
    addBox(buckets, -1.45, 1.45, y0, y1, -dist, -5.85, '#b9b6ae', 0);
    addBox(buckets, 5.85, dist, y0, y1, -1.45, 1.45, '#b9b6ae', 0);
    addBox(buckets, -dist, -5.85, y0, y1, -1.45, 1.45, '#b9b6ae', 0);
  }

  // 야간 문화재 기단 은은한 상향 조명 띠
  pushQuad([-5.2, 1.50, 6.02], [-5.2, 1.66, 6.02], [5.2, 1.66, 6.02], [5.2, 1.50, 6.02], '#f2d7a0', 1);
  pushQuad([5.2, 1.50, -6.02], [5.2, 1.66, -6.02], [-5.2, 1.66, -6.02], [-5.2, 1.50, -6.02], '#ebd098', 1);
  pushQuad([6.02, 1.50, 5.2], [6.02, 1.66, 5.2], [6.02, 1.66, -5.2], [6.02, 1.50, -5.2], '#ebd098', 1);
  pushQuad([-6.02, 1.50, -5.2], [-6.02, 1.66, -5.2], [-6.02, 1.66, 5.2], [-6.02, 1.50, 5.2], '#f2d7a0', 1);

  // 2) 거대한 1층 탑신: 십자형 내부 통로 + 중앙 심주석 + 4귀퉁이 벽체 + 배흘림 석주 + 창방/인방석 (1.72 ~ 5.05m)
  const y1b = 1.72;
  const y1DoorTop = 4.32;
  const y1Top = 5.05;

  // 중앙 심주석 (십자 통로 중심의 거대 방형 석주)
  addSideBox(buckets, -1.05, 1.05, y1b, y1Top, -1.05, 1.05, '#9d9a91', 0);
  // 십자 통로 내부 은은한 야간 관람 조명 (심주석 둘레)
  pushQuad([-0.92, 1.85, 1.08], [-0.92, 3.65, 1.08], [0.92, 3.65, 1.08], [0.92, 1.85, 1.08], '#f3d8a2', 1);
  pushQuad([0.92, 1.85, -1.08], [0.92, 3.65, -1.08], [-0.92, 3.65, -1.08], [-0.92, 1.85, -1.08], '#f3d8a2', 1);
  pushQuad([1.08, 1.85, 0.92], [1.08, 3.65, 0.92], [1.08, 3.65, -0.92], [1.08, 1.85, -0.92], '#f3d8a2', 1);
  pushQuad([-1.08, 1.85, -0.92], [-1.08, 3.65, -0.92], [-1.08, 3.65, 0.92], [-1.08, 1.85, 0.92], '#f3d8a2', 1);

  // 4개 모서리 방형 석조 벽체 (십자형 통로 폭 2.9m 개방: -1.45 .. +1.45)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const x0 = sx < 0 ? -4.35 : 1.48;
      const x1 = sx < 0 ? -1.48 : 4.35;
      const z0 = sz < 0 ? -4.35 : 1.48;
      const z1 = sz < 0 ? -1.48 : 4.35;
      addSideBox(buckets, x0, x1, y1b, y1DoorTop, z0, z1, '#bab7ae', 0);
    }
  }

  // 1층 외곽 배흘림 석주 12기 (4모서리 우주 + 4방 출입구 좌우 평주)
  const pillarCoords = [
    [-4.45, -4.45], [4.45, -4.45], [-4.45, 4.45], [4.45, 4.45],
    [-1.48, 4.45], [1.48, 4.45], [-1.48, -4.45], [1.48, -4.45],
    [4.45, -1.48], [4.45, 1.48], [-4.45, -1.48], [-4.45, 1.48],
  ];
  for (const [px, pz] of pillarCoords) {
    addEntasisPillar(buckets, px, pz, y1b, y1DoorTop, 0.30, 0.37, 0.28, '#cbc8bf');
  }

  // 1층 상부 두공 받침대 및 창방/인방석 (십자 통로 천장 보 포함)
  addSideBox(buckets, -4.78, 4.78, y1DoorTop, y1DoorTop + 0.22, -4.78, 4.78, '#b0ada4', 0);
  addBox(buckets, -4.65, 4.65, y1DoorTop + 0.22, y1Top, -4.65, 4.65, '#c0bdb4', 0);
  // 4방 출입구 인방 하부 은은한 야간 조명
  pushQuad([-1.25, y1DoorTop + 0.02, 4.52], [-1.25, y1DoorTop + 0.14, 4.52], [1.25, y1DoorTop + 0.14, 4.52], [1.25, y1DoorTop + 0.02, 4.52], '#f5dca8', 1);
  pushQuad([1.25, y1DoorTop + 0.02, -4.52], [1.25, y1DoorTop + 0.14, -4.52], [-1.25, y1DoorTop + 0.14, -4.52], [-1.25, y1DoorTop + 0.02, -4.52], '#f5dca8', 1);

  // 3) 1층 ~ 6층 백제 목탑 양식 옥개석(얇고 넓은 반전 처마 + 계단식 옥개받침) 및 체감 탑신석
  // 북동측(+X, -Z)은 4~6층에서 현존 미륵사지 석탑의 비대칭 계단형 석축 윤곽을 반영
  const stories = [
    // [yRoofBase, eaveHalf, bodyHalfAbove, bodyHAbove, roofThick, neClip]
    [5.05, 5.45, 3.65, 1.32, 0.56, 0.0],   // 1층 옥개 + 2층 옥신
    [6.93, 4.82, 3.18, 1.15, 0.50, 0.0],   // 2층 옥개 + 3층 옥신
    [8.58, 4.24, 2.74, 1.02, 0.46, 0.0],   // 3층 옥개 + 4층 옥신
    [10.06, 3.72, 2.34, 0.90, 0.42, 0.35], // 4층 옥개 + 5층 옥신 (북동측 일부 결실 보수)
    [11.38, 3.22, 1.96, 0.80, 0.38, 0.65], // 5층 옥개 + 6층 옥신 (북동측 계단형 석축)
    [12.56, 2.74, 1.45, 0.52, 0.36, 0.95], // 6층 옥개 + 최상단 잔존 석축
  ];

  // 백제식 얇고 넓은 옥개석 (4분면 분할로 추녀 반전 표현, 북동(+X,-Z) 사분면 비대칭 절삭 지원)
  function addBaekjeRoof(yBase, halfW, thick, neClip, isLitEave) {
    // 계단식 옥개받침 (목탑 공포 모방)
    const wCornice = halfW * 0.80;
    const wxMax = neClip > 0 ? wCornice * (1 - neClip * 0.22) : wCornice;
    const wzMin = neClip > 0 ? -wCornice * (1 - neClip * 0.22) : -wCornice;
    addSideBox(buckets, -wCornice, wxMax, yBase, yBase + 0.32, wzMin, wCornice, '#aca9a0', 0);

    const yEave = yBase + 0.32;
    const yPeak = yEave + thick;
    const turnUp = 0.22; // 백제 석탑 특유의 가벼운 추녀 끝 반전
    const topHalf = halfW * 0.58;

    // 상부 평탄 받침 1매
    pushQuad([-topHalf, yPeak, topHalf], [-topHalf, yPeak, -topHalf], [topHalf, yPeak, -topHalf], [topHalf, yPeak, topHalf], '#bcb9b0', 0);

    // 4개 사분면(sx, sz)으로 나누어 각 모서리 반전 경사면 및 얇은 처마 끝단 생성
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const isNE = sx > 0 && sz < 0;
        const scale = isNE ? Math.max(0.42, 1 - neClip * 0.58) : 1.0;
        const ox = sx * halfW * scale;
        const oz = sz * halfW * scale;
        const ix = sx * topHalf * (isNE ? Math.max(0.55, 1 - neClip * 0.35) : 1.0);
        const iz = sz * topHalf * (isNE ? Math.max(0.55, 1 - neClip * 0.35) : 1.0);
        const cornerY = yEave + (isNE && neClip > 0.3 ? 0.0 : turnUp);

        const pMidXTop = [ix, yPeak, 0];
        const pMidZTop = [0, yPeak, iz];
        const pCornerTop = [ix, yPeak, iz];
        const pMidXEave = [ox, yEave, 0];
        const pMidZEave = [0, yEave, oz];
        const pCornerEave = [ox, cornerY, oz];

        const roofHex = isNE && neClip > 0.3 ? '#a9a69d' : '#c6c3ba';
        const eaveEdgeHex = '#9e9b93';

        if (sx * sz > 0) {
          pushQuad(pMidXTop, pCornerTop, pCornerEave, pMidXEave, roofHex, 0);
          pushQuad(pCornerTop, pMidZTop, pMidZEave, pCornerEave, '#bebbb2', 0);
          pushQuad(pMidXEave, pCornerEave, [ox, cornerY - 0.16, oz], [ox, yEave - 0.16, 0], eaveEdgeHex, 0);
          pushQuad(pCornerEave, pMidZEave, [0, yEave - 0.16, oz], [ox, cornerY - 0.16, oz], eaveEdgeHex, 0);
        } else {
          pushQuad(pCornerTop, pMidXTop, pMidXEave, pCornerEave, roofHex, 0);
          pushQuad(pMidZTop, pCornerTop, pCornerEave, pMidZEave, '#bebbb2', 0);
          pushQuad(pCornerEave, pMidXEave, [ox, yEave - 0.16, 0], [ox, cornerY - 0.16, oz], eaveEdgeHex, 0);
          pushQuad(pMidZEave, pCornerEave, [ox, cornerY - 0.16, oz], [0, yEave - 0.16, oz], eaveEdgeHex, 0);
        }
      }
    }

    if (isLitEave) {
      const lw = halfW * 0.70;
      pushQuad([-lw, yBase + 0.05, halfW * 0.78], [-lw, yBase + 0.20, halfW * 0.78], [lw, yBase + 0.20, halfW * 0.78], [lw, yBase + 0.05, halfW * 0.78], '#f3d8a0', 1);
      pushQuad([lw, yBase + 0.05, -halfW * 0.78], [lw, yBase + 0.20, -halfW * 0.78], [-lw, yBase + 0.20, -halfW * 0.78], [-lw, yBase + 0.05, -halfW * 0.78], '#ebd098', 1);
    }
  }

  for (let i = 0; i < stories.length; i++) {
    const [yRoofBase, eaveHalf, bodyHalf, bodyH, roofThick, neClip] = stories[i];
    addBaekjeRoof(yRoofBase, eaveHalf, roofThick, neClip, i < 2);

    const yBody0 = yRoofBase + 0.32 + roofThick;
    const yBody1 = yBody0 + bodyH;

    if (i < 5) {
      // 2~6층 옥신석 (우주석 모서리 기둥 + 화강암 면석)
      const xMax = neClip > 0.3 ? bodyHalf * (1 - neClip * 0.38) : bodyHalf;
      const zMin = neClip > 0.3 ? -bodyHalf * (1 - neClip * 0.38) : -bodyHalf;
      addSideBox(buckets, -bodyHalf, xMax, yBody0, yBody1, zMin, bodyHalf, i % 2 === 0 ? '#bab7ae' : '#c3c0b7', 0);

      // 2~3층 모서리 우주석 강조
      if (i < 2) {
        const pr = 0.24 - i * 0.02;
        for (const [cx, cz] of [[-bodyHalf, bodyHalf], [xMax, bodyHalf], [-bodyHalf, zMin], [xMax, zMin]]) {
          addSideBox(buckets, cx - pr, cx + pr, yBody0, yBody1, cz - pr, cz + pr, '#cbc8bf', 0);
        }
      }
    } else {
      // 6층 옥개 위 잔존 7층 하부 석재 단 (14.5m 정상부)
      addBox(buckets, -1.55, 0.75, yBody0, yBody0 + 0.55, -0.85, 1.55, '#b6b3aa', 0);
      addBox(buckets, -1.25, 0.35, yBody0 + 0.55, 14.50, -0.45, 1.15, '#aba89f', 0);
    }
  }

  // 4) 북동측(+X, -Z) 미륵사지 석탑 고유 계단형 보존 보강 석축 (수리 복원된 계단식 화강암 단차)
  const buttressSteps = [
    [0.5, 3.65, 5.45, 7.15, -3.65, -0.4, '#aba89f'],
    [0.4, 3.15, 7.15, 8.75, -3.15, -0.3, '#b5b2a9'],
    [0.3, 2.55, 8.75, 10.20, -2.55, -0.2, '#a9a69d'],
    [0.2, 1.95, 10.20, 11.55, -1.95, -0.1, '#b3b0a7'],
    [0.1, 1.35, 11.55, 12.75, -1.35, 0.0, '#a6a39a'],
  ];
  for (const [x0, x1, y0, y1, z0, z1, hex] of buttressSteps) {
    addBox(buckets, x0, x1, y0, y1, z0, z1, hex, 0);
  }

  await exportBuckets(
    buckets,
    ['IksanMireuksaPagoda_panel', 'IksanMireuksaPagoda_glow'],
    [0.68, 0.54, 0.34],
    'public/models/heroes/iksan-mireuksa-pagoda.glb',
    { rough: 0.72, metal: 0.04 }
  );
  console.log('Generated public/models/heroes/iksan-mireuksa-pagoda.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 공주 공산성 금서루 (18m x 12m x 12.5m, 화강암 경사 성벽 석축 + 홍예문 아치 + 여장 + 2층 주홍 기둥 누각 + 누마루 난간 + 현판 + 팔작 기와 지붕 + 야간 조명)
async function buildGongjuGongsanseongGeumseoru() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 1) 경사진 화강암 성벽 석축 기단 (0 ~ 4.4m, 폭 18m: -9..+9, 깊이 ~9.2m)
  const wallH = 4.4;
  const gateHalfW = 2.25;
  for (const sx of [-1, 1]) {
    const xOuterB = sx * 9.0;
    const xOuterT = sx * 8.65;
    const xInner = sx * gateHalfW;
    const x0b = Math.min(xOuterB, xInner), x1b = Math.max(xOuterB, xInner);
    const x0t = Math.min(xOuterT, xInner), x1t = Math.max(xOuterT, xInner);
    const x0m = (x0b + x0t) * 0.5, x1m = (x1b + x1t) * 0.5;

    addFrustumSides(buckets, x0b, x1b, -4.65, 4.65, x0m, x1m, -4.32, 4.32, 0.0, 2.2, '#96938b', 0, false);
    addFrustumSides(buckets, x0m, x1m, -4.32, 4.32, x0t, x1t, -4.00, 4.00, 2.2, wallH, '#a4a198', 0, false);
  }
  // 성벽 상단 화강암 미석(덮개돌)
  addBox(buckets, -8.80, 8.80, wallH - 0.22, wallH + 0.05, -4.12, 4.12, '#bbb8af', 0);

  // 2) 중앙 홍예문 아치 통로 (x: -2.25..2.25, 아치 시작 y=2.15, 아치 정점 y=3.78)
  const archSpringY = 2.15;
  const archRise = 1.63;
  const archSegs = 6;
  const zFront = 4.28;
  const zBack = -4.28;
  for (let i = 0; i < archSegs; i++) {
    const a0 = (i / archSegs) * Math.PI;
    const a1 = ((i + 1) / archSegs) * Math.PI;
    const x0 = Math.cos(a0) * gateHalfW;
    const y0 = archSpringY + Math.sin(a0) * archRise;
    const x1 = Math.cos(a1) * gateHalfW;
    const y1 = archSpringY + Math.sin(a1) * archRise;
    const vx0 = Math.cos(a0) * (gateHalfW + 0.48);
    const vy0 = archSpringY + Math.sin(a0) * (archRise + 0.44);
    const vx1 = Math.cos(a1) * (gateHalfW + 0.48);
    const vy1 = archSpringY + Math.sin(a1) * (archRise + 0.44);
    const vHex = i % 2 === 0 ? '#c3c0b7' : '#b2afa6';
    pushQuad([x0, y0, zFront], [vx0, vy0, zFront], [vx1, vy1, zFront], [x1, y1, zFront], vHex, 0);
    pushQuad([x1, y1, zBack], [vx1, vy1, zBack], [vx0, vy0, zBack], [x0, y0, zBack], vHex, 0);
    pushQuad([x0, y0, zFront], [x1, y1, zFront], [x1, y1, zBack], [x0, y0, zBack], '#6e6c66', 0);
    pushQuad([vx0, vy0, zFront - 0.05], [vx0, wallH - 0.22, zFront - 0.05], [vx1, wallH - 0.22, zFront - 0.05], [vx1, vy1, zFront - 0.05], '#9e9b92', 0);
    pushQuad([vx1, vy1, zBack + 0.05], [vx1, wallH - 0.22, zBack + 0.05], [vx0, wallH - 0.22, zBack + 0.05], [vx0, vy0, zBack + 0.05], '#9e9b92', 0);
  }
  // 홍예문 내부 열린 주홍 목재 성문짝
  addSideBox(buckets, -gateHalfW, -gateHalfW + 0.22, 0.0, 2.45, -1.2, 2.8, '#5f2f21', 0);
  addSideBox(buckets, gateHalfW - 0.22, gateHalfW, 0.0, 2.45, -1.2, 2.8, '#5f2f21', 0);
  // 홍예문 내부 따뜻한 야간 통로 조명
  pushQuad([-1.4, 2.55, 1.4], [-1.4, 3.35, 1.4], [1.4, 3.35, 1.4], [1.4, 2.55, 1.4], '#f7dba0', 1);
  pushQuad([1.4, 2.55, -1.4], [1.4, 3.35, -1.4], [-1.4, 3.35, -1.4], [-1.4, 2.55, -1.4], '#f7dba0', 1);

  // 3) 좌우 성벽 상단 여장(성가퀴, y: 4.45 ~ 5.52m)
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const zc = sz * 3.82;
      for (const offset of [6.35, 7.95]) {
        const cx = sx * offset;
        addSideBox(buckets, cx - 0.68, cx + 0.68, 4.45, 5.38, zc - 0.24, zc + 0.24, '#dad5c8', 0);
        addBox(buckets, cx - 0.74, cx + 0.74, 5.38, 5.54, zc - 0.30, zc + 0.30, '#44484f', 0);
      }
    }
    addSideBox(buckets, sx * 8.42 - 0.22, sx * 8.42 + 0.22, 4.45, 5.38, -3.55, 3.55, '#d2cdc0', 0);
    addBox(buckets, sx * 8.42 - 0.28, sx * 8.42 + 0.28, 5.38, 5.54, -3.65, 3.65, '#44484f', 0);
  }

  // 4) 2층 문루 목조 누각 (y: 4.45 ~ 8.45m, 정면 3칸 x 측면 2칸, x: -5.4..5.4, z: -3.4..3.4)
  addBox(buckets, -5.65, 5.65, 4.45, 4.78, -3.65, 3.65, '#6e4e35', 0);

  // 주홍 목조 기둥 (정면 4, 후면 4, 측면 중앙 2)
  const colXs = [-5.25, -1.75, 1.75, 5.25];
  const colZs = [-3.25, 3.25];
  for (const cx of colXs) {
    for (const cz of colZs) {
      addSideBox(buckets, cx - 0.19, cx + 0.19, 4.78, 8.28, cz - 0.19, cz + 0.19, '#8f3025', 0);
    }
  }
  for (const cx of [-5.25, 5.25]) {
    addSideBox(buckets, cx - 0.19, cx + 0.19, 4.78, 8.28, -0.19, 0.19, '#8f3025', 0);
  }

  // 누마루 난간 (4면 둘레 y: 4.78 ~ 5.68m)
  for (const sz of [-1, 1]) {
    const rz = sz * 3.50;
    addBox(buckets, -5.55, 5.55, 5.52, 5.66, rz - 0.08, rz + 0.08, '#96372a', 0);
    addSideBox(buckets, -5.55, 5.55, 5.05, 5.16, rz - 0.06, rz + 0.06, '#7c5538', 0);
    for (const px of [-3.5, 0.0, 3.5]) {
      addSideBox(buckets, px - 0.06, px + 0.06, 4.78, 5.52, rz - 0.06, rz + 0.06, '#70492f', 0);
    }
  }
  for (const sx of [-1, 1]) {
    const rx = sx * 5.50;
    addBox(buckets, rx - 0.08, rx + 0.08, 5.52, 5.66, -3.55, 3.55, '#96372a', 0);
    addSideBox(buckets, rx - 0.06, rx + 0.06, 5.05, 5.16, -3.55, 3.55, '#7c5538', 0);
    addSideBox(buckets, rx - 0.06, rx + 0.06, 4.78, 5.52, -0.06, 0.06, '#70492f', 0);
  }

  // 누각 내부 코어 (개방형 누마루 안쪽 회벽 및 창호, 따뜻한 야간 실내등)
  addSideBox(buckets, -4.65, 4.65, 4.78, 7.82, -2.55, 2.55, '#dad2c0', 0);
  for (const bx of [-3.35, 0.0, 3.35]) {
    pushQuad([bx - 1.05, 5.45, 2.58], [bx - 1.05, 7.35, 2.58], [bx + 1.05, 7.35, 2.58], [bx + 1.05, 5.45, 2.58], '#4b3322', 0);
    pushQuad([bx + 1.05, 5.45, -2.58], [bx + 1.05, 7.35, -2.58], [bx - 1.05, 7.35, -2.58], [bx - 1.05, 5.45, -2.58], '#4b3322', 0);
    pushQuad([bx - 0.90, 5.62, 2.64], [bx - 0.90, 7.18, 2.64], [bx + 0.90, 7.18, 2.64], [bx + 0.90, 5.62, 2.64], '#f8e1ab', 1);
    pushQuad([bx + 0.90, 5.62, -2.64], [bx + 0.90, 7.18, -2.64], [bx - 0.90, 7.18, -2.64], [bx - 0.90, 5.62, -2.64], '#f5daa2', 1);
  }
  pushQuad([4.68, 5.65, 1.75], [4.68, 7.15, 1.75], [4.68, 7.15, -1.75], [4.68, 5.65, -1.75], '#f4d89e', 1);
  pushQuad([-4.68, 5.65, -1.75], [-4.68, 7.15, -1.75], [-4.68, 7.15, 1.75], [-4.68, 5.65, 1.75], '#f4d89e', 1);

  // 단청 창방, 평방 및 공포대 (전통 청록 + 주홍 단청 띠, y: 7.78 ~ 8.46m)
  addSideBox(buckets, -5.60, 5.60, 7.78, 8.12, -3.55, 3.55, '#2b6b5c', 0);
  addBox(buckets, -5.85, 5.85, 8.12, 8.46, -3.82, 3.82, '#9e382b', 0);

  // 금서루 현판 (정면 상부 중앙)
  addBox(buckets, -1.48, 1.48, 7.02, 7.94, 3.48, 3.68, '#281d18', 0);
  pushQuad([-1.32, 7.14, 3.70], [-1.32, 7.82, 3.70], [1.32, 7.82, 3.70], [1.32, 7.14, 3.70], '#f9e3a8', 1);

  // 5) 곡선 팔작지붕 기와 지붕 (y: 8.32 ~ 12.50m, 폭 15.2m x 깊이 11.2m)
  const halfX = 7.6;
  const halfZ = 5.6;
  const gableX = 4.35;
  const eaveY = 8.35;
  const ridgeY = 12.15;

  const roofH = (x, z) => {
    const ax = Math.abs(x);
    const az = Math.abs(z);
    const dxGable = Math.max(0, ax - gableX);
    const ux = dxGable / (halfX - gableX);
    const uz = az / halfZ;
    const d = Math.min(1.0, Math.max(ux, uz));
    const slope = Math.pow(1 - d, 1.42);
    const cornerLift = 0.68 * Math.pow((ax / halfX) * (az / halfZ), 1.3) + 0.35 * Math.pow(ax / halfX, 2.2);
    return eaveY + (ridgeY - eaveY) * slope + cornerLift;
  };

  const nx = 6;
  const nz = 4;
  for (let ix = 0; ix < nx; ix++) {
    const x0 = -halfX + (ix / nx) * (halfX * 2);
    const x1 = -halfX + ((ix + 1) / nx) * (halfX * 2);
    for (let iz = 0; iz < nz; iz++) {
      const z0 = (iz / nz) * halfZ;
      const z1 = ((iz + 1) / nz) * halfZ;
      const tileHex = (ix + iz) % 2 === 0 ? '#31363e' : '#3c424c';
      pushQuad(
        [x0, roofH(x0, z1), z1],
        [x0, roofH(x0, z0), z0],
        [x1, roofH(x1, z0), z0],
        [x1, roofH(x1, z1), z1],
        tileHex, 0
      );
      pushQuad(
        [x1, roofH(x1, -z1), -z1],
        [x1, roofH(x1, -z0), -z0],
        [x0, roofH(x0, -z0), -z0],
        [x0, roofH(x0, -z1), -z1],
        tileHex, 0
      );
    }
    const yf0 = roofH(x0, halfZ), yf1 = roofH(x1, halfZ);
    pushQuad([x0, yf0 - 0.36, halfZ], [x0, yf0, halfZ], [x1, yf1, halfZ], [x1, yf1 - 0.36, halfZ], '#c8c4ba', 0);
    pushQuad([x1, yf1 - 0.36, -halfZ], [x1, yf1, -halfZ], [x0, yf0, -halfZ], [x0, yf0 - 0.36, -halfZ], '#bbb7ad', 0);
    if (Math.abs((x0 + x1) * 0.5) < 6.4) {
      pushQuad([x0, yf0 - 0.52, halfZ - 0.45], [x0, yf0 - 0.32, halfZ - 0.45], [x1, yf1 - 0.32, halfZ - 0.45], [x1, yf1 - 0.52, halfZ - 0.45], '#f5d99c', 1);
      pushQuad([x1, yf1 - 0.52, -halfZ + 0.45], [x1, yf1 - 0.32, -halfZ + 0.45], [x0, yf0 - 0.32, -halfZ + 0.45], [x0, yf0 - 0.52, -halfZ + 0.45], '#f5d99c', 1);
    }
  }

  for (let iz = 0; iz < nz; iz++) {
    const z0 = -halfZ + (iz / nz) * (halfZ * 2);
    const z1 = -halfZ + ((iz + 1) / nz) * (halfZ * 2);
    const yr0 = roofH(halfX, z0), yr1 = roofH(halfX, z1);
    pushQuad([halfX, yr1 - 0.36, z1], [halfX, yr1, z1], [halfX, yr0, z0], [halfX, yr0 - 0.36, z0], '#c2beb4', 0);
    pushQuad([-halfX, yr0 - 0.36, z0], [-halfX, yr0, z0], [-halfX, yr1, z1], [-halfX, yr1 - 0.36, z1], '#c2beb4', 0);
  }

  // 팔작지붕 합각벽 (양측 삼각 회벽, x = ±gableX) + 내림마루 & 대각선 추녀마루
  for (const sx of [-1, 1]) {
    const gx = sx * gableX;
    const yPeak = roofH(gx, 0);
    const yBaseG = roofH(gx, halfZ * 0.48);
    const zSpan = halfZ * 0.48;
    if (sx > 0) {
      buckets[0].push([[[gx, yBaseG, -zSpan], [gx, yPeak - 0.08, 0], [gx, yBaseG, zSpan]], null, new Color('#dcd6c8').toArray()]);
    } else {
      buckets[0].push([[[gx, yBaseG, zSpan], [gx, yPeak - 0.08, 0], [gx, yBaseG, -zSpan]], null, new Color('#dcd6c8').toArray()]);
    }
    addStrut(buckets, [gx, yPeak + 0.06, 0], [gx, yBaseG, zSpan], 0.16, '#23272d', 0);
    addStrut(buckets, [gx, yPeak + 0.06, 0], [gx, yBaseG, -zSpan], 0.16, '#23272d', 0);
    addStrut(buckets, [gx, yBaseG, zSpan], [sx * halfX, roofH(sx * halfX, halfZ), halfZ], 0.17, '#252930', 0);
    addStrut(buckets, [gx, yBaseG, -zSpan], [sx * halfX, roofH(sx * halfX, -halfZ), -halfZ], 0.17, '#252930', 0);
  }

  // 최상단 용마루 및 양 끝단 치미/용두 장식 (최고 높이 12.50m)
  addStrut(buckets, [-gableX, roofH(-gableX, 0) + 0.14, 0], [gableX, roofH(gableX, 0) + 0.14, 0], 0.24, '#22262c', 0);
  for (const sx of [-1, 1]) {
    addBox(buckets, sx * gableX - 0.22, sx * gableX + 0.22, roofH(sx * gableX, 0), 12.50, -0.22, 0.22, '#2b3038', 0);
  }

  await exportBuckets(
    buckets,
    ['GongjuGongsanseongGeumseoru_panel', 'GongjuGongsanseongGeumseoru_glow'],
    [0.70, 0.56, 0.34],
    'public/models/heroes/gongju-gongsanseong-geumseoru.glb',
    { rough: 0.58, metal: 0.10 }
  );
  console.log('Generated public/models/heroes/gongju-gongsanseong-geumseoru.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildIksanMireuksaPagoda();
await buildGongjuGongsanseongGeumseoru();
