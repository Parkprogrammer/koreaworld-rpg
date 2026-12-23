// 경북 경주타워와 강원 강릉역 KTX 역사 지역 랜드마크 외장.
// 경주타워: 경북 경주시 경감로 614 (게임 내 추정 위치 35.8299, 129.2869), 높이 82.0m (황룡사 9층 목탑 음각 실루엣과 야간 금빛 조명).
// 강릉역 KTX 역사: 강원 강릉시 용지로 176 (37.76441, 128.899536), 높이 약 22m (원통형 외피와 유리 대합실).
// 평면 치수, 창 분할, 패널 색, 야간 조명은 추정(approxFacade, approxDims, est: 1).
import { Document, NodeIO } from '@gltf-transform/core';
import { KHRMeshQuantization } from '@gltf-transform/extensions';
import { Color } from 'three';

function addQuad(buckets, lit, p0, p1, p2, p3, hex) {
  const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
  let nx = e1[1] * e2[2] - e1[2] * e2[1];
  let ny = e1[2] * e2[0] - e1[0] * e2[2];
  let nz = e1[0] * e2[1] - e1[1] * e2[0];
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  buckets[lit].push([[p0, p1, p2, p3], [nx, ny, nz], typeof hex === 'function' ? hex : new Color(hex).toArray()]);
}

function addBox(buckets, lit, x0, x1, y0, y1, z0, z1, hex, topHex = hex) {
  addQuad(buckets, lit, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex);
  addQuad(buckets, lit, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex);
  addQuad(buckets, lit, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex);
  addQuad(buckets, lit, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex);
  addQuad(buckets, lit, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], topHex);
  addQuad(buckets, lit, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
}

async function exportBuckets(buckets, names, emissive, outPath, scale = 0) {
  const doc = new Document();
  if (scale) doc.createExtension(KHRMeshQuantization).setRequired(true);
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
        color.push(...(typeof c === 'function' ? c(q) : c));
      }
      idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.28 : 0.40).setMetallicFactor(lit ? 0.08 : 0.26);
    if (lit) mat.setEmissiveFactor(emissive);
    const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new IndexArr(idx), 'SCALAR'));
    const node = doc.createNode(names[lit]);
    if (scale) {
      if (pos.some(v => Math.abs(v * scale) > 32767)) throw Error('Landmark quantization overflow');
      prim.setAttribute('POSITION', attr(Int16Array.from(pos, v => Math.round(v * scale))))
        .setAttribute('NORMAL', attr(Int8Array.from(norm, v => Math.round(v * 127))).setNormalized(true))
        .setAttribute('COLOR_0', attr(Uint8Array.from(color, v => Math.round(v * 255))).setNormalized(true));
      node.setScale([1 / scale, 1 / scale, 1 / scale]);
    } else {
      for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) {
        prim.setAttribute(k, attr(new Float32Array(a)));
      }
    }
    scene.addChild(node.setMesh(doc.createMesh().addPrimitive(prim)));
  }
  await new NodeIO().registerExtensions([KHRMeshQuantization]).write(outPath, doc);
}

// 1. 경주타워. The opening runs all the way through both screens. Reference views:
// https://en.wikipedia.org/wiki/File:Gyeongju_Tower,_Gyeongju_Expo_Park.jpg (front, 2008-11-18)
// https://commons.wikimedia.org/wiki/File:Korea-Gyeongju-Expo_Park_and_Tower-01.jpg (oblique, 2007-08-31)
// Height 82 m (Wikidata Q5624070). Bay pitch, cut profile, depth, materials and night lights estimated.
async function buildGyeongjuTower() {
  const buckets = [[], []], W = 18.5, D = 9, sill = 4.4, tip = 71;
  // Bake the sky and ground tint into the panes with no reflection texture.
  const low = new Color('#315068'), high = new Color('#658998');
  const glass = ([, y]) => low.clone().lerp(high, y / 82).toArray();
  const frame = '#8ca2a8', silver = '#c1cdcd';
  const box = (...args) => addBox(buckets, 0, ...args);
  box(-21, 21, 0, 2.1, -11, 11, '#848582', '#b1b0a6');
  box(-W, W, 2.1, sill, -D, D, '#253945');
  box(-W, W, tip, 82, -D, D, glass, silver);

  // [height, half-width] of the gap. Each eave flares out and turns
  // back into a narrower storey. Both facades and the inner lining use
  // the very same section, so oblique views see the underside of each roof.
  const cut = [[sill, 8.9]];
  const roofs = [9.4, 18, 25.6, 32.4, 38.4, 43.9, 49, 53.7, 58];
  for (const [i, h] of roofs.entries()) {
    const body = 8.9 - i * .47, edge = body + 3.3 - i * .11;
    cut.push([h - 1.6, body], [h - .68, body + .9], [h - .21, edge], [h, edge],
      [h + .65, body - .15], [h + 1.28, body - .47]);
  }
  cut.push([60.9, 1.05], [62, .87], [69.9, .87], [tip, .18]);
  for (const side of [-1, 1]) {
    const x = W * side;
    // Reflect each half and maintain outward normals on the reverse face.
    const quad = (lit, dir, pts, color) => addQuad(buckets, lit, ...(dir < 0 ? pts.reverse() : pts), color);
    for (let i = 1; i < cut.length; i++) {
      const [lo, a] = cut[i - 1], [hi, b] = cut[i], p = side * a, q = side * b;
      quad(0, side, [[p, lo, -D], [p, lo, D], [q, hi, D], [q, hi, -D]],
        a === b ? silver : a > b ? '#8d9491' : '#bba991');
      for (const face of [-1, 1]) {
        const z = face * D, lip = face * (D + .11);
        quad(0, side * face, [[p, lo, z], [x, lo, z], [x, hi, z], [q, hi, z]], glass);
        quad(1, side * face, [[p, lo, lip], [p + side * .19, lo, lip],
          [q + side * .19, hi, lip], [q, hi, lip]], silver);
      }
    }
    // Return walls framed in four bays and recessed behind the front corners.
    quad(0, side, [[x, sill, D], [x, sill, -D], [x, tip, -D], [x, tip, D]], '#365369');
    for (let k = -2; k <= 2; k++) {
      const z = k * 4.35;
      const p = x + .24 * side;
      quad(0, side, [[p, 2.1, z + .15], [p, 2.1, z - .15], [p, 82, z - .15], [p, 82, z + .15]], silver);
      for (const edge of [-1, 1]) {
        const t = z + .15 * edge;
        quad(0, edge * side, [[x, 2.1, t], [p, 2.1, t], [p, 82, t], [x, 82, t]], frame);
      }
    }
    for (const y of [20, 40, 60, 72, 80]) {
      quad(0, side, [[x + side * .07, y, D], [x + side * .07, y, -D],
        [x + side * .07, y + .44, -D], [x + side * .07, y + .44, D]], frame);
    }
  }

  // Glazing stops at the pagoda boundary, including where the eaves turn up.
  function width(y) {
    if (y >= tip) return 0;
    const i = cut.findIndex(([h]) => h > y);
    const [lo, a] = cut[i - 1], [hi, b] = cut[i];
    return a + (b - a) * (y - lo) / (hi - lo);
  }
  for (const face of [-1, 1]) {
    const stripe = (x0, x1, y0, y1, color, offset, lit = 0) => {
      const z = (D + offset) * face;
      const a = x0 * face, b = x1 * face;
      addQuad(buckets, lit, [a, y0, z], [b, y0, z], [b, y1, z], [a, y1, z], color);
    };
    for (let j = 0; j < 38; j++) {
      const y = 5 + 2.04 * j, h = j % 6 ? .066 : .17;
      if (y > tip) {
        stripe(-W, W, y, y + h, frame, .06);
        continue;
      }
      const gap = Math.max(width(y), width(y + h)) + .22;
      stripe(-W, -gap, y, y + h, frame, .06);
      stripe(gap, W, y, y + h, frame, .06);
    }
    for (let j = -12; j <= 12; j++) {
      const x = j * 1.5;
      // Interpolate each mullion start against the sloping eave.
      const limit = Math.abs(x) - .26;
      const k = cut.findLastIndex(([, w]) => w > limit);
      let start = k < 0 ? sill : tip;
      if (k >= 0 && k + 1 < cut.length) {
        const [lo, a] = cut[k], [hi, b] = cut[k + 1];
        start = lo + (hi - lo) * (a - limit) / (a - b);
      }
      stripe(x - .04, x + .04, start, 82, frame, .085);
      if (Math.abs(x) > 5) stripe(x - .06, x + .06, 2.1, sill, frame, .085);
    }
    for (const side of [-1, 1]) {
      const x = side * 9.5;
      stripe(x - 3.7, x + 3.7, 2.36, 4, '#638899', .04);
      stripe(x - 3.7, x + 3.7, 4.03, 4.17, '#e1d3bd', .11, 1);
    }
    stripe(-13.5, 13.5, 74.1, 78.2, '#213d50', .035);
    for (let j = -9; j < 9; j++) {
      const x = (j + .5) * 1.5;
      stripe(x - .66, x + .66, 74.65, 76.05, '#9fb6b9', .11, 1);
    }
    stripe(-W, W, 81.6, 82, silver, .12);
  }
  await exportBuckets(buckets, ['GyeongjuTower_panel', 'GyeongjuTower_glow'], [.68, .4, .16], 'public/models/heroes/gyeongju-tower.glb', 320);
  console.log('Generated public/models/heroes/gyeongju-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 강릉역은 scripts/blender/gen_hero_gangneung_ktx_station.py에서 만든다.
await buildGyeongjuTower();
