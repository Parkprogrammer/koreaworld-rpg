// 제주와 수원 주요 관문 랜드마크 2종 (제주국제공항 여객터미널, 수원역 역사).
// 제주국제공항 여객터미널: 제주 제주시 공항로 2, 높이 약 24m (한라산과 파도 능선형 흰 철골 지붕, 긴 유리 출입국 전면, 도로변 캐노피).
// 수원역 역사: 경기 수원시 팔달구 덕영대로 924, 높이 약 32m (선상 복합 역사, 중앙 유리 아트리움, 아이보리 실버 기하학 입면, 광장 출입구 캐노피).
// 외벽 패널 분할, 지붕 곡률, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color, Vector3 } from 'three';

function triNormal(a, b, c) {
  const ab = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const ac = new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const n = ab.cross(ac);
  const len = n.length();
  return len > 1e-6 ? [n.x / len, n.y / len, n.z / len] : [0, 1, 0];
}

async function exportBuckets(buckets, names, emissive, outPath, prefix, matOpts = {}) {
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
      .setRoughnessFactor(lit ? 0.34 : (matOpts.rough ?? 0.36))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.30))
      .setDoubleSided(true);
    if (lit) mat.setEmissiveFactor(emissive);
    const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new IndexArr(idx), 'SCALAR'));
    for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) {
      prim.setAttribute(k, attr(new Float32Array(a)));
    }
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  const tmp = mkdtempSync(join(tmpdir(), prefix));
  try {
    const file = join(tmp, 'raw.glb');
    await new NodeIO().write(file, doc);
    execFileSync('node_modules/.bin/gltf-transform', ['meshopt', file, outPath, '--level', 'medium']);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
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

// 1. 제주국제공항 여객터미널 (긴 파도 능선형 흰 철골 지붕 + 전면 유리 출입국 홀 + 도로변 캐노피)
async function buildJejuAirportTerminal() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const halfX = 72.0; // 총 길이 144m
  const halfZ = 21.0; // 총 깊이 42m
  const wallH = 16.5;
  const waveY = x => {
    const u = x / halfX; // -1 .. 1
    // 중앙 한라산 주 능선과 양 날개 파도 곡선 (17.0m ~ 24.0m)
    return 17.5 + 5.0 * Math.cos(u * Math.PI * 0.5) + 1.5 * Math.cos(u * Math.PI * 2.5);
  };

  // 1) 본체 여객터미널 기단 및 유리 커튼월
  addBox(buckets, -halfX, halfX, 0, 3.8, -halfZ, halfZ, '#c8ced4', 0);
  addBox(buckets, -halfX + 0.4, halfX - 0.4, 3.8, wallH, -halfZ + 0.4, halfZ - 0.4, '#366b86', 0);

  // 도로변(+Z) 및 주기장 쪽(-Z) 수직 철골 기둥과 따뜻한 터미널 조명 창
  const bays = 18;
  const dx = (halfX * 2) / bays;
  for (let i = 0; i <= bays; i++) {
    const x = -halfX + i * dx;
    const h = waveY(x);
    addBox(buckets, x - 0.34, x + 0.34, 0, h - 0.4, halfZ - 0.36, halfZ + 0.36, '#e2e8ee', 0);
    addBox(buckets, x - 0.34, x + 0.34, 0, h - 0.4, -halfZ - 0.36, -halfZ + 0.36, '#cdd5dd', 0);

    if (i < bays) {
      const x0 = x + 0.5, x1 = x + dx - 0.5;
      const hm = waveY((x0 + x1) * 0.5);
      const litFront = i >= 2 && i <= 15;
      pushQuad([x0, 4.6, halfZ + 0.1], [x0, 13.8, halfZ + 0.1], [x1, 13.8, halfZ + 0.1], [x1, 4.6, halfZ + 0.1], litFront ? '#f3e1ba' : '#3e7692', litFront ? 1 : 0);
      pushQuad([x1, 4.6, -halfZ - 0.1], [x1, 13.2, -halfZ - 0.1], [x0, 13.2, -halfZ - 0.1], [x0, 4.6, -halfZ - 0.1], (i % 2 === 0) ? '#ecd9b2' : '#326079', (i % 2 === 0) ? 1 : 0);
      // 지붕 아래 상부 채광 유리
      pushQuad([x0, 14.4, halfZ + 0.05], [x0, hm - 1.1, halfZ + 0.05], [x1, hm - 1.1, halfZ + 0.05], [x1, 14.4, halfZ + 0.05], '#4982a0', 0);
    }
  }

  // 2) 파도 능선형 흰 철골 지붕 (폭 152m, 깊이 50m 돌출)
  const rHalfZ = halfZ + 4.5;
  const segs = 18;
  const rDx = ((halfX + 4.0) * 2) / segs;
  for (let i = 0; i < segs; i++) {
    const x0 = -(halfX + 4.0) + i * rDx;
    const x1 = x0 + rDx;
    const y0 = waveY(Math.max(-halfX, Math.min(halfX, x0)));
    const y1 = waveY(Math.max(-halfX, Math.min(halfX, x1)));
    const shade = i % 2 === 0 ? '#eaedf0' : '#dce2e8';
    pushQuad([x0, y0, rHalfZ], [x0, y0, -rHalfZ], [x1, y1, -rHalfZ], [x1, y1, rHalfZ], shade, 0);
    // 도로변(+Z) 처마 테두리와 야간 라인 조명
    pushQuad([x0, y0 - 1.05, rHalfZ], [x0, y0, rHalfZ], [x1, y1, rHalfZ], [x1, y1 - 1.05, rHalfZ], '#c8d2dc', 0);
    pushQuad([x0, y0 - 0.88, rHalfZ + 0.08], [x0, y0 - 0.44, rHalfZ + 0.08], [x1, y1 - 0.44, rHalfZ + 0.08], [x1, y1 - 0.88, rHalfZ + 0.08], '#dff1fc', 1);
    // 주기장 쪽(-Z) 처마 테두리
    pushQuad([x1, y1 - 1.05, -rHalfZ], [x1, y1, -rHalfZ], [x0, y0, -rHalfZ], [x0, y0 - 1.05, -rHalfZ], '#bcc7d1', 0);
  }

  // 3) 도로변 승하차 캔틸레버 캐노피 (+Z 돌출)
  addBox(buckets, -58.0, 58.0, 5.6, 6.9, halfZ, halfZ + 8.5, '#dfe5ec', 0);
  pushQuad([-57.5, 5.8, halfZ + 8.6], [-57.5, 6.5, halfZ + 8.6], [57.5, 6.5, halfZ + 8.6], [57.5, 5.8, halfZ + 8.6], '#f5e2ba', 1);
  for (let k = -3; k <= 3; k++) {
    const cx = k * 18.0;
    addBox(buckets, cx - 0.5, cx + 0.5, 0, 5.6, halfZ + 6.8, halfZ + 7.8, '#b2bcc6', 0);
  }

  await exportBuckets(
    buckets,
    ['JejuAirportTerminal_panel', 'JejuAirportTerminal_glow'],
    [0.64, 0.62, 0.54],
    'public/models/heroes/jeju-airport-terminal.glb',
    'jeju-airport-terminal-',
    { rough: 0.35, metal: 0.30 }
  );
  console.log('Generated public/models/heroes/jeju-airport-terminal.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 수원역 역사 (32m, 선상 복합 역사 + 중앙 유리 아트리움 + 아이보리 실버 입면 + 광장 캐노피)
async function buildSuwonStation() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const halfZ = 56.0; // 총 폭 112m (선로 방향)
  const halfX = 24.0; // 총 깊이 48m
  const mainH = 27.5;
  const atriumH = 32.0;

  // 1) 좌우 복합 역사 날개 (아이보리 석재 + 실버 수평 띠)
  addBox(buckets, -halfX, halfX, 0, mainH, -halfZ, halfZ, '#dcd8cf', 0);
  // 상단 파라펫과 실버 코니스
  addBox(buckets, -halfX - 0.4, halfX + 0.4, mainH - 1.2, mainH + 0.6, -halfZ - 0.4, halfZ + 0.4, '#cfd6de', 0);
  // 중앙 돌출 유리 아트리움 매스 (-18m ~ +18m, 최고 32m)
  addBox(buckets, -halfX - 1.8, halfX + 1.8, 0, atriumH, -18.0, 18.0, '#356984', 0);
  addBox(buckets, -halfX - 2.2, halfX + 2.2, atriumH - 1.4, atriumH, -18.4, 18.4, '#dce3ea', 0);

  // 아트리움 동서 광장 전면(+X, -X) 수직 멀리온과 따뜻한 야간 아트리움 조명
  for (let i = 0; i <= 6; i++) {
    const z = -18.0 + i * 6.0;
    addBox(buckets, halfX + 1.5, halfX + 2.1, 0, atriumH - 1.4, z - 0.28, z + 0.28, '#e2e8ee', 0);
    addBox(buckets, -halfX - 2.1, -halfX - 1.5, 0, atriumH - 1.4, z - 0.28, z + 0.28, '#d0d7df', 0);
    if (i < 6) {
      const z0 = z + 0.4, z1 = z + 5.6;
      pushQuad([halfX + 1.9, 6.5, z1], [halfX + 1.9, 27.5, z1], [halfX + 1.9, 27.5, z0], [halfX + 1.9, 6.5, z0], '#f2dfb8', 1);
      pushQuad([-halfX - 1.9, 6.5, z0], [-halfX - 1.9, 27.5, z0], [-halfX - 1.9, 27.5, z1], [-halfX - 1.9, 6.5, z1], '#ead8b2', 1);
    }
  }
  // 아트리움 최상부 야간 빛 띠
  pushQuad([halfX + 2.28, atriumH - 1.0, 17.8], [halfX + 2.28, atriumH - 0.45, 17.8], [halfX + 2.28, atriumH - 0.45, -17.8], [halfX + 2.28, atriumH - 1.0, -17.8], '#e0f0fc', 1);
  pushQuad([-halfX - 2.28, atriumH - 1.0, -17.8], [-halfX - 2.28, atriumH - 0.45, -17.8], [-halfX - 2.28, atriumH - 0.45, 17.8], [-halfX - 2.28, atriumH - 1.0, 17.8], '#e0f0fc', 1);

  // 좌우 날개 기하학 베이(수평 리본 창과 야간 상가, 대합실 불빛)
  for (const [zStart, zEnd] of [[-halfZ + 2.0, -20.0], [20.0, halfZ - 2.0]]) {
    const bays = 4;
    const dz = (zEnd - zStart) / bays;
    for (let f = 0; f < 4; f++) {
      const y = 6.0 + f * 5.0;
      for (let k = 0; k < bays; k++) {
        const z0 = zStart + k * dz + 0.6, z1 = zStart + (k + 1) * dz - 0.6;
        const lit = (f + k) % 2 === 0 ? 1 : 0;
        pushQuad([halfX + 0.15, y, z1], [halfX + 0.15, y + 3.0, z1], [halfX + 0.15, y + 3.0, z0], [halfX + 0.15, y, z0], lit ? '#f0dcb4' : '#396b85', lit);
        pushQuad([-halfX - 0.15, y, z0], [-halfX - 0.15, y + 3.0, z0], [-halfX - 0.15, y + 3.0, z1], [-halfX - 0.15, y, z1], lit ? '#ead6ae' : '#346078', lit);
      }
    }
    // 날개 상단 야간 테두리 선
    pushQuad([halfX + 0.46, mainH - 0.9, zEnd], [halfX + 0.46, mainH - 0.45, zEnd], [halfX + 0.46, mainH - 0.45, zStart], [halfX + 0.46, mainH - 0.9, zStart], '#e8f2fa', 1);
  }

  // 2) 동측 광장 전면 출입구 캐노피 (+X 돌출)
  addBox(buckets, halfX + 1.8, halfX + 9.5, 5.8, 7.2, -26.0, 26.0, '#dce2e8', 0);
  pushQuad([halfX + 9.6, 6.0, 25.5], [halfX + 9.6, 6.7, 25.5], [halfX + 9.6, 6.7, -25.5], [halfX + 9.6, 6.0, -25.5], '#f5e2ba', 1);
  for (const cz of [-22.0, -7.5, 7.5, 22.0]) {
    addBox(buckets, halfX + 7.8, halfX + 8.8, 0, 5.8, cz - 0.5, cz + 0.5, '#aeb8c2', 0);
  }

  await exportBuckets(
    buckets,
    ['SuwonStation_panel', 'SuwonStation_glow'],
    [0.64, 0.60, 0.50],
    'public/models/heroes/suwon-station.glb',
    'suwon-station-',
    { rough: 0.38, metal: 0.24 }
  );
  console.log('Generated public/models/heroes/suwon-station.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildJejuAirportTerminal();
await buildSuwonStation();
