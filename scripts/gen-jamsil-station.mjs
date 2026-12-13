// 잠실역 올림픽로 주요 거리뷰 건물 외장 (롯데캐슬골드, 잠실시그마타워).
// 롯데캐슬골드: 서울 송파구 올림픽로 269 (신천동 7-18), 잠실역 7, 8번 출구 앞, 지상 37층, 청크 높이 148.4m.
// 잠실시그마타워: 서울 송파구 올림픽로 289 (신천동 7-19), 잠실역 9번 출구 맞은편, 지상 30층, 청크 높이 116.2m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_21_11.bin).
// 층별 높이, 패널 색, 야간 조명과 창 분할은 공개 건축 정보에 맞춘 추정(approxFacade, approxDims).
// 저층 상가 전면(0 ~ 4.65m)은 모서리 아케이드 기둥만 지면(y=0)에 닿게 두고 상가 입구는 열어 두며, 옥상 표지 공간도 남겨 둔다.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const raw = readFileSync('public/chunks/c_21_11.bin');
const { buildings } = decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));

function signedArea(pts) {
  let a = 0;
  const n = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const x0 = pts[2 * i], z0 = pts[2 * i + 1];
    const x1 = pts[2 * ((i + 1) % n)], z1 = pts[2 * ((i + 1) % n) + 1];
    a += (x0 * z1 - x1 * z0) / 2;
  }
  return a;
}

function getRing(b) {
  const n = b.pts.length / 2;
  const pts = Array.from({ length: n }, (_, i) => [b.pts[2 * i], b.pts[2 * i + 1]]);
  if (signedArea(b.pts) < 0) pts.reverse();
  const ox = pts.reduce((s, q) => s + q[0], 0) / n;
  const oz = pts.reduce((s, q) => s + q[1], 0) / n;
  return { pts, ox, oz };
}

async function exportBuckets(buckets, names, emissive, outPath) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  for (const [lit, faces] of buckets.entries()) {
    if (!faces.length) continue;
    const pos = [], norm = [], color = [], idx = [];
    for (const [pts, n, c] of faces) {
      const k = pos.length / 3;
      for (const q of pts) {
        pos.push(...q);
        norm.push(...n);
        color.push(...c);
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.34 : 0.44).setMetallicFactor(lit ? 0.08 : 0.18);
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

// 1. 롯데캐슬골드 (올림픽로 269, 잠실역 7, 8번 출구 앞, 지상 37층, 청크 높이 148.4m, 샴페인 골드 석재, 알루미늄 프레임과 청회색 커튼월)
async function buildLotteCastleGold() {
  const target = buildings.find(b => Math.abs(b.h - 148.4) < 0.2 && b.pts.length === 100);
  if (!target) throw new Error('Lotte Castle Gold footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const goldStoneA = '#d2c2a8', goldStoneB = '#bfb096', goldCrown = '#dfd1b8';
  const podiumPier = '#5e554a';
  const glass = ['#2b4f64', '#335d75', '#234457'];

  const base = 4.65;
  const podiumTop = 16.5;
  const shaftTop = 138.5;
  const crownTop = 145.4; // roof 148.4m (leave space for rooftop sign)

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    if (w < 1.2) continue;
    const u = dx / w, v = dz / w;
    const x = ax - ox, z = az - oz;
    const pt = (a, y, d) => [x + u * a + v * d, y, z + v * a - u * d];
    const rect = (l, r, b, t, d, hex, lit = 0) => {
      if (!(l < r && b < t)) return;
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], new Color(hex).toArray()]);
    };

    const isMajor = w >= 12.0;

    if (isMajor) {
      // 1) 7, 8번 출구 저층 아케이드 기둥(y=0..base) + 상가 포디엄 (4.65..16.5m)
      rect(0, 0.8, 0, base, 0.25, podiumPier);
      rect(w - 0.8, w, 0, base, 0.25, podiumPier);
      rect(-0.06, w + 0.06, base, podiumTop, 0.14, glass[0]);
      rect(-0.08, w + 0.08, podiumTop - 0.8, podiumTop + 0.35, 0.30, goldCrown);
      rect(0.8, w - 0.8, podiumTop - 0.56, podiumTop - 0.34, 0.33, '#f6e0b2', 1);

      // 2) 본체 청회색 커튼월 + 샴페인 골드 코너, 중간 필라스터 (16.5..138.5m)
      rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
      rect(-0.06, 0.85, podiumTop, crownTop, 0.26, goldStoneA);
      rect(w - 0.85, w + 0.06, podiumTop, crownTop, 0.26, goldStoneA);

      const bays = Math.max(2, Math.round(w / 9.0)), bw = w / bays;
      for (let k = 1; k < bays; k++) {
        const cx = k * bw;
        rect(cx - 0.22, cx + 0.22, podiumTop, crownTop, 0.23, goldStoneB);
      }

      // 중간 수평 스팬드럴 띠와 야간 주거, 업무 창 조명
      for (let y = 32; y <= 128; y += 32) {
        rect(0.8, w - 0.8, y, y + 1.4, 0.23, y === 64 ? goldCrown : goldStoneA);
        for (let k = 0; k < bays; k++) {
          const h = (k * 11 + y * 5 + i * 7) % 13;
          if (h < 3) {
            rect(k * bw + 0.36, (k + 1) * bw - 0.36, y + 2.6, y + 16.0, 0.18, h === 0 ? '#e2ecf6' : '#f4dfb4', 1);
          }
        }
      }

      // 3) 최상층 샴페인 골드 크라운과 야간 테두리 빛 (138.5..145.4m)
      rect(-0.06, w + 0.06, shaftTop, crownTop, 0.22, goldCrown);
      rect(0.6, w - 0.6, crownTop - 0.65, crownTop - 0.35, 0.28, '#f7e4bc', 1);
    } else {
      // 보조 면: 경량 커튼월, 포디엄 띠, 상부 크라운만 배치해 드로우콜과 용량 예산 준수
      rect(-0.05, w + 0.05, base, crownTop, 0.14, i % 2 ? glass[1] : goldStoneB);
      if (w >= 6.0) {
        rect(-0.06, w + 0.06, podiumTop - 0.6, podiumTop + 0.3, 0.24, goldCrown);
        rect(-0.06, w + 0.06, shaftTop, crownTop, 0.22, goldCrown);
      }
    }
  }

  await exportBuckets(buckets, ['LotteCastleGold_panel', 'LotteCastleGold_glow'], [0.74, 0.62, 0.44], 'public/models/heroes/lotte-castle-gold.glb');
  console.log('Generated public/models/heroes/lotte-castle-gold.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 잠실시그마타워 (올림픽로 289, 잠실역 9번 출구 맞은편, 지상 30층, 청크 높이 116.2m, 은회색 석재 수직 기둥과 청록 유리 커튼월)
async function buildJamsilSigmaTower() {
  const target = buildings.find(b => Math.abs(b.h - 116.2) < 0.2 && b.pts.length === 30);
  if (!target) throw new Error('Jamsil Sigma Tower footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const silverA = '#c9d1d9', silverB = '#b4bec8', stoneCrown = '#dce2e8';
  const pierDark = '#37404a';
  const glass = ['#264f66', '#2f5f78', '#1f4459'];

  const base = 4.65;
  const podiumTop = 14.2;
  const shaftTop = 107.6;
  const crownTop = 113.4; // roof 116.2m (leave space for rooftop sign)

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    if (w < 0.6) continue;
    const u = dx / w, v = dz / w;
    const x = ax - ox, z = az - oz;
    const pt = (a, y, d) => [x + u * a + v * d, y, z + v * a - u * d];
    const rect = (l, r, b, t, d, hex, lit = 0) => {
      if (!(l < r && b < t)) return;
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], new Color(hex).toArray()]);
    };

    const isMajor = w >= 12.0;

    // 1) 저층부 아케이드 기둥(y=0..base) + 상가, 로비 포디엄 (4.65..14.2m)
    if (isMajor) {
      rect(0, 0.78, 0, base, 0.25, pierDark);
      rect(w - 0.78, w, 0, base, 0.25, pierDark);
    }
    rect(-0.06, w + 0.06, base, podiumTop, 0.14, glass[0]);
    rect(-0.08, w + 0.08, base, base + 0.50, 0.26, silverA);
    rect(-0.08, w + 0.08, podiumTop - 0.65, podiumTop + 0.30, 0.28, stoneCrown);
    if (isMajor) rect(0.8, w - 0.8, base + 0.12, base + 0.28, 0.30, '#f3ddb2', 1);

    // 2) 30층 오피스 본체: 청록 커튼월 + 은회색 코너, 수직 필라스터 (14.2..107.6m)
    rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    rect(-0.06, Math.min(0.80, w * 0.24), podiumTop, crownTop, 0.25, silverA);
    if (w > 2.4) rect(w - 0.80, w + 0.06, podiumTop, crownTop, 0.25, silverA);

    if (isMajor) {
      const bays = Math.max(2, Math.round(w / 7.8)), bw = w / bays;
      for (let k = 1; k < bays; k++) {
        const cx = k * bw;
        rect(cx - 0.20, cx + 0.20, podiumTop, crownTop, 0.22, silverB);
      }
      // 중간 기계실 루버 대역 (58~62.5m) 및 수평 스팬드럴 띠
      rect(0.7, w - 0.7, 58.0, 62.5, 0.19, '#1f2e3b');
      for (let y = 24; y <= 98; y += 18) {
        if (y >= 54 && y <= 64) continue;
        rect(0.7, w - 0.7, y, y + 1.15, 0.23, y % 36 === 24 ? stoneCrown : silverA);
        for (let k = 0; k < bays; k++) {
          const h = (k * 13 + y * 3 + i * 5) % 14;
          if (h < 3) {
            rect(k * bw + 0.34, (k + 1) * bw - 0.34, y + 1.9, y + 11.2, 0.18, h === 0 ? '#d8ecfc' : '#f2dfb6', 1);
          }
        }
      }
      // 3) 최상층 크라운 스크린과 야간 테두리 빛 (107.6..113.4m)
      rect(-0.06, w + 0.06, shaftTop, crownTop, 0.19, '#233443');
      rect(-0.08, w + 0.08, crownTop - 0.82, crownTop, 0.28, stoneCrown);
      rect(0.6, w - 0.6, crownTop - 0.56, crownTop - 0.28, 0.31, '#dbeeff', 1);
    } else {
      rect(-0.06, w + 0.06, shaftTop, crownTop, 0.20, silverA);
    }
  }

  await exportBuckets(buckets, ['JamsilSigma_panel', 'JamsilSigma_glow'], [0.68, 0.62, 0.52], 'public/models/heroes/jamsil-sigma-tower.glb');
  console.log('Generated public/models/heroes/jamsil-sigma-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildLotteCastleGold();
await buildJamsilSigmaTower();
