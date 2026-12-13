// 인천 송도 대표 랜드마크 2종 (포스코타워 송도, 송도 트라이보울).
// 포스코타워 송도: 인천 연수구 컨벤시아대로 165, 지상 68층, 높이 305m (전국 Overture/OSM 6각형 외곽선 기반).
// 송도 트라이보울: 인천 연수구 인천타워대로 250, 높이 약 18m (수변 반사지 위 3개의 역원뿔형 금속 보울 파빌리온).
// 외벽 패널 분할, 테이퍼 비례, 야간 조명, 트라이보울 곡면 비례는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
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

// 1. 포스코타워 송도 (305m, 68층, 다면 테이퍼 유리 마천루)
async function buildPoscoTowerSongdo() {
  // 전국 Overture/OSM 외곽선 (kr:-59,39, h=305m)
  const rawPts = [
    [-29440.0, 19632.0],
    [-29453.7, 19627.7],
    [-29486.4, 19667.9],
    [-29483.1, 19681.1],
    [-29441.0, 19702.4],
    [-29417.3, 19675.0],
  ];
  const n = rawPts.length;
  const ox = rawPts.reduce((s, p) => s + p[0], 0) / n;
  const oz = rawPts.reduce((s, p) => s + p[1], 0) / n;
  // 중심 기준 로컬 좌표 (시계/반시계 정렬)
  const ring = rawPts.map(([x, z]) => [x - ox, z - oz]);
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [x0, z0] = ring[i], [x1, z1] = ring[(i + 1) % n];
    area += (x0 * z1 - x1 * z0) / 2;
  }
  if (area < 0) ring.reverse();

  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };
  const pushTri = (a, b, c, hex, lit = 0) => {
    buckets[lit].push([[a, b, c], null, new Color(hex).toArray()]);
  };

  // 높이별 단면 스케일 및 살짝 비틀린 테이퍼(포스코타워 송도의 날렵한 쐐기형 실루엣)
  const scaleAt = y => {
    if (y <= 18) return 0.96;
    const t = Math.min(1, (y - 18) / (305 - 18));
    return 0.96 * (1 - 0.56 * Math.pow(t, 1.08));
  };
  const shiftAt = y => {
    const t = Math.max(0, Math.min(1, y / 305));
    return [t * 4.5, -t * 3.5]; // 상부로 갈수록 한쪽으로 모이는 비대칭 테이퍼
  };
  const ringAt = (y, outOff = 0) => {
    const s = scaleAt(y);
    const [sx, sz] = shiftAt(y);
    return ring.map(([x, z]) => {
      const len = Math.hypot(x, z) || 1;
      return [x * s + sx + (x / len) * outOff, y, z * s + sz + (z / len) * outOff];
    });
  };

  const glass = ['#366985', '#427896', '#2e5c76', '#4a83a1', '#32637d', '#3e728f'];
  const silver = '#d8e0e8';
  const darkBand = '#213340';
  const tiers = [
    [0, 18, 0],
    [18, 112, 1],
    [112, 119, 2], // 중간 기계실 루버 대역 1
    [119, 208, 3],
    [208, 215, 4], // 중간 기계실 루버 대역 2
    [215, 286, 5],
    [286, 305, 6], // 최상부 경사 유리 크라운
  ];

  for (const [y0, y1, ti] of tiers) {
    const r0 = ringAt(y0);
    const r1 = ringAt(y1);
    const isMech = ti === 2 || ti === 4;
    const isCrown = ti === 6;
    const isPodium = ti === 0;

    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a0 = r0[i], b0 = r0[j], b1 = r1[j], a1 = r1[i];
      const colHex = isMech ? darkBand : isPodium ? '#2a4d61' : isCrown ? '#3f7694' : glass[i % glass.length];
      pushQuad(a0, a1, b1, b0, colHex, 0);

      // 모서리 은색 수직 리브(날렵한 테이퍼 윤곽 강조)
      const o0 = ringAt(y0, 0.35), o1 = ringAt(y1, 0.35);
      const lerp3 = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t];
      pushQuad(o0[i], o1[i], lerp3(o1[i], o1[j], 0.04), lerp3(o0[i], o0[j], 0.04), silver, 0);

      // 층간 수평 은색 스팬드럴과 야간 오피스, 호텔 창 불빛
      if (!isMech && !isCrown && !isPodium) {
        const steps = ti === 1 ? 6 : ti === 3 ? 6 : 5;
        for (let s = 1; s < steps; s++) {
          const t0 = s / steps, t1 = t0 + 0.015;
          const pL0 = lerp3(o0[i], o1[i], t0), pR0 = lerp3(o0[j], o1[j], t0);
          const pL1 = lerp3(o0[i], o1[i], t1), pR1 = lerp3(o0[j], o1[j], t1);
          pushQuad(pL0, pL1, pR1, pR0, '#c6d0da', 0);

          // 야간 불빛 창문 띠
          for (let k = 0; k < 3; k++) {
            const hash = (i * 11 + ti * 7 + s * 13 + k * 5) % 11;
            if (hash < 3) {
              const u0 = 0.08 + k * 0.29, u1 = u0 + 0.22;
              const yb0 = t0 + 0.03, yb1 = t0 + 0.11;
              const q00 = lerp3(lerp3(o0[i], o1[i], yb0), lerp3(o0[j], o1[j], yb0), u0);
              const q10 = lerp3(lerp3(o0[i], o1[i], yb0), lerp3(o0[j], o1[j], yb0), u1);
              const q11 = lerp3(lerp3(o0[i], o1[i], yb1), lerp3(o0[j], o1[j], yb1), u1);
              const q01 = lerp3(lerp3(o0[i], o1[i], yb1), lerp3(o0[j], o1[j], yb1), u0);
              pushQuad(q00, q01, q11, q10, hash === 0 ? '#d8edf7' : '#f2dfb8', 1);
            }
          }
        }
      }

      if (isPodium) {
        // 로비 상단 은색 코니스와 따뜻한 야간 조명 띠
        const pL0 = lerp3(o0[i], o1[i], 0.90), pR0 = lerp3(o0[j], o1[j], 0.90);
        const pL1 = o1[i], pR1 = o1[j];
        pushQuad(pL0, pL1, pR1, pR0, silver, 0);
        const gL0 = lerp3(o0[i], o1[i], 0.84), gR0 = lerp3(o0[j], o1[j], 0.84);
        const gL1 = lerp3(o0[i], o1[i], 0.89), gR1 = lerp3(o0[j], o1[j], 0.89);
        pushQuad(gL0, gL1, gR1, gR0, '#f3dfb5', 1);
      }

      if (isCrown) {
        // 최상층 발광 크라운 띠와 상단 실버 테두리
        const cL0 = lerp3(o0[i], o1[i], 0.72), cR0 = lerp3(o0[j], o1[j], 0.72);
        const cL1 = lerp3(o0[i], o1[i], 0.88), cR1 = lerp3(o0[j], o1[j], 0.88);
        pushQuad(cL0, cL1, cR1, cR0, '#d8eefc', 1);
        const tL0 = lerp3(o0[i], o1[i], 0.90), tR0 = lerp3(o0[j], o1[j], 0.90);
        pushQuad(tL0, o1[i], o1[j], tR0, '#e6edf4', 0);
      }
    }
  }

  // 지붕 마감 캡 (비행 시 상공에서도 자연스럽게 보이도록)
  const topRing = ringAt(305);
  const topCenter = [
    topRing.reduce((s, p) => s + p[0], 0) / n,
    305,
    topRing.reduce((s, p) => s + p[2], 0) / n,
  ];
  for (let i = 0; i < n; i++) {
    pushTri(topCenter, topRing[i], topRing[(i + 1) % n], '#96a5b2', 0);
  }

  await exportBuckets(
    buckets,
    ['PoscoTowerSongdo_panel', 'PoscoTowerSongdo_glow'],
    [0.62, 0.66, 0.62],
    'public/models/heroes/posco-tower-songdo.glb',
    'posco-tower-songdo-',
    { rough: 0.34, metal: 0.28 }
  );
  console.log('Generated public/models/heroes/posco-tower-songdo.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 송도 트라이보울 (18m, 수변 반사지 위 3개의 역원뿔형 금속 보울 파빌리온)
async function buildSongdoTriBowl() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };
  const pushTri = (a, b, c, hex, lit = 0) => {
    buckets[lit].push([[a, b, c], null, new Color(hex).toArray()]);
  };

  // 1) 수변 반사지 기단 (원형 24각형, 반지름 32m, 높이 0.65m)
  const poolSeg = 24, poolR = 32.0, poolH = 0.65;
  const waterCenter = [0, poolH, 0];
  for (let i = 0; i < poolSeg; i++) {
    const a0 = (i / poolSeg) * Math.PI * 2;
    const a1 = ((i + 1) / poolSeg) * Math.PI * 2;
    const x0 = Math.cos(a0) * poolR, z0 = Math.sin(a0) * poolR;
    const x1 = Math.cos(a1) * poolR, z1 = Math.sin(a1) * poolR;
    // 어두운 화강석 연석 벽
    pushQuad([x0, 0, z0], [x0, poolH, z0], [x1, poolH, z1], [x1, 0, z1], '#4c545c', 0);
    // 반사 수면
    pushTri(waterCenter, [x1, poolH, z1], [x0, poolH, z0], '#2c5368', 0);
  }

  // 2) 진입 보행 다리 (남동쪽에서 중심으로)
  const bridge = [
    [-2.8, poolH + 0.35, 31.5], [2.8, poolH + 0.35, 31.5],
    [2.8, poolH + 0.35, 8.0], [-2.8, poolH + 0.35, 8.0],
  ];
  pushQuad(bridge[0], bridge[3], bridge[2], bridge[1], '#b8bec5', 0);
  pushQuad([-2.8, poolH + 0.35, 31.5], [-2.8, poolH + 1.35, 31.5], [-2.8, poolH + 1.35, 8.0], [-2.8, poolH + 0.35, 8.0], '#dce5ee', 1);
  pushQuad([2.8, poolH + 0.35, 8.0], [2.8, poolH + 1.35, 8.0], [2.8, poolH + 1.35, 31.5], [2.8, poolH + 0.35, 31.5], '#dce5ee', 1);

  // 3) 3개의 역원뿔형 금속 보울 파빌리온
  const bowls = [
    { cx: 0.0, cz: -10.5, rBot: 5.2, rTop: 14.5, h: 18.0 }, // 메인 공연장 보울
    { cx: -12.5, cz: 7.5, rBot: 4.4, rTop: 12.2, h: 15.5 }, // 전시관 보울
    { cx: 12.0, cz: 7.0, rBot: 4.0, rTop: 11.2, h: 14.2 }, // 다목적 홀 보울
  ];
  const seg = 16;
  const metalShades = ['#dde3e9', '#cfd7df', '#e5ebf0', '#c5ced8'];

  for (let bi = 0; bi < bowls.length; bi++) {
    const { cx, cz, rBot, rTop, h } = bowls[bi];
    // 5단 곡면 프로파일 (아래가 좁고 위로 갈수록 부드럽게 벌어지는 보울 형태)
    const levels = [
      [poolH, rBot],
      [poolH + h * 0.24, rBot + (rTop - rBot) * 0.42],
      [poolH + h * 0.54, rBot + (rTop - rBot) * 0.78],
      [poolH + h * 0.80, rTop],
      [poolH + h * 0.94, rTop * 0.98],
      [poolH + h, rTop * 0.92],
    ];

    for (let li = 0; li < levels.length - 1; li++) {
      const [y0, r0] = levels[li];
      const [y1, r1] = levels[li + 1];
      const isGlassBand = li === 3; // 상부 채광 유리 띠
      const isRim = li === 4;

      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2;
        const a1 = ((i + 1) / seg) * Math.PI * 2;
        const p00 = [cx + Math.cos(a0) * r0, y0, cz + Math.sin(a0) * r0];
        const p10 = [cx + Math.cos(a1) * r0, y0, cz + Math.sin(a1) * r0];
        const p11 = [cx + Math.cos(a1) * r1, y1, cz + Math.sin(a1) * r1];
        const p01 = [cx + Math.cos(a0) * r1, y1, cz + Math.sin(a0) * r1];

        if (isGlassBand) {
          const lit = (i + bi) % 2 === 0 ? 1 : 0;
          pushQuad(p00, p01, p11, p10, lit ? '#f2dfb8' : '#355f75', lit);
        } else if (isRim) {
          pushQuad(p00, p01, p11, p10, '#e8eef4', 0);
        } else {
          pushQuad(p00, p01, p11, p10, metalShades[(i + li + bi) % metalShades.length], 0);
        }
      }
    }

    // 야간 수면 반사용 하부 은은한 발광 띠
    const glowY0 = poolH + 0.5, glowY1 = poolH + 1.4;
    const gr0 = rBot * 1.05, gr1 = rBot * 1.18;
    for (let i = 0; i < seg; i += 2) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      pushQuad(
        [cx + Math.cos(a0) * gr0, glowY0, cz + Math.sin(a0) * gr0],
        [cx + Math.cos(a0) * gr1, glowY1, cz + Math.sin(a0) * gr1],
        [cx + Math.cos(a1) * gr1, glowY1, cz + Math.sin(a1) * gr1],
        [cx + Math.cos(a1) * gr0, glowY0, cz + Math.sin(a1) * gr0],
        '#d7ecfa', 1
      );
    }

    // 상부 지붕 마감 캡
    const [topY, topR] = levels[levels.length - 1];
    const capC = [cx, topY - 0.6, cz]; // 살짝 오목한 그릇 모양 지붕
    for (let i = 0; i < seg; i++) {
      const a0 = (i / seg) * Math.PI * 2;
      const a1 = ((i + 1) / seg) * Math.PI * 2;
      pushTri(capC, [cx + Math.cos(a1) * topR, topY, cz + Math.sin(a1) * topR], [cx + Math.cos(a0) * topR, topY, cz + Math.sin(a0) * topR], '#bcc5ce', 0);
    }
  }

  await exportBuckets(
    buckets,
    ['SongdoTriBowl_panel', 'SongdoTriBowl_glow'],
    [0.64, 0.64, 0.58],
    'public/models/heroes/songdo-tri-bowl.glb',
    'songdo-tri-bowl-',
    { rough: 0.30, metal: 0.45 }
  );
  console.log('Generated public/models/heroes/songdo-tri-bowl.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildPoscoTowerSongdo();
await buildSongdoTriBowl();
