// 신촌역(2호선) 및 연세로 주요 거리뷰 건물 외장 (현대백화점 신촌점, 유플렉스 신촌점).
// 현대백화점 신촌점: 서울 서대문구 신촌로 83 (창천동 30-33), 신촌역 1~2번 출구 연결, 청크 높이 57.0m.
// 유플렉스 신촌점: 서울 서대문구 연세로 13 (창천동 30-1), 연세로 입구 광장 앞, 청크 높이 59.7m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_-8_2.bin).
// 층별 높이, 패널 색, 야간 조명과 창 분할은 공개 건축 정보에 맞춘 추정(approxFacade, approxDims).
// 저층 상가 전면(0 ~ 4.65m)은 모서리 아케이드 기둥만 지면(y=0)에 닿게 두고 상가 입구는 열어 두며, 옥상 표지 공간도 남겨 둔다.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const raw = readFileSync('public/chunks/c_-8_2.bin');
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.34 : 0.48).setMetallicFactor(lit ? 0.08 : 0.14);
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

// 1. 현대백화점 신촌점 본관 (신촌로 83, 청크 높이 57.0m, 따뜻한 아이보리-샴페인 석재 백화점 외장과 쇼윈도 포디엄)
async function buildHyundaiSinchon() {
  const target = buildings.find(b => Math.abs(b.h - 57.0) < 0.2 && b.pts.length === 54);
  if (!target) throw new Error('Hyundai Sinchon footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const stoneA = '#d2c6b4', stoneB = '#c4b7a4', stoneCrown = '#dfd5c6';
  const bronzePier = '#5e554c';
  const glass = ['#294c5e', '#325a6e'];

  const base = 4.65;
  const podiumTop = 14.2;
  const shaftTop = 51.6;
  const crownTop = 54.6; // roof 57.0m (leave space for rooftop sign)

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    if (w < 0.5) continue;
    const u = dx / w, v = dz / w;
    const x = ax - ox, z = az - oz;
    const pt = (a, y, d) => [x + u * a + v * d, y, z + v * a - u * d];
    const rect = (l, r, b, t, d, hex, lit = 0) => {
      if (!(l < r && b < t)) return;
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], new Color(hex).toArray()]);
    };

    const isMajor = w >= 12.0;

    // 1) 저층부 아케이드 기둥(y=0..base, 상가 입구 개방) + 2~3층 쇼윈도 포디엄 (4.65..14.2m)
    if (isMajor) {
      rect(0, 0.75, 0, base, 0.25, bronzePier);
      rect(w - 0.75, w, 0, base, 0.25, bronzePier);
    }
    rect(-0.05, w + 0.05, base, podiumTop, 0.14, isMajor ? glass[0] : stoneB);
    rect(-0.07, w + 0.07, base, base + 0.55, 0.26, stoneCrown);
    rect(-0.07, w + 0.07, podiumTop - 0.65, podiumTop + 0.3, 0.28, stoneCrown);
    if (isMajor) {
      rect(0.8, w - 0.8, base + 0.12, base + 0.28, 0.29, '#f5deb2', 1);
      rect(1.2, w - 1.2, base + 1.4, podiumTop - 1.6, 0.17, '#f2ddb2', 1);
    }

    // 2) 백화점 본체 아이보리-샴페인 석재 외벽과 수직 필라스터 (14.2..51.6m)
    rect(-0.05, w + 0.05, podiumTop, crownTop, 0.14, i % 2 ? stoneA : stoneB);
    if (isMajor) {
      const bays = Math.max(2, Math.round(w / 7.2)), bw = w / bays;
      for (let k = 0; k <= bays; k++) {
        const cx = k * bw;
        const pw = (k === 0 || k === bays) ? 0.65 : 0.34;
        rect(Math.max(-0.05, cx - pw), Math.min(w + 0.05, cx + pw), podiumTop, crownTop, 0.25, stoneCrown);
      }
      for (let y = 21.5; y <= 46; y += 7.5) {
        rect(0, w, y, y + 0.7, 0.23, stoneCrown);
      }
      // 상층부 유리 쇼케이스 창과 야간 은은한 조명
      for (let k = 0; k < bays; k++) {
        if ((k + i) % 2 === 0) {
          rect(k * bw + 0.85, (k + 1) * bw - 0.85, 23.0, 28.0, 0.18, glass[1]);
          rect(k * bw + 0.85, (k + 1) * bw - 0.85, 38.0, 43.0, 0.18, '#f0dbb4', 1);
        }
      }
      // 3) 최상층 백화점 코니스와 야간 샴페인 빛 띠 (51.6..54.6m)
      rect(-0.07, w + 0.07, shaftTop, crownTop, 0.27, stoneCrown);
      rect(0.6, w - 0.6, crownTop - 0.62, crownTop - 0.34, 0.30, '#f7e4bc', 1);
    } else {
      rect(-0.05, w + 0.05, shaftTop, crownTop, 0.20, stoneCrown);
    }
  }

  await exportBuckets(buckets, ['SinchonDept_panel', 'SinchonDept_glow'], [0.70, 0.60, 0.44], 'public/models/heroes/sinchon-dept-store.glb');
  console.log('Generated public/models/heroes/sinchon-dept-store.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 유플렉스 신촌점 (연세로 13, 청크 높이 59.7m, 청록 유리 커튼월과 은색 알루미늄 격자 + 연세로 야간 빛 띠)
async function buildUplexSinchon() {
  const target = buildings.find(b => Math.abs(b.h - 59.7) < 0.2 && b.pts.length === 24);
  if (!target) throw new Error('U-PLEX Sinchon footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const silverA = '#cfd6de', silverB = '#bcc5cf';
  const pierDark = '#333d47';
  const glass = ['#295369', '#34637c', '#22475c'];
  const accentColors = ['#ff85a8', '#78d4ff', '#ffd280'];

  const base = 4.65;
  const podiumTop = 13.4;
  const floors = 11;
  const stride = 3.7;
  const shaftTop = podiumTop + floors * stride; // 54.1m
  const crownTop = 57.2; // roof 59.7m (leave space for rooftop sign)

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    if (w < 0.4) continue;
    const u = dx / w, v = dz / w;
    const x = ax - ox, z = az - oz;
    const pt = (a, y, d) => [x + u * a + v * d, y, z + v * a - u * d];
    const rect = (l, r, b, t, d, hex, lit = 0) => {
      if (!(l < r && b < t)) return;
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], new Color(hex).toArray()]);
    };

    const isMajor = w >= 10.0;
    const bays = Math.max(1, Math.round(w / 4.4)), bw = w / bays;

    // 1) 저층부 아케이드 기둥(y=0..base) + 2~3층 유리 포디엄 (4.65..13.4m)
    rect(0, Math.min(0.65, w * 0.25), 0, base, 0.24, pierDark);
    if (w > 2.0) rect(w - 0.65, w, 0, base, 0.24, pierDark);
    rect(-0.06, w + 0.06, base, podiumTop, 0.14, glass[0]);
    rect(-0.08, w + 0.08, base, base + 0.48, 0.26, silverA);
    rect(-0.08, w + 0.08, podiumTop - 0.52, podiumTop + 0.22, 0.28, silverA);
    if (isMajor) rect(0.5, w - 0.5, base + 0.08, base + 0.24, 0.29, '#f4dfb8', 1);

    // 2) 쇼핑몰 유리 커튼월과 은색 알루미늄 수직/수평 격자 (13.4..54.1m)
    rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      const pw = (k === 0 || k === bays) ? 0.52 : 0.20;
      rect(Math.max(-0.06, cx - pw), Math.min(w + 0.06, cx + pw), podiumTop, crownTop, 0.25, k % 2 ? silverA : silverB);
    }

    if (isMajor) {
      for (let f = 0; f < floors; f += 2) {
        const y = podiumTop + f * stride;
        rect(0.4, w - 0.4, y, y + 0.72, 0.22, silverA);
        // 연세로 청년 쇼핑몰 야간 조명 창과 컬러 악센트 바
        for (let k = 0; k < bays; k++) {
          const h = (k * 9 + f * 7 + i * 5) % 11;
          if (h < 3) {
            rect(k * bw + 0.30, (k + 1) * bw - 0.30, y + 0.92, y + stride * 1.75, 0.18, h === 0 ? '#dceeff' : '#f2dfb8', 1);
          }
        }
        if (f === 4 || f === 8) {
          rect(0.6, w - 0.6, y + 0.18, y + 0.44, 0.28, accentColors[(f + i) % accentColors.length], 1);
        }
      }
    } else {
      for (let f = 0; f < floors; f += 4) {
        const y = podiumTop + f * stride;
        rect(0, w, y, y + 0.72, 0.20, silverB);
      }
    }

    // 3) 최상층 크라운과 야간 테두리 빛 (54.1..57.2m)
    rect(-0.06, w + 0.06, shaftTop, crownTop, 0.18, '#233544');
    rect(-0.08, w + 0.08, crownTop - 0.65, crownTop, 0.28, silverA);
    if (isMajor) rect(0.5, w - 0.5, crownTop - 0.46, crownTop - 0.22, 0.31, '#cfe8ff', 1);
  }

  await exportBuckets(buckets, ['UplexSinchon_panel', 'UplexSinchon_glow'], [0.74, 0.68, 0.72], 'public/models/heroes/uplex-sinchon.glb');
  console.log('Generated public/models/heroes/uplex-sinchon.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildHyundaiSinchon();
await buildUplexSinchon();
