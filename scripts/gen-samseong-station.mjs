// 삼성역 사거리 주요 건물 외장 (글라스타워, 파크 하얏트 서울).
// 글라스타워: 서울 강남구 테헤란로 534 (대치동 946-1), 삼성역 3, 4번 출구 바로 앞, 지상 32층, 청크 높이 138.0m.
// 파크 하얏트 서울: 서울 강남구 테헤란로 606 (대치동 995-14), 삼성역 1번 출구 바로 앞, 지상 24층, 청크 높이 100.9m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_14_12.bin, public/chunks/c_15_12.bin).
// 층별 높이, 패널 색, 야간 조명, 창 분할은 공개 건축 정보(층수, 곡면 유리 커튼월과 어두운 화강석 유리 외관)에 맞춘 추정(approxFacade, approxDims).
// 저층 상가(지상 1층)와 옥상 건물명 표지 공간은 가리지 않고 남겨 둔다.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

function loadBuildings(chunkPath) {
  const raw = readFileSync(chunkPath);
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.34 : 0.40).setMetallicFactor(lit ? 0.08 : 0.22);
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

// 1. 글라스타워 (삼성역 3, 4번 출구 앞, 32층, 138.0m, 유선형 곡면 청록 유리 커튼월)
async function buildGlassTower() {
  const buildings = loadBuildings('public/chunks/c_14_12.bin');
  const target = buildings.find(b => Math.abs(b.h - 138.0) < 0.2 && b.pts.length === 158);
  if (!target) throw new Error('Glass Tower footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];
  const glass = ['#33687e', '#3c758c', '#2b5d72', '#447f96'];
  const silver = '#d4dce4';
  const mullion = '#243844';

  const base = 4.8;
  const podiumTop = 13.4;
  const midBand = 71.0;
  const shaftTop = 129.0;
  const crownTop = 134.5; // roof 138.0m (leave 3.5m for rooftop sign)

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    if (w < 0.45) continue;
    const u = dx / w, v = dz / w;
    const x = ax - ox, z = az - oz;
    const pt = (a, y, d) => [x + u * a + v * d, y, z + v * a - u * d];
    const rect = (l, r, b, t, d, hex, lit = 0) => {
      if (!(l < r && b < t)) return;
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], new Color(hex).toArray()]);
    };

    // 전층 유리 커튼월, 포디엄 띠, 중간 기계실 띠, 최상층 크라운
    rect(-0.04, w + 0.04, base, shaftTop, 0.13, glass[i % glass.length]);
    rect(-0.05, w + 0.05, podiumTop - 0.55, podiumTop + 0.25, 0.24, silver);
    rect(-0.05, w + 0.05, midBand, midBand + 3.4, 0.20, '#22333f');
    rect(-0.05, w + 0.05, shaftTop, crownTop, 0.19, '#243a47');
    rect(-0.06, w + 0.06, crownTop - 0.75, crownTop, 0.27, '#e2e9f0');

    // 곡면 세그먼트가 많으므로 2칸 간격으로 수직 멀리온과 야간 테두리, 사무실 조명 배치
    if (i % 2 === 0 || w >= 3.5) {
      rect(0, 0.08, base, crownTop - 0.75, 0.19, mullion);
      rect(0, w, crownTop - 0.52, crownTop - 0.24, 0.30, '#cfe8f7', 1);
      rect(0, w, podiumTop - 0.36, podiumTop - 0.18, 0.27, '#f0deb8', 1);
    }

    // 대표 수평 스팬드럴(4층 간격) 및 자연스러운 야간 사무실 불빛
    if (w >= 4.0) {
      for (let y = podiumTop + 12.0; y < shaftTop - 4.0; y += 14.0) {
        if (Math.abs(y - midBand) < 5.0) continue;
        rect(-0.04, w + 0.04, y, y + 0.55, 0.22, silver);
      }
      const bays = Math.max(2, Math.round(w / 5.5)), bw = w / bays;
      for (let k = 0; k < bays; k++) {
        for (let f = 0; f < 10; f++) {
          const hash = (k * 11 + f * 17 + i * 5) % 13;
          if (hash < 3) {
            const y = podiumTop + 4.0 + f * 11.2;
            if (Math.abs(y - midBand) < 5.0 || y + 3.2 > shaftTop) continue;
            rect(k * bw + 0.2, (k + 1) * bw - 0.2, y, y + 3.1, 0.17, hash === 0 ? '#d8edf5' : '#eddcb6', 1);
          }
        }
      }
    } else if (i % 3 === 0) {
      for (let f = 0; f < 5; f++) {
        const y = podiumTop + 8.0 + f * 22.0;
        if (Math.abs(y - midBand) < 5.0 || y + 3.2 > shaftTop) continue;
        if ((i * 7 + f * 11) % 5 < 2) {
          rect(0.06, w - 0.06, y, y + 3.2, 0.17, (i + f) % 3 === 0 ? '#d8edf5' : '#eddcb6', 1);
        }
      }
    }
  }

  await exportBuckets(buckets, ['GlassTower_panel', 'GlassTower_glow'], [0.60, 0.64, 0.56], 'public/models/heroes/glass-tower.glb', 'glass-tower-');
  console.log('Generated public/models/heroes/glass-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 파크 하얏트 서울 (삼성역 1번 출구 앞, 24층, 100.9m, 짙은 화강석과 전면 통유리 + 최상층 스카이라운지 크라운)
async function buildParkHyattSeoul() {
  const buildings = loadBuildings('public/chunks/c_15_12.bin');
  const target = buildings.find(b => Math.abs(b.h - 100.9) < 0.2 && b.pts.length === 40);
  if (!target) throw new Error('Park Hyatt Seoul footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];
  const glass = ['#243440', '#2b3d4b', '#1f2e39', '#314554'];
  const darkStone = '#35393e';
  const bronzeTrim = '#5a5248';
  const steel = '#282c30';

  const base = 4.8;
  const podiumTop = 12.8;
  const floors = 20;
  const stride = 3.9;
  const shaftTop = podiumTop + floors * stride; // 90.8m
  const crownTop = 97.6; // roof 100.9m (leave 3.3m for rooftop sign)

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

    const bays = Math.max(1, Math.round(w / 5.4));
    const bw = w / bays;

    // 1) 저층부 짙은 화강석 포디엄 (4.8 ~ 12.8m)
    rect(-0.06, w + 0.06, base, podiumTop, 0.15, darkStone);
    rect(-0.08, w + 0.08, podiumTop - 0.45, podiumTop + 0.2, 0.27, bronzeTrim);
    if (w >= 6.0) {
      rect(0.4, w - 0.4, podiumTop - 0.3, podiumTop - 0.14, 0.29, '#f0d4a0', 1);
    }

    // 2) 본체 전면 통유리 + 짙은 화강석 양끝 필라스터 (12.8 ~ 90.8m)
    rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    if (w >= 7.0) {
      rect(-0.06, 0.72, base, crownTop, 0.27, darkStone);
      rect(w - 0.72, w + 0.06, base, crownTop, 0.27, darkStone);
    }
    for (let k = 1; k < bays; k++) {
      const cx = k * bw;
      rect(cx - 0.08, cx + 0.08, podiumTop, shaftTop, 0.20, steel);
    }

    // 20개 객실층: 수평 슬림 다크스틸 프레임(2층 간격 강조)과 따뜻한 호텔 객실 조명
    for (let f = 0; f < floors; f += 2) {
      const y = podiumTop + f * stride;
      rect(-0.04, w + 0.04, y, y + 0.36, 0.22, steel);
      for (let k = 0; k < bays; k++) {
        const hash = (k * 13 + f * 7 + i * 5) % 11;
        if (hash < 3) {
          const pad = w >= 7.0 ? 0.85 : 0.2;
          const l = Math.max(pad, k * bw + 0.22);
          const r = Math.min(w - pad, (k + 1) * bw - 0.22);
          rect(l, r, y + 0.55, y + stride - 0.2, 0.17, '#f2d8a6', 1);
        }
      }
    }

    // 3) 최상층 스카이라운지, 인피니티풀 유리 크라운 (90.8 ~ 97.6m)
    rect(-0.06, w + 0.06, shaftTop, crownTop, 0.16, '#2e414f');
    rect(-0.08, w + 0.08, shaftTop, shaftTop + 0.5, 0.28, bronzeTrim);
    rect(-0.08, w + 0.08, crownTop - 0.75, crownTop, 0.30, darkStone);
    if (w >= 4.0) {
      rect(0.4, w - 0.4, shaftTop + 1.2, crownTop - 1.4, 0.20, '#f3d8a4', 1);
    }
  }

  await exportBuckets(buckets, ['ParkHyattSeoul_panel', 'ParkHyattSeoul_glow'], [0.68, 0.56, 0.38], 'public/models/heroes/park-hyatt-seoul.glb', 'park-hyatt-seoul-');
  console.log('Generated public/models/heroes/park-hyatt-seoul.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildGlassTower();
await buildParkHyattSeoul();
