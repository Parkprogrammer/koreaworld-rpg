// 부산 영화의전당과 광주 국립아시아문화전당(ACC) 문화 랜드마크 외장.
// 부산 영화의전당: 부산 해운대구 수영강변대로 120 (35.1712, 129.1271), 높이 약 35m (더블콘 기둥과 대형 캔틸레버 빅루프, 야간 LED 천장).
// 국립아시아문화전당(ACC): 광주 동구 문화전당로 38 (35.1467, 126.9204), 높이 약 18m (빛의 숲 채광정 유리 파사드, 알루미늄 지붕과 스카이워크).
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
  // 4 side walls + top + bottom (outward normals)
  // South (+Z)
  addQuad(buckets, lit, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], hex);
  // North (-Z)
  addQuad(buckets, lit, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], hex);
  // East (+X)
  addQuad(buckets, lit, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], hex);
  // West (-X)
  addQuad(buckets, lit, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], hex);
  // Top (+Y)
  addQuad(buckets, lit, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], topHex);
  // Bottom (-Y)
  addQuad(buckets, lit, [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], hex);
}

function polyRing(sides, radius, cx = 0, cz = 0) {
  const pts = [];
  for (let i = 0; i < sides; i++) {
    const a = (i / sides) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * radius, cz + Math.sin(a) * radius]);
  }
  return pts;
}

function addFrustumAt(buckets, lit, sides, r0, r1, y0, y1, cx, cz, hex) {
  const p0 = polyRing(sides, r0, cx, cz);
  const p1 = polyRing(sides, r1, cx, cz);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    const col = Array.isArray(hex) ? hex[i % hex.length] : hex;
    addQuad(buckets, lit,
      [p0[i][0], y0, p0[i][1]],
      [p1[i][0], y1, p1[i][1]],
      [p1[j][0], y1, p1[j][1]],
      [p0[j][0], y0, p0[j][1]],
      col
    );
  }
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
    const mat = doc.createMaterial().setRoughnessFactor(lit ? 0.28 : 0.42).setMetallicFactor(lit ? 0.06 : 0.26);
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

// 1. 부산 영화의전당 (35.0m, 더블콘 기둥 + 캔틸레버 빅루프 + 야간 LED 천장)
async function buildBusanCinemaCenter() {
  const buckets = [[], []];
  const silverA = '#cfd6dd', silverB = '#bac3cc', roofTop = '#8c97a2';
  const darkGlass = '#244659', plazaStone = '#52585f';

  // 1) 광장 기단과 야외극장 데크 (0 ~ 2.4m)
  addBox(buckets, 0, -44, 46, 0, 2.4, -22, 22, plazaStone, '#6c7279');

  // 2) 시네마운틴 / 하늘연극장 본관 매스 (서측, x = -40..-10, y = 2.4..24.5m)
  addBox(buckets, 0, -40, -10, 2.4, 24.5, -18, 18, silverB, '#7c8690');
  // 수평 리본 유리창과 야간 로비 불빛
  for (let f = 0; f < 4; f++) {
    const y0 = 4.5 + f * 4.8, y1 = y0 + 2.6;
    addQuad(buckets, 0, [-9.85, y0, 17.2], [-9.85, y0, -17.2], [-9.85, y1, -17.2], [-9.85, y1, 17.2], darkGlass);
    addQuad(buckets, 0, [-39.0, y0, 18.15], [-11.0, y0, 18.15], [-11.0, y1, 18.15], [-39.0, y1, 18.15], darkGlass);
    addQuad(buckets, 0, [-11.0, y0, -18.15], [-39.0, y0, -18.15], [-39.0, y1, -18.15], [-11.0, y1, -18.15], darkGlass);
    if (f === 0 || f === 2) {
      addQuad(buckets, 1, [-9.75, y0 + 0.4, 15.0], [-9.75, y0 + 0.4, -15.0], [-9.75, y1 - 0.4, -15.0], [-9.75, y1 - 0.4, 15.0], '#f0dab2');
    }
  }

  // 3) 상징적 더블콘(Double Cone) 쌍곡면 기둥 (x = +16, z = 0, y = 2.4..28.5m)
  const coneSegs = [
    [2.4, 10.2], [7.5, 7.2], [13.5, 4.8], [16.5, 4.8], [22.5, 7.6], [28.5, 11.4]
  ];
  for (let s = 0; s < coneSegs.length - 1; s++) {
    const [y0, r0] = coneSegs[s], [y1, r1] = coneSegs[s + 1];
    addFrustumAt(buckets, 0, 16, r0, r1, y0, y1, 16, 0, [darkGlass, '#355e75']);
    // 은색 철골 리브 띠
    addFrustumAt(buckets, 0, 16, r0 + 0.25, r0 + 0.22, y0, y0 + 0.55, 16, 0, silverA);
  }
  // 더블콘 야간 내부 은은한 조명 띠
  addFrustumAt(buckets, 1, 16, 5.1, 7.5, 16.5, 22.0, 16, 0, '#9cd8ff');
  addFrustumAt(buckets, 1, 16, 7.1, 5.1, 7.8, 13.2, 16, 0, '#f0d8b0');

  // 4) 대형 캔틸레버 빅루프 (Big Roof, x = -44..+48, z = -22..+22, y = 28.5..35.0m)
  // 주 지붕 매스 + 동측 날개형 경사 끝단
  addBox(buckets, 0, -44, 34, 28.5, 35.0, -21, 21, silverA, roofTop);
  // 동측 캔틸레버 테이퍼 끝단 (x = 34..48, 두께가 35.0 -> 31.2m로 날렵하게 수렴)
  addQuad(buckets, 0, [34, 35.0, 21], [48, 31.2, 17], [48, 31.2, -17], [34, 35.0, -21], roofTop);
  addQuad(buckets, 0, [34, 28.5, -21], [48, 29.2, -17], [48, 29.2, 17], [34, 28.5, 21], silverB);
  addQuad(buckets, 0, [34, 28.5, 21], [48, 29.2, 17], [48, 31.2, 17], [34, 35.0, 21], silverA);
  addQuad(buckets, 0, [48, 29.2, -17], [34, 28.5, -21], [34, 35.0, -21], [48, 31.2, -17], silverA);
  addQuad(buckets, 0, [48, 29.2, 17], [48, 29.2, -17], [48, 31.2, -17], [48, 31.2, 17], '#dce3ea');

  // 5) 빅루프 하부 LED 미디어 천장 (y = 28.35m, 아래쪽 -Y를 비추는 다채로운 LED 띠)
  const ledColors = ['#66d4ff', '#ff94c2', '#ffd180', '#8ef2c4', '#9ec5ff'];
  const nx = 10, nz = 4;
  const xStart = -38, xEnd = 32, zStart = -18, zEnd = 18;
  const dx = (xEnd - xStart) / nx, dz = (zEnd - zStart) / nz;
  for (let ix = 0; ix < nx; ix++) {
    for (let iz = 0; iz < nz; iz++) {
      const lx0 = xStart + ix * dx + 0.5, lx1 = xStart + (ix + 1) * dx - 0.5;
      const lz0 = zStart + iz * dz + 0.6, lz1 = zStart + (iz + 1) * dz - 0.6;
      const col = ledColors[(ix + iz * 2) % ledColors.length];
      // Bottom-facing quad (-Y normal)
      addQuad(buckets, 1, [lx0, 28.35, lz0], [lx1, 28.35, lz0], [lx1, 28.35, lz1], [lx0, 28.35, lz1], col);
    }
  }
  // 빅루프 테두리 야간 빛 띠
  addQuad(buckets, 1, [-44, 29.1, 21.15], [34, 29.1, 21.15], [34, 29.7, 21.15], [-44, 29.7, 21.15], '#b8e4ff');
  addQuad(buckets, 1, [34, 29.1, -21.15], [-44, 29.1, -21.15], [-44, 29.7, -21.15], [34, 29.7, -21.15], '#b8e4ff');

  await exportBuckets(buckets, ['BusanCinema_panel', 'BusanCinema_glow'], [0.76, 0.72, 0.78], 'public/models/heroes/busan-cinema-center.glb');
  console.log('Generated public/models/heroes/busan-cinema-center.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

// 2. 광주 국립아시아문화전당 (ACC, 18.0m, 빛의 숲 채광정, 알루미늄 파빌리온, 스카이워크, 야간 채광창)
async function buildGwangjuAcc() {
  const buckets = [[], []];
  const alumA = '#cfd5db', alumB = '#bdc4cc', roofGrey = '#8e969e';
  const stonePlaza = '#9c9890', greenRoof = '#5f7a58', glass = '#2e5569';

  // 1) 외부 광장 기단과 중앙 채광정 둘레 테라스 (0 ~ 4.5m)
  // 북측, 남측, 서측, 동측 4개 테라스가 중앙 채광정(-18..+18, -11..+11)을 둘러싼다
  addBox(buckets, 0, -38, 38, 0, 4.5, -26, -11, stonePlaza, greenRoof);
  addBox(buckets, 0, -38, 38, 0, 4.5, 11, 26, stonePlaza, greenRoof);
  addBox(buckets, 0, -38, -18, 0, 4.5, -11, 11, stonePlaza, '#aba79e');
  addBox(buckets, 0, 18, 38, 0, 4.5, -11, 11, stonePlaza, '#aba79e');
  // 중앙 채광정 바닥 (y = 0.2m)
  addQuad(buckets, 0, [-18, 0.2, 11], [18, 0.2, 11], [18, 0.2, -11], [-18, 0.2, -11], '#7c7872');

  // 2) 서측과 동측 알루미늄/유리 문화 파빌리온 (y = 4.5 ~ 16.5m)
  addBox(buckets, 0, -35, -19, 4.5, 16.5, -19, 19, alumA, roofGrey);
  addBox(buckets, 0, 19, 35, 4.5, 15.8, -19, 19, alumB, roofGrey);
  // 파빌리온 유리 파사드와 수직 루버
  for (const [xFace, dir] of [[-18.85, 1], [18.85, -1]]) {
    const zA = dir > 0 ? 17 : -17, zB = dir > 0 ? -17 : 17;
    addQuad(buckets, 0, [xFace, 5.2, zA], [xFace, 5.2, zB], [xFace, 14.8, zB], [xFace, 14.8, zA], glass);
    addQuad(buckets, 1, [xFace + dir * 0.08, 6.2, zA * 0.88], [xFace + dir * 0.08, 6.2, zB * 0.88], [xFace + dir * 0.08, 13.8, zB * 0.88], [xFace + dir * 0.08, 13.8, zA * 0.88], '#f2dfb8');
  }
  // 서측/동측 지붕 캔틸레버 알루미늄 처마 (y = 16.5 ~ 18.0m)
  addBox(buckets, 0, -37, -17, 16.5, 18.0, -21, 21, '#dce1e6', '#a4acb4');
  addBox(buckets, 0, 17, 37, 15.8, 17.2, -21, 21, '#d6dce2', '#a4acb4');

  // 3) 중앙 채광정을 가로지르는 유리 스카이워크 브리지 (x = -19..+19, y = 10.2..14.0m)
  addBox(buckets, 0, -19, 19, 10.2, 11.0, -3.2, 3.2, alumA, '#9ba3ab');
  addBox(buckets, 0, -19, 19, 13.4, 14.2, -3.4, 3.4, alumA, roofGrey);
  addQuad(buckets, 0, [-19, 11.0, 3.1], [19, 11.0, 3.1], [19, 13.4, 3.1], [-19, 13.4, 3.1], glass);
  addQuad(buckets, 0, [19, 11.0, -3.1], [-19, 11.0, -3.1], [-19, 13.4, -3.1], [19, 13.4, -3.1], glass);
  addQuad(buckets, 1, [-17, 11.4, 3.18], [17, 11.4, 3.18], [17, 13.0, 3.18], [-17, 13.0, 3.18], '#f5e4c2');
  addQuad(buckets, 1, [17, 11.4, -3.18], [-17, 11.4, -3.18], [-17, 13.0, -3.18], [17, 13.0, -3.18], '#f5e4c2');

  // 4) "빛의 숲" 광장 채광창(Skylight Lanterns) 6개 (북측과 남측 지붕 광장, 야간 온백색 발광)
  for (const zc of [-18.5, 18.5]) {
    for (const xc of [-14, 0, 14]) {
      addBox(buckets, 0, xc - 3.6, xc + 3.6, 4.5, 7.6, zc - 2.6, zc + 2.6, '#d6dce2', '#b8c0c8');
      addBox(buckets, 1, xc - 3.3, xc + 3.3, 5.0, 7.2, zc - 2.7, zc + 2.7, '#f7e6c4', '#fff2d8');
    }
  }

  await exportBuckets(buckets, ['GwangjuACC_panel', 'GwangjuACC_glow'], [0.72, 0.64, 0.50], 'public/models/heroes/gwangju-acc.glb');
  console.log('Generated public/models/heroes/gwangju-acc.glb', buckets[0].length * 2, '+', buckets[1].length * 2, 'tris');
}

await buildBusanCinemaCenter();
await buildGwangjuAcc();
