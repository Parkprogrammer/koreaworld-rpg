// 신용산역, 용산역 한강대로 주요 거리뷰 건물 외장 (LS용산타워, 용산 푸르지오 써밋).
// LS용산타워: 서울 용산구 한강대로 92 (한강로2가 191), 신용산역 2번 출구 앞, 지상 28층, 청크 높이 121.7m.
// 용산 푸르지오 써밋: 서울 용산구 한강대로 69 (한강로2가 391), 용산역 광장 남측, 지상 39층 업무동, 청크 높이 155.0m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_-2_8.bin, c_-3_8.bin).
// 층별 높이, 패널 색, 야간 조명과 창 분할은 공개 건축 정보에 맞춘 추정(approxFacade, approxDims).
// 저층 상가 전면(0 ~ 4.65m)은 모서리 아케이드 기둥만 지면(y=0)에 닿게 두고 상가 입구는 열어 두며, 옥상 표지 공간도 남겨 둔다.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

function loadBuildings(fn) {
  const raw = readFileSync(fn);
  return decodeChunk(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length)).buildings;
}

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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.34 : 0.44).setMetallicFactor(lit ? 0.08 : 0.20);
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

// 1. LS용산타워 (한강대로 92, 신용산역 2번 출구 앞, 지상 28층, 청크 높이 121.7m, 밝은 화강석 수직 필라스터와 청회색 리본 유리)
async function buildLsYongsanTower() {
  const buildings = loadBuildings('public/chunks/c_-2_8.bin');
  const target = buildings.find(b => Math.abs(b.h - 121.7) < 0.2 && b.pts.length === 20);
  if (!target) throw new Error('LS Yongsan Tower footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const stoneA = '#d0cbc2', stoneB = '#beb8ae', stoneCrown = '#dfd9cf';
  const pierDark = '#3a3f46';
  const glass = ['#24495f', '#2d5870', '#1d3e52'];

  const base = 4.65;
  const podiumTop = 14.8;
  const shaftTop = 112.5;
  const crownTop = 118.8; // roof 121.7m (leave space for rooftop sign)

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

    const isMajor = w >= 14.0;

    // 1) 저층 로비, 상가 아케이드 기둥(y=0..base) + 포디엄 (4.65..14.8m)
    rect(0, 0.80, 0, base, 0.25, pierDark);
    rect(w - 0.80, w, 0, base, 0.25, pierDark);
    rect(-0.06, w + 0.06, base, podiumTop, 0.14, glass[0]);
    rect(-0.08, w + 0.08, base, base + 0.52, 0.26, stoneA);
    rect(-0.08, w + 0.08, podiumTop - 0.70, podiumTop + 0.30, 0.29, stoneCrown);
    if (isMajor) rect(0.8, w - 0.8, podiumTop - 0.50, podiumTop - 0.28, 0.32, '#f5e0b2', 1);

    // 2) 28층 오피스 본체: 청회색 리본 유리 + 화강석 코너, 수직 기둥 (14.8..112.5m)
    rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    rect(-0.06, 0.85, podiumTop, crownTop, 0.26, stoneA);
    rect(w - 0.85, w + 0.06, podiumTop, crownTop, 0.26, stoneA);

    if (isMajor) {
      const bays = Math.max(2, Math.round(w / 9.2)), bw = w / bays;
      for (let k = 1; k < bays; k++) {
        const cx = k * bw;
        rect(cx - 0.22, cx + 0.22, podiumTop, crownTop, 0.23, stoneB);
      }
      for (let y = 26; y <= 104; y += 20) {
        rect(0.8, w - 0.8, y, y + 1.25, 0.23, y % 40 === 26 ? stoneCrown : stoneA);
        for (let k = 0; k < bays; k++) {
          const h = (k * 11 + y * 3 + i * 7) % 13;
          if (h < 3) {
            rect(k * bw + 0.35, (k + 1) * bw - 0.35, y + 2.1, y + 12.2, 0.18, h === 0 ? '#dcebf8' : '#f2dfb4', 1);
          }
        }
      }
      // 3) 최상층 크라운 파라펫과 야간 테두리 빛 (112.5..118.8m)
      rect(-0.06, w + 0.06, shaftTop, crownTop, 0.20, '#223342');
      rect(-0.08, w + 0.08, crownTop - 0.85, crownTop, 0.28, stoneCrown);
      rect(0.6, w - 0.6, crownTop - 0.58, crownTop - 0.30, 0.31, '#e6f2ff', 1);
    } else {
      rect(-0.06, w + 0.06, shaftTop, crownTop, 0.21, stoneCrown);
    }
  }

  await exportBuckets(buckets, ['LsYongsan_panel', 'LsYongsan_glow'], [0.70, 0.62, 0.48], 'public/models/heroes/ls-yongsan-tower.glb');
  console.log('Generated public/models/heroes/ls-yongsan-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 용산 푸르지오 써밋 (한강대로 69, 용산역 광장 남측, 지상 39층 업무동, 청크 높이 155.0m, 짙은 차콜 브론즈 핀과 스틸 블루 커튼월)
async function buildYongsanPrugioSummit() {
  const buildings = loadBuildings('public/chunks/c_-3_8.bin');
  const target = buildings.find(b => Math.abs(b.h - 155.0) < 0.2 && b.pts.length === 8);
  if (!target) throw new Error('Yongsan Prugio Summit footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const bronzeA = '#4e4b49', bronzeB = '#625d59', champagne = '#cfc5b6';
  const pierDark = '#2d333b';
  const glass = ['#264c63', '#305c76', '#1e4054'];

  const base = 4.65;
  const podiumTop = 16.0;
  const shaftTop = 145.0;
  const crownTop = 152.0; // roof 155.0m (leave space for rooftop sign)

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

    const bays = Math.max(3, Math.round(w / 6.8)), bw = w / bays;

    // 1) 용산역 광장 저층 아케이드 기둥(y=0..base) + 로비 포디엄 (4.65..16.0m)
    rect(0, 0.85, 0, base, 0.26, pierDark);
    rect(w - 0.85, w, 0, base, 0.26, pierDark);
    rect(-0.06, w + 0.06, base, podiumTop, 0.14, glass[0]);
    rect(-0.08, w + 0.08, base, base + 0.55, 0.27, bronzeB);
    rect(-0.08, w + 0.08, podiumTop - 0.75, podiumTop + 0.35, 0.30, champagne);
    rect(0.8, w - 0.8, podiumTop - 0.52, podiumTop - 0.30, 0.33, '#f6e1b4', 1);

    // 2) 39층 본체 스틸 블루 커튼월 + 차콜 브론즈 코너, 수직 핀 (16.0..145.0m)
    rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    rect(-0.06, 0.85, podiumTop, crownTop, 0.26, bronzeA);
    rect(w - 0.85, w + 0.06, podiumTop, crownTop, 0.26, bronzeA);
    for (let k = 1; k < bays; k++) {
      const cx = k * bw;
      rect(cx - 0.20, cx + 0.20, podiumTop, crownTop, 0.23, bronzeB);
    }

    // 중간 피난, 기계실 루버 대역 (76~81m) 및 수평 스팬드럴 띠
    rect(0.8, w - 0.8, 76.0, 81.0, 0.19, '#1c2a36');
    for (let y = 28; y <= 136; y += 18) {
      if (y >= 72 && y <= 84) continue;
      rect(0.8, w - 0.8, y, y + 1.2, 0.23, y % 36 === 28 ? champagne : bronzeB);
      for (let k = 0; k < bays; k++) {
        const h = (k * 13 + y * 5 + i * 7) % 13;
        if (h < 3) {
          rect(k * bw + 0.34, (k + 1) * bw - 0.34, y + 2.0, y + 11.4, 0.18, h === 0 ? '#dcebf8' : '#f4e0b4', 1);
        }
      }
    }

    // 3) 최상층 샴페인 크라운 스크린과 야간 테두리 빛 (145.0..152.0m)
    rect(-0.06, w + 0.06, shaftTop, crownTop, 0.20, '#203140');
    rect(-0.08, w + 0.08, crownTop - 0.90, crownTop, 0.29, champagne);
    rect(0.6, w - 0.6, crownTop - 0.62, crownTop - 0.32, 0.32, '#f6e4bc', 1);
  }

  await exportBuckets(buckets, ['YongsanSummit_panel', 'YongsanSummit_glow'], [0.72, 0.63, 0.48], 'public/models/heroes/yongsan-prugio-summit.glb');
  console.log('Generated public/models/heroes/yongsan-prugio-summit.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildLsYongsanTower();
await buildYongsanPrugioSummit();
