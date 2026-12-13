// 명동역과 을지로입구역 주요 건물 외장 (명동 밀리오레, 하나은행 본점).
// 명동 밀리오레: 서울 중구 퇴계로 115 (충무로1가 24-1), 명동역 5, 6번 출구 앞, 지상 17층, 청크 높이 78.0m.
// 하나은행 본점: 서울 중구 을지로 35 (을지로1가 101-1), 을지로입구역 1, 2번 출구 앞, 지상 26층, 청크 높이 110.0m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_1_1.bin, public/chunks/c_0_0.bin).
// 층별 높이, 패널 색, 야간 조명, 창 분할은 공개 건축 정보(층수, 곡면 커튼월, 수평 알루미늄 핀 외관)에 맞춘 추정(approxFacade, approxDims).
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.35 : 0.44).setMetallicFactor(lit ? 0.08 : 0.18);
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

// 1. 명동 밀리오레 (명동역 5, 6번 출구 앞, 17층, 78.0m, 동측 반원형 곡면 코너 + 저층 상가 포디엄)
async function buildMiglioreMyeongdong() {
  const buildings = loadBuildings('public/chunks/c_1_1.bin');
  const target = buildings.find(b => Math.abs(b.h - 78.0) < 0.2 && b.pts.length === 52);
  if (!target) throw new Error('Migliore Myeongdong footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];
  const glass = ['#37627b', '#41708a', '#2e566d', '#497994'];
  const mullion = '#2b3844';
  const silver = '#dde2e8';
  const panelA = '#cfd5dc', panelB = '#bfc6ce';
  const warmAccent = '#c9a684';

  const base = 4.8;
  const podiumTop = 24.0; // 저층 리테일 포디엄 상단
  const floors = 14;
  const stride = 3.6;
  const top = podiumTop + floors * stride; // 74.4m (roof 78.0m, leave 3.6m for rooftop sign)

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

    const isProw = i >= 7 && i <= 19; // 명동역 5, 6번 출구를 향하는 동측 반원형 곡면 코너
    const isMainFacade = i === 3 || i === 23 || i === 24 || i === 0;

    if (isProw) {
      // 동측 곡면 유리 커튼월과 수직 은색 핀
      rect(-0.04, w + 0.04, base, top, 0.12, glass[i % glass.length]);
      rect(-0.04, w + 0.04, top - 1.2, top + 0.4, 0.19, '#2e3e4d');
      rect(-0.04, w + 0.04, top + 0.25, top + 0.6, 0.25, silver);
      rect(0, w, top - 0.55, top - 0.25, 0.23, '#f2dfb8', 1);

      // 수직 멀리온과 대표 은색 리브
      rect(0, 0.07, base, top + 0.25, 0.17, mullion);
      if (i === 7 || i === 13 || i === 19) {
        rect(0.04, 0.26, base, top + 0.55, 0.29, silver);
      }

      // 포디엄 상단 강조 띠와 야간 조명
      rect(-0.05, w + 0.05, podiumTop - 0.65, podiumTop + 0.25, 0.26, silver);
      rect(0, w, podiumTop - 0.38, podiumTop - 0.18, 0.28, '#f5deb0', 1);
      rect(-0.04, w + 0.04, base, base + 0.45, 0.21, warmAccent);

      // 상층부 수평 스팬드럴(2층 간격 강조)과 야간 창 불빛
      for (let f = 0; f < floors; f += 2) {
        const y = podiumTop + f * stride;
        rect(-0.04, w + 0.04, y, y + 0.42, 0.19, '#c2ccd6');
        if ((i * 5 + f * 7) % 11 < 3) {
          rect(0.12, w - 0.12, y + 0.6, y + stride - 0.2, 0.16, '#eddcb8', 1);
        }
      }
      // 저층 리테일 층간 띠와 밝은 매장 창
      for (let pf = 0; pf < 4; pf++) {
        const y = base + (pf + 1) * 4.6;
        if (y >= podiumTop - 0.8) break;
        rect(-0.04, w + 0.04, y, y + 0.36, 0.20, silver);
        if ((i + pf) % 3 === 0) {
          rect(0.12, w - 0.12, y - 3.6, y - 0.3, 0.16, '#f4e2bd', 1);
        }
      }
    } else if (isMainFacade) {
      // 퇴계로 남측과 명동 보행가 북측 주 입면: 알루미늄 패널 + 리본 창 + 포디엄 띠
      rect(-0.05, w + 0.05, base, top + 0.4, 0.11, panelA);
      rect(-0.05, w + 0.05, podiumTop - 0.6, podiumTop + 0.25, 0.24, silver);
      rect(0.3, w - 0.3, podiumTop - 0.35, podiumTop - 0.18, 0.26, '#f5deb0', 1);
      rect(-0.05, w + 0.05, top - 0.9, top + 0.55, 0.23, silver);
      rect(0.4, w - 0.4, top - 0.45, top - 0.22, 0.25, '#e8eef5', 1);

      const bays = Math.max(2, Math.round(w / 5.4)), bw = w / bays;
      for (let k = 0; k < bays; k++) {
        const l = k * bw, r = l + bw;
        rect(l, l + 0.12, base, top + 0.2, 0.18, mullion);
        // 저층 포디엄 리테일 창(3개 층대)
        for (let pf = 0; pf < 3; pf++) {
          const y = base + 1.0 + pf * 5.8;
          const lit = +((k * 5 + pf * 3 + i) % 5 < 2);
          rect(l + 0.32, r - 0.32, y, y + 3.6, 0.16, lit ? '#f2dfb8' : glass[(k + pf) % glass.length], lit);
        }
        // 상층부 수평 리본 창(2층 묶음으로 경량화)
        for (let f = 0; f < floors; f += 2) {
          const y = podiumTop + f * stride;
          const lit = +((k * 7 + f * 5 + i) % 11 < 3);
          rect(l + 0.28, r - 0.28, y + 0.55, y + stride * 1.65, 0.16, lit ? '#ead8b2' : glass[(k + f) % glass.length], lit);
        }
      }
      // 포디엄 하단 따뜻한 석재 띠
      rect(-0.04, w + 0.04, base, base + 0.5, 0.20, warmAccent);
    } else {
      // 서측과 꺾임면: 깔끔한 밝은 패널 + 층 줄눈
      rect(-0.03, w + 0.03, base, top + 0.4, 0.10, panelB);
      rect(-0.03, w + 0.03, podiumTop - 0.5, podiumTop + 0.2, 0.18, silver);
      rect(-0.03, w + 0.03, top - 0.6, top + 0.45, 0.18, silver);
      if (w >= 4.0) {
        const cols = Math.max(1, Math.round(w / 4.2)), cw = w / cols;
        for (let f = 1; f < floors; f += 3) {
          const y = podiumTop + f * stride;
          for (let k = 0; k < cols; k++) {
            const lit = +((k * 3 + f * 5 + i) % 7 < 2);
            rect(k * cw + 0.4, (k + 1) * cw - 0.4, y + 0.6, y + stride - 0.3, 0.14, lit ? '#e5d4b0' : '#355669', lit);
          }
        }
      }
    }
  }

  await exportBuckets(buckets, ['MiglioreMyeongdong_panel', 'MiglioreMyeongdong_glow'], [0.66, 0.58, 0.45], 'public/models/heroes/migliore-myeongdong.glb', 'migliore-myeongdong-');
  console.log('Generated public/models/heroes/migliore-myeongdong.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 하나은행 본점 (을지로입구역 1, 2번 출구 앞, 26층, 110.0m, 수평 흰색 알루미늄 루버 핀 + 청록 유리 커튼월)
async function buildHanaBankHq() {
  const buildings = loadBuildings('public/chunks/c_0_0.bin');
  const target = buildings.find(b => Math.abs(b.h - 110.0) < 0.2 && b.pts.length === 26);
  if (!target) throw new Error('Hana Bank HQ footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];
  const glass = ['#2d5d6b', '#356a79', '#275360', '#3d7484'];
  const finWhite = '#e4e8ed';
  const silver = '#cdd4dc';
  const stonePier = '#d4d8dc';
  const mullion = '#243540';

  const base = 4.8;
  const podiumTop = 13.2;
  const floors = 22;
  const stride = 4.0;
  const shaftTop = podiumTop + floors * stride; // 101.2m
  const crownTop = 107.2; // roof 110.0m (leave 2.8m for rooftop sign)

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

    const isCornerCurve = i >= 5 && i <= 8;
    const bays = Math.max(1, Math.round(w / 5.2));
    const bw = w / bays;

    // 1) 저층부 로비 포디엄 (4.8 ~ 13.2m): 밝은 화강석 수직 기둥 + 깊은 로비 유리
    rect(-0.06, w + 0.06, base, podiumTop, 0.14, '#234752');
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      rect(Math.max(0, cx - 0.30), Math.min(w, cx + 0.30), base, podiumTop, 0.25, stonePier);
    }
    rect(-0.08, w + 0.08, podiumTop - 0.55, podiumTop + 0.22, 0.34, finWhite);
    if (w >= 4.0) {
      rect(0.3, w - 0.3, podiumTop - 0.40, podiumTop - 0.22, 0.36, '#e8f4f0', 1);
    }

    // 2) 본체 청록 유리 커튼월 배경 및 양끝 수직 필라스터 (13.2 ~ 101.2m)
    rect(-0.06, w + 0.06, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    if (!isCornerCurve && w >= 6.0) {
      rect(-0.06, 0.52, base, crownTop, 0.26, silver);
      rect(w - 0.52, w + 0.06, base, crownTop, 0.26, silver);
    }

    // 수직 멀리온
    for (let k = 1; k < bays; k++) {
      const cx = k * bw;
      rect(cx - 0.08, cx + 0.08, podiumTop, shaftTop, 0.20, mullion);
    }

    // 22개 기준층: 을지로 하나은행 본점의 특징인 밝은 흰색 수평 알루미늄 핀 + 중간 기계실 루버(11층)
    for (let f = 0; f < floors; f++) {
      const y = podiumTop + f * stride;
      if (f === 11) {
        rect(0, w, y, y + stride, 0.21, '#20303a');
        rect(-0.06, w + 0.06, y + 0.9, y + 1.35, 0.28, '#95a5b0');
        rect(-0.06, w + 0.06, y + 2.4, y + 2.85, 0.28, '#95a5b0');
        continue;
      }
      // 시그니처 수평 흰색 루버 핀
      rect(-0.06, w + 0.06, y, y + 0.62, 0.28, finWhite);
      // 야간 사무실 불빛 (주요 베이만 선별해 드로우와 삼각형 예산 유지)
      for (let k = 0; k < bays; k++) {
        const hash = (k * 11 + f * 17 + i * 7) % 19;
        if (hash < 3) {
          const pad = isCornerCurve ? 0.14 : 0.35;
          const l = Math.max(pad, k * bw + 0.2);
          const r = Math.min(w - pad, (k + 1) * bw - 0.2);
          rect(l, r, y + 0.85, y + stride - 0.22, 0.18, hash === 0 ? '#d8edf0' : '#ebdab5', 1);
        }
      }
    }

    // 3) 최상층 크라운 스크린과 청록빛 야간 테두리 선 (101.2 ~ 107.2m)
    rect(-0.06, w + 0.06, shaftTop, crownTop, 0.19, '#1f333e');
    rect(-0.08, w + 0.08, shaftTop, shaftTop + 0.55, 0.30, finWhite);
    rect(-0.08, w + 0.08, crownTop - 0.72, crownTop, 0.32, finWhite);
    rect(0.15, w - 0.15, crownTop - 0.48, crownTop - 0.22, 0.35, '#c8f0e8', 1);
  }

  await exportBuckets(buckets, ['HanaBankHq_panel', 'HanaBankHq_glow'], [0.56, 0.66, 0.60], 'public/models/heroes/hana-bank-hq.glb', 'hana-bank-hq-');
  console.log('Generated public/models/heroes/hana-bank-hq.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildMiglioreMyeongdong();
await buildHanaBankHq();
