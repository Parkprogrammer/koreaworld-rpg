// 명동역과 을지로입구역 주요 건물 외장 (명동 밀리오레, 하나은행 본점).
// 명동 밀리오레: 서울 중구 퇴계로 115 (충무로1가 24-1), 명동역 5, 6번 출구 앞, 지상 17층, 청크 높이 78.0m.
// 하나은행 본점: 서울 중구 을지로 35 (을지로1가 101-1), 을지로입구역 1, 2번 출구 앞, 지상 26층, 청크 높이 110.0m.
// 데이터 출처: OpenStreetMap / V-World 기반 게임 청크 외곽선 (public/chunks/c_1_1.bin, public/chunks/c_0_0.bin).
// 층별 높이, 패널 색, 야간 조명, 창 분할은 공개 건축 정보(층수, 곡면 커튼월, 남측 세로 핀 외관)에 맞춘 추정(approxFacade, approxDims).
// 저층 상가(지상 1층)와 옥상 건물명 표지 공간은 가리지 않고 남겨 둔다.
import { readFileSync, writeFileSync } from 'node:fs';
import gltfpack from 'gltfpack';
import { Document, NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';
import { hanaFacade } from './lib/hana-facade.mjs';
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

async function exportFacade(buckets,skin,id) {
  const bank = id === 'hana-bank-hq';
  const label = bank ? 'HanaBankHq' : 'MiglioreMyeongdong';
  const doc = new Document(), scene = doc.createScene(), buffer = doc.createBuffer();
  const png = await sharp(skin.rgb,{raw:{width:skin.side,height:skin.side,channels:3}})
    .png({palette:true,colours:96,dither:0,compressionLevel:9}).toBuffer();
  const atlas = doc.createTexture(bank ? 'Hana windows' : 'Migliore windows').setImage(png).setMimeType('image/png');
  const attr = (type,a) => doc.createAccessor().setType(type).setArray(a).setBuffer(buffer);
  for (const [lit,faces] of buckets.entries()) {
    const pos=[], norm=[], color=[], idx=[], day=[], night=[];
    for (const [corners,n,ink,uv] of faces) {
      const k = pos.length/3;
      for (let j=0;j<4;j++) {
        pos.push(...corners[j]);
        norm.push(...(Array.isArray(n[0]) ? n[j] : n));
        for (const v of ink) color.push(Math.round(255*v));
        if (uv) {
          day.push(...uv[0][j]);
          night.push(...uv[1][j]);
        }
      }
      idx.push(k,k+1,k+2,k,k+2,k+3);
    }
    const name = label + (lit ? '_glow' : '_panel');
    const mat = doc.createMaterial(name).setRoughnessFactor(lit ? .45 : .66).setMetallicFactor(lit ? .11 : .22);
    if (bank && lit) mat.setRoughnessFactor(.33).setMetallicFactor(.27);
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
  const source = await new NodeIO().writeBinary(doc);
  await gltfpack.pack(['-i','facade.glb','-o',id+'.glb','-cc','-km','-vp','16','-vt','14','-vn','8'], {
    read: () => source,
    write: (file,data) => writeFileSync('public/models/heroes/'+file,data)
  });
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

  await exportFacade(buckets,skin,'migliore-myeongdong');
}

// 2. 하나은행 본점 (을지로입구역 1, 2번 출구 앞). Keep the census footprint,
// retail bays, roof and sign layer in the ordinary street mesh.
async function buildHanaBankHq() {
  const buildings = loadBuildings('public/chunks/c_0_0.bin');
  const target = buildings.find(b => Math.abs(b.h - 110.0) < 0.2 && b.pts.length === 26);
  if (!target) throw new Error('Hana Bank HQ footprint changed');
  const { buckets, skin } = hanaFacade(getRing(target));
  await exportFacade(buckets,skin,'hana-bank-hq');
}

if (!process.argv.includes('--hana')) await buildMiglioreMyeongdong();
if (!process.argv.includes('--migliore')) await buildHanaBankHq();
