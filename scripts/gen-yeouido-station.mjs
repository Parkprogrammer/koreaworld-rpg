// 여의도역 사거리 주요 건물 외장 (에스트레뉴, The-K타워).
// 에스트레뉴: 서울 영등포구 국제금융로2길 37 (여의도동 26), 여의도역 3번 출구 앞, 지상 36층, 청크 높이 154.2m.
// The-K타워(한국교직원공제회관): 서울 영등포구 여의나루로 50 (여의도동 35-3), 여의도역 5번 출구 앞, 지상 27층, 청크 높이 120.0m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_-10_9.bin).
// 층별 높이, 패널 색, 야간 조명과 창 분할은 공개 건축 정보에 맞춘 추정(approxFacade, approxDims).
// 저층 상가(지상 1층)와 옥상 건물명 표지 공간은 가리지 않고 남겨 둔다.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const raw = readFileSync('public/chunks/c_-10_9.bin');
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.34 : 0.42).setMetallicFactor(lit ? 0.08 : 0.20);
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

// 1. 에스트레뉴 (국제금융로2길 37, 지상 36층, 154.2m, 청회색 유리 커튼월과 흰색 수평 리본 띠)
async function buildSTrenue() {
  const target = buildings.find(b => Math.abs(b.h - 154.2) < 0.2 && b.pts.length === 8);
  if (!target) throw new Error('S-Trenue footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const glass = ['#2a5068', '#335d78', '#23455c', '#3c6a87'];
  const mullion = '#24313c';
  const ribbon = '#dce1e6';
  const silver = '#c6cdd5';
  const pier = '#2c353f';

  const base = 4.65;
  const podiumTop = 13.5;
  const floors = 32;
  const stride = 4.1;
  const shaftTop = podiumTop + floors * stride; // 144.7m
  const crownTop = 151.6; // roof 154.2m (leave space for rooftop sign)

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

    const bays = Math.max(4, Math.round(w / 5.2));
    const bw = w / bays;

    // 1) 저층부 로비 포디엄 (4.65 ~ 13.5m)
    rect(-0.08, w + 0.08, base, podiumTop, 0.14, '#213c4e');
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      rect(Math.max(0, cx - 0.30), Math.min(w, cx + 0.30), base, podiumTop, 0.24, pier);
    }
    rect(-0.1, w + 0.1, podiumTop - 0.6, podiumTop + 0.25, 0.32, ribbon);
    rect(0.5, w - 0.5, podiumTop - 0.44, podiumTop - 0.28, 0.35, '#f0dbb4', 1);

    // 2) 본체 유리 커튼월과 코너 은색 수직 핀 (13.5 ~ 144.7m)
    rect(-0.08, w + 0.08, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    rect(-0.08, 0.72, base, crownTop, 0.28, silver);
    rect(w - 0.72, w + 0.08, base, crownTop, 0.28, silver);

    for (let k = 1; k < bays; k++) {
      const cx = k * bw;
      rect(cx - 0.09, cx + 0.09, podiumTop, shaftTop, 0.20, mullion);
    }

    // 32개 층: 흰색 수평 리본 띠 + 중간 기계실 루버(17층) + 야간 주거/오피스 불빛
    for (let f = 0; f < floors; f++) {
      const y = podiumTop + f * stride;
      if (f === 16) {
        rect(0.7, w - 0.7, y, y + stride, 0.19, '#1f2c37');
        for (let s = 0; s < 3; s++) {
          rect(0.7, w - 0.7, y + 0.65 + s * 1.05, y + 0.95 + s * 1.05, 0.24, '#8b97a3');
        }
        continue;
      }
      rect(0.7, w - 0.7, y, y + 0.82, 0.24, f % 4 === 0 ? ribbon : silver);
      for (let k = 0; k < bays; k++) {
        const hash = (k * 13 + f * 11 + i * 5) % 23;
        if (hash < 4) {
          const l = Math.max(0.85, k * bw + 0.24);
          const r = Math.min(w - 0.85, (k + 1) * bw - 0.24);
          rect(l, r, y + 0.98, y + stride - 0.20, 0.18, hash === 0 ? '#dce7f3' : '#ecd9b2', 1);
        }
      }
    }

    // 3) 최상층 크라운 루버 스크린과 야간 테두리 선 (144.7 ~ 151.6m)
    rect(-0.08, w + 0.08, shaftTop, crownTop, 0.18, '#23323f');
    for (let k = 1; k < bays; k++) {
      const cx = k * bw;
      rect(cx - 0.14, cx + 0.14, shaftTop, crownTop, 0.25, silver);
    }
    rect(-0.1, w + 0.1, shaftTop, shaftTop + 0.65, 0.28, ribbon);
    rect(-0.1, w + 0.1, crownTop - 0.72, crownTop, 0.30, ribbon);
    rect(0.3, w - 0.3, crownTop - 0.48, crownTop - 0.24, 0.33, '#d9e8f7', 1);
  }

  await exportBuckets(buckets, ['STrenue_panel', 'STrenue_glow'], [0.64, 0.58, 0.48], 'public/models/heroes/s-trenue.glb', 's-trenue-');
  console.log('Generated public/models/heroes/s-trenue.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. The-K타워 (여의나루로 50, 지상 27층, 120.0m, 짙은 청색 유리 커튼월과 샴페인 실버 수직 핀)
async function buildTheKTower() {
  const target = buildings.find(b => Math.abs(b.h - 120.0) < 0.2 && b.pts.length === 12);
  if (!target) throw new Error('The-K Tower footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];

  const glass = ['#2e5a74', '#386885', '#264e66', '#427594'];
  const finSilver = '#cfd4da';
  const finWarm = '#c4c2bc';
  const spandrel = '#adb5be';
  const pier = '#31373e';

  const base = 4.65;
  const podiumTop = 13.2;
  const floors = 24;
  const stride = 4.1;
  const shaftTop = podiumTop + floors * stride; // 111.6m
  const crownTop = 117.6; // roof 120.0m (leave space for rooftop sign)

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
    const bays = Math.max(2, Math.round(w / 4.8));
    const bw = w / bays;

    // 1) 저층부 로비 포디엄 (4.65 ~ 13.2m)
    rect(-0.08, w + 0.08, base, podiumTop, 0.14, '#244254');
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      rect(Math.max(0, cx - 0.30), Math.min(w, cx + 0.30), base, podiumTop, 0.24, pier);
    }
    rect(-0.1, w + 0.1, podiumTop - 0.55, podiumTop + 0.25, 0.32, finSilver);
    if (isMajor) rect(0.5, w - 0.5, podiumTop - 0.42, podiumTop - 0.26, 0.35, '#f2dcb4', 1);

    // 2) 본체 유리 커튼월과 리듬감 있는 수직 은색 핀 (13.2 ~ 111.6m)
    rect(-0.08, w + 0.08, podiumTop, shaftTop, 0.13, glass[i % glass.length]);
    for (let k = 0; k <= bays; k++) {
      const cx = k * bw;
      const pw = (k === 0 || k === bays) ? 0.55 : 0.17;
      rect(Math.max(-0.08, cx - pw), Math.min(w + 0.08, cx + pw), podiumTop, crownTop, 0.27, k % 2 ? finWarm : finSilver);
    }

    // 24개 오피스층 + 중간 기계실(13층) + 야간 사무실 불빛
    for (let f = 0; f < floors; f++) {
      const y = podiumTop + f * stride;
      if (f === 12) {
        rect(0.55, w - 0.55, y, y + stride, 0.19, '#22303b');
        for (let s = 0; s < 3; s++) {
          rect(0.55, w - 0.55, y + 0.65 + s * 1.05, y + 0.92 + s * 1.05, 0.24, '#8d99a5');
        }
        continue;
      }
      if (isMajor || f % 2 === 0) {
        rect(0.55, w - 0.55, y, y + 0.66, 0.22, f % 4 === 0 ? finSilver : spandrel);
      }
      if (isMajor) {
        for (let k = 0; k < bays; k++) {
          const hash = (k * 11 + f * 13 + i * 7) % 21;
          if (hash < 4) {
            const l = Math.max(0.65, k * bw + 0.22);
            const r = Math.min(w - 0.65, (k + 1) * bw - 0.22);
            rect(l, r, y + 0.84, y + stride - 0.18, 0.18, hash === 0 ? '#dce7f3' : '#ead9b3', 1);
          }
        }
      }
    }

    // 3) 최상층 크라운 스크린과 야간 테두리 선 (111.6 ~ 117.6m)
    rect(-0.08, w + 0.08, shaftTop, crownTop, 0.18, '#253543');
    rect(-0.1, w + 0.1, shaftTop, shaftTop + 0.6, 0.28, finSilver);
    rect(-0.1, w + 0.1, crownTop - 0.7, crownTop, 0.30, '#dde2e8');
    if (isMajor) rect(0.3, w - 0.3, crownTop - 0.48, crownTop - 0.26, 0.33, '#e4edf7', 1);
  }

  await exportBuckets(buckets, ['TheKTower_panel', 'TheKTower_glow'], [0.62, 0.56, 0.48], 'public/models/heroes/the-k-tower.glb', 'the-k-tower-');
  console.log('Generated public/models/heroes/the-k-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildSTrenue();
await buildTheKTower();
