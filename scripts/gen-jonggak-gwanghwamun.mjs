// 광화문역과 종각역 주요 건물 외장 (서울파이낸스센터, SK 서린빌딩).
// 서울파이낸스센터(SFC): 서울 중구 세종대로 136 (태평로1가 84), 광화문역 5번 출구 앞, 지상 30층, 청크 높이 124.4m.
// SK 서린빌딩: 서울 종로구 종로 26 (서린동 99), 종각역 6번 출구 앞, 지상 36층, 청크 높이 160.2m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_0_-1.bin).
// 층별 높이, 패널 색, 야간 조명과 창 분할은 공개 건축 정보에 맞춘 추정(approxFacade, approxDims).
// 저층 상가(지상 1층)와 옥상 건물명 표지 공간은 가리지 않고 남겨 둔다.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const raw = readFileSync('public/chunks/c_0_-1.bin');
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

async function exportBuckets(buckets, names, emissive, outPath, prefix) {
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.35 : 0.48).setMetallicFactor(lit ? 0.06 : 0.14);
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

// 1. 서울파이낸스센터 (세종대로 136, 지상 30층, 124.4m, 따뜻한 화강석 열주와 청록빛 유리 커튼월)
async function buildSeoulFinanceCenter() {
  const target = buildings.find(b => Math.abs(b.h - 124.4) < 0.2 && b.pts.length === 26);
  if (!target) throw new Error('Seoul Finance Center footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const graniteA = '#c3aa97';
  const graniteB = '#b49a87';
  const graniteCrown = '#d1beb0';
  const podiumPier = '#9e8574';
  const glass = ['#254e5a', '#2e5b68', '#1e434e', '#356674'];

  const base = 4.65;
  const podiumTop = 16.0;
  const floors = 25;
  const stride = 3.9;
  const shaftTop = podiumTop + floors * stride; // 113.5m
  const crownTop = 121.8; // roof 124.4m (leave space for rooftop sign)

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

    const isMajor = w >= 16.0;
    const bays = Math.max(2, Math.round(w / 5.5));
    const bw = w / bays;

    // 1) 저층부 고전 화강석 열주 포디엄 (4.65 ~ 16.0m)
    rect(-0.08, w + 0.08, base, podiumTop, 0.14, '#1e3c45');
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      rect(Math.max(0, cx - 0.42), Math.min(w, cx + 0.42), base, podiumTop, 0.28, podiumPier);
    }
    rect(-0.1, w + 0.1, podiumTop - 0.75, podiumTop + 0.35, 0.34, graniteCrown);
    if (isMajor) rect(0.5, w - 0.5, podiumTop - 0.58, podiumTop - 0.40, 0.37, '#f2d9ae', 1);

    // 2) 본체: 따뜻한 화강석 수직 필라스터와 청록빛 유리 커튼월 (16.0 ~ 113.5m)
    rect(-0.08, w + 0.08, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      const pw = (k === 0 || k === bays) ? 0.72 : 0.30;
      rect(Math.max(-0.08, cx - pw), Math.min(w + 0.08, cx + pw), podiumTop, crownTop, 0.26, k % 2 ? graniteA : graniteB);
    }

    if (isMajor) {
      for (let f = 0; f < floors; f++) {
        const y = podiumTop + f * stride;
        const isBelt = f > 0 && f % 5 === 0;
        rect(0.4, w - 0.4, y, y + (isBelt ? 1.15 : 0.85), isBelt ? 0.28 : 0.23, isBelt ? graniteCrown : graniteA);
        for (let k = 0; k < bays; k++) {
          const hash = (k * 11 + f * 13 + i * 7) % 23;
          if (hash < 4) {
            const l = Math.max(0.75, k * bw + 0.34);
            const r = Math.min(w - 0.75, (k + 1) * bw - 0.34);
            rect(l, r, y + 1.05, y + stride - 0.18, 0.18, hash === 0 ? '#dce7f0' : '#eedab4', 1);
          }
        }
      }
    } else {
      for (let f = 0; f < floors; f += 3) {
        const y = podiumTop + f * stride;
        rect(0, w, y, y + 0.95, 0.22, graniteA);
      }
    }

    // 3) 최상층 고전 크라운 엔타블러처와 야간 코니스 빛 (113.5 ~ 121.8m)
    rect(-0.08, w + 0.08, shaftTop, crownTop, 0.19, '#1f363e');
    rect(-0.1, w + 0.1, shaftTop, shaftTop + 0.8, 0.29, graniteCrown);
    rect(-0.1, w + 0.1, crownTop - 1.05, crownTop, 0.32, graniteCrown);
    if (isMajor) rect(0.4, w - 0.4, crownTop - 0.72, crownTop - 0.46, 0.35, '#f2dfb8', 1);
  }

  await exportBuckets(buckets, ['SFC_panel', 'SFC_glow'], [0.64, 0.56, 0.46], 'public/models/heroes/seoul-finance-center.glb', 'sfc-');
  console.log('Generated public/models/heroes/seoul-finance-center.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. SK 서린빌딩 (종로 26, 지상 36층, 160.2m, 밝은 화강석 프레임과 청회색 커튼월 초고층)
async function buildSkSeorin() {
  const target = buildings.find(b => Math.abs(b.h - 160.2) < 0.2 && b.pts.length === 8);
  if (!target) throw new Error('SK Seorin Building footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const stoneA = '#c3bfb8';
  const stoneB = '#b5b0a8';
  const stoneCrown = '#d6d2cb';
  const podiumPier = '#31353b';
  const glass = ['#2a4d64', '#335b76', '#224257', '#3b6682'];

  const base = 4.65;
  const podiumTop = 15.0;
  const floors = 33;
  const stride = 4.0;
  const shaftTop = podiumTop + floors * stride; // 147.0m
  const crownTop = 157.2; // roof 160.2m (leave space for rooftop sign)

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    const u = dx / w, v = dz / w;
    const x = ax - ox, z = az - oz;
    const pt = (a, y, d) => [x + u * a + v * d, y, z + v * a - u * d];
    const rect = (l, r, b, t, d, hex, lit = 0) => {
      if (!(l < r && b < t)) return;
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], new Color(hex).toArray()]);
    };

    const bays = Math.max(5, Math.round(w / 4.8));
    const bw = w / bays;

    // 1) 저층부 로비 포디엄 (4.65 ~ 15.0m)
    rect(-0.08, w + 0.08, base, podiumTop, 0.14, '#203b4d');
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      rect(Math.max(0, cx - 0.34), Math.min(w, cx + 0.34), base, podiumTop, 0.25, podiumPier);
    }
    rect(-0.1, w + 0.1, podiumTop - 0.65, podiumTop + 0.3, 0.32, stoneCrown);
    rect(0.5, w - 0.5, podiumTop - 0.48, podiumTop - 0.30, 0.35, '#f0dbb4', 1);

    // 2) 본체: 밝은 화강석 프레임과 청회색 커튼월 (15.0 ~ 147.0m)
    rect(-0.08, w + 0.08, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    rect(-0.08, 0.85, base, crownTop, 0.29, stoneA);
    rect(w - 0.85, w + 0.08, base, crownTop, 0.29, stoneA);

    for (let k = 1; k < bays; k++) {
      const cx = k * bw;
      rect(cx - 0.20, cx + 0.20, podiumTop, crownTop, 0.24, k % 2 ? stoneA : stoneB);
    }

    // 33개 층 + 중간 기계실 루버(17층) + 야간 오피스 조명
    for (let f = 0; f < floors; f++) {
      const y = podiumTop + f * stride;
      if (f === 16) {
        rect(0.8, w - 0.8, y, y + stride, 0.19, '#212e39');
        for (let s = 0; s < 3; s++) {
          rect(0.8, w - 0.8, y + 0.65 + s * 1.0, y + 0.92 + s * 1.0, 0.24, '#8d98a3');
        }
        continue;
      }
      rect(0.8, w - 0.8, y, y + 0.78, 0.23, f % 5 === 0 ? stoneCrown : stoneA);
      for (let k = 0; k < bays; k++) {
        const hash = (k * 13 + f * 17 + i * 5) % 21;
        if (hash < 4) {
          const l = Math.max(0.95, k * bw + 0.24);
          const r = Math.min(w - 0.95, (k + 1) * bw - 0.24);
          rect(l, r, y + 0.94, y + stride - 0.18, 0.18, hash === 0 ? '#dce7f3' : '#ecd9b2', 1);
        }
      }
    }

    // 3) 최상층 크라운 루버 스크린과 야간 테두리 선 (147.0 ~ 157.2m)
    rect(-0.08, w + 0.08, shaftTop, crownTop, 0.19, '#22313e');
    rect(-0.1, w + 0.1, shaftTop, shaftTop + 0.75, 0.28, stoneCrown);
    rect(-0.1, w + 0.1, crownTop - 0.9, crownTop, 0.31, stoneCrown);
    rect(0.4, w - 0.4, crownTop - 0.60, crownTop - 0.34, 0.34, '#e2edf8', 1);
  }

  await exportBuckets(buckets, ['SkSeorin_panel', 'SkSeorin_glow'], [0.64, 0.58, 0.48], 'public/models/heroes/sk-seorin.glb', 'sk-seorin-');
  console.log('Generated public/models/heroes/sk-seorin.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildSeoulFinanceCenter();
await buildSkSeorin();
