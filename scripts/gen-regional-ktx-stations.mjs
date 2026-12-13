// 주요 지방 KTX 역사 랜드마크 2종 (부산역 KTX 역사, 대전역 철도기관사옥).
// 부산역 KTX 역사: 부산 동구 중앙대로 206, 높이 약 28m (물결형 아치 지붕, 전면 유리 대합실 커튼월, 광장 캐노피).
// 대전역 철도기관사옥: 대전 동구 중앙로 240, 지상 28층, 높이 약 150m (쌍둥이 곡면 유리 타워, 공중 연결브리지, 크라운).
// 외벽 패널 분할, 아치 곡률, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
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
      .setRoughnessFactor(lit ? 0.34 : (matOpts.rough ?? 0.38))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.28))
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
  q([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]); // +Z
  q([x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0]); // -Z
  q([x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]); // +X
  q([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]); // -X
  q([x0, y1, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1]); // +Y
}

// 1. 부산역 KTX 역사 (물결형 아치 지붕 + 광장 전면 유리 커튼월 + 야간 캐노피)
async function buildBusanStationKtx() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const halfZ = 48.0; // 총 길이 96m
  const halfX = 17.0; // 총 깊이 34m
  const wallH = 19.5;
  const roofH = z => {
    const u = z / halfZ; // -1 .. 1
    // 부산역의 상징인 중앙 아치와 양쪽 물결 곡선 지붕 (19.5m ~ 28.0m)
    return 20.5 + 7.5 * Math.cos(u * Math.PI * 0.5) + 1.4 * Math.cos(u * Math.PI * 2.0) * (1 - Math.abs(u) * 0.4);
  };

  // 1) 본체 대합실 유리 커튼월 및 측면 석재 기단
  addBox(buckets, -halfX, halfX, 0, 4.2, -halfZ, halfZ, '#bfc6ce', 0);
  addBox(buckets, -halfX + 0.4, halfX - 0.4, 4.2, wallH, -halfZ + 0.4, halfZ - 0.4, '#346883', 0);

  // 광장 쪽(-X) 및 승강장 쪽(+X) 유리 커튼월 수직 멀리온과 야간 대합실 불빛
  const bays = 16;
  const dz = (halfZ * 2) / bays;
  for (let i = 0; i <= bays; i++) {
    const z = -halfZ + i * dz;
    const h = roofH(z);
    // 수직 은색 철골 기둥 (양쪽 입면)
    addBox(buckets, -halfX - 0.35, -halfX + 0.35, 0, h - 0.5, z - 0.3, z + 0.3, '#dce3ea', 0);
    addBox(buckets, halfX - 0.35, halfX + 0.35, 0, h - 0.5, z - 0.3, z + 0.3, '#c8d0d8', 0);

    if (i < bays) {
      const z0 = z + 0.45, z1 = z + dz - 0.45;
      const hm = roofH((z0 + z1) * 0.5);
      // 대합실 상부 밝은 야간 실내 조명 창
      const litMain = i >= 3 && i <= 12;
      pushQuad([-halfX - 0.1, 5.2, z0], [-halfX - 0.1, 14.5, z0], [-halfX - 0.1, 14.5, z1], [-halfX - 0.1, 5.2, z1], litMain ? '#f2dfb8' : '#3d7490', litMain ? 1 : 0);
      pushQuad([halfX + 0.1, 5.2, z1], [halfX + 0.1, 13.5, z1], [halfX + 0.1, 13.5, z0], [halfX + 0.1, 5.2, z0], (i % 2 === 0) ? '#ead7b0' : '#315e76', (i % 2 === 0) ? 1 : 0);
      // 아치 아래 삼각 상부 채광 유리
      pushQuad([-halfX - 0.05, 15.0, z0], [-halfX - 0.05, hm - 1.2, z0], [-halfX - 0.05, hm - 1.2, z1], [-halfX - 0.05, 15.0, z1], '#467f9c', 0);
    }
  }

  // 2) 물결형 대형 철골 아치 지붕 (길이 102m, 폭 42m 돌출 처마)
  const rHalfX = halfX + 4.5;
  const segs = 16;
  const rDz = ((halfZ + 3.0) * 2) / segs;
  for (let i = 0; i < segs; i++) {
    const z0 = -(halfZ + 3.0) + i * rDz;
    const z1 = z0 + rDz;
    const y0 = roofH(Math.max(-halfZ, Math.min(halfZ, z0)));
    const y1 = roofH(Math.max(-halfZ, Math.min(halfZ, z1)));
    const shade = i % 2 === 0 ? '#e3e9ef' : '#d5dde5';
    // 지붕 상면
    pushQuad([-rHalfX, y0, z0], [-rHalfX, y1, z1], [rHalfX, y1, z1], [rHalfX, y0, z0], shade, 0);
    // 광장 쪽(-X) 처마 테두리와 야간 은은한 라인 조명
    pushQuad([-rHalfX, y0 - 1.1, z0], [-rHalfX, y0, z0], [-rHalfX, y1, z1], [-rHalfX, y1 - 1.1, z1], '#c2ccd6', 0);
    pushQuad([-rHalfX - 0.08, y0 - 0.9, z0], [-rHalfX - 0.08, y0 - 0.45, z0], [-rHalfX - 0.08, y1 - 0.45, z1], [-rHalfX - 0.08, y1 - 0.9, z1], '#d9eefc', 1);
    // 승강장 쪽(+X) 처마 테두리
    pushQuad([rHalfX, y1 - 1.1, z1], [rHalfX, y1, z1], [rHalfX, y0, z0], [rHalfX, y0 - 1.1, z0], '#b8c3cd', 0);
  }

  // 3) 부산역 광장 전면 2층 데크 캐노피 (-X 돌출)
  addBox(buckets, -halfX - 8.5, -halfX, 6.2, 7.6, -34.0, 34.0, '#d8dfe6', 0);
  pushQuad([-halfX - 8.6, 6.4, -33.5], [-halfX - 8.6, 7.1, -33.5], [-halfX - 8.6, 7.1, 33.5], [-halfX - 8.6, 6.4, 33.5], '#f5e2ba', 1);
  // 캐노피 지지 기둥 5개
  for (let k = -2; k <= 2; k++) {
    const cz = k * 14.0;
    addBox(buckets, -halfX - 7.8, -halfX - 6.6, 0, 6.2, cz - 0.55, cz + 0.55, '#aeb8c2', 0);
  }

  await exportBuckets(
    buckets,
    ['BusanStationKtx_panel', 'BusanStationKtx_glow'],
    [0.64, 0.62, 0.54],
    'public/models/heroes/busan-station-ktx.glb',
    'busan-station-ktx-',
    { rough: 0.36, metal: 0.32 }
  );
  console.log('Generated public/models/heroes/busan-station-ktx.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 대전역 철도기관사옥 (150m, 쌍둥이 곡면 유리 타워 + 공중 연결브리지 + 야간 크라운)
async function buildDaejeonKorailTowers() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };
  const pushTri = (a, b, c, hex, lit = 0) => {
    buckets[lit].push([[a, b, c], null, new Color(hex).toArray()]);
  };

  const glass = ['#336885', '#3d7694', '#2c5c76', '#4682a1'];
  const silver = '#dde3ea';
  const darkBand = '#20323f';

  // 1) 두 타워를 잇는 공통 저층부 포디엄 (0 ~ 20m, 폭 76m x 깊이 28m)
  addBox(buckets, -14.0, 14.0, 0, 20.0, -38.0, 38.0, '#c8ced4', 0);
  addBox(buckets, -14.3, 14.3, 18.6, 20.4, -38.3, 38.3, silver, 0);
  // 포디엄 로비 유리와 야간 조명 띠
  pushQuad([-14.15, 3.0, -36.0], [-14.15, 16.5, -36.0], [-14.15, 16.5, 36.0], [-14.15, 3.0, 36.0], '#2c566d', 0);
  pushQuad([14.15, 3.0, 36.0], [14.15, 16.5, 36.0], [14.15, 16.5, -36.0], [14.15, 3.0, -36.0], '#2c566d', 0);
  pushQuad([-14.38, 19.0, -37.5], [-14.38, 19.8, -37.5], [-14.38, 19.8, 37.5], [-14.38, 19.0, 37.5], '#f2dfb8', 1);
  pushQuad([14.38, 19.0, 37.5], [14.38, 19.8, 37.5], [14.38, 19.8, -37.5], [14.38, 19.0, -37.5], '#f2dfb8', 1);

  // 2) 공중 연결 스카이브리지 (64m ~ 74m, 두 타워 사이)
  addBox(buckets, -9.5, 9.5, 64.0, 74.0, -10.5, 10.5, '#3b7391', 0);
  addBox(buckets, -9.8, 9.8, 63.4, 64.5, -10.5, 10.5, silver, 0);
  addBox(buckets, -9.8, 9.8, 73.5, 74.6, -10.5, 10.5, silver, 0);
  pushQuad([-9.65, 65.5, -9.8], [-9.65, 72.2, -9.8], [-9.65, 72.2, 9.8], [-9.65, 65.5, 9.8], '#e8f4fc', 1);
  pushQuad([9.65, 65.5, 9.8], [9.65, 72.2, 9.8], [9.65, 72.2, -9.8], [9.65, 65.5, -9.8], '#e8f4fc', 1);

  // 3) 쌍둥이 곡면 날개 타워 2동 (북동 z = -22, 남동 z = +22, 20m ~ 150m)
  const wingSegs = 8;
  const towerRing = (cz, y, sideSign) => {
    const t = Math.max(0, Math.min(1, (y - 20) / 130));
    const rx = 12.8 * (1 - 0.14 * t);
    const rz = 13.5 * (1 - 0.10 * t);
    const pts = [];
    for (let i = 0; i < wingSegs; i++) {
      const a = (i / wingSegs) * Math.PI * 2;
      // 바깥쪽 날개가 살짝 길게 뻗는 곡면 단면
      const stretch = Math.sin(a) * sideSign > 0 ? 1.15 : 0.92;
      pts.push([Math.cos(a) * rx, y, cz + Math.sin(a) * rz * stretch]);
    }
    return pts;
  };

  const tiers = [
    [20, 76, 0],
    [76, 82, 1], // 중간 기계실 루버 대역
    [82, 138, 2],
    [138, 150, 3], // 최상부 경사 유리 크라운
  ];

  for (const [tiTower, cz, sideSign] of [[0, -22.5, -1], [1, 22.5, 1]]) {
    for (const [y0, y1, ti] of tiers) {
      const r0 = towerRing(cz, y0, sideSign);
      const r1 = towerRing(cz, y1, sideSign);
      const isMech = ti === 1;
      const isCrown = ti === 3;

      for (let i = 0; i < wingSegs; i++) {
        const j = (i + 1) % wingSegs;
        // 최상층 크라운은 바깥쪽 날개가 더 높게 솟는 비대칭 경사
        const liftI = isCrown ? (Math.sin((i / wingSegs) * Math.PI * 2) * sideSign > 0 ? 0 : -4.5) : 0;
        const liftJ = isCrown ? (Math.sin((j / wingSegs) * Math.PI * 2) * sideSign > 0 ? 0 : -4.5) : 0;
        const a0 = r0[i], b0 = r0[j];
        const a1 = [r1[i][0], r1[i][1] + liftI, r1[i][2]];
        const b1 = [r1[j][0], r1[j][1] + liftJ, r1[j][2]];

        const hex = isMech ? darkBand : isCrown ? '#437d9c' : glass[(i + tiTower) % glass.length];
        pushQuad(a0, a1, b1, b0, hex, 0);

        const lerp3 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
        const out = (p, d) => {
          const dx = p[0], dz = p[2] - cz, l = Math.hypot(dx, dz) || 1;
          return [p[0] + (dx / l) * d, p[1], p[2] + (dz / l) * d];
        };

        // 수직 은색 핀
        if (i % 2 === 0) {
          const oa0 = out(a0, 0.25), oa1 = out(a1, 0.25);
          pushQuad(oa0, oa1, lerp3(oa1, out(b1, 0.25), 0.08), lerp3(oa0, out(b0, 0.25), 0.08), silver, 0);
        }

        // 기준층 수평 스팬드럴과 야간 사무실 불빛
        if (!isMech && !isCrown) {
          const steps = 4;
          for (let s = 1; s < steps; s++) {
            const t0 = s / steps, t1 = t0 + 0.025;
            const l0 = out(lerp3(a0, a1, t0), 0.2), r0p = out(lerp3(b0, b1, t0), 0.2);
            const l1 = out(lerp3(a0, a1, t1), 0.2), r1p = out(lerp3(b0, b1, t1), 0.2);
            pushQuad(l0, l1, r1p, r0p, '#ccd5de', 0);

            const hash = (i * 7 + ti * 11 + s * 5 + tiTower * 3) % 9;
            if (hash < 3) {
              const yb0 = t0 + 0.04, yb1 = t0 + 0.14;
              const g0 = out(lerp3(a0, a1, yb0), 0.16), g1 = out(lerp3(b0, b1, yb0), 0.16);
              const g2 = out(lerp3(b0, b1, yb1), 0.16), g3 = out(lerp3(a0, a1, yb1), 0.16);
              pushQuad(g0, g3, g2, g1, hash === 0 ? '#d8eef9' : '#f1dfb8', 1);
            }
          }
        }

        if (isCrown) {
          // 최상층 발광 크라운 라인
          const c0 = out(lerp3(a0, a1, 0.72), 0.22), c1 = out(lerp3(b0, b1, 0.72), 0.22);
          const c2 = out(lerp3(b0, b1, 0.90), 0.22), c3 = out(lerp3(a0, a1, 0.90), 0.22);
          pushQuad(c0, c3, c2, c1, '#d8eefc', 1);
        }
      }
    }

    // 타워 지붕 캡
    const topR = towerRing(cz, 150, sideSign).map((p, i) => [
      p[0], p[1] + (Math.sin((i / wingSegs) * Math.PI * 2) * sideSign > 0 ? 0 : -4.5), p[2]
    ]);
    const capC = [0, 147.8, cz];
    for (let i = 0; i < wingSegs; i++) {
      pushTri(capC, topR[i], topR[(i + 1) % wingSegs], '#a4b2be', 0);
    }
  }

  await exportBuckets(
    buckets,
    ['DaejeonKorailTowers_panel', 'DaejeonKorailTowers_glow'],
    [0.62, 0.66, 0.62],
    'public/models/heroes/daejeon-korail-towers.glb',
    'daejeon-korail-towers-',
    { rough: 0.34, metal: 0.30 }
  );
  console.log('Generated public/models/heroes/daejeon-korail-towers.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildBusanStationKtx();
await buildDaejeonKorailTowers();
