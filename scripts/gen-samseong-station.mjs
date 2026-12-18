// 삼성역 사거리 주요 건물 외장 (글라스타워, 파크 하얏트 서울).
// 글라스타워: 서울 강남구 테헤란로 534 (대치동 946-1), 삼성역 3, 4번 출구 바로 앞, 지상 32층, 청크 높이 138.0m.
// 파크 하얏트 서울: 서울 강남구 테헤란로 606 (대치동 995-14), 삼성역 1번 출구 바로 앞, 지상 24층, 청크 높이 100.9m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_14_12.bin, public/chunks/c_15_12.bin).
// 층별 높이, 패널 색, 야간 조명, 창 분할은 공개 건축 정보(층수, 곡면 유리 커튼월과 어두운 화강석 유리 외관)에 맞춘 추정(approxFacade, approxDims).
// 저층 상가와 옥상 여유 공간은 보존하고, 사진에서 확인한 면에만 이름을 한 번씩 둔다.
// 공개 사진과 측정 범위는 samseong-station.md를 참조한다.
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';
import { stationGlass, H, W, FLOOR, CAP, TRUSS, LOBBY } from './samseong-glass.mjs';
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

async function exportBuckets(buckets, names, hotel, outPath, prefix) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  const [day, night] = await stationGlass(hotel);
  const texture = (bytes, id) => doc.createTexture(id).setImage(bytes).setMimeType('image/png');
  for (const [lit, faces] of buckets.entries()) {
    if (!faces.length) continue;
    const pos = [], norm = [], color = [], idx = [], tex = [];
    // Share each vertex along the continuous rings. Keep the distinct UVs
    // either side of a texture seam and the hard normals on folded metal.
    const vertices = new Map();
    for (const [pts, n, c, uv] of faces) {
      const corners = pts.map((xyz, i) => {
        const normal = Array.isArray(n[0]) ? n[i] : n;
        const rgb = Array.isArray(c[0]) ? c[i] : c;
        const st = uv?.slice(2 * i, 2 * i + 2) || [];
        const key = [...xyz, ...normal, ...rgb, ...st].map(v => Math.round(v * 1e5)).join(',');
        if (vertices.has(key)) return vertices.get(key);
        const id = pos.length / 3;
        vertices.set(key, id);
        pos.push(...xyz);
        norm.push(...normal);
        color.push(...rgb);
        tex.push(...st);
        return id;
      });
      const [a, b, x, y] = corners;
      idx.push(a, b, x, a, x, y);
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial(names[lit]).setRoughnessFactor(lit ? 0.27 : 0.4).setMetallicFactor(lit ? 0.21 : 0.25);
    if (lit) {
      mat.setBaseColorTexture(texture(day, 'day')).setEmissiveTexture(texture(night, 'night')).setEmissiveFactor([1, 1, 1]);
    }
    const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new IndexArr(idx), 'SCALAR'));
    for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) {
      prim.setAttribute(k, attr(new Float32Array(a)));
    }
    if (lit) prim.setAttribute('TEXCOORD_0', attr(new Float32Array(tex), 'VEC2'));
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  const tmp = mkdtempSync(join(tmpdir(), prefix));
  try {
    const file = join(tmp, 'raw.glb');
    await new NodeIO().write(file, doc);
    // Octahedral normals free space for the detailed office lighting.
    if (hotel) execFileSync('node_modules/.bin/gltf-transform', ['meshopt', file, outPath, '--level', 'medium']);
    else execFileSync('node_modules/.bin/gltfpack', ['-i',file,'-o',outPath,'-cc','-km','-vp','13','-vt','16','-vn','8']);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
}

// Match the exact chunk ring. Joined offsets prevent gaps on either bend.
// Use smooth normals only where adjoining panes describe one curved face.
const paint = hex => new Color(hex).toArray();
// The bright gap on the north curve fades towards street level. Vertex
// tints on the same ring give nearby panes a shared, broad reflection.
function skyTint(n, upper) {
  const edge = n[2] < 0 ? Math.max(0, 1 - Math.abs(n[0])/.36) : 0;
  const light = upper ? .89 + edge*.11 : .67 + edge*.17;
  return [light*(.80 + edge*.20), light*(.92 + edge*.06), light];
}
function elevations(target, hotel, buckets) {
  const { pts, ox, oz } = getRing(target);
  let len = 0;
  const walls = pts.map(([x, z], i) => {
    const [bx, bz] = pts[(i + 1) % pts.length];
    const w = Math.hypot(bx - x, bz - z), u = (bx - x) / w, v = (bz - z) / w;
    const s = len;
    len += w;
    return { s, w, u, v, x: x - ox, z: z - oz, normal: [v, 0, -u] };
  });
  const seam = walls.map(({ u, v, normal: n }, i) => {
    const { normal: p } = walls[(i + walls.length - 1) % walls.length];
    const k = p[0] * v - p[2] * u;
    return [(p[0] + n[0]) / (1 + k), 0, (p[2] + n[2]) / (1 + k)];
  });
  const glassU = s => (hotel ? 4 : 3) * (1 - s / len);
  const lobbyU = s => (hotel ? 5 : 4) * (1 - s / len);
  const smooth = (q, n) => {
    const h = Math.hypot(...q);
    return hotel || h > 1.03 ? n : [q[0] / h, 0, q[2] / h];
  };

  for (const [i, { w, u, v, x, z, normal, s }] of walls.entries()) {
    const a = seam[i], b = seam[(i + 1) % walls.length];
    const left = smooth(a, normal), right = smooth(b, normal);
    const pt = (t, y, d) => [
      x + u * t + (a[0] + (b[0] - a[0]) * t / w) * d, y,
      z + v * t + (a[2] + (b[2] - a[2]) * t / w) * d
    ];
    const face = (l, r, low, high, d) => [pt(l, low, d), pt(l, high, d), pt(r, high, d), pt(r, low, d)];
    const panel = (l, r, low, high, d, c) => {
      const normals = l === 0 && r === w ? [left, left, right, right] : normal;
      buckets[0].push([face(l, r, low, high, d), normals, paint(c)]);
    };
    const floor = (l, r, y, back, front, c) => {
      const n = [0, Math.sign(front - back), 0];
      buckets[0].push([[pt(l, y, back), pt(r, y, back), pt(r, y, front), pt(l, y, front)], n, paint(c)]);
    };
    const side = (t, low, high, back, front, c) => {
      const sign = Math.sign(back - front);
      buckets[0].push([[pt(t, low, back), pt(t, high, back), pt(t, high, front), pt(t, low, front)], [sign * u, 0, sign * v], paint(c)]);
    };
    const wall = (l, r, low, high, d, [top, bottom], start, end, lower, upper) => {
      // The outside observer looks against the ring's tangent. Cut strips
      // only where U wraps, so the exporter can quantize 0..1 coordinates.
      const va = (top + 0.5) / H, vb = (bottom - 0.5) / H;
      const lo = paint(lower), hi = paint(upper);
      const office = !hotel && top === FLOOR[0];
      for (let turn = Math.floor(start); turn >= Math.floor(end); turn--) {
        const first = Math.min(start, turn + 1), last = Math.max(end, turn);
        if (first - last < 1e-6) continue;
        const x0 = l + (start - first) * (r - l) / (start - end);
        const x1 = l + (start - last) * (r - l) / (start - end);
        const u0 = first - turn, u1 = last - turn;
        const uv = [u0, vb, u0, va, u1, va, u1, vb];
        const color = office
          ? [skyTint(left, false), skyTint(left, true), skyTint(right, true), skyTint(right, false)]
          : [lo, hi, hi, lo];
        buckets[1].push([face(x0, x1, low, high, d), [left, left, right, right], color, uv]);
      }
    };
    const canopy = (l, r, y, depth, first, last) => {
      // Soffit, rain channel, shadow of the fascia and recessed warm strip.
      floor(l, r, y, depth, .13, '#766d61');
      floor(l, r, y + .47, .13, depth, '#5e6d75');
      panel(l, r, y, y + .12, depth, '#263744');
      panel(l, r, y + .12, y + .47, depth, '#a7b5bb');
      wall(l, r, y + .05, y + .1, depth + .025, [367, 369], 6/W, 2/W, '#d7d1bf', '#ffffff');
      if (first) side(l, y, y + .47, .13, depth, '#656976');
      if (last) side(r, y, y + .47, depth, .13, '#656976');
    };
    // Local coordinates are relative to DEM + yOff, not each shop's sill.
    // On the steep rear side retain extra headroom for the existing signs.
    const base = hotel
      ? (i === 19 ? 8.12 : i >= 4 && i <= 10 ? 6.82 : i === 11 ? 5.86 : 4.96)
      : (i === 34 || i === 70 ? 6.46 : 4.86);
    const podium = hotel ? 10.76 : 12.6;
    const shaft = hotel ? 91.83 : 127.56;
    const sign = hotel ? 95.82 : 129.58;
    const top = hotel ? 98.52 : 135.67;
    const dark = hotel && (i === 13 || i === 19);
    const a0 = glassU(s), a1 = glassU(s + w);
    wall(0, w, base, podium, .13, LOBBY, lobbyU(s), lobbyU(s + w), '#b8bfc5', '#edf2f6');
    wall(0, w, podium, shaft, .15, hotel ? [0, 294] : FLOOR, a0, a1,
      dark ? '#8a95a0' : '#b3bfcc', dark ? '#adbccb' : '#ffffff');
    wall(0, w, shaft, sign, .11, TRUSS, a0, a1, '#d0dbe2', '#feffff');
    panel(0, w, podium - .35, podium + .16, .23, hotel ? '#bec6c6' : '#576670');
    if (hotel || i < 14 || i >= 68) {
      panel(0, w, shaft - .19, shaft + .03, .26, hotel ? '#b4c1c6' : '#747f86');
      panel(0, w, sign - .16, sign + .04, .28, '#454e55');
      panel(0, w, top - .15, top + .05, .27, '#9eabb4');
      floor(0, w, sign, .26, .1, '#2e3745');
      floor(0, w, top + .04, .0, .26, '#697989');
    }

    const cap = (l, r, start, end) =>
      wall(l, r, sign, top, .21, CAP, start, end, '#f8faf9', '#ffffff');
    if (hotel && i === 12) {
      // West face. The name is to the right of the middle, not centred.
      cap(0, 3.5, 4/W, 1/W);
      cap(3.5, 20, 1, 0);
      cap(20, w, 4/W, 1/W);
    } else if (!hotel && i >= 72) {
      // One continuous name facing the crossing around the north-east arc.
      const run = len - walls[72].s;
      cap(0, w, (len - s) / run, (len - s - w) / run);
    } else {
      const blank = 3.5 / W, low = (CAP[1] - .5) / H, high = (CAP[0] + .5) / H;
      buckets[1].push([face(0, w, sign, top, .21), [left, left, right, right], paint('#ffffff'),
        [blank, low, blank, high, blank, high, blank, low]]);
    }

    // The polished divisions between office floors are pronounced on
    // the convex arc facing the station. Turn each strip at the actual
    // polygon joint, following the two ends of its shallow setback.
    if (!hotel && i >= 70) {
      for (let f = 1; f < 28; f++) {
        const y = shaft - (shaft - podium) * f / 28;
        panel(0,w,y-.229,y+.099,.219,'#9aabb1');
      }
    }
    // Silver edges at every guestroom slab. Give the most visible bays real
    // depth so they catch oblique light as the player crosses the avenue.
    if (hotel && i >= 12 && i <= 14) {
      for (let f = 0; f < 21; f++) {
        const y = shaft - (shaft - podium) * f / 21;
        panel(0, w, y - .19, y - .03, .25, dark ? '#879395' : '#c3c9c9');
        if (i === 12 || i === 14) floor(0, w, y - .19, .25, .14, '#4a5c69');
      }
    }
    // Snap the pilasters to the actual mullion spacing in the atlas.
    const p = lobbyU(s), q = lobbyU(s + w);
    for (let t = Math.ceil(q * 8); t < p * 8; t++) {
      const mid = (p - t / 8) * w / (p - q);
      if (mid < .2 || mid > w - .2) continue;
      panel(mid - .12, mid + .12, base, podium, .34, hotel ? '#9daab0' : '#66757f');
      side(mid - .12, base, podium, .11, .34, '#435260');
      side(mid + .12, base, podium, .34, .11, '#2d3f53');
    }
    if (hotel && i === 12) {
      canopy(5.8, 19.5, 5.46, 1.64, true, true);
      // The open metalwork sits over a flush pane. Keep the entire frame
      // inside the original roof so a landing never creates a street wall.
      const frame = (t, y, d) => [x + u*t + v*d, y, z + v*t - u*d];
      const plate = (poly, n, c) => buckets[0].push([poly, n, paint(c)]);
      const faceAt = (l, r, b, t, d, color, rear = false) => {
        const q = [frame(l,b,d), frame(l,t,d), frame(r,t,d), frame(r,b,d)];
        plate(rear ? q.reverse() : q, rear ? [-v,0,u] : normal, color);
      };
      const rim = (l, r, d0, d1, y, color) => {
        plate([frame(l,y,d0), frame(r,y,d0), frame(r,y,d1), frame(l,y,d1)], [0,1,0], color);
      };
      const end = (l, b, t, d0, d1, color) => {
        const sign = Math.sign(d0 - d1);
        plate([frame(l,b,d0), frame(l,t,d0), frame(l,t,d1), frame(l,b,d1)], [sign*u,0,sign*v], color);
      };
      const l = 10.5, r = 26.5, low = 101.68, high = 107.12, inside = -8.25, front = -1.65;
      // Plane levels relative to the GLB, i.e. ground + yOff.
      rim(l, r, inside, front, high - .035, '#5c7483');
      end(l, low, high, inside, front, '#687887');
      end(r, low, high, front, inside, '#4c5965');
      faceAt(l, r, low, high, inside, '#5a6976', true);
      faceAt(l, r, low, high, front - .22, '#566977');
      for (let k = 0; k <= 8; k++) {
        const p = l + (r - l - .4) * k/8;
        faceAt(p, p + .4, low, high, front, '#aeb5b9');
        end(p, low, high, front - .23, front, '#3d4658');
        end(p + .4, low, high, front, front - .23, '#445566');
        rim(p, p + .4, inside, front, high, '#b1b9ba');
      }
      for (let k = 0; k <= 4; k++) {
        const y = low + (high - low - .24)*k/4;
        faceAt(l, r, y, y + .24, front - .06, k === 4 ? '#adc0c2' : '#343e4b');
        end(l - .035, y, y + .24, inside, front, '#344253');
        end(r + .035, y, y + .24, front, inside, '#344253');
        const s = inside + (front - inside - .23)*k/4;
        rim(l, r, s, s + .23, high - .016, '#383e4c');
      }
      panel(0, .24, podium, top, .28, '#bbbeb3');
      panel(w - .24, w, podium, top, .28, '#757f8c');
    } else if (!hotel && i >= 72 && i <= 74) {
      canopy(0, w, 5.4, 1.73, i === 72, i === 74);
    }
  }
}

// 1. 글라스타워 (삼성역 3, 4번 출구 앞, 32층, 138.0m, 유선형 곡면 청록 유리 커튼월)
async function buildGlassTower() {
  const buildings = loadBuildings('public/chunks/c_14_12.bin');
  const target = buildings.find(b => Math.abs(b.h - 138.0) < 0.2 && b.pts.length === 158);
  if (!target) throw new Error('Glass Tower footprint changed');
  const buckets = [[], []];
  elevations(target, false, buckets);
  await exportBuckets(buckets, ['GlassTower_panel', 'GlassTower_glow'], false, 'public/models/heroes/glass-tower.glb', 'glass-tower-');
  console.log('Generated public/models/heroes/glass-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 파크 하얏트 서울 (삼성역 1번 출구 앞, 24층, 100.9m, 짙은 화강석과 전면 통유리 + 최상층 스카이라운지 크라운)
async function buildParkHyattSeoul() {
  const buildings = loadBuildings('public/chunks/c_15_12.bin');
  const target = buildings.find(b => Math.abs(b.h - 100.9) < 0.2 && b.pts.length === 40);
  if (!target) throw new Error('Park Hyatt Seoul footprint changed');
  const buckets = [[], []];
  elevations(target, true, buckets);
  await exportBuckets(buckets, ['ParkHyattSeoul_panel', 'ParkHyattSeoul_glow'], true, 'public/models/heroes/park-hyatt-seoul.glb', 'park-hyatt-seoul-');
  console.log('Generated public/models/heroes/park-hyatt-seoul.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildGlassTower();
await buildParkHyattSeoul();
