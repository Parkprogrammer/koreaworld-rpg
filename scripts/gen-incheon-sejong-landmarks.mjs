// 세종 대통령기록관 외장. 인천공항 제1터미널은 scripts/blender/gen_hero_incheon_airport_t1.py 가 만듭니다.
// 대통령기록관: 세종 다솜로 250 (36.5023, 127.2623), 높이 약 24m (국새함 모티프 이중 외피 유리 큐브와 석재 리브, 야간 내부 발광 코어).
// 위치와 대표 높이는 공개 기록 기준이며, 평면 치수, 창 분할, 패널 색, 야간 조명은 추정(approxFacade, approxDims, est: 1).
import { Document, NodeIO } from '@gltf-transform/core';
import { Color } from 'three';

function addQuad(buckets, lit, p0, p1, p2, p3, hex) {
  const e1 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
  const e2 = [p2[0] - p0[0], p2[1] - p0[1], p2[2] - p0[2]];
  let nx = e1[1] * e2[2] - e1[2] * e2[1];
  let ny = e1[2] * e2[0] - e1[0] * e2[2];
  let nz = e1[0] * e2[1] - e1[1] * e2[0];
  const len = Math.hypot(nx, ny, nz) || 1;
  nx /= len; ny /= len; nz /= len;
  buckets[lit].push([[p0, p1, p2, p3], [nx, ny, nz], new Color(hex).toArray()]);
}

function addBox(buckets, lit, x0, x1, y0, y1, z0, z1, hex, topHex = hex) {
  addQuad(buckets, lit, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex);
  addQuad(buckets, lit, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex);
  addQuad(buckets, lit, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex);
  addQuad(buckets, lit, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex);
  addQuad(buckets, lit, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], topHex);
  addQuad(buckets, lit, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
}

async function exportBuckets(buckets, names, emissive, outPath) {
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.30 : 0.40).setMetallicFactor(lit ? 0.06 : 0.28);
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

// 2. 세종 대통령기록관 (24.0m, 국새함 이중 외피 유리 큐브 + 석재 리브 + 야간 내부 발광 코어)
async function buildSejongPresidentialArchives() {
  const buckets = [[], []];
  const stonePlinth = '#9f9b93', poolDark = '#294859';
  const ribStone = '#d4cbbd', ribWarm = '#c4baaa';
  const outerGlass = '#345d72', crownRoof = '#dfd8cc';

  // 1) 화강석 기단과 수공간 테라스 (52m x 52m, y = 0..3.5m)
  addBox(buckets, 0, -26, 26, 0, 3.5, -26, 26, stonePlinth, '#b5b0a6');
  // 수공간 거울 연못 테두리 (y = 3.55m)
  addQuad(buckets, 0, [-23.5, 3.56, 23.5], [23.5, 3.56, 23.5], [23.5, 3.56, -23.5], [-23.5, 3.56, -23.5], poolDark);

  // 2) 국새함 본체 이중 외피 유리 큐브 (38m x 38m, y = 3.5..22.6m)
  addBox(buckets, 0, -19, 19, 3.5, 22.6, -19, 19, outerGlass, '#6d7882');

  // 야간에 은은하게 빛나는 내부 호박색 기록관 코어 창(4면, 리브 사이로 투과되는 국새함 효과)
  const coreC = '#f5dfa6';
  addQuad(buckets, 1, [-17.6, 4.6, 19.08], [17.6, 4.6, 19.08], [17.6, 21.4, 19.08], [-17.6, 21.4, 19.08], coreC);
  addQuad(buckets, 1, [17.6, 4.6, -19.08], [-17.6, 4.6, -19.08], [-17.6, 21.4, -19.08], [17.6, 21.4, -19.08], coreC);
  addQuad(buckets, 1, [19.08, 4.6, 17.6], [19.08, 4.6, -17.6], [19.08, 21.4, -17.6], [19.08, 21.4, 17.6], coreC);
  addQuad(buckets, 1, [-19.08, 4.6, -17.6], [-19.08, 4.6, 17.6], [-19.08, 21.4, 17.6], [-19.08, 21.4, -17.6], coreC);

  // 3) 외부 석재/알루미늄 수직 및 수평 구조 리브 케이지 (4면 각각 7개 수직 리브 + 3개 수평 띠)
  const ribs = [-18.6, -12.4, -6.2, 0, 6.2, 12.4, 18.6];
  for (const r of ribs) {
    const hw = Math.abs(r) > 18 ? 0.72 : 0.44;
    addBox(buckets, 0, r - hw, r + hw, 3.5, 22.8, 18.8, 19.55, ribStone);
    addBox(buckets, 0, r - hw, r + hw, 3.5, 22.8, -19.55, -18.8, ribStone);
    addBox(buckets, 0, 18.8, 19.55, 3.5, 22.8, r - hw, r + hw, ribWarm);
    addBox(buckets, 0, -19.55, -18.8, 3.5, 22.8, r - hw, r + hw, ribWarm);
  }
  for (const y of [9.6, 15.8]) {
    addBox(buckets, 0, -19.55, 19.55, y - 0.35, y + 0.35, 18.8, 19.55, ribStone);
    addBox(buckets, 0, -19.55, 19.55, y - 0.35, y + 0.35, -19.55, -18.8, ribStone);
    addBox(buckets, 0, 18.8, 19.55, y - 0.35, y + 0.35, -19.55, 19.55, ribWarm);
    addBox(buckets, 0, -19.55, -18.8, y - 0.35, y + 0.35, -19.55, 19.55, ribWarm);
  }

  // 4) 상부 돌출 지붕 처마(국새함 뚜껑 형상, 40.4m x 40.4m, y = 22.6..24.0m) + 야간 테두리 빛
  addBox(buckets, 0, -20.2, 20.2, 22.6, 24.0, -20.2, 20.2, crownRoof, '#bcb4a6');
  addQuad(buckets, 1, [-19.6, 22.8, 20.28], [19.6, 22.8, 20.28], [19.6, 23.3, 20.28], [-19.6, 23.3, 20.28], '#ffe9be');
  addQuad(buckets, 1, [19.6, 22.8, -20.28], [-19.6, 22.8, -20.28], [-19.6, 23.3, -20.28], [19.6, 23.3, -20.28], '#ffe9be');
  addQuad(buckets, 1, [20.28, 22.8, 19.6], [20.28, 22.8, -19.6], [20.28, 23.3, -19.6], [20.28, 23.3, 19.6], '#ffe9be');
  addQuad(buckets, 1, [-20.28, 22.8, -19.6], [-20.28, 22.8, 19.6], [-20.28, 23.3, 19.6], [-20.28, 23.3, -19.6], '#ffe9be');

  await exportBuckets(buckets, ['SejongArchives_panel', 'SejongArchives_glow'], [0.74, 0.64, 0.44], 'public/models/heroes/sejong-presidential-archives.glb');
  console.log('Generated public/models/heroes/sejong-presidential-archives.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildSejongPresidentialArchives();
