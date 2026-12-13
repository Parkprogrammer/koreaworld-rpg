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

// 2. 강릉역, plaza elevation. Visual references only, no photos or logos embedded.
// https://commons.wikimedia.org/wiki/File:Press_Tour_KTX_Gyeonggang_Line_10.jpg (2017-11-22)
// https://commons.wikimedia.org/wiki/File:Gangneung_Station_20220502_005.jpg (2022-05-02)
// https://commons.wikimedia.org/wiki/File:Gangneung_Station_20220501_002.jpg (night, 2022-05-01)
// The round hall also appears in korea/m_10_-2 and OpenStreetMap way 528445587 v15.
// Position set slightly back from the game road. Orientation estimated from plaza art.
// The rear repeats the drum, without inferred doors. Dimensions and lights are estimates.
async function buildGangneungKtxStation() {
  const buckets = [[], []], radius = 32.8, step = Math.PI / 16;
  const quad = (p, q, r, s, c, lit = 0) => addQuad(buckets, lit, p, q, r, s, c);
  const box = (...args) => addBox(buckets, 0, ...args);
  const point = (i, y, r = radius) => [r * Math.sin(i * step), y, r * Math.cos(i * step)];
  const silver = '#a2afb7', steel = '#596878', pearl = '#dbdedd', rib = '#eef1ed';
  const low = new Color('#132336'), high = new Color('#48627b');
  const glass = ([, y]) => low.clone().lerp(high, y / 12).toArray();

  for (let i = -16; i < 16; i++) {
    // Interpolate across a flat facet so thin ribs never dip behind the cladding.
    const at = (u, y, offset = 0) => {
      const a = point(i, y, radius + offset), b = point(i + 1, y, radius + offset);
      return [a[0] + (b[0] - a[0]) * u, y, a[2] + (b[2] - a[2]) * u];
    };
    const band = (y, h, color, offset, a = 0, b = 1, lit = 0) =>
      quad(at(a, y, offset), at(b, y, offset), at(b, h, offset), at(a, h, offset), color, lit);

    // The photographed screen reads as a fine lattice with alternating forks.
    band(12.3, 22, i % 3 ? '#d2d5d4' : '#cbcecd', .32);
    band(21.8, 22, pearl, .39);
    band(12.3, 22, rib, .38, 0, .037);
    band(12.3, 22, rib, .38, .5, .535);
    if (i % 2) {
      quad(at(.03, 14, .38), at(.5, 17.9, .38), at(.5, 18.4, .38), at(.03, 14.5, .38), rib);
      band(18, 18.32, rib, .38, .535);
    } else {
      band(15.8, 16.08, rib, .38, .037, .5);
      band(18.7, 19, rib, .38, .535);
    }
    quad(at(0, 12.3), at(1, 12.3), at(1, 12.3, .32), at(0, 12.3, .32), steel);
    quad(at(0, 22, .32), at(1, 22, .32), point(i + 1, 22, 26), point(i, 22, 26), pearl);
    quad(point(i, 22, 26), point(i + 1, 22, 26), point(i + 1, 21.65, 24), point(i, 21.65, 24), silver);

    // A recessed flat door wall replaces four curved ground-floor facets.
    const entry = i >= -2 && i < 2, base = entry ? 7.5 : 0;
    band(base, 12.3, glass, 0);
    band(8.1, 8.9, '#182739', .043);
    band(8.93, 12.25, i % 3 ? '#59758b' : '#496981', .035);
    band(9.2, 9.46, '#7193ab', .07, .07, .94, 1);
    band(10.22, 11.94, i % 2 ? '#618196' : '#657f98', .06, .36, .63);
    band(10.35, 10.45, '#7898ac', .078, .12, .62, 1);
    for (const u of [0, 1 / 3, 2 / 3]) band(base, 12.3, silver, .105, u, u + .018);
    if (!entry) {
      band(1.6, 1.85, steel, .04);
      band(4.7, 4.94, '#405568', .04);
      if (i % 4) band(4.22, 4.49, '#93aab3', .07, .08, .61, 1);
    }
  }
  // Cap the inner disk with convex fans of two triangles per face.
  for (let i = 1; i < 31; i += 2)
    quad(...[0, i, i + 1, i + 2].map(j => point(j, 21.65, 24)), '#8f9ca6');

  const front = (a, b, y, h, z, color, lit = 0) =>
    quad([a, y, z], [b, y, z], [b, h, z], [a, h, z], color, lit);
  const half = point(2, 0)[0], face = point(2, 0)[2];
  front(-half, half, 0, 7.5, face, glass);
  for (let i = -2; i < 2; i++) {
    const a = point(i, 7.5), b = point(i + 1, 7.5);
    // At the two corners a and b return to the door plane. Extend the
    // underside 1 cm to keep the edge normal well-defined.
    const lo = [a[0], 7.5, face - .01], hi = [b[0], 7.5, face - .01];
    quad(lo, hi, b, a, steel);
  }
  // Three sliding-door bays and the low, asymmetric canopy seen from the plaza.
  for (const x of [-7, 0, 7]) {
    for (const dx of [-3.3, -1.65, 0, 1.65, 3.3]) front(x + dx - .055, x + dx + .055, 1.45, 5.55, face + .18, silver);
    for (const dx of [-3.3, -1.65, 0, 1.65]) {
      const a = x + dx + .06;
      front(a, a + 1.53, .5, 5, face + .1, dx < 0 ? '#3d5868' : '#415e72');
      front(a, a + 1.53, 3.99, 4.49, face + .14, '#658195', 1);
      front(a, a + 1.53, 1.58, 1.68, face + .14, steel);
    }
    for (const dx of [-.22, .22]) box(x + dx - .036, x + dx + .036, 2.36, 3.04, face + .1, face + .29, pearl);
    front(x - 3.4, x + 3.4, 5.55, 6.76, face + .1, '#30424c');
    front(x - 3.4, x + 3.4, 6.28, 6.43, face + .18, silver);
    front(x - 3.3, x + 3.3, 2.55, 2.69, face + .24, '#a7bbc2');
    front(x - 3.4, x + 3.4, 5, 5.45, face + .23, '#c4cece', 1);
  }
  for (const x of [-10.7, 10.7]) box(x - .2, x + .2, 0, 7.5, face, face + .45, steel);
  box(-11.2, 11.2, 6.97, 7.3, 30, 35.7, silver);
  box(-23, -1, 6.54, 6.84, 32.1, 36.25, pearl);
  // Columns are separate collision shapes. Leave the full-height walking
  // lane between them and the doors clear below the canopy.
  for (const x of [-21.5, -11.5, -1.5]) {
    box(x - .17, x + .17, 0, 6.54, 35.43, 35.77, pearl);
    box(x - .21, x + .21, 6.33, 6.54, 32.28, 36.15, silver);
    box(x - .21, x + .21, 0, 1.8, 35.39, 35.81, steel);
  }
  for (let x = -22; x <= 10; x += 2) {
    const y = x < 0 ? 6.53 : 6.96, z = x < 0 ? 36.32 : 35.77;
    quad([x - .075, y, z - 3.7], [x + .075, y, z - 3.7], [x + .075, y, z], [x - .075, y, z], steel);
    if (x % 4 === 0) quad([x + .18, y, z - .5], [x + 1.4, y, z - .5],
      [x + 1.4, y, z - .36], [x + .18, y, z - .36], pearl, 1);
  }

  // Blue raised Hangul on the real station turns white after dark.
  const stroke = (x, y, dx, dy) => front(x, x + dx, y, y + dy, 33.32, '#15416e', 1);
  const ring = (x, y) => {
    const p = (i, r) => [x + r * Math.cos(i * step * 2), y + r * Math.sin(i * step * 2), 33.32];
    for (let i = 0; i < 16; i++) quad(p(i, .29), p(i, .54), p(i + 1, .54), p(i + 1, .29), '#15416e', 1);
  };
  stroke(-4.2, 20.59, 1.1, .27);
  stroke(-3.37, 19.84, .27, .75);
  stroke(-2.8, 19.68, .26, 1.29);
  stroke(-2.54, 20.2, .34, .26);
  ring(-3.24, 19.14);
  for (const y of [20.66, 20.29, 19.92, 19.56]) stroke(-.82, y, 1.64, .22);
  stroke(.56, 20.5, .26, .16);
  stroke(-.82, 20.14, .26, .16);
  ring(0, 18.93);
  ring(2.7, 20.35);
  stroke(3.81, 19.67, .26, 1.3);
  for (const y of [20, 20.5]) stroke(3.26, y, .55, .24);
  stroke(2.45, 19.32, 1.62, .26);
  stroke(3.81, 18.47, .26, .85);

  await exportBuckets(buckets, ['GangneungKTX_panel', 'GangneungKTX_glow'], [.61, .69, .82], 'public/models/heroes/gangneung-ktx-station.glb', 640);
  console.log('Generated public/models/heroes/gangneung-ktx-station.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildGyeongjuTower();
await buildGangneungKtxStation();
