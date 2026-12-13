// 강남역 사거리 주요 건물 외장 (이즈타워, 메리츠타워).
// 이즈타워: 서울 강남구 강남대로 406 (역삼동 821), 강남역 11번 출구 앞, 지상 15층, 청크 높이 57.6m.
// 메리츠타워: 서울 강남구 강남대로 382 (역삼동 825-2), 강남역 2번 출구 남쪽, 지상 30층, 청크 높이 143.3m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_8_15.bin).
// 층별 높이, 패널 색, 야간 조명, 창 분할은 공개 건축 정보(층수, 유리 커튼월 외관)에 맞춘 추정(approxFacade, approxDims).
// 저층 상가(지상 1층)와 옥상 건물명 표지 공간은 가리지 않고 남겨 둔다.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const raw = readFileSync('public/chunks/c_8_15.bin');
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.36 : 0.44).setMetallicFactor(lit ? 0.08 : 0.18);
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

// 1. 이즈타워 (강남역 11번 출구 앞, 15층, 57.6m, 서남향 곡면 코너 커튼월)
async function buildEzTower() {
  const target = buildings.find(b => Math.abs(b.h - 57.6) < 0.2 && b.pts.length === 42);
  if (!target) throw new Error('EZ Tower footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];
  const glass = ['#3c687c', '#457388', '#335d71', '#4c7c91'];
  const mullion = '#2d3a45';
  const silver = '#d4d9df';
  const panelA = '#c3c8ce', panelB = '#b6bcc3';

  const base = 4.65;
  const floors = 14;
  const stride = 3.55;
  const top = base + floors * stride; // 54.35m (crown fascia up to 55.4m, roof 57.6m)

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    if (w < 0.3) continue;
    const u = dx / w, v = dz / w;
    const x = ax - ox, z = az - oz;
    const pt = (a, y, d) => [x + u * a + v * d, y, z + v * a - u * d];
    const rect = (l, r, b, t, d, hex, lit = 0) => {
      if (!(l < r && b < t)) return;
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], new Color(hex).toArray()]);
    };

    const isCurve = i >= 2 && i <= 10;
    const isMainWing = i === 1 || i === 12;

    if (isCurve) {
      // 강남역 사거리 11번 출구를 감싸는 곡면 유리 커튼월
      rect(-0.04, w + 0.04, base, top, 0.12, glass[i % glass.length]);
      rect(-0.04, w + 0.04, top, top + 1.05, 0.17, '#344654');
      rect(-0.04, w + 0.04, top + 0.9, top + 1.15, 0.24, silver);

      // 수직 멀리온과 코너 은색 수직 핀
      const n = Math.max(1, Math.round(w / 1.15)), pitch = w / n;
      for (let k = 0; k < n; k++) {
        rect(k * pitch, k * pitch + 0.065, base, top + 0.9, 0.17, mullion);
      }
      if (i === 2 || i === 6 || i === 10) {
        rect(0.02, 0.24, base, top + 1.05, 0.28, silver);
      }

      // 층간 스팬드럴 띠와 야간 창 불빛
      for (let f = 0; f < floors; f++) {
        const y = base + f * stride;
        rect(-0.04, w + 0.04, y, y + 0.44, 0.19, f === 0 ? silver : '#b8c3cc');
        if (f === 0) rect(0, w, y + 0.04, y + 0.14, 0.23, '#f2dab0', 1);
        if ((i * 5 + f * 7) % 11 < 3) {
          rect(0.12, w - 0.12, y + 0.56, y + stride - 0.16, 0.15, '#e8d7b5', 1);
        }
      }
      // 상층부 야간 테두리 빛
      rect(0, w, top + 0.12, top + 0.24, 0.21, '#dce8f5', 1);
    } else if (isMainWing) {
      // 테헤란로 남측과 강남대로 북측 날개: 알루미늄 패널 + 수평 리본 창
      rect(-0.05, w + 0.05, base, top + 1.05, 0.11, panelA);
      const cols = Math.max(2, Math.round(w / 2.2)), cw = w / cols;
      for (let k = 0; k < cols; k++) {
        const l = k * cw, r = l + cw;
        rect(l + 0.04, r - 0.04, base, top + 0.9, 0.14, (k + i) % 2 ? panelA : panelB);
        rect(l, l + 0.07, base, top + 0.9, 0.18, mullion);
      }
      for (let f = 0; f < floors; f++) {
        const y = base + f * stride;
        rect(-0.03, w + 0.03, y, y + 0.34, 0.19, silver);
        for (let k = 0; k < cols; k++) {
          const l = k * cw + 0.16, r = (k + 1) * cw - 0.16;
          const lit = +((k * 7 + f * 5 + i) % 13 < 3);
          rect(l, r, y + 0.55, y + stride - 0.22, 0.17, lit ? '#e9d8b3' : glass[(k + f) % glass.length], lit);
        }
      }
      rect(-0.04, w + 0.04, top, top + 1.15, 0.22, silver);
      rect(0, w, base + 0.04, base + 0.14, 0.22, '#f2dab0', 1);
    } else {
      // 동측 이면: 깔끔한 밝은 석재/패널과 층 줄눈
      rect(-0.03, w + 0.03, base, top + 1.05, 0.10, '#a6abb1');
      for (let f = 0; f < floors; f += 2) {
        const y = base + f * stride;
        rect(0, w, y, y + 0.16, 0.14, '#7d838a');
      }
      if (w >= 4.0) {
        const cols = Math.max(1, Math.round(w / 2.8)), cw = w / cols;
        for (let f = 1; f < floors; f += 2) {
          const y = base + f * stride;
          for (let k = 0; k < cols; k++) {
            const lit = +((k * 3 + f * 5 + i) % 9 < 2);
            rect(k * cw + 0.35, (k + 1) * cw - 0.35, y + 0.7, y + stride - 0.4, 0.13, lit ? '#dfd0ae' : '#355363', lit);
          }
        }
      }
    }
  }

  await exportBuckets(buckets, ['EzTower_panel', 'EzTower_glow'], [0.62, 0.56, 0.46], 'public/models/heroes/ez-tower.glb', 'ez-tower-');
  console.log('Generated public/models/heroes/ez-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 메리츠타워 (강남대로 382, 지상 30층, 143.3m, 대형 프라임 오피스 유리 커튼월)
async function buildMeritzTower() {
  const target = buildings.find(b => Math.abs(b.h - 143.3) < 0.2 && b.pts.length === 8);
  if (!target) throw new Error('Meritz Tower footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];
  const glass = ['#36617a', '#3f6e89', '#2e566e', '#487994'];
  const mullion = '#2a3743';
  const silver = '#cfd6de';
  const pier = '#2d3741';

  const base = 4.8;
  const podiumTop = 12.8;
  const floors = 27;
  const stride = 4.4;
  const shaftTop = podiumTop + floors * stride; // 131.6m
  const crownTop = 140.4; // roof 143.3m (leave space for rooftop sign)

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

    const bays = Math.max(4, Math.round(w / 4.2));
    const bw = w / bays;

    // 1) 저층부 로비 포디엄 (4.8 ~ 12.8m)
    rect(-0.08, w + 0.08, base, podiumTop, 0.14, '#294b5e');
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      rect(Math.max(0, cx - 0.28), Math.min(w, cx + 0.28), base, podiumTop, 0.24, pier);
    }
    rect(-0.1, w + 0.1, podiumTop - 0.55, podiumTop + 0.2, 0.32, silver);
    rect(0.4, w - 0.4, podiumTop - 0.42, podiumTop - 0.28, 0.34, '#f0dbb5', 1);

    // 2) 본체 유리 커튼월 배경 및 양끝 은색 필라스터 (12.8 ~ 131.6m)
    rect(-0.08, w + 0.08, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    rect(-0.08, 0.72, base, crownTop, 0.28, '#c5ccd4');
    rect(w - 0.72, w + 0.08, base, crownTop, 0.28, '#c5ccd4');

    // 수직 멀리온 (베이 경계)
    for (let k = 1; k < bays; k++) {
      const cx = k * bw;
      rect(cx - 0.09, cx + 0.09, podiumTop, shaftTop, 0.21, mullion);
    }

    // 27개 기준층: 수평 은색 스팬드럴 + 중간 기계실 루버층(14층) + 야간 오피스 조명
    for (let f = 0; f < floors; f++) {
      const y = podiumTop + f * stride;
      if (f === 13) {
        // 중간 기계실 루버 대역
        rect(0.7, w - 0.7, y, y + stride, 0.19, '#24313c');
        for (let s = 0; s < 3; s++) {
          rect(0.7, w - 0.7, y + 0.7 + s * 1.1, y + 1.0 + s * 1.1, 0.24, '#8e9aa6');
        }
        continue;
      }
      rect(0.7, w - 0.7, y, y + 0.72, 0.23, silver);
      // 야간 사무실 불빛 (베이별 자연스러운 패턴)
      for (let k = 0; k < bays; k++) {
        const hash = (k * 13 + f * 17 + i * 7) % 19;
        if (hash < 4) {
          const l = Math.max(0.85, k * bw + 0.22);
          const r = Math.min(w - 0.85, (k + 1) * bw - 0.22);
          rect(l, r, y + 0.92, y + stride - 0.22, 0.18, hash === 0 ? '#dce7f2' : '#ead9b3', 1);
        }
      }
    }

    // 3) 최상층 크라운 기계실 루버 스크린과 야간 테두리 선 (131.6 ~ 140.4m)
    rect(-0.08, w + 0.08, shaftTop, crownTop, 0.18, '#263542');
    for (let k = 1; k < bays; k++) {
      const cx = k * bw;
      rect(cx - 0.14, cx + 0.14, shaftTop, crownTop, 0.25, '#bcc5ce');
    }
    rect(-0.1, w + 0.1, shaftTop, shaftTop + 0.65, 0.28, silver);
    rect(-0.1, w + 0.1, crownTop - 0.75, crownTop, 0.30, '#dbe2e9');
    rect(0.2, w - 0.2, crownTop - 0.52, crownTop - 0.26, 0.33, '#d7e6f7', 1);
  }

  await exportBuckets(buckets, ['MeritzTower_panel', 'MeritzTower_glow'], [0.64, 0.58, 0.48], 'public/models/heroes/meritz-tower.glb', 'meritz-tower-');
  console.log('Generated public/models/heroes/meritz-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildEzTower();
await buildMeritzTower();
