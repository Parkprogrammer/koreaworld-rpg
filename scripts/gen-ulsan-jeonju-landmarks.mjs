// 울산과 전주 지역 랜드마크 2종 (울산대교 전망대, 전주역 신역사).
// 울산대교 전망대: 울산 동구 화정산 정상, 높이 약 63m (원통형 전망 타워, 캔틸레버 원형 전망대 포드, 옥상 첨탑, 야간 조명).
// 전주역 신역사: 전북 전주시 덕진구, 높이 약 20m (전통 한옥 팔작지붕 기와, 목조 처마와 기둥, 전면 유리 대합실, 광장 캐노피).
// 외벽 패널 분할, 지붕 곡률, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.34 : (matOpts.rough ?? 0.38))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.24))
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

function addFrustum(buckets, y0, y1, r0, r1, seg, hex, lit = 0, capTop = false) {
  const c = new Color(hex).toArray();
  for (let i = 0; i < seg; i++) {
    const a0 = (i / seg) * Math.PI * 2;
    const a1 = ((i + 1) / seg) * Math.PI * 2;
    const p00 = [Math.cos(a0) * r0, y0, Math.sin(a0) * r0];
    const p10 = [Math.cos(a1) * r0, y0, Math.sin(a1) * r0];
    const p11 = [Math.cos(a1) * r1, y1, Math.sin(a1) * r1];
    const p01 = [Math.cos(a0) * r1, y1, Math.sin(a0) * r1];
    buckets[lit].push([[p00, p01, p11, p10], null, c]);
    if (capTop && r1 > 0.05) {
      buckets[lit].push([[[0, y1, 0], p11, p01], null, c]);
    }
  }
}

// 1. 울산대교 전망대 (63m, 원통형 콘크리트/유리 타워 + 캔틸레버 전망 포드 + 첨탑)
async function buildUlsanBridgeObservatory() {
  const buckets = [[], []];
  const seg = 16;

  // 1) 하부 원형 전시 기단 (0 ~ 7.5m)
  addFrustum(buckets, 0, 2.2, 11.8, 11.6, seg, '#b8bec4', 0);
  addFrustum(buckets, 2.2, 6.4, 11.2, 11.2, seg, '#346680', 0);
  addFrustum(buckets, 6.4, 7.5, 11.8, 11.4, seg, '#d8dfe6', 0, true);
  // 기단 입구 따뜻한 야간 조명 띠
  addFrustum(buckets, 2.8, 5.6, 11.35, 11.35, seg, '#f3dfb8', 1);

  // 2) 원통형 콘크리트/철골 주 타워 샤프트 (7.5 ~ 41.5m)
  addFrustum(buckets, 7.5, 41.5, 5.2, 4.6, seg, '#cfd5dc', 0);
  // 8개의 수직 외장 리브와 야간 수직 빛줄기
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x0 = Math.cos(a) * 5.05, z0 = Math.sin(a) * 5.05;
    const x1 = Math.cos(a) * 4.55, z1 = Math.sin(a) * 4.55;
    const tx = -Math.sin(a) * 0.28, tz = Math.cos(a) * 0.28;
    buckets[0].push([[[x0 - tx, 7.5, z0 - tz], [x1 - tx, 41.5, z1 - tz], [x1 + tx, 41.5, z1 + tz], [x0 + tx, 7.5, z0 + tz]], null, new Color('#e2e8ee').toArray()]);
    if (i % 2 === 0) {
      buckets[1].push([[[x0 * 1.04 - tx * 0.4, 10.0, z0 * 1.04 - tz * 0.4], [x1 * 1.04 - tx * 0.4, 40.5, z1 * 1.04 - tz * 0.4], [x1 * 1.04 + tx * 0.4, 40.5, z1 * 1.04 + tz * 0.4], [x0 * 1.04 + tx * 0.4, 10.0, z0 * 1.04 + tz * 0.4]], null, new Color('#d6ecfa').toArray()]);
    }
  }

  // 3) 캔틸레버 원형 전망대 포드 (41.5 ~ 53.0m)
  addFrustum(buckets, 41.5, 44.2, 4.7, 10.4, seg, '#cad2da', 0); // 하부 콘형 캔틸레버
  addFrustum(buckets, 44.2, 45.2, 10.7, 10.7, seg, '#e4eaf0', 0); // 전망층 바닥 링
  addFrustum(buckets, 45.2, 50.6, 10.1, 10.4, seg, '#366f8d', 0); // 360도 파노라마 유리
  addFrustum(buckets, 45.8, 49.8, 10.35, 10.55, seg, '#f5e1b6', 1); // 전망실 야간 내부 조명
  addFrustum(buckets, 50.6, 52.6, 11.0, 10.6, seg, '#e4eaf0', 0, true); // 상부 처마 링
  addFrustum(buckets, 51.0, 51.9, 11.12, 11.08, seg, '#d8f0fc', 1); // 야간 상부 링 조명

  // 4) 야외 옥상 데크 및 63m 첨탑 마스트 (52.6 ~ 63.0m)
  addFrustum(buckets, 52.6, 55.6, 5.2, 4.4, seg, '#b8c2cc', 0, true);
  addFrustum(buckets, 55.6, 62.2, 0.75, 0.22, 8, '#dce3ea', 0, true);
  addFrustum(buckets, 62.0, 63.0, 0.35, 0.12, 8, '#ff9868', 1, true); // 항공/야간 비콘

  await exportBuckets(
    buckets,
    ['UlsanBridgeObservatory_panel', 'UlsanBridgeObservatory_glow'],
    [0.64, 0.60, 0.50],
    'public/models/heroes/ulsan-bridge-observatory.glb',
    { rough: 0.36, metal: 0.28 }
  );
  console.log('Generated public/models/heroes/ulsan-bridge-observatory.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// Jeonju Station: see scripts/gen-jeonju-station-hanok.mjs

await buildUlsanBridgeObservatory();
