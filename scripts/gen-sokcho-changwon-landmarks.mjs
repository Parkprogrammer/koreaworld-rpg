// 창원컨벤션센터 (CECO). 속초아이 대관람차는 scripts/blender/gen_hero_sokcho_eye_wheel.py가 만든다.
// 경남 창원시, 높이 약 26m (대경간 유선형 은백색 날개 지붕 전시관, 전면 유리 아트리움, 돌출 캐노피, 야간 조명).
// 지붕 곡률, 야간 조명, 치수는 공개 건축 정보에 맞춘 추정(est, approxFacade, approxDims).
import { Document, NodeIO } from '@gltf-transform/core';
import { Color, Vector3 } from 'three';

function triNormal(a, b, c) {
  const ab = new Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const ac = new Vector3(c[0] - a[0], c[1] - a[1], c[2] - a[2]);
  const n = ab.cross(ac);
  const len = n.length();
  return len > 1e-6 ? [n.x / len, n.y / len, n.z / len] : [0, 1, 0];
}

async function exportBuckets(buckets, names, emissive, outPath, matOpts = {}) {
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene();
  for (const [lit, faces] of buckets.entries()) {
    if (!faces.length) continue;
    const pos = [], norm = [], color = [], idx = [];
    for (const [pts, n, c] of faces) {
      const k = pos.length / 3;
      const fn = n || triNormal(pts[0], pts[1], pts[2]);
      for (const q of pts) {
        pos.push(...q);
        norm.push(...fn);
        color.push(...c);
      }
      if (pts.length === 3) {
        idx.push(k, k + 1, k + 2);
      } else {
        idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
      }
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial()
      .setRoughnessFactor(lit ? 0.30 : (matOpts.rough ?? 0.34))
      .setMetallicFactor(lit ? 0.08 : (matOpts.metal ?? 0.40))
      .setDoubleSided(true);
    if (lit) mat.setEmissiveFactor(emissive);
    const IndexArr = pos.length / 3 > 65535 ? Uint32Array : Uint16Array;
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new IndexArr(idx), 'SCALAR'));
    for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) {
      prim.setAttribute(k, attr(new Float32Array(a)));
    }
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  await new NodeIO().write(outPath, doc);
}

function addBox(buckets, x0, x1, y0, y1, z0, z1, hex, lit = 0) {
  const c = new Color(hex).toArray();
  const q = (a, b, d, e) => buckets[lit].push([[a, b, d, e], null, c]);
  q([x0, y0, z1], [x0, y1, z1], [x1, y1, z1], [x1, y0, z1]);
  q([x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z0]);
  q([x1, y0, z1], [x1, y1, z1], [x1, y1, z0], [x1, y0, z0]);
  q([x0, y0, z0], [x0, y1, z0], [x0, y1, z1], [x0, y0, z1]);
  q([x0, y1, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1]);
}

// 창원컨벤션센터 CECO (26m, 대경간 유선형 은백색 날개 지붕 + 전면 유리 아트리움)
async function buildChangwonCeco() {
  const buckets = [[], []];
  const pushQuad = (a, b, c, d, hex, lit = 0) => {
    buckets[lit].push([[a, b, c, d], null, new Color(hex).toArray()]);
  };

  const halfX = 55.0; // 총 폭 110m
  const halfZ = 23.0; // 총 깊이 46m
  const wallH = 18.0;
  const wingY = x => {
    const u = Math.abs(x) / halfX; // 0 .. 1
    // 중앙 26.0m 대경간 아치에서 양쪽으로 뻗는 은백색 날개 지붕 (18.5m ~ 26.0m)
    return 18.8 + 7.2 * Math.cos(u * Math.PI * 0.5) + 0.8 * Math.sin(u * Math.PI);
  };

  // 1) 전시관 기단 및 유리 커튼월 매스
  addBox(buckets, -halfX, halfX, 0, 3.6, -halfZ, halfZ, '#c4cbd2', 0);
  addBox(buckets, -halfX + 0.4, halfX - 0.4, 3.6, wallH, -halfZ + 0.4, halfZ - 0.4, '#346985', 0);

  // 남북 전면(+Z, -Z) 수직 철골 기둥 및 따뜻한 아트리움 야간 조명
  const bays = 14;
  const dx = (halfX * 2) / bays;
  for (let i = 0; i <= bays; i++) {
    const x = -halfX + i * dx;
    const h = wingY(x);
    addBox(buckets, x - 0.34, x + 0.34, 0, h - 0.4, halfZ - 0.36, halfZ + 0.36, '#e2e8ee', 0);
    addBox(buckets, x - 0.34, x + 0.34, 0, h - 0.4, -halfZ - 0.36, -halfZ + 0.36, '#cdd5dd', 0);

    if (i < bays) {
      const x0 = x + 0.5, x1 = x + dx - 0.5;
      const hm = wingY((x0 + x1) * 0.5);
      const isAtrium = i >= 3 && i <= 10;
      pushQuad([x0, 4.4, halfZ + 0.1], [x0, 15.8, halfZ + 0.1], [x1, 15.8, halfZ + 0.1], [x1, 4.4, halfZ + 0.1], isAtrium ? '#f3e1ba' : '#3d7490', isAtrium ? 1 : 0);
      pushQuad([x1, 4.4, -halfZ - 0.1], [x1, 14.8, -halfZ - 0.1], [x0, 14.8, -halfZ - 0.1], [x0, 4.4, -halfZ - 0.1], (i % 2 === 0) ? '#ecd9b2' : '#326079', (i % 2 === 0) ? 1 : 0);
      pushQuad([x0, 16.4, halfZ + 0.05], [x0, hm - 1.1, halfZ + 0.05], [x1, hm - 1.1, halfZ + 0.05], [x1, 16.4, halfZ + 0.05], '#47809d', 0);
    }
  }

  // 2) 대경간 은백색 날개 지붕 (대칭 돌출 처마)
  const rHalfZ = halfZ + 5.0;
  const segs = 14;
  const rDx = ((halfX + 4.0) * 2) / segs;
  for (let i = 0; i < segs; i++) {
    const x0 = -(halfX + 4.0) + i * rDx;
    const x1 = x0 + rDx;
    const y0 = wingY(Math.max(-halfX, Math.min(halfX, x0)));
    const y1 = wingY(Math.max(-halfX, Math.min(halfX, x1)));
    const shade = i % 2 === 0 ? '#ebeff2' : '#dce3e9';
    pushQuad([x0, y0, rHalfZ], [x0, y0, -rHalfZ], [x1, y1, -rHalfZ], [x1, y1, rHalfZ], shade, 0);
    pushQuad([x0, y0 - 1.05, rHalfZ], [x0, y0, rHalfZ], [x1, y1, rHalfZ], [x1, y1 - 1.05, rHalfZ], '#c8d2dc', 0);
    pushQuad([x0, y0 - 0.88, rHalfZ + 0.08], [x0, y0 - 0.44, rHalfZ + 0.08], [x1, y1 - 0.44, rHalfZ + 0.08], [x1, y1 - 0.88, rHalfZ + 0.08], '#dff1fc', 1);
    pushQuad([x1, y1 - 1.05, -rHalfZ], [x1, y1, -rHalfZ], [x0, y0, -rHalfZ], [x0, y0 - 1.05, -rHalfZ], '#bcc7d1', 0);
  }

  // 3) 전면 광장 돌출 진입 캐노피 (+Z) 및 후면 캐노피 (-Z)
  addBox(buckets, -38.0, 38.0, 5.6, 6.9, halfZ, halfZ + 6.5, '#dfe5ec', 0);
  pushQuad([-37.5, 5.8, halfZ + 6.6], [-37.5, 6.5, halfZ + 6.6], [37.5, 6.5, halfZ + 6.6], [37.5, 5.8, halfZ + 6.6], '#f5e2ba', 1);
  addBox(buckets, -34.0, 34.0, 5.6, 6.6, -halfZ - 5.5, -halfZ, '#cfd6de', 0);
  for (let k = -2; k <= 2; k++) {
    const cx = k * 16.0;
    addBox(buckets, cx - 0.5, cx + 0.5, 0, 5.6, halfZ + 5.0, halfZ + 6.0, '#b2bcc6', 0);
  }

  await exportBuckets(
    buckets,
    ['ChangwonCeco_panel', 'ChangwonCeco_glow'],
    [0.64, 0.62, 0.54],
    'public/models/heroes/changwon-ceco.glb',
    { rough: 0.35, metal: 0.32 }
  );
  console.log('Generated public/models/heroes/changwon-ceco.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildChangwonCeco();
