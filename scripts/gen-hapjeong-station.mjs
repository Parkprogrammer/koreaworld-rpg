// 합정역 양화로, 월드컵로 주요 거리뷰 건물 외장 (메세나폴리스, 합정 딜라이트스퀘어).
// 메세나폴리스: 서울 마포구 양화로 45 (서교동 490), 합정역 9, 10번 출구 앞, 지상 39층, 청크 높이 164.0m.
// 합정 딜라이트스퀘어: 서울 마포구 월드컵로1길 14 (합정동 472), 합정역 8번 출구 연결, 지상 37층, 청크 높이 122.3m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_-12_3.bin).
// 층별 높이, 패널 색, 야간 조명과 창 분할은 공개 건축 정보에 맞춘 추정(approxFacade, approxDims).
// 저층 상가 전면(0 ~ 4.65m)은 모서리 아케이드 기둥만 지면(y=0)에 닿게 두고 상가 입구는 열어 두며, 옥상 표지 공간도 남겨 둔다.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const raw = readFileSync('public/chunks/c_-12_3.bin');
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

// 1. 메세나폴리스 (양화로 45, 합정역 9, 10번 출구 앞, 지상 39층, 청크 높이 164.0m, 실버 샴페인 수직 핀과 청회색 커튼월)
async function buildMecenatpolis() {
  const target = buildings.find(b => Math.abs(b.h - 164.0) < 0.2 && b.pts.length === 60);
  if (!target) throw new Error('Mecenatpolis footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const silverA = '#cfd6de', silverB = '#bcc5cf', champagne = '#d8d0c4';
  const pierDark = '#323a44';
  const glass = ['#295168', '#33617a', '#214559'];

  const base = 4.65;
  const podiumTop = 17.5;
  const shaftTop = 154.0;
  const crownTop = 161.2; // roof 164.0m (leave space for rooftop sign)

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

    const isMajor = w >= 8.0;

    if (isMajor) {
      // 1) 9, 10번 출구 몰 아케이드 기둥(y=0..base) + 저층 상가 포디엄 (4.65..17.5m)
      rect(0, 0.78, 0, base, 0.25, pierDark);
      rect(w - 0.78, w, 0, base, 0.25, pierDark);
      rect(-0.06, w + 0.06, base, podiumTop, 0.14, glass[0]);
      rect(-0.08, w + 0.08, podiumTop - 0.75, podiumTop + 0.35, 0.30, champagne);
      rect(0.7, w - 0.7, podiumTop - 0.54, podiumTop - 0.32, 0.33, '#f5e0b6', 1);

      // 2) 39층 본체 청회색 커튼월 + 실버 샴페인 수직 핀 (17.5..154.0m)
      rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
      rect(-0.06, 0.80, podiumTop, crownTop, 0.26, silverA);
      rect(w - 0.80, w + 0.06, podiumTop, crownTop, 0.26, silverA);

      const bays = Math.max(2, Math.round(w / 7.2)), bw = w / bays;
      for (let k = 1; k < bays; k++) {
        const cx = k * bw;
        rect(cx - 0.20, cx + 0.20, podiumTop, crownTop, 0.23, silverB);
      }
      // 중간 피난, 기계실 루버 대역 (82~87m) 및 수평 스팬드럴 띠
      rect(0.7, w - 0.7, 82.0, 87.0, 0.19, '#1f2d3a');
      for (let y = 30; y <= 144; y += 26) {
        if (y >= 78 && y <= 90) continue;
        rect(0.7, w - 0.7, y, y + 1.35, 0.23, y % 52 === 30 ? champagne : silverA);
        for (let k = 0; k < bays; k++) {
          const h = (k * 11 + y * 5 + i * 7) % 13;
          if (h < 3) {
            rect(k * bw + 0.34, (k + 1) * bw - 0.34, y + 2.4, y + 15.0, 0.18, h === 0 ? '#dceaf7' : '#f4e0b6', 1);
          }
        }
      }
      // 3) 최상층 조형 크라운과 야간 테두리 빛 (154.0..161.2m)
      rect(-0.06, w + 0.06, shaftTop, crownTop, 0.20, '#233544');
      rect(-0.08, w + 0.08, crownTop - 0.90, crownTop, 0.29, champagne);
      rect(0.6, w - 0.6, crownTop - 0.62, crownTop - 0.32, 0.32, '#e2f0ff', 1);
    } else {
      rect(-0.05, w + 0.05, base, crownTop, 0.14, i % 2 ? glass[1] : silverB);
      if (w >= 4.5) {
        rect(-0.06, w + 0.06, podiumTop - 0.6, podiumTop + 0.3, 0.24, champagne);
        rect(-0.06, w + 0.06, shaftTop, crownTop, 0.21, silverA);
      }
    }
  }

  await exportBuckets(buckets, ['Mecenatpolis_panel', 'Mecenatpolis_glow'], [0.70, 0.64, 0.52], 'public/models/heroes/mecenatpolis-hapjeong.glb');
  console.log('Generated public/models/heroes/mecenatpolis-hapjeong.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 합정 딜라이트스퀘어 (월드컵로1길 14, 합정역 8번 출구 연결, 지상 37층, 청크 높이 122.3m, 웜 베이지 석재, 브론즈 프레임과 청록 유리)
async function buildHapjeongDelightTower() {
  const target = buildings.find(b => Math.abs(b.h - 122.3) < 0.2 && b.pts.length === 114);
  if (!target) throw new Error('Hapjeong Delight Square footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const stoneA = '#cfc1ae', stoneB = '#bdb09d', stoneCrown = '#ddd2c2';
  const pierBronze = '#594e43';
  const glass = ['#275064', '#316076', '#204456'];

  const base = 4.65;
  const podiumTop = 15.0;
  const shaftTop = 114.0;
  const crownTop = 119.5; // roof 122.3m (leave space for rooftop sign)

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

    const isMajor = w >= 8.0;

    if (isMajor) {
      // 1) 8번 출구 상가 아케이드 기둥(y=0..base) + 복합 상가 포디엄 (4.65..15.0m)
      rect(0, 0.78, 0, base, 0.25, pierBronze);
      rect(w - 0.78, w, 0, base, 0.25, pierBronze);
      rect(-0.06, w + 0.06, base, podiumTop, 0.14, glass[0]);
      rect(-0.08, w + 0.08, podiumTop - 0.72, podiumTop + 0.32, 0.29, stoneCrown);
      rect(0.7, w - 0.7, podiumTop - 0.50, podiumTop - 0.28, 0.32, '#f7e1b2', 1);

      // 2) 본체 청록 커튼월 + 웜 베이지 석재 코너, 수직 필라스터 (15.0..114.0m)
      rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
      rect(-0.06, 0.80, podiumTop, crownTop, 0.25, stoneA);
      rect(w - 0.80, w + 0.06, podiumTop, crownTop, 0.25, stoneA);

      const bays = Math.max(2, Math.round(w / 9.2)), bw = w / bays;
      for (let k = 1; k < bays; k++) {
        const cx = k * bw;
        rect(cx - 0.22, cx + 0.22, podiumTop, crownTop, 0.22, stoneB);
      }

      for (let y = 30; y <= 102; y += 28) {
        rect(0.7, w - 0.7, y, y + 1.3, 0.23, y === 58 ? stoneCrown : stoneA);
        for (let k = 0; k < bays; k++) {
          const h = (k * 13 + y * 3 + i * 5) % 13;
          if (h < 3) {
            rect(k * bw + 0.35, (k + 1) * bw - 0.35, y + 2.4, y + 14.2, 0.18, h === 0 ? '#dfecf8' : '#f4dfb2', 1);
          }
        }
      }

      // 3) 최상층 웜 스톤 크라운과 야간 테두리 빛 (114.0..119.5m)
      rect(-0.06, w + 0.06, shaftTop, crownTop, 0.21, stoneCrown);
      rect(0.6, w - 0.6, crownTop - 0.60, crownTop - 0.32, 0.27, '#f8e5be', 1);
    } else {
      rect(-0.05, w + 0.05, base, crownTop, 0.14, i % 2 ? glass[1] : stoneB);
      if (w >= 5.5) {
        rect(-0.06, w + 0.06, podiumTop - 0.55, podiumTop + 0.28, 0.23, stoneCrown);
        rect(-0.06, w + 0.06, shaftTop, crownTop, 0.21, stoneCrown);
      }
    }
  }

  await exportBuckets(buckets, ['DelightTower_panel', 'DelightTower_glow'], [0.74, 0.62, 0.45], 'public/models/heroes/hapjeong-delight-tower.glb');
  console.log('Generated public/models/heroes/hapjeong-delight-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildMecenatpolis();
await buildHapjeongDelightTower();
