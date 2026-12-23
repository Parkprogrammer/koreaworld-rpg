// 순천 지역 랜드마크 (순천만국가정원 꿈의다리). 원주 소금산 출렁다리는 gen-wonju-sogeumsan-bridge.mjs가 만든다.
// 순천만국가정원 꿈의다리: 전남 순천시 동천, 높이 약 14m (분절형 다채로운 기하학 모자이크 컨테이너 갤러리 모듈, 매립형 조망창, 하천 교각, 야간 실내 갤러리 조명).
// 경간, 모듈 비례, 주탑 규격, 케이블 처짐, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.38))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.36))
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

// 1. 순천만국가정원 꿈의다리 (14m, 다채로운 모자이크 컨테이너 갤러리 모듈 + 매립형 조망창 + 동천 교각 + 야간 실내 갤러리 조명)
async function buildSuncheonDreamBridge() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const deckY = 5.6;

  // 1) 동천 하천 교각 및 양단 진입 교대 (0 ~ 5.6m)
  for (const px of [-57, -38, -19, 0, 19, 38, 57]) {
    addBox(buckets, px - 1.5, px + 1.5, 0, 4.7, -2.8, 2.8, '#b2bac2', 0);
    addBox(buckets, px - 2.0, px + 2.0, 4.7, deckY - 0.2, -3.6, 3.6, '#c6ced6', 0);
  }
  // 양단 진입 계단 및 출입 포털
  for (const sx of [-1, 1]) {
    const ex = sx * 60.0;
    addBox(buckets, ex - 1.2, ex + 1.2, 0, deckY + 0.2, -4.0, 4.0, '#c0c8d0', 0);
    addBox(buckets, ex - 0.8, ex + 0.8, deckY + 0.2, 11.4, -3.8, -3.1, '#464e58', 0);
    addBox(buckets, ex - 0.8, ex + 0.8, deckY + 0.2, 11.4, 3.1, 3.8, '#464e58', 0);
    addBox(buckets, ex - 0.9, ex + 0.9, 10.6, 11.6, -4.0, 4.0, '#dde4ec', 0);
  }

  // 교량 하부 박스거더 및 야간 수변 반사 조명 띠
  addBox(buckets, -60.0, 60.0, deckY - 0.55, deckY + 0.25, -3.6, 3.6, '#76808a', 0);
  pushQuad([-58.0, deckY - 0.42, 3.66], [-58.0, deckY - 0.10, 3.66], [58.0, deckY - 0.10, 3.66], [58.0, deckY - 0.42, 3.66], '#f4cf82', 1);
  pushQuad([58.0, deckY - 0.42, -3.66], [58.0, deckY - 0.10, -3.66], [-58.0, deckY - 0.10, -3.66], [-58.0, deckY - 0.42, -3.66], '#f4cf82', 1);

  // 2) 분절형 다채로운 기하학 모자이크 컨테이너 모듈 12개 (-57.6 ~ +57.6m)
  const palette = [
    '#c84b3c', '#dca03c', '#2e7c8c', '#3c629a',
    '#4c8d6b', '#cf6e44', '#5c7a9e', '#d58c3e',
    '#34847a', '#bf4e58', '#688c52', '#3f6c96',
  ];
  const modules = 12;
  const modLen = 115.2 / modules; // 9.6m
  for (let i = 0; i < modules; i++) {
    const x0 = -57.6 + i * modLen;
    const x1 = x0 + modLen;
    // 모듈별 미세한 높낮이 및 폭 변화로 컨테이너 결합 리듬 표현
    const topY = 11.0 + (i % 3 === 1 ? 0.85 : i % 2 === 0 ? 0.35 : 0.0);
    const halfZ = 3.25 + (i % 2 === 0 ? 0.28 : 0.0);
    const baseHex = palette[i % palette.length];
    const accentHex = palette[(i + 4) % palette.length];

    // 컨테이너 외벽 본체
    addBox(buckets, x0 + 0.18, x1 - 0.18, deckY + 0.25, topY, -halfZ, halfZ, baseHex, 0);
    // 모듈 경계 어두운 철골 프레임 리브
    addBox(buckets, x0 - 0.16, x0 + 0.16, deckY + 0.2, topY + 0.18, -halfZ - 0.15, halfZ + 0.15, '#3a414a', 0);

    // 기하학 모자이크 색면 타일 (전면,후면 상하 분할 패치)
    const xm = (x0 + x1) * 0.5;
    pushQuad([x0 + 0.4, topY - 1.4, halfZ + 0.06], [x0 + 0.4, topY - 0.25, halfZ + 0.06], [xm - 0.2, topY - 0.25, halfZ + 0.06], [xm - 0.2, topY - 1.4, halfZ + 0.06], accentHex, 0);
    pushQuad([xm + 0.2, deckY + 0.55, halfZ + 0.06], [xm + 0.2, deckY + 1.65, halfZ + 0.06], [x1 - 0.4, deckY + 1.65, halfZ + 0.06], [x1 - 0.4, deckY + 0.55, halfZ + 0.06], '#e6dfd0', 0);
    pushQuad([x1 - 0.4, topY - 1.4, -halfZ - 0.06], [x1 - 0.4, topY - 0.25, -halfZ - 0.06], [xm + 0.2, topY - 0.25, -halfZ - 0.06], [xm + 0.2, topY - 1.4, -halfZ - 0.06], accentHex, 0);
    pushQuad([xm - 0.2, deckY + 0.55, -halfZ - 0.06], [xm - 0.2, deckY + 1.65, -halfZ - 0.06], [x0 + 0.4, deckY + 1.65, -halfZ - 0.06], [x0 + 0.4, deckY + 0.55, -halfZ - 0.06], '#e6dfd0', 0);

    // 매립형 조망창 프레임 및 야간 실내 갤러리 따뜻한 조명
    const wx0 = x0 + 1.6, wx1 = x1 - 1.6;
    const wy0 = deckY + 1.8, wy1 = topY - 1.65;
    addBox(buckets, wx0 - 0.18, wx1 + 0.18, wy0 - 0.15, wy1 + 0.15, halfZ - 0.04, halfZ + 0.14, '#363d46', 0);
    addBox(buckets, wx0 - 0.18, wx1 + 0.18, wy0 - 0.15, wy1 + 0.15, -halfZ - 0.14, -halfZ + 0.04, '#363d46', 0);
    pushQuad([wx0, wy0, halfZ + 0.18], [wx0, wy1, halfZ + 0.18], [wx1, wy1, halfZ + 0.18], [wx1, wy0, halfZ + 0.18], i % 2 === 0 ? '#fae2ae' : '#f5d89e', 1);
    pushQuad([wx1, wy0, -halfZ - 0.18], [wx1, wy1, -halfZ - 0.18], [wx0, wy1, -halfZ - 0.18], [wx0, wy0, -halfZ - 0.18], i % 2 === 1 ? '#fae2ae' : '#f5d89e', 1);
  }
  // 마지막 경계 리브
  addBox(buckets, 57.44, 57.76, deckY + 0.2, 11.4, -3.5, 3.5, '#3a414a', 0);

  // 3) 중앙 갤러리 고측창 지붕 크라운 (Y: 11.4 ~ 14.0m)
  addBox(buckets, -21.0, 21.0, 11.6, 13.4, -2.5, 2.5, '#d6dee6', 0);
  addBox(buckets, -22.2, 22.2, 13.4, 14.0, -3.0, 3.0, '#e6ecf2', 0);
  pushQuad([-19.8, 12.0, 2.56], [-19.8, 13.1, 2.56], [19.8, 13.1, 2.56], [19.8, 12.0, 2.56], '#fce8be', 1);
  pushQuad([19.8, 12.0, -2.56], [19.8, 13.1, -2.56], [-19.8, 13.1, -2.56], [-19.8, 12.0, -2.56], '#fce8be', 1);

  await exportBuckets(
    buckets,
    ['SuncheonDreamBridge_panel', 'SuncheonDreamBridge_glow'],
    [0.68, 0.58, 0.36],
    'public/models/heroes/suncheon-dream-bridge.glb',
    { rough: 0.42, metal: 0.26 }
  );
  console.log('Generated public/models/heroes/suncheon-dream-bridge.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildSuncheonDreamBridge();
