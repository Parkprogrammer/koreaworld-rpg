// 종각역 SK 서린빌딩 외장. 서울파이낸스센터는 scripts/blender/block_sfc.py가 담당한다.
// SK 서린빌딩: 서울 종로구 종로 26 (서린동 99), 종각역 6번 출구 앞, 지상 36층, 청크 높이 160.2m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_0_-1.bin).
// 층별 높이, 패널 색, 야간 조명과 창 분할은 공개 건축 정보에 맞춘 추정(approxFacade, approxDims).
// 저층 상가(지상 1층)와 옥상 건물명 표지 공간은 가리지 않고 남겨 둔다.
import assert from 'node:assert/strict';
import sharp from 'sharp';
import { watermarkGlbBuffer, passesLayer2Threshold } from './lib/glb-watermark.mjs';
import { writeFileSync, readFileSync, mkdtempSync, rmSync } from 'node:fs';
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

async function exportBuckets(buckets, names, emissive, outPath, prefix, maps) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  for (const [lit, faces] of buckets.entries()) {
    if (!faces.length) continue;
    const uv = [], uvLight = [];
    const pos = [], norm = [], color = [], idx = [];
    for (const [pts, n, c, tile, rooms] of faces) {
      if (tile) { uv.push(...tile); uvLight.push(...rooms); }
      const k = pos.length / 3;
      for (const [i, q] of pts.entries()) {
        pos.push(...q);
        norm.push(...n);
        color.push(...(tile ? c[i] : c));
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
    if (uv.length) {
      assert.equal(uv.length, pos.length / 3 * 2);
      const texture = (name, data) => doc.createTexture(name).setImage(data).setMimeType('image/png');
      mat.setBaseColorTexture(texture('Glass', maps.day));
      mat.setEmissiveTexture(texture('Suites', maps.night));
      mat.getEmissiveTextureInfo().setTexCoord(1);
      mat.setExtras({ receiveShadow: true });
      prim.setAttribute('TEXCOORD_0', attr(new Float32Array(uv), 'VEC2'));
      prim.setAttribute('TEXCOORD_1', attr(new Float32Array(uvLight), 'VEC2'));
    }
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  const tmp = mkdtempSync(join(tmpdir(), prefix));
  try {
    const file = join(tmp, 'raw.glb');
    await new NodeIO().write(file, doc);
    const packed = join(tmp, 'packed.glb');
    execFileSync('node_modules/.bin/gltfpack', ['-i', file, '-o', packed, '-cc', '-ke', '-vp', '14', '-vt', '16']);
    const marked = watermarkGlbBuffer(readFileSync(packed), outPath.slice('public/'.length));
    const { buffer: result, mode, geomBits, matchRate, zScore } = marked;
    const tris = buckets.reduce((n, faces) => n + faces.length * 2, 0);
    console.log(outPath, tris, 'triangles,', result.length, 'bytes');
    assert.ok(mode === 'layer1+layer2' && passesLayer2Threshold(geomBits, matchRate, zScore));
    assert.ok(tris <= 2000 && result.length <= 28000);
    if (process.argv.includes('--check')) assert.ok(readFileSync(outPath).equals(result), 'Rebuild ' + outPath);
    else writeFileSync(outPath, result);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// Repeat a fine daylight tile at the structural pitch. At night the two
// opposite elevations share suites, never both visible in one street view.
// Warm corners and room contents are lighting estimates.
async function officeMaps(bays, floors) {
  const cols = bays[0] + bays[1];
  const dx = 16, dy = 20, width = cols * dx, height = floors * dy;
  const day = Buffer.alloc(48 * 64 * 3), night = Buffer.alloc(width * height * 3);
  const image = (data, w, h, colours) => sharp(data, { raw: {width:w, height:h, channels:3} })
    .png({palette:true, colours, dither:0, compressionLevel:9}).toBuffer();
  const paint = (dst, index, rgb, k = 1) =>
    dst.set(rgb.map(c => Math.min(255, Math.round(c * k))), 3 * index);

  // The reveal darkens the glass above. A thin rail catches the sky at
  // the foot. Silver caps sit outside the glass in the second draw.
  for (let y = 0; y < 64; y++) for (let x = 0; x < 48; x++) {
    const edge = Math.min(x, 47 - x);
    const sky = y < 29 ? [150, 190, 209] : y < 44 ? [143, 182, 205] : [125, 159, 181];
    const rgb = edge < 5 || y < 11 || y > 57 ? [60, 61, 67] :
      edge === 5 || y < 15 || y === 56 ? [25, 30, 37] :
      edge === 6 || y === 54 ? [134, 147, 163] :
      edge === 7 || y === 17 || y === 55 ? [49, 58, 66] :
      y > 49 && (x === 13 || x === 36) ? [110, 125, 138] : sky;
    const gain = edge >= 8 && y < 23 && y >= 15 ? .67 + (y - 15) * .043 : 1;
    paint(day, y * 48 + x, rgb, gain);
  }
  let seed = 0xba3592;
  const rand = n => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor(seed * n / 4294967296);
  };
  const lamps = [[186, 221, 249], [254, 218, 161], [235, 235, 208], [168, 209, 201], [255, 235, 190]];
  for (let side = 0; side < 2; side++) {
    const left = side ? bays[0] : 0;
    for (let row = 0; row < floors; row++) {
      const crown = side && row < 4;
      const threshold = crown ? 9 : row === floors - 1 ? 8 : [0, 1, 2, 2, 3, 4, 5][rand(7)];
      for (let k = 0; k < bays[side];) {
        const end = Math.min(k + 2 + rand(5), bays[side]);
        const lamp = crown ? [255, 184, 79] : lamps[rand(lamps.length)];
        const level = rand(10) < threshold ? [.65, .89, 1, 1.14][rand(4)] : 0;
        for (let j = k; j < end; j++) {
          const shade = 5 + rand(6), power = !rand(9) ? .16 : level;
          if (!power) continue;
          for (let y = 5; y < 17; y++) for (let x = 3; x < dx - 3; x++) {
            const light = y < shade ? .19 : y === shade ? 1.3 : y < 12 ? .87 :
              (y === 15 || (x + shade) % 7 < 4) ? .16 : .57;
            paint(night, (row * dy + y) * width + (left + j) * dx + x, lamp, power * light);
          }
        }
        k = end;
      }
    }
  }
  return { day: await image(day, 48, 64, 32), night: await image(night, width, height, 32), cols };
}

// 2. SK 서린빌딩. Keep the existing four-sided host, shops and roof.
// Seorin views show a charcoal 17-bay face, deep sash shadows and no full-width name.
// https://blog.naver.com/anstn0708/222735471751
// https://blog.naver.com/wefunding/222978827358
// Story spacing, side counts, podium divisions and room lighting are estimates.
async function buildSkSeorin() {
  const matches = buildings.filter(b => Math.abs(b.h - 160.2) < 0.2 && b.pts.length === 8);
  assert.equal(matches.length, 1, 'SK Seorin Building footprint changed');
  const { pts, ox, oz } = getRing(matches[0]);
  assert.ok(Math.hypot(ox - 203.025, oz + 366.3) < .03);
  const buckets = [[], []];
  const bays = pts.map(([x, z], i) => {
    const [bx, bz] = pts[(i + 1) % 4];
    return Math.round(Math.hypot(bx - x, bz - z) / 3);
  });
  assert.deepEqual(bays, [11, 17, 11, 17]);
  const base = 5.30, top = 157.96, floors = 34;
  const maps = await officeMaps(bays, floors);
  let start = 0;

  for (const [i, [ax, az]] of pts.entries()) {
    const [bx, bz] = pts[(i + 1) % 4];
    const w = Math.hypot(bx - ax, bz - az);
    const u = (bx - ax) / w, v = (bz - az) / w;
    const pt = (a, y, d) => [ax - ox + u * a + v * d, y, az - oz + v * a - u * d];
    const outward = [v, 0, -u];
    const rect = (l, r, b, t, d, color) =>
      buckets[0].push([[pt(l,b,d), pt(l,t,d), pt(r,t,d), pt(r,b,d)], outward, new Color(color).toArray()]);
    const flange = (l, r, b, t, d1, d2, color) => {
      rect(l, r, b, t, d2, color);
      buckets[0].push([[pt(l,b,d1), pt(l,t,d1), pt(l,t,d2), pt(l,b,d2)], [-u, 0, -v], new Color('#303338').toArray()]);
      buckets[0].push([[pt(r,b,d2), pt(r,t,d2), pt(r,t,d1), pt(r,b,d1)], [u, 0, v], new Color('#383e46').toArray()]);
    };
    const lip = (l, r, y, near, far) => {
      buckets[0].push([[pt(l,y,near), pt(l,y,far), pt(r,y,far), pt(r,y,near)],
        [0, -1, 0], new Color('#292d33').toArray()]);
    };
    // Glass is one plane per side. V runs down the facade, U follows its surveyed edge.
    const pitch = w / bays[i], rise = (top - base) / floors;
    // Fade from street reflections to the cooler upper sky. Night lighting
    // has its own UVs and does not inherit this daytime tint.
    const a = start / maps.cols, b = (start + bays[i]) / maps.cols;
    const low = [.34,.43,.54], high = [.91,1,1];
    const shadow = [.20,.25,.30], sill = base + 10 * rise;
    const light = (y, t, g, h, lo, hi) => buckets[1].push([
      [pt(0,y,.16), pt(0,t,.16), pt(w,t,.16), pt(w,y,.16)],
      outward, [lo, hi, hi, lo],
      [0,g, 0,h, bays[i],h, bays[i],g], [a,g/floors, a,h/floors, b,h/floors, b,g/floors],
    ]);
    light(base, sill, floors, floors - 10, shadow, low);
    light(sill, top, floors - 10, 0, low, high);
    start = (start + bays[i]) % maps.cols;

    for (let f = 0; f < floors; f++) {
      const y = base + (f + 1) * rise, corner = f === floors - 1;
      const face = corner ? .42 : .28;
      rect(-.23, w + .23, y - .76, y, face, corner ? '#626469' : '#44454a');
      rect(-.24, w + .24, y - .76, y - .66, face + .04, '#747581');
      lip(-.23, w + .23, y - .76, .15, face + .04);
    }
    for (let j = 0; j <= bays[i]; j++) {
      const x = j * pitch;
      const l = !j ? -.39 : x - .19, r = j === bays[i] ? w + .39 : x + .19;
      flange(l, r, base, top, .14, .39, '#42444c');
      rect(l + .035, l + .102, base, top, .407, '#888989');
    }
    // Projected transom returns close the street-level face above the existing retail.
    rect(-.39, w + .39, base, base + .36, .49, '#45454a');
    rect(-.39, w + .39, base + .29, base + .36, .50, '#73747b');
    lip(-.39, w + .39, base, .0, .49);
  }
  await exportBuckets(buckets, ['SkSeorin_metal', 'SkSeorin_glass'], [.88, .85, .78],
    'public/models/heroes/sk-seorin.glb', 'sk-seorin-', maps);
}

const targets = process.argv.slice(2).filter(x => x !== '--check');
assert.ok(targets.length === 0 || targets.length === 1 && targets[0] === 'sk-seorin',
  'Use sk-seorin. To rebuild Seoul Finance Center use scripts/blender/block_sfc.py');
await buildSkSeorin();
