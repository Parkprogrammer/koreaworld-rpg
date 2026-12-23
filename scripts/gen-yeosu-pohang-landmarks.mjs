// 포항 해안 조형 랜드마크 (포항 스페이스 워크).
// 포항 스페이스 워크: 경북 포항시 환호공원, 높이 약 25m (롤러코스터형 곡선 은색 강철 스카이워크, 수직 강철 지지 기둥, 야간 LED 난간 조명).
// 곡선 궤적, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.32))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.55))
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

// 1. 여수엑스포 빅오: scripts/gen-yeosu-expo-big-o.mjs

// 2. 포항 스페이스 워크 (25m, 환호공원 롤러코스터형 곡선 은색 강철 스카이워크)
async function buildPohangSpaceWalk() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  // 대칭 3D 곡선 스카이워크 궤적 (x: -29..29m, z: -24..24m, y: 2.8..25.0m)
  const N = 48;
  const trackPt = t => {
    const a = t * Math.PI * 2;
    const x = 28.0 * Math.sin(a) + 4.5 * Math.sin(3 * a);
    const z = 22.0 * Math.cos(a) - 3.5 * Math.cos(2 * a);
    // 두 개의 높은 아치 정점(최고 24.4m, 난간 포함 25.0m)과 진입 저점(2.8m)
    const y = 12.6 + 8.8 * Math.sin(2 * a - Math.PI * 0.5) + 3.0 * Math.cos(a);
    return [x, Math.max(2.6, Math.min(23.8, y)), z];
  };

  const pts = Array.from({ length: N }, (_, i) => trackPt(i / N));
  const halfW = 1.25; // 보행로 폭 2.5m
  const deckH = 0.65;
  const railH = 1.15;

  for (let i = 0; i < N; i++) {
    const p0 = pts[i], p1 = pts[(i + 1) % N];
    const pPrev = pts[(i - 1 + N) % N], pNext = pts[(i + 2) % N];

    const sideDir = (a, b) => {
      const dx = b[0] - a[0], dz = b[2] - a[2];
      const len = Math.hypot(dx, dz) || 1;
      return [-dz / len, dx / len];
    };
    const [sx0, sz0] = sideDir(pPrev, p1);
    const [sx1, sz1] = sideDir(p0, pNext);

    const L0 = [p0[0] + sx0 * halfW, p0[1], p0[2] + sz0 * halfW];
    const R0 = [p0[0] - sx0 * halfW, p0[1], p0[2] - sz0 * halfW];
    const L1 = [p1[0] + sx1 * halfW, p1[1], p1[2] + sz1 * halfW];
    const R1 = [p1[0] - sx1 * halfW, p1[1], p1[2] - sz1 * halfW];

    const L0b = [L0[0], L0[1] - deckH, L0[2]];
    const R0b = [R0[0], R0[1] - deckH, R0[2]];
    const L1b = [L1[0], L1[1] - deckH, L1[2]];
    const R1b = [R1[0], R1[1] - deckH, R1[2]];

    const L0r = [L0[0], L0[1] + railH, L0[2]];
    const R0r = [R0[0], R0[1] + railH, R0[2]];
    const L1r = [L1[0], L1[1] + railH, L1[2]];
    const R1r = [R1[0], R1[1] + railH, R1[2]];

    // 보행 데크 상면 및 좌우 은색 강철 거더 측면
    pushQuad(L0, L1, R1, R0, i % 2 === 0 ? '#dce3ea' : '#cfd7e0', 0);
    pushQuad(L0b, L0, L1, L1b, '#b6c1cc', 0);
    pushQuad(R1b, R1, R0, R0b, '#b6c1cc', 0);

    // 따뜻한 야간 LED 난간 조명 띠 (양쪽 상부 난간)
    const L0g = [L0[0], L0[1] + railH - 0.25, L0[2]];
    const L1g = [L1[0], L1[1] + railH - 0.25, L1[2]];
    const R0g = [R0[0], R0[1] + railH - 0.25, R0[2]];
    const R1g = [R1[0], R1[1] + railH - 0.25, R1[2]];
    pushQuad(L0g, L0r, L1r, L1g, '#f5e0b4', 1);
    pushQuad(R1g, R1r, R0r, R0g, '#f5e0b4', 1);

    // 수직 강철 지지 기둥 (4칸 간격으로 지면 y=0까지)
    if (i % 4 === 0) {
      const cx = p0[0], cz = p0[2], topY = p0[1] - deckH * 0.5;
      addBox(buckets, cx - 0.38, cx + 0.38, 0, topY, cz - 0.38, cz + 0.38, '#aeb8c2', 0);
    }
  }

  // 중앙 롤러코스터 수직 루프 아치 포인트 (스페이스 워크 특유의 수직 루프 조형, 최고 25.0m)
  const loopSeg = 16, loopR = 6.2, loopCy = 18.8;
  for (let i = 0; i < loopSeg; i++) {
    const a0 = (i / loopSeg) * Math.PI * 2;
    const a1 = ((i + 1) / loopSeg) * Math.PI * 2;
    const x0 = Math.cos(a0) * loopR, y0 = loopCy + Math.sin(a0) * loopR;
    const x1 = Math.cos(a1) * loopR, y1 = loopCy + Math.sin(a1) * loopR;
    pushQuad([x0, y0, -0.9], [x1, y1, -0.9], [x1, y1, 0.9], [x0, y0, 0.9], '#e2e8ee', 0);
    pushQuad([x0 * 1.03, loopCy + Math.sin(a0) * loopR * 1.03, 0.95], [x1 * 1.03, loopCy + Math.sin(a1) * loopR * 1.03, 0.95], [x1 * 0.97, loopCy + Math.sin(a1) * loopR * 0.97, 0.95], [x0 * 0.97, loopCy + Math.sin(a0) * loopR * 0.97, 0.95], '#f5e0b4', 1);
  }
  addBox(buckets, -0.5, 0.5, 0, loopCy - loopR + 0.5, -0.5, 0.5, '#aeb8c2', 0);

  await exportBuckets(
    buckets,
    ['PohangSpaceWalk_panel', 'PohangSpaceWalk_glow'],
    [0.68, 0.58, 0.42],
    'public/models/heroes/pohang-space-walk.glb',
    { rough: 0.28, metal: 0.62 }
  );
  console.log('Generated public/models/heroes/pohang-space-walk.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}
await buildPohangSpaceWalk();
