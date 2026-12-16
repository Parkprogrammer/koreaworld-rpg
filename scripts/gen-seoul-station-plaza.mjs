// 서울역 광장 맞은편 주요 건물 외장 (서울스퀘어, 연세세브란스빌딩).
// 서울스퀘어: 서울 중구 한강대로 416 (남대문로5가 541), 지상 23층, 청크 높이 81.9m, 101m 폭 적갈색 벽돌 슬래브와 야간 미디어 파사드.
// 연세세브란스빌딩: 서울 중구 통일로 10 (남대문로5가 84-11), 지상 24층, 청크 높이 105.0m, 밝은 화강석과 청회색 커튼월 타워.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_-1_2.bin).
// 층별 높이, 패널 색, 야간 조명과 창 분할은 공개 건축 정보에 맞춘 추정(approxFacade, approxDims).
// 저층 상가(지상 1층)와 옥상 건물명 표지 공간은 가리지 않고 남겨 둔다.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const raw = readFileSync('public/chunks/c_-1_2.bin');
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.35 : 0.56).setMetallicFactor(lit ? 0.06 : 0.10);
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

// 1. 서울스퀘어 (한강대로 416, 23층, 81.9m, 적갈색 벽돌 슬래브 + 서울역 광장향 미디어 파사드)
async function buildSeoulSquare() {
  const target = buildings.find(b => Math.abs(b.h - 81.9) < 0.2 && b.pts.length === 74);
  if (!target) throw new Error('Seoul Square footprint changed');
  const { pts, ox, oz } = getRing(target);
  const outline = pts.map(([x, z]) => [x - ox, z - oz]);
  execFileSync('blender', ['-b', '-t', '1', '--python-exit-code', '1',
    '-P', 'scripts/blender/station_square.py', '--', JSON.stringify(outline)], { stdio: 'inherit' });
}

// 2. 연세세브란스빌딩 (통일로 10, 지상 24층, 105.0m, 밝은 화강석 수직 필라스터와 청회색 유리 리본창)
async function buildYonseiSeverance() {
  const target = buildings.find(b => Math.abs(b.h - 105.0) < 0.2 && b.pts.length === 32);
  if (!target) throw new Error('Yonsei Severance footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const graniteA = '#c7c0b6';
  const graniteB = '#bab3a8';
  const graniteDark = '#5b5e63';
  const glass = ['#2e566c', '#36637b', '#274c60', '#3f6e87'];
  const mullion = '#2a3640';

  const base = 4.65;
  const podiumTop = 13.0;
  const floors = 21;
  const stride = 3.9;
  const shaftTop = podiumTop + floors * stride; // 94.9m
  const crownTop = 102.4; // roof 105.0m (leave space for rooftop sign)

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

    const isMajor = w >= 12.0;
    const bays = Math.max(1, Math.round(w / 4.4)), bw = w / bays;

    // 1) 저층 화강석 로비 포디엄 (4.65 ~ 13.0m)
    rect(-0.06, w + 0.06, base, podiumTop, 0.14, '#243d4d');
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      rect(Math.max(0, cx - 0.34), Math.min(w, cx + 0.34), base, podiumTop, 0.24, graniteDark);
    }
    rect(-0.08, w + 0.08, podiumTop - 0.55, podiumTop + 0.25, 0.30, graniteA);
    if (isMajor) rect(0.4, w - 0.4, podiumTop - 0.42, podiumTop - 0.28, 0.33, '#f0dbb5', 1);

    // 2) 본체: 밝은 화강석 수직 기둥 + 청회색 유리 커튼월 리본 (13.0 ~ 94.9m)
    rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      const pw = (k === 0 || k === bays) ? 0.65 : 0.26;
      rect(Math.max(-0.06, cx - pw), Math.min(w + 0.06, cx + pw), podiumTop, crownTop, 0.25, (k + i) % 2 ? graniteA : graniteB);
    }

    if (isMajor) {
      for (let f = 0; f < floors; f++) {
        const y = podiumTop + f * stride;
        rect(0, w, y, y + 1.08, 0.23, f % 5 === 0 ? graniteB : graniteA);
        // 야간 사무실 조명
        for (let k = 0; k < bays; k++) {
          const h = (k * 13 + f * 11 + i * 7) % 19;
          if (h < 4) {
            rect(k * bw + 0.32, (k + 1) * bw - 0.32, y + 1.24, y + stride - 0.18, 0.18, h === 0 ? '#dbe6f2' : '#ead8b2', 1);
          }
        }
      }
    } else {
      // 모서리 노치면: 깔끔한 화강석 + 2층 간격 스팬드럴
      for (let f = 0; f < floors; f += 2) {
        const y = podiumTop + f * stride;
        rect(0, w, y, y + 1.0, 0.21, graniteA);
      }
    }

    // 3) 최상층 크라운 기계실 루버와 화강석 코니스 (94.9 ~ 102.4m)
    rect(-0.06, w + 0.06, shaftTop, crownTop, 0.19, mullion);
    rect(-0.08, w + 0.08, shaftTop, shaftTop + 0.75, 0.27, graniteA);
    rect(-0.08, w + 0.08, crownTop - 0.85, crownTop, 0.29, '#d5cfc6');
    if (isMajor) rect(0.3, w - 0.3, crownTop - 0.56, crownTop - 0.32, 0.32, '#e6edf6', 1);
  }

  await exportBuckets(buckets, ['YonseiSeverance_panel', 'YonseiSeverance_glow'], [0.62, 0.56, 0.47], 'public/models/heroes/yonsei-severance.glb', 'yonsei-severance-');
  console.log('Generated public/models/heroes/yonsei-severance.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildSeoulSquare();
if (!process.argv.includes('--square-only')) await buildYonseiSeverance();
