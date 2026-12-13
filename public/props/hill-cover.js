// [BLDG-C] 지방 산비탈,숲 바닥 덮개(gpu-a shots-1215-j 황령산 hwE,hwN, 목포 유달산: 산비탈이 회녹색 흙 한 장에 소나무가 격자로만 서 있고 덤불,바위,풀이 없음)
// 지방 청크(manifest 밖)의 숲(덮개 1), 풀밭(2), 바위(6), 맨땅(12)에 STEP m 격자 점(해시로 칸 안 아무 데나 흔듦)마다 하나씩 고름:
//   덤불: 숲 밑(덤불 무리 잡음이 큰 곳에 몰림), 풀밭,맨땅에는 드묾. 낮은 덩이 둘(구 둘 병합), 높이 0.9 ~ 2.4 m, 짙은 초록,올리브,누런 초록 섞음
//   바위: 기울기(4 m 간격 높이 차)가 SLOPE0 을 넘을수록 많고 바위,맨땅에 많음. 비뚤게 누운 상자(땅에 35 % 묻힘), 0.4 ~ 2.2 m, 회색,회갈색
//   풀 포기: 덤불 무리 사이(잡음이 작은 곳)와 풀밭,맨땅. 엇갈린 잎 판 셋, 0.45 ~ 0.95 m, 누런 초록,마른 풀색 섞음(땅 한 장 색이 얼룩져 보이게)
//   차도,길(c 7 까지, 폭 + PATH_CLR m), 건물 안, 물,모래,갯벌 칸, 서울 청크는 생략. 나무(워커가 세움, src/chunk-worker.js)는 그대로: 덤불,풀이 그 밑과 사이를 채움
// 무리 잡음: CL m 격자 꼭짓점 해시를 쌍선형으로 섞은 값(0 ~ 1). 수치(밀도,크기,색)는 절차적 추정(실측 아님)
// 메시 3개(DC 최대 +3, 그 종류가 반경 안에 있을 때만): 0 덤불(createStreetProps 기본 메시), 1 바위, 2 풀 포기. 그림자 없음, 충돌체 없음
// 반경: 덤불 R_HI(저사양 R_LO) 안, 바위 ROCK_R, 풀 TUFT_R(항목 r). 번들 밖 모듈: src/street-props-bundle.js alleyPots 층 .life
export const STEP = 5, CL = 36, SLOPE0 = 0.3, PATH_CLR = 0.8, R_HI = 380, R_LO = 260, ROCK_R = 380, TUFT_R = 200, C0 = 500;
export const MAX = [10000, 4000, 14000];
// 덮개별 [덤불, 바위 바탕, 풀 포기] 밀도(STEP 칸 하나에 나올 확률, 무리 잡음,기울기 곱하기 전)
export const DENS = { 1: [0.55, 0.03, 0.35], 2: [0.08, 0.02, 0.55], 6: [0.05, 0.22, 0.15], 12: [0.06, 0.12, 0.3] };
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, mergeParts, hash, run } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, PI } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const SHRUB = [[0.2, 0.3, 0.13], [0.26, 0.33, 0.15], [0.3, 0.34, 0.17], [0.22, 0.27, 0.12]].map(lin);
  const ROCK = [[0.46, 0.45, 0.42], [0.4, 0.38, 0.34], [0.52, 0.5, 0.46], [0.36, 0.34, 0.31]].map(lin);
  const TUFT = [[0.42, 0.46, 0.22], [0.5, 0.48, 0.26], [0.36, 0.42, 0.18], [0.56, 0.52, 0.32]].map(lin);
  const isKr = (o, tx, tz) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  // 무리 잡음 0 ~ 1
  const noise = (x, z) => {
    const fx = x / CL, fz = z / CL, i = Mfloor(fx), j = Mfloor(fz), u = fx - i, v = fz - j, s = t => t * t * (3 - 2 * t), a = s(u), b = s(v);
    const h = (p, q) => hash(p * 1.7 + 0.3, q * 2.3 + 0.7);
    return (h(i, j) * (1 - a) + h(i + 1, j) * a) * (1 - b) + (h(i, j + 1) * (1 - a) + h(i + 1, j + 1) * a) * b;
  };
  const shrubGeo = () => mergeParts([[new THREE.SphereGeometry(0.5, 6, 4), [1, 1, 1], 0, 0.45, 0], [new THREE.SphereGeometry(0.38, 5, 3), [0.85, 0.9, 0.8], 0.32, 0.36, 0.18]]);
  // 풀 포기: 끝이 뾰족한 가는 잎 6장(판의 위 두 꼭짓점을 한 점으로 모으고 바깥으로 기울임), 잎마다 조금 다른 색
  const tuftGeo = () => mergeParts([0, 1, 2, 3, 4, 5].map(k => {
    const g = new THREE.PlaneGeometry(0.16, 1), P = g.attributes.position, lean = 0.18 + 0.12 * (k % 2);
    for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setXYZ(i, 0, 0.5, lean); else P.setY(i, -0.5);
    g.translate(0, 0.5, 0); g.rotateY(k * PI / 3 + 0.2 * k);
    return [g, [0.9 + 0.04 * k, 1, 0.9], 0, 0, 0];
  }));
  // 생성기: 5 m 줄마다 yield(공용 프레임 예산 안에서 나눠 돎), placeSteps = 한 번에 다 돌린 결과
  function* placeGen({ tx, tz, H, cover, bAt = () => [], rd = () => false }) {
    const out = [], rec = { shrub: 0, rock: 0, tuft: 0, cells: 0 };
    if (!H || !cover) return (placeGen.last = rec, out);
    const X0 = tx * C0, Z0 = tz * C0;
    const inB = (x, z) => bAt(x, z).some(q => isBldg(q) && pip(x, z, q.pts));
    for (let gz = Z0; gz < Z0 + C0; gz += STEP, yield) for (let gx = X0; gx < X0 + C0; gx += STEP) {
      const x = gx + hash(gx * 0.31 + 1.1, gz * 0.17) * STEP, z = gz + hash(gz * 0.23, gx * 0.41 + 2.9) * STEP;
      const D = DENS[cover(x, z)]; if (!D) continue;
      rec.cells++;
      const y = H(x, z), sl = Mhypot(H(x + 2, z) - H(x - 2, z), H(x, z + 2) - H(x, z - 2)) / 4, steep = Mmin(1, Mmax(0, (sl - SLOPE0) / 0.7));
      const n = noise(x, z), r = hash(x * 0.93 + 5.1, z * 1.07), k = hash(z * 0.61, x * 0.77 + 3.3);
      // 고르기: 바위(기울기) → 덤불(무리) → 풀(무리 사이), 한 점에 하나
      const pR = D[1] + 0.25 * steep, pS = D[0] * (0.25 + 1.5 * n * n) * (1 - 0.6 * steep), pT = D[2] * (1.4 - n);
      let t = -1;
      if (r < pR) t = 1; else if (r < pR + pS) t = 0; else if (r < pR + pS + pT) t = 2;
      if (t < 0) continue;
      const big = t === 1 ? 0.4 + 1.8 * k * k * (0.6 + 0.4 * steep) : t === 0 ? 0.9 + 1.5 * k : 0.45 + 0.5 * k;
      if (rd(x, z, PATH_CLR + big * 0.5, 7) || inB(x, z)) continue;
      const yaw = hash(x * 1.31, z * 0.57) * 2 * PI, c = Mfloor(hash(x * 0.37 + 9, z * 0.53) * 4) % 4;
      if (t === 0) out.push({ t, x, y: y - 0.1, z, yaw, s: [big * (1.1 + 0.4 * k), big, big * (0.9 + 0.3 * r)], col: SHRUB[c] });
      else if (t === 1) out.push({ t, x, y: y - big * 0.35, z, yaw, tilt: (k - 0.5) * 0.6 + steep * 0.3, s: [big * (1 + 0.5 * r), big * (0.55 + 0.25 * k), big * (0.8 + 0.4 * n)], col: ROCK[c], r: ROCK_R });
      else out.push({ t, x, y, z, yaw, s: [big * 1.2, big, big * 1.2], col: TUFT[c], r: TUFT_R });
      rec[['shrub', 'rock', 'tuft'][t]]++;
    }
    placeGen.last = rec;
    return out;
  }
  const placeSteps = o => { const r = run(placeGen(o)); placeSteps.last = placeGen.last; return r; };
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), AX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const scene = o.scene, extra = [];
    const mk = (geo, mat, max, name) => { const m = new THREE.InstancedMesh(geo, mat, max); m.name = name; m.count = 0; m.visible = false; m.setColorAt(0, C.setRGB(1, 1, 1)); scene.add(m); extra.push(m); return m; };
    const rock = mk(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xffffff }), MAX[1], 'hill-rocks');
    const tuft = mk(tuftGeo(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), MAX[2], 'hill-tufts');
    let all;
    const api = createStreetProps({
      ...o, geometry: shrubGeo(), maxCount: MAX[0] + MAX[1] + MAX[2], radius: [R_HI, R_LO], move: 50, target: 'coll', col: true, shadow: false,
      compute: function* (ctx) { return isKr(o, ctx.tx, ctx.tz) ? yield* placeGen({ ...ctx, cover: o.coverAt }) : []; }, write: () => {},
      onRebuild: placed => {
        const n = [0, 0, 0];
        for (const it of placed) {
          if (n[it.t] >= MAX[it.t]) continue;
          const m = all[it.t], i = n[it.t]++;
          Q.setFromAxisAngle(UP, it.yaw); if (it.tilt) Q.multiply(Q2.setFromAxisAngle(AX, it.tilt));
          m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
          m.setColorAt(i, C.setRGB(...it.col));
        }
        all.forEach((m, t) => { m.count = n[t]; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; if (n[t]) m.computeBoundingSphere(); if (t) m.visible = n[t] > 0; });
      },
      onDispose: () => { for (const m of extra) { scene.remove(m); m.dispose(); m.geometry.dispose(); m.material.dispose(); } },
    });
    api.mesh.name = 'hill-shrubs';
    api.meshes = all = [api.mesh, rock, tuft];
    return api;
  };
  return { noise, placeSteps, place: o => placeSteps(o), create };
}
