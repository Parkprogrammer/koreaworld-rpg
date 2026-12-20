// 상가 앞 보도 A형 입간판, 절차적 추정(실측 아님: 일반 업종 문구, 실제 상호,위치 데이터 없음)
// 상가 띠 면(T53 결과, projecting-signs facesFromShop) 중 해시 30%: 면 위 해시 지점, 벽에서 1.1m 앞 보도에 길 쪽을 보게 세움
// 생략: 간판 바닥 네 모서리(±0.3,±0.25m),중심이 차도(c≤5, 다리 제외) 노면 + 0.3m 안, 어느 건물 안, 지형 미로딩
// 공용 street-props(target 'shop'). InstancedMesh 1개, 런타임 캔버스 아틀라스 + per-instance morph, Lambert, 셰이더 0
import * as THREE from './three-ns.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createStreetProps, atPorch, pip, hash, run, groundIndex, Matan2 } from './street-props.js';
import { facesFromShop } from './projecting-signs.js';

// 일반 업종 한국어 문구 [윗줄, 아랫줄, 바탕색, 글자색, 강조 띠 색] (실제 상호 아님, 추정)
export const BOARD_TEXTS = [
  ['아메리카노', '영업중', '#24292e', '#f8f5ee', '#d9a441'],
  ['오늘의 빵', '갓 구운', '#f4ead8', '#3c2a1e', '#b56733'],
  ['점심특선', '백반 정식', '#fffdf8', '#222222', '#b83227'],
  ['컷트 펌', '예약 환영', '#f2f4f7', '#1f2d3d', '#4a6b8a'],
  ['계절 과일', '산지 직송', '#f5f8f0', '#1f3a24', '#4d8b31'],
  ['생맥주', '포장 가능', '#2b211a', '#fff4d6', '#d4822a'],
  ['수선 세탁', '당일 완료', '#eef5fb', '#1b3a57', '#2b6cb0'],
  ['꽃다발', '주문 제작', '#fdf6f6', '#4a2c32', '#c06c84'],
];

export const placeBoards = o => run(placeBoardsSteps(o));
// 인자 이름 = 공용 compute ctx 이름(coll,blds,H*ter) → compute에 함수 그대로
export function* placeBoardsSteps({ shop, faces = facesFromShop(shop), rd: on, bAt, H: heightAt, ter: hasTerrain, rm, tx, tz }) {
  const gy = yield* groundIndex(rm, heightAt, tx, tz), out = []; // gy: 바닥 네 점 노면,보도 보정 최저값
  let k = 0;
  for (const f of faces) {
    if (++k % 8 === 0) yield;
    const h = hash(f.ax + f.bx * 3, f.az + f.bz * 3);
    if (h > 0.3) continue;
    const t = 0.2 + h * 2, x = f.ax + (f.bx - f.ax) * t + f.nx * 1.1, z = f.az + (f.bz - f.az) * t + f.nz * 1.1;
    if (bAt(x - f.nx * 1.4, z - f.nz * 1.4).some(b => atPorch(b, x, z, .4))) continue;
    const P = [[-.3, -.25], [.3, -.25], [-.3, .25], [.3, .25], [0, 0]].map(([o, w]) => [x - f.nz * o + f.nx * w, z + f.nx * o + f.nz * w]), y = gy(P);
    if (P.some(([px, pz]) => on(px, pz, 0.3, 5, 0, 1) || bAt(px, pz).some(b => pip(px, pz, b.pts))) || !hasTerrain(x, z) || y !== y) continue; // 네 점 바닥 차 > 0.25m(경사)면 생략
    out.push({ x, y, z, yaw: Matan2(f.nx, f.nz), col: f.col, kind: ((h / 0.3) * BOARD_TEXTS.length | 0) % BOARD_TEXTS.length });
  }
  return out;
}

export function createSidewalkBoards(o) {
  const K = BOARD_TEXTS.length, cv = document.createElement('canvas'), c = cv.getContext?.('2d');
  cv.width = 128 * K; cv.height = 192;
  if (c) {
    c.fillStyle = '#2a2a2e'; c.fillRect(0, 0, cv.width, cv.height);
    BOARD_TEXTS.forEach(([l1, l2, bg, fg, acc], k) => {
      const x = 128 * k;
      c.fillStyle = bg; c.fillRect(x + 6, 6, 116, 180);
      c.fillStyle = acc; c.fillRect(x + 6, 6, 116, 26);
      c.strokeStyle = acc; c.lineWidth = 3; c.strokeRect(x + 12, 42, 104, 134);
      c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = 'bold 24px sans-serif'; c.fillText(l1, x + 64, 88, 96);
      c.font = 'bold 18px sans-serif'; c.fillText(l2, x + 64, 134, 96);
    });
  }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  // A형 몸체 2판(항상 보임, UV는 어두운 테두리) + K개 업종 앞뒤 포스터 면(원점에 접고 morph k만 펼침)
  const parts = [1, -1].map(s => {
    const g = new THREE.BoxGeometry(0.5, 0.85, 0.03).rotateX(-s * 0.2).translate(0, 0.42, s * 0.08);
    const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, 0.002, 0.002);
    return g;
  });
  const baseV = parts.reduce((n, g) => n + g.attributes.position.count, 0);
  for (let k = 0; k < K; k++) for (const s of [1, -1]) {
    const g = new THREE.PlaneGeometry(0.46, 0.78);
    if (s < 0) g.rotateY(Math.PI);
    g.translate(0, 0, s * 0.018).rotateX(-s * 0.2).translate(0, 0.42, s * 0.08);
    const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (k + u.getX(i)) / K);
    parts.push(g);
  }
  const geo = mergeGeometries(parts, false); parts.forEach(g => g.dispose());
  const pos = geo.attributes.position, arr = pos.array;
  geo.morphAttributes.position = [...Array(K)].map((_, k) => {
    const d = new Float32Array(arr.length), v0 = baseV + k * 8;
    for (let v = v0; v < v0 + 8; v++) { const j = v * 3; d[j] = arr[j]; d[j + 1] = arr[j + 1] - 0.42; d[j + 2] = arr[j + 2]; }
    return new THREE.BufferAttribute(d, 3);
  });
  for (let v = baseV; v < pos.count; v++) pos.setXYZ(v, 0, 0.42, 0);
  geo.morphTargetsRelative = true;
  const m = new THREE.Matrix4(), mo = { morphTargetInfluences: Array(K).fill(0) };
  return createStreetProps({
    ...o, geometry: geo, material: new THREE.MeshLambertMaterial({ map: tex }),
    maxCount: 1200, radius: [260, 160], move: 80, target: 'shop', ground: true, morph: 1, mo,
    compute: placeBoardsSteps,
    write: (q, i, mesh) => { mesh.setMatrixAt(i, m.makeRotationY(q.yaw).setPosition(q.x, q.y, q.z)); mo.morphTargetInfluences.fill(0)[q.kind || 0] = 1; mesh.setMorphAt(i, mo); },
  });
}
