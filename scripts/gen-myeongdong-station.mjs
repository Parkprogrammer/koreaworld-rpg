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
import sharp from 'sharp';
import { hotelSkin } from './lib/myeongdong-hotel.mjs';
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

async function exportHotel(buckets,skin) {
  const doc = new Document(), scene = doc.createScene(), buffer = doc.createBuffer();
  const png = await sharp(skin.rgb,{raw:{width:skin.side,height:skin.side,channels:3}})
    .png({palette:true,colours:96,dither:0,compressionLevel:9}).toBuffer();
  const atlas = doc.createTexture('Migliore windows').setImage(png).setMimeType('image/png');
  const attr = (type,a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buffer);
  for (const [lit,faces] of buckets.entries()) {
    const pos=[], norm=[], color=[], idx=[], day=[], night=[];
    for (const [corners,n,ink,uv] of faces) {
      const k = pos.length/3;
      for (let j=0;j<4;j++) {
        pos.push(...corners[j]);
        norm.push(...n);
        for (const v of ink) color.push(Math.round(255*v));
        if (uv) {
          day.push(...uv[0][j]);
          night.push(...uv[1][j]);
        }
      }
      idx.push(k,k+1,k+2,k,k+2,k+3);
    }
    const name = lit ? 'MiglioreMyeongdong_glow' : 'MiglioreMyeongdong_panel';
    const mat = doc.createMaterial(name).setRoughnessFactor(lit ? .45 : .66).setMetallicFactor(lit ? .11 : .22);
    const prim = doc.createPrimitive()
      .setAttribute('POSITION',attr('VEC3',new Float32Array(pos)))
      .setAttribute('NORMAL',attr('VEC3',new Float32Array(norm)))
      .setAttribute('COLOR_0',attr('VEC3',new Uint8Array(color)).setNormalized(true))
      .setIndices(attr('SCALAR',new Uint16Array(idx))).setMaterial(mat);
    if (lit) {
      mat.setBaseColorTexture(atlas).setEmissiveTexture(atlas).setEmissiveFactor([1,1,1]);
      mat.getEmissiveTextureInfo().setTexCoord(1);
      prim.setAttribute('TEXCOORD_0',attr('VEC2',new Float32Array(day)));
      prim.setAttribute('TEXCOORD_1',attr('VEC2',new Float32Array(night)));
    }
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  const temp = mkdtempSync(join(tmpdir(),'migliore-myeongdong-'));
  try {
    const input = join(temp,'hotel.glb'), output='public/models/heroes/migliore-myeongdong.glb';
    await new NodeIO().write(input,doc);
    execFileSync('node_modules/.bin/gltfpack',['-i',input,'-o',output,'-cc','-km','-vp','16','-vt','14','-vn','8']);
  } finally {
    rmSync(temp,{recursive:true,force:true});
  }
}

// 1. 명동 밀리오레 (명동역 5, 6번 출구 앞, 17층, 78.0m, 동측 반원형 곡면 코너 + 저층 상가 포디엄)
async function buildMiglioreMyeongdong() {
  const buildings = loadBuildings('public/chunks/c_1_1.bin');
  const target = buildings.find(b => Math.abs(b.h - 78.0) < 0.2 && b.pts.length === 52);
  if (!target) throw new Error('Migliore Myeongdong footprint changed');
  const { pts, ox, oz } = getRing(target);
  // Radiused corner between the hotel and the pedestrian street. The
  // original footprint already describes the arc. Extend its panel layout
  // across both street elevations, keeping shops and rooftop signs free.
  const skin = hotelSkin();
  const base = 4.82, podiumTop = 24, floors = 14;
  const top = podiumTop + floors*3.6;
  const silver = '#c4cbd0', light = '#dbe1e3', mullion = '#495867', trim = '#70828d';
  const buckets = [[], []];
  const colors = new Map();
  function tint(hex) {
    if (!colors.has(hex)) colors.set(hex,new Color(hex).toArray());
    return colors.get(hex);
  }

  for (let i=0;i<pts.length;i++) {
    const [ax,az] = pts[i], [bx,bz] = pts[(i+1)%pts.length];
    const dx = bx-ax, dz = bz-az, w = Math.hypot(dx,dz);
    if (w<.3) continue;
    const u = dx/w, v = dz/w, normal = [v,0,-u];
    const pt = (a,y,d) => [ax-ox+u*a+v*d,y,az-oz+v*a-u*d];
    const rect = (l,r,b,t,d,hex,uv) => {
      if (!(l<r && b<t)) return;
      buckets[+!!uv].push([[pt(l,b,d),pt(l,t,d),pt(r,t,d),pt(r,b,d)],normal,tint(hex),uv]);
    };
    function lip(y,h,d,ink,ends=true) {
      rect(-.045,w+.045,y,y+h,d,ink);
      const apron = (height,back) => [pt(0,height,back),pt(w,height,back),pt(w,height,d),pt(0,height,d)];
      buckets[0].push([apron(y,.105).reverse(),[0,-1,0],tint(mullion)]);
      if (ends) buckets[0].push([apron(y+h,.105),[0,1,0],tint(light)]);
    }

    const curve = i>=7 && i<=19;
    const main = i===0 || i===3 || i===23 || i===24;
    const reach = curve ? .27 : .21;
    rect(-.04,w+.04,base,top+.45,.116,curve?trim:silver);
    if (curve) {
      // Thin spandrels and glazing follow each chord. Alternating the
      // illuminated rooms keeps the view across the junction asymmetric.
      rect(-.03,w+.03,podiumTop+.15,top,.17,'#fcfeff',skin.coords('curve',0,1,0,1,i%3===0));
      rect(-.025,w+.025,base+.61,podiumTop-.19,.186,'#e4ecf4',skin.coords('retail',i%4,4));
      rect(0,.054,base+.49,top+.20,.25,mullion);
      rect(.06,.126,base+.5,top+.26,.26,light);
      for (let f=2;f<floors;f+=2) {
        const y = podiumTop+f*3.6;
        rect(-.043,w+.043,y-.111,y+.135,.193,silver);
        rect(-.043,w+.043,y+.14,y+.21,.21,light);
      }
      for (let j=1;j<3;j++) {
        const y = base+.54 + j*(podiumTop-base-.71)/3;
        rect(-.044,w+.044,y-.11,y+.15,.227,silver);
      }
      if (i===7 || i===13 || i===19) {
        rect(.133,.32,base+.51,top+.33,.298,silver);
        rect(.233,.27,base+.51,top+.33,.307,light);
      }
    } else if (main || w>4) {
      // Use four rooms per panel, with an independent set of lit rooms
      // above the midpoint. Keep the horizontal line of sills continuous.
      const spans = Math.max(1,Math.round(w/12.8));
      const width = w/spans;
      for (let j=0;j<spans;j++) {
        const l = j*width, r = l+width;
        const rooms = width<8 ? 2 : 1;
        const sheen = ['#f4f4f1','#e2eef7','#fffcff'][(i+j)%3];
        for (let k=0;k<2;k++) {
          const low = podiumTop+k*25.2;
          rect(l+.07,r-.07,low,low+25.2,.168,sheen,skin.coords('rooms',k%rooms,rooms,0,1,(i+j+k)%2));
        }
        rect(l+.075,r-.075,base+.61,podiumTop-.25,.18,sheen,
          skin.coords('retail',j%rooms,rooms,0,1,(i+j)%2));
        rect(l-.01,l+.125,base+.55,top,.214,light);
        rect(l+.12,l+.18,base+.55,top,.209,trim);
      }
      if (main) {
        for (let k=1;k<floors;k+=2) lip(podiumTop+3.6*k,.13,.251,silver,false);
        for (let k=1;k<3;k++) lip(base+.59+k*(podiumTop-base-.77)/3,.21,.29,silver);
      }
    }
    // A metal fascia and return at the shop line. The deepest edge starts
    // above the existing ground-floor shop strip and station stairs.
    lip(base,.3,.53,silver);
    rect(-.04,w+.04,base+.31,base+.56,.22,trim);
    lip(podiumTop-.22,.38,reach+.103,light);
    lip(top-.12,.47,reach+.053,silver);
    rect(-.04,w+.04,top-.31,top-.128,reach,mullion);
  }

  await exportHotel(buckets,skin);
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
if (!process.argv.includes('--migliore')) await buildHanaBankHq();
