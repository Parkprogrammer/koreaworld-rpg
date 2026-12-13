// 경북 경주타워와 강원 강릉역 KTX 역사 지역 랜드마크 외장.
// 경주타워: 경북 경주시 경감로 614 (35.8299, 129.2869), 높이 82.0m (황룡사 9층 목탑 음각 실루엣과 야간 금빛 조명).
// 강릉역 KTX 역사: 강원 강릉시 용지로 176 (37.7641, 128.8994), 높이 약 22m (동해 파도와 소나무 모티프 곡선 지붕과 유리 대합실).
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.28 : 0.40).setMetallicFactor(lit ? 0.08 : 0.26);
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

// 1. 경주타워 (82.0m, 유리 직육면체 본체 + 황룡사 9층 목탑 음각 금빛 실루엣)
async function buildGyeongjuTower() {
  const buckets = [[], []];
  const stonePlinth = '#8e8a82', glassMain = '#2c536a', glassSide = '#366078';
  const silverFrame = '#cfd7df', darkCrown = '#203847';
  const goldBody = '#e8b44c', goldRoof = '#ffd875';

  // 1) 화강석 전시 기단 (42m x 22m, y = 0..4.5m)
  addBox(buckets, 0, -21, 21, 0, 4.5, -11, 11, stonePlinth, '#a6a29a');

  // 2) 유리-철골 직육면체 본체 (34m x 15m, y = 4.5..75.5m)
  addBox(buckets, 0, -17, 17, 4.5, 75.5, -7.5, 7.5, glassMain, '#697885');
  // 양옆 은색 코너 프레임 기둥과 수평 멀리온
  addBox(buckets, 0, -17.3, -15.8, 4.5, 82.0, -7.8, 7.8, silverFrame);
  addBox(buckets, 0, 15.8, 17.3, 4.5, 82.0, -7.8, 7.8, silverFrame);
  for (let y = 12; y <= 72; y += 6) {
    addBox(buckets, 0, -17.2, 17.2, y - 0.18, y + 0.18, -7.65, 7.65, '#9fb0be');
  }

  // 3) 전/후면 황룡사 9층 목탑 음각 실루엣 (y = 8.0..71.5m, 9층 처마 + 상륜부 첨탑)
  for (const [zFace, sign] of [[7.62, 1], [-7.62, -1]]) {
    const faceQuad = (x0, x1, y0, y1, col, lit = 1) => {
      if (sign > 0) {
        addQuad(buckets, lit, [x0, y0, zFace], [x1, y0, zFace], [x1, y1, zFace], [x0, y1, zFace], col);
      } else {
        addQuad(buckets, lit, [x1, y0, zFace], [x0, y0, zFace], [x0, y1, zFace], [x1, y1, zFace], col);
      }
    };
    // 목탑 기단
    faceQuad(-11.8, 11.8, 7.5, 11.2, '#d49d3a', 1);
    // 9개 층 (점진적으로 좁아지는 처마와 몸체)
    for (let tier = 0; tier < 9; tier++) {
      const y0 = 11.2 + tier * 5.6;
      const yMid = y0 + 3.4;
      const y1 = y0 + 5.6;
      const wBody = 9.4 - tier * 0.72;
      const wEave = 11.6 - tier * 0.82;
      // 층 몸체
      faceQuad(-wBody, wBody, y0, yMid, goldBody, 1);
      // 처마 (사다리꼴 형상)
      if (sign > 0) {
        addQuad(buckets, 1, [-wEave, yMid, zFace], [wEave, yMid, zFace], [wBody * 0.88, y1, zFace], [-wBody * 0.88, y1, zFace], goldRoof);
      } else {
        addQuad(buckets, 1, [wEave, yMid, zFace], [-wEave, yMid, zFace], [-wBody * 0.88, y1, zFace], [wBody * 0.88, y1, zFace], goldRoof);
      }
    }
    // 상륜부 첨탑 (61.6 ~ 72.5m)
    faceQuad(-1.1, 1.1, 61.6, 67.0, goldRoof, 1);
    faceQuad(-0.45, 0.45, 67.0, 72.8, '#fff0b8', 1);
  }

  // 4) 최상층 전망대 (75.5 ~ 82.0m) + 야간 테두리 빛
  addBox(buckets, 0, -17.0, 17.0, 75.5, 81.2, -7.5, 7.5, darkCrown, '#6b7884');
  addBox(buckets, 0, -17.4, 17.4, 81.2, 82.0, -7.9, 7.9, silverFrame, '#9aa6b2');
  addQuad(buckets, 1, [-15.2, 76.6, 7.62], [15.2, 76.6, 7.62], [15.2, 80.2, 7.62], [-15.2, 80.2, 7.62], '#e8f1fa');
  addQuad(buckets, 1, [15.2, 76.6, -7.62], [-15.2, 76.6, -7.62], [-15.2, 80.2, -7.62], [15.2, 80.2, -7.62], '#e8f1fa');

  await exportBuckets(buckets, ['GyeongjuTower_panel', 'GyeongjuTower_glow'], [0.80, 0.64, 0.28], 'public/models/heroes/gyeongju-tower.glb');
  console.log('Generated public/models/heroes/gyeongju-tower.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 강릉역 KTX 역사 (22.0m, 동해 파도 곡선 백색 지붕 + 소나무 톤 수직 기둥 + 유리 대합실)
async function buildGangneungKtxStation() {
  const buckets = [[], []];
  const roofWhite = '#e2e7ec', roofUnder = '#b8c3ce';
  const glass = '#2a5268', woodPine = '#b8946e', stoneBase = '#6d7278';

  // 1) 광장 기단과 유리 대합실 본체 (96m x 26m, y = 0..14.0m)
  addBox(buckets, 0, -48, 48, 0, 1.4, -14, 14, stoneBase, '#858a90');
  addBox(buckets, 0, -46, 46, 1.4, 14.0, -12, 12, glass, '#5a6875');

  // 소나무 모티프 수직 기둥 열주 (전/후면 13개)
  for (let i = -6; i <= 6; i++) {
    const cx = i * 7.5;
    addBox(buckets, 0, cx - 0.42, cx + 0.42, 1.4, 14.8, 11.7, 12.6, woodPine);
    addBox(buckets, 0, cx - 0.42, cx + 0.42, 1.4, 14.8, -12.6, -11.7, woodPine);
  }
  // 대합실 야간 온백색 발광 유리
  addQuad(buckets, 1, [-43, 2.4, 12.12], [43, 2.4, 12.12], [43, 12.6, 12.12], [-43, 12.6, 12.12], '#f5e4be');
  addQuad(buckets, 1, [43, 2.4, -12.12], [-43, 2.4, -12.12], [-43, 12.6, -12.12], [43, 12.6, -12.12], '#e4effa');

  // 2) 광장 출입 캐노피 (z = 12..18.5m, y = 7.4..8.6m)
  addBox(buckets, 0, -36, 36, 7.4, 8.6, 12.0, 18.5, '#ccd4dc', roofWhite);
  addQuad(buckets, 1, [-34, 7.6, 18.58], [34, 7.6, 18.58], [34, 8.2, 18.58], [-34, 8.2, 18.58], '#cfe8ff');

  // 3) 동해 파도 모티프 백색 곡선 지붕 (108m x 34m, 중앙 최고 높이 22.0m)
  const segs = 12;
  const roofY = x => 16.4 + 5.6 * Math.cos((x / 54) * (Math.PI / 2)) + 1.2 * Math.cos((x / 18) * Math.PI) * 0.5;
  // Normalize peak to 22.0m
  const peak = roofY(0);
  const yAt = x => 16.0 + (roofY(x) - 16.0) * (6.0 / (peak - 16.0));
  const thick = 2.0;
  const zHalf = 17.5;

  for (let i = 0; i < segs; i++) {
    const x0 = -54 + (108 * i) / segs;
    const x1 = -54 + (108 * (i + 1)) / segs;
    const y0 = yAt(x0), y1 = yAt(x1);
    const yb0 = y0 - thick, yb1 = y1 - thick;
    addQuad(buckets, 0, [x0, y0, zHalf], [x1, y1, zHalf], [x1, y1, -zHalf], [x0, y0, -zHalf], i % 2 ? roofWhite : '#d6dde4');
    addQuad(buckets, 0, [x0, yb0, -zHalf], [x1, yb1, -zHalf], [x1, yb1, zHalf], [x0, yb0, zHalf], roofUnder);
    addQuad(buckets, 0, [x0, yb0, zHalf], [x1, yb1, zHalf], [x1, y1, zHalf], [x0, y0, zHalf], '#eef2f6');
    addQuad(buckets, 0, [x1, yb1, -zHalf], [x0, yb0, -zHalf], [x0, y0, -zHalf], [x1, y1, -zHalf], '#eef2f6');
    // 처마 야간 파도 빛 띠
    addQuad(buckets, 1, [x0, yb0 + 0.35, zHalf + 0.1], [x1, yb1 + 0.35, zHalf + 0.1], [x1, yb1 + 0.85, zHalf + 0.1], [x0, yb0 + 0.85, zHalf + 0.1], '#a6dcff');
  }
  const yEnd = yAt(54);
  addQuad(buckets, 0, [54, yEnd - thick, zHalf], [54, yEnd - thick, -zHalf], [54, yEnd, -zHalf], [54, yEnd, zHalf], '#c4cdd6');
  addQuad(buckets, 0, [-54, yEnd - thick, -zHalf], [-54, yEnd - thick, zHalf], [-54, yEnd, zHalf], [-54, yEnd, -zHalf], '#c4cdd6');

  await exportBuckets(buckets, ['GangneungKTX_panel', 'GangneungKTX_glow'], [0.74, 0.72, 0.76], 'public/models/heroes/gangneung-ktx-station.glb');
  console.log('Generated public/models/heroes/gangneung-ktx-station.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildGyeongjuTower();
await buildGangneungKtxStation();
