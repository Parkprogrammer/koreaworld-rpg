// 홍대입구역 주요 거리뷰 건물 외장 (L7 홍대, LG 팰리스).
// L7 홍대: 서울 마포구 양화로 141 (동교동 160-5), 홍대입구역 1번 출구 앞, 지상 22층, 청크 높이 80.0m.
// LG 팰리스: 서울 마포구 양화로 156 (동교동 165-8), 홍대입구역 9번 출구 위, 지상 20층, 청크 높이 71.9m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_-10_2.bin).
// 층별 높이, 패널 색, 야간 조명과 창 분할은 공개 건축 정보에 맞춘 추정(approxFacade, approxDims).
// 저층 상가 전면(0 ~ 4.65m)은 모서리 아케이드 기둥만 지면(y=0)에 닿게 두고 상가 입구는 열어 두며, 옥상 표지 공간도 남겨 둔다.
import { readFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { decodeChunk } from '../src/chunk-decode.js';

const raw = readFileSync('public/chunks/c_-10_2.bin');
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

async function exportBuckets(buckets, names, emissive, outPath, { packColors = false } = {}) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  for (const [lit, faces] of buckets.entries()) {
    if (!faces.length) continue;
    const pos = [], norm = [], color = [], idx = [];
    for (const [pts, n, c] of faces) {
      const k = pos.length / 3;
      for (const [j, q] of pts.entries()) {
        pos.push(...q);
        norm.push(...n);
        color.push(...(Array.isArray(c[0]) ? c[j] : c));
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.34 : 0.48).setMetallicFactor(lit ? 0.08 : 0.16);
    if (lit) mat.setEmissiveFactor(emissive);
    const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new IndexArr(idx), 'SCALAR'));
    for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) {
      const packed = packColors && k === 'COLOR_0';
      prim.setAttribute(k, packed ? attr(Uint8Array.from(a, v => Math.round(v * 255))).setNormalized(true) : attr(new Float32Array(a)));
    }
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  await new NodeIO().write(outPath, doc);
}

// 양화로 남쪽 사선 야경 참고 https://l7-hongdae.seoulhotelspage.com/en/
// 저층 유리 상가, 기둥 사이 유리, 객실 13단, 꼭대기의 짧은 세로 조명.
// 사진에 보이지 않는 뒷면, 층별 높이, 격자 간격, 색과 점등 분포는 추정.
async function buildL7Hongdae() {
  const target = buildings.find(b => Math.abs(b.h - 80.0) < 0.2 && b.pts.length === 20);
  if (!target) throw new Error('L7 Hongdae footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];
  const base = 4.65, podium = 15.3, rooms = 21, floors = 13, stride = 3.4;
  const lounge = rooms + floors * stride, top = 77.6;
  const frame = '#353848', silver = '#bfc2c7';
  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    const u = dx / w, v = dz / w;
    const pt = (a, y, d) => [ax - ox + u * a + v * d, y, az - oz + v * a - u * d];
    const rect = (l, r, b, t, d, lower, upper = lower, lit = 0) => {
      const lo = new Color(lower).toArray(), hi = new Color(upper).toArray();
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], [lo, hi, hi, lo]]);
    };

    // 뒤쪽의 짧은 꺾임에는 창이나 조명이 한 칸씩 중복되지 않도록 한다.
    if (w < 12) {
      rect(-.04, w + .04, base, podium, .14, '#535b67', '#969599');
      rect(-.04, w + .04, podium, top, .14, frame, '#616579');
      continue;
    }

    const front = v > 0 && u < 0, side = v < 0 && u < 0;
    const street = front || side;
    const bays = Math.round(w / 4.1), step = w / bays;
    // 지상 출입구는 건드리지 않고 2층부터 점포 유리를 나눈다.
    rect(0, .54, 0, base, .22, '#7c7c80');
    rect(w - .54, w, 0, base, .22, '#7c7c80');
    rect(-.06, w + .06, base, podium, .14, '#47515e', '#acacb0');
    rect(-.06, w + .06, podium, rooms, .14, '#465468', '#293344');
    rect(-.07, w + .07, podium - .56, podium, .30, '#7d797d', silver);
    if (street) {
      for (const y of [8.1, 11.5]) rect(0, w, y, y + .22, .23, '#535662');
      for (let k = 1; k < bays; k++) rect(k * step - .09, k * step + .09, base, podium - .56, .21, '#525664');
      rect(.5, w - .5, podium - .6, podium - .48, .32, silver, silver, 1);
    }
    // 층마다 가는 띠를 두고, 켜진 창 한 칸은 해당 층의 띠 안에서 끝난다.
    rect(-.06, w + .06, rooms, lounge, .13, '#303b52', '#536b86');
    rect(-.06, w + .06, lounge, top, .13, '#29374d', '#546b8a');
    for (let f = 0; f < floors; f++) {
      const y = rooms + f * stride;
      rect(0, w, y, y + .34, .25, '#292d39', '#545466');
      for (let k = 0; k < bays; k++) {
        const seed = (17 * k + 11 * f + i * 3 + 7 * k * f) % 41;
        if (seed >= (front ? 10 : side ? 4 : 2)) continue;
        rect(k * step + .46, (k + 1) * step - .46, y + .62, y + stride - .38,
          .18, seed % 2 ? '#354257' : '#4e657a', '#8d98a7', 1);
      }
    }
    for (let k = 0; k <= bays; k++) {
      const a = k * step, half = k === 0 || k === bays ? .42 : .19;
      rect(Math.max(0, a - half), Math.min(w, a + half), podium, top, .23, '#b9b7bd', '#626377');
      if (street) rect(Math.max(0, a - .16), Math.min(w, a + .16), top - 5.2, top - .48,
        .29, silver, silver, 1);
    }
    rect(0, w, lounge, lounge + .38, .27, frame);
    rect(-.07, w + .07, top - .48, top, .31, frame);
    if (street) rect(.24, w - .24, top - .9, top - .54, .27, silver, silver, 1);
  }
  await exportBuckets(buckets, ['L7Hongdae_panel', 'L7Hongdae_glow'], [0.72, 0.60, 0.44], 'public/models/heroes/l7-hongdae.glb');
  console.log('Generated public/models/heroes/l7-hongdae.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// LG 팰리스. 9번 출구 옆 밝은 석재 기둥과 가로로 열린 점포 앞을 참고.
// https://commons.wikimedia.org/wiki/File:Hongik-university-station-entrance-9-20181121-083316.jpg
// 사진은 저층 일부만 보인다. 상층 창 배치와 점등은 기존 추정 16개 층을 기준으로 한다.
async function buildLgPalaceHongdae() {
  const target = buildings.find(b => Math.abs(b.h - 71.9) < 0.2 && b.pts.length === 48);
  if (!target) throw new Error('LG Palace Hongdae footprint changed');
  const { pts, ox, oz } = getRing(target);
  const buckets = [[], []];
  const base = 4.65, offices = 12.6, floors = 16, stride = 3.4;
  const crown = offices + floors * stride, top = 69.6;
  const stone = '#d5cfc5', shadow = '#928e8b', frame = '#424957';

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length];
    const dx = bx - ax, dz = bz - az, w = Math.hypot(dx, dz);
    if (w < .1) continue;
    const u = dx / w, v = dz / w;
    const pt = (a, y, d) => [ax - ox + u * a + v * d, y, az - oz + v * a - u * d];
    const rect = (l, r, b, t, d, lower, upper = lower, lit = 0) => {
      const lo = new Color(lower).toArray(), hi = new Color(upper).toArray();
      buckets[lit].push([[pt(l, b, d), pt(l, t, d), pt(r, t, d), pt(r, b, d)], [v, 0, -u], [lo, hi, hi, lo]]);
    };
    const front = v < 0 && u > 0, wide = w > 40;
    // 양화로 쪽 2층 채널 간판 레일은 청크 벽에서 3cm 앞에 있다.
    // 그 층만 유리와 창틀을 뒤로 물려 간판이 유리와 겹치지 않게 한다.
    const signed = front && wide, transom = 8.15;
    if (signed) rect(-.05, w + .05, base, transom, .007, '#aca59d', '#aea79f');
    rect(-.05, w + .05, signed ? transom : base, top, .12, '#aca59d', stone);
    // 청크의 안쪽으로 접힌 면은 7.5m 이하이고 동쪽 벽 한 칸은 7.86m다.
    if (w < 7.8) continue;

    // 모서리와 벽 끝만 지면에 닿는다. 상가와 자동 생성되는 출입문 위에서 유리를 시작한다.
    const bays = Math.round(w / 4.35), pitch = w / bays;
    if (signed) rect(.08, w - .08, base, transom, .015, '#343f50', '#63727e');
    rect(.08, w - .08, signed ? transom : base, offices - .58, .16, signed ? '#63727e' : '#343f50', '#8594a0');
    if (front || wide) {
      for (const a of [0, w - .76]) {
        rect(a, a + .76, 0, offices, .24, stone, '#b1aba1');
        if (front) rect(a, a + .16, 0, offices, .26, shadow, '#615f5f');
      }
      rect(.76, w - .76, transom, 8.52, .23, frame, '#aeb7ba');
      if (front) for (let k = 1; k < bays; k++) {
        const a = k * pitch;
        const rail = signed && a > 15 && a < 22;
        if (rail) rect(a - .105, a + .105, base, transom, .023, frame, '#838b95');
        rect(a - .105, a + .105, rail ? transom : base, offices - .58, .22, rail ? '#838b95' : frame, '#b1bac1');
      }
      rect(.76, w - .76, base, base + .34, .26, frame, '#787781');
      rect(.83, w - .83, base + .06, base + .16, .28, '#dfd4ba', '#fff4d5', 1);
    }

    // 청회색 창 하나가 다음 층으로 이어지지 않게 매 층의 석재 띠를 남긴다.
    const margin = w < 11 ? 1.52 : .68;
    for (let f = 0; f < floors; f++) {
      const y = offices + f * stride;
      rect(margin, w - margin, y + .52, y + 2.94, .16, '#293f4f', '#638096');
      for (let k = 0; k < bays; k++) {
        const seed = (i * 13 + f * 12 + k * 23 + f * k * 9) % 59;
        if (seed >= (front ? 6 : wide ? 4 : 2)) continue;
        const inset = margin + .08;
        rect(k * pitch + inset, (k + 1) * pitch - inset, y + .64, y + 2.78,
          .19, seed % 2 ? '#43556a' : '#506374', '#81939c', 1);
      }
    }
    for (let k = 1; k < bays; k++) {
      const a = k * pitch;
      rect(a - .16, a + .16, offices, crown, .22, '#b1a79b', stone);
    }
    if (wide || front) {
      rect(0, w, offices - .58, offices, .26, shadow, stone);
      rect(0, w, crown, crown + .6, .26, shadow, stone);
      rect(.58, w - .58, crown + .18, crown + .33, .28, stone, '#e1e4e4', 1);
    }
  }

  await exportBuckets(buckets, ['LgPalace_panel', 'LgPalace_glow'], [0.66, 0.58, 0.46], 'public/models/heroes/lg-palace-hongdae.glb', { packColors: true });
  console.log('Generated public/models/heroes/lg-palace-hongdae.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

if (!process.argv[2] || process.argv[2] === 'l7-hongdae') await buildL7Hongdae();
if (!process.argv[2] || process.argv[2] === 'lg-palace-hongdae') await buildLgPalaceHongdae();
