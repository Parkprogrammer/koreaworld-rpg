// [CGC] 청계천 복원 구간: 도로보다 약 5 m 낮은 석축 수로, 양쪽 벽 아래 산책로, 가운데 물길 (data/cheonggyecheon.json, scripts/build-cheonggyecheon.mjs)
// 지형은 수로 띠 안 삼각형을 빼고(streamer.js), 이 모듈이 벽,산책로,바닥,가장자리 포장과 수면을 3 km 구간 메시로 그린다(구간당 2 Draw Call, 시야 밖 컬링).
// heightAt은 띠 안에서 바닥 높이를 돌려주고, 차도가 건너는 다리 구간(cross)은 도로 높이 그대로 둔다(다리 밑을 걷는 높이는 under).
// 물가 둔덕 폭, 징검다리와 계단 자리는 추정이다. 돌, 포장, 물의 질감과 풀, 바위, 난간은 번들 밖 public/props-ext/cheonggye-stream.js가 입힌다.
import * as THREE from './three-ns.js';

const { floor: Mf, hypot: Mh, max: Mx, min: Mn, abs: Ma } = Math;
const BK = 25;
let D = null, B = null, bb = null, cs = null, bk = null, rows = [], stairs = [];
export const SILL = 125; // 이보다 상류(청계광장, 모전교)는 광장 모형에 맞춘 단면을 그대로 둔다
const BED = -.2, KERB = .36, RISE = .16, GO = .3, STW = 1.4;

export const CHEONGGYE_URL = 'data/cheonggyecheon.json';
export const cgcReady = () => !!D;

export function setCheonggyeData(d) {
  if (!d?.s?.length) { D = B = bb = cs = bk = null; rows = []; stairs = []; return; }
  D = d; B = new Map(); cs = d.cross || [];
  let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
  d.s.forEach(([x, z, l, r], i) => {
    const k = Mf(x / BK) * 65536 + Mf(z / BK); (B.get(k) || B.set(k, []).get(k)).push(i);
    const w = Mx(l, r) + 16; x0 = Mn(x0, x - w); x1 = Mx(x1, x + w); z0 = Mn(z0, z - w); z1 = Mx(z1, z + w);
  });
  bb = [x0, z0, x1, z1]; layout();
}
// 벽 위 땅 높이(sg 1 왼쪽, -1 오른쪽; k 0..3 = 벽에서 0.6, 4, 9, 15 m)
const edgeY = (i, sg, k = 0) => D.edge ? D.s[i][4] + D.edge[i][(sg > 0 ? 0 : 4) + k] / 100 : D.s[i][4] + (D.s[i][sg > 0 ? 5 : 6] - D.s[i][4]) * k / 3;
const clear = (s, pad) => !cs.some(([a, b]) => s > a - pad && s < b + pad);
const nrm = i => { const S = D.s, a = S[Mx(0, i - 1)], b = S[Mn(S.length - 1, i + 1)], L = Mh(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; };
// 둔덕 폭(양쪽), 징검다리, 거리에서 내려오는 계단: 자료에서 한 번 계산하는 순수한 배치
function layout() {
  const S = D.s, N = S.length, st = D.step, wk = D.walk;
  bk = [2, 3].map((c, q) => Float32Array.from(S, (P, i) => {
    const s = i * st, w = P[c] - wk, all = P[2] + P[3] - 2 * wk; if (s < SILL) return .02;
    const wave = .72 + .34 * Math.sin(s / 23 + q * 2.1) + .2 * Math.sin(s / 9.7 + q * 4.4) + .14 * Math.sin(s / 61 + q);
    return Mx(.3, Mn(w * .42 * wave, all * .5 - 2.1, 7)) * Mn(1, (s - SILL) / 30 + .1);
  }));
  rows = []; for (let k = 1; k * 190 < (N - 8) * st; k++) { const s = k * 190 + 40 * Math.sin(k * 2.4); if (s > SILL + 40 && clear(s, 9)) rows.push(s); }
  // 굽이에서는 계단 폭이 부채꼴로 벌어지므로 곧은 곳에만 둔다
  const bends = (i, j) => { for (let k = i; k < j; k++) { const [a, b] = nrm(k), [c, d] = nrm(k + 1); if (Ma(a * d - b * c) * Mx(S[k][2], S[k][3]) > .45) return true; } return false; };
  // 복원 구간 5.84 km에 계단이 42곳이라 약 140 m마다 하나, 양쪽 번갈아 (자리는 추정)
  stairs = []; for (let k = 0; k * 139 + SILL + 75 < (N - 8) * st; k++) for (const d of [0, 14, -14, 28, -28, 42]) {
    const sg = k & 1 ? 1 : -1, a = SILL + 75 + k * 139 + d, i = Math.round(a / st), top = edgeY(i, sg), n = Math.round((top - S[i][4] + D.depth - .4) / RISE), e = a + 1.5 + n * GO;
    if (n < 8 || n > 50 || e > (N - 3) * st || !clear((a + e) / 2, (e - a) / 2 + 2) || rows.some(r => r > a - 3 && r < e + 3) || bends(i, Math.ceil(e / st))) continue;
    stairs.push({ s: a, sg, n, e, top }); break;
  }
}
export const cgcBBox = () => bb;

const _q = { i: 0, t: 0, sd: 0, hw: 0, s: 0, top: 0 };
// 가장 가까운 중심선 구간에 투영: sd > 0 이면 진행 방향 왼쪽
function locate(x, z) {
  if (!D || !(x >= bb[0] && x <= bb[2] && z >= bb[1] && z <= bb[3])) return null;
  const S = D.s, cx = Mf(x / BK), cz = Mf(z / BK);
  let best = -1, bd = 1e18;
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const i of B.get((cx + a) * 65536 + cz + b) || []) {
    const d = (S[i][0] - x) ** 2 + (S[i][1] - z) ** 2; if (d < bd) { bd = d; best = i; }
  }
  if (best < 0) return null;
  const i = best < S.length - 1 && (best === 0 || (S[best + 1][0] - x) ** 2 + (S[best + 1][1] - z) ** 2 < (S[best - 1][0] - x) ** 2 + (S[best - 1][1] - z) ** 2) ? best : best - 1;
  const A = S[i], C = S[i + 1], dx = C[0] - A[0], dz = C[1] - A[1], L = Mh(dx, dz) || 1, ux = dx / L, uz = dz / L;
  const tr = ((x - A[0]) * ux + (z - A[1]) * uz) / L;
  if ((i === 0 && tr < 0) || (i === S.length - 2 && tr > 1)) return null; // 수로 머리(청계광장 폭포),끝 밖은 띠가 아니다
  const t = Mx(0, Mn(1, tr)), sd = (x - A[0]) * -uz + (z - A[1]) * ux;
  const lerp = k => A[k] + (C[k] - A[k]) * t;
  _q.i = i; _q.t = t; _q.sd = sd; _q.hw = sd > 0 ? lerp(2) : lerp(3); _q.s = (i + t) * D.step; _q.top = lerp(4);
  return _q;
}
// 중심선 진행 방향(빌드 스크립트용)
export function cgcDirAt(x, z) { const q = locate(x, z); if (!q) return null; const A = D.s[q.i], C = D.s[q.i + 1], L = Mh(C[0] - A[0], C[1] - A[1]) || 1; return [(C[0] - A[0]) / L, (C[1] - A[1]) / L]; }
const inCross = s => { for (const [a, b] of cs) { if (s < a) return false; if (s <= b) return true; } return false; };

// 수로 띠 안(벽 안쪽)인지: 지형 삼각형 제외와 소하천 수면 제외에 쓴다
export function inCgcBand(x, z, pad = 0) { const q = locate(x, z); return !!q && Ma(q.sd) < q.hw + pad; }

// 띠 안 바닥 높이(산책로 +0.4, 물길 바닥 -0.2, 상류 +0.1), 띠 밖은 null. 다리 구간도 null이고 under면 다리 밑 바닥
export function cgcFloorAt(x, z, under) {
  const q = locate(x, z); if (!q || Ma(q.sd) >= q.hw || !under && inCross(q.s)) return null;
  const y = q.top - D.depth, o = q.hw - Ma(q.sd), sg = q.sd > 0 ? 1 : -1;
  if (o < D.walk) {
    if (o < STW) for (const t of stairs) if (t.sg === sg && q.s > t.s && q.s < t.e) { const n = Mf((q.s - t.s - 1.5) / GO) + 1; return Mx(y + .4, t.top - Mx(0, n) * RISE); }
    return y + .4;
  }
  if (q.s < SILL) return y + .1;
  for (const r of rows) if (Ma(q.s - r) < .45) return y + .42;
  const w = bk[sg > 0 ? 0 : 1], b = w[q.i] + (w[q.i + 1] - w[q.i]) * q.t, f = (o - D.walk) / b;
  return y + (f < 1 ? KERB + (BED - KERB) * f : BED);
}

// 색의 넷째 값은 표면 종류 / 12: 0 바깥 포장, 1 갓돌, 2 석축, 3 산책로, 4 둔덕, 5 바닥, 6 바위, 7 금속, 8 다듬은 돌. 석축의 빨강은 벽 높이 / 10
const COL = { apron: [.3, .295, .28, 0], cap: [.45, .44, .42, 1], wall: [.4, .385, .36, 2], walk: [.36, .345, .32, 3], bank: [.16, .13, .08, 4], bed: [.1, .115, .11, 5] };
export function buildCgcMeshes(parent, waterMat, night, time) {
  if (!D) return null;
  const S = D.s, N = S.length, SEG = 600, st = D.step, dep = D.depth, wk = D.walk, grp = new THREE.Group(); grp.name = 'cheonggyecheon';
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .92, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const flow = new THREE.MeshStandardMaterial({ color: 0x24332c, roughness: .1 });
  // 곧은 곳은 최대 20 m까지 한 칸으로 잇는다: 사이 표본이 모두 이은 선에서 가까울 때만(중심선과 폭 5 cm, 땅 12 cm)
  const val = (i, k) => k < 5 ? S[i][k] : edgeY(i, k > 7 ? -1 : 1, [0, 1, 3][(k - 5) % 3]), near = (a, b) => { for (let i = a + 1; i < b; i++) for (let k = 0; k < 11; k++) if (Ma(val(i, k) - val(a, k) - (val(b, k) - val(a, k)) * (i - a) / (b - a)) > (k < 5 || k % 3 != 1 ? .05 : .12)) return false; return true; };
  const keep = [0]; for (let i = 0; i < N - 1;) { let b = Mn(N - 1, i + 4); const stop = [SILL / st, SEG, 2 * SEG].find(v => v > i && v < b); if (stop) b = stop; while (b > i + 1 && !near(i, b)) b--; keep.push(i = b); }
  const part = (I, strips, m, name, order) => {
    const n = I.length, pos = new Float32Array(n * strips.length * 6), uv = new Float32Array(n * strips.length * 4), col = new Uint8Array(n * strips.length * 8), idx = []; let o = 0;
    for (const f of strips) {
      for (let k = 0; k < n; k++) for (const [off, y, v, c] of f(I[k])) { const [nx, nz] = nrm(I[k]), P = S[I[k]]; pos.set([P[0] + nx * off, y, P[1] + nz * off], o * 3); uv.set([I[k] * st, v], o * 2); col.set([c[0] * 255, c[1] * 255, c[2] * 255, c[3] * 20], o * 4); o++; }
      for (let k = 0, a = o - n * 2; k < n - 1; k++, a += 2) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 4, true)); g.setIndex(idx);
    g.computeVertexNormals(); { const f = g.attributes.normal, b = new Int8Array(f.count * 4); for (let k = 0; k < f.count; k++) for (let c = 0; c < 3; c++) b[k * 4 + c] = f.array[k * 3 + c] * 127; g.setAttribute('normal', new THREE.BufferAttribute(b, 4, true)); } g.computeBoundingSphere(); if (m === waterMat) { g.deleteAttribute('uv'); g.deleteAttribute('color'); } // 호수 셰이더는 uv를 물가 깊이로 읽는다
    const mesh = new THREE.Mesh(g, m); mesh.name = name; mesh.renderOrder = order; mesh.receiveShadow = true; mesh.userData.reach = 5000; grp.add(mesh);
  };
  const base = i => S[i][4] - dep, strips = [], wet = [], tint = (c, r) => [r, c[1], c[2], c[3]];
  for (const sg of [1, -1]) {
    const c = sg > 0 ? 2 : 3, w = bk[c - 2], hw = i => S[i][c], top = i => edgeY(i, sg), two = (a, b) => sg > 0 ? [a, b] : [b, a]; // 감김 방향 맞춤: 바깥에서 안쪽으로
    const add = f => strips.push(i => two(...f(i)));
    for (const [a, p, b, q] of [[15, 3, 4, 1], [4, 1, 0, 0]]) { const up = b ? -.04 : .08; add(i => [[sg * (hw(i) + a), edgeY(i, sg, p) + up, a, COL.apron], [sg * (hw(i) + b), edgeY(i, sg, q) + up, b, COL.apron]]); } // 벽 옆 보도 4 m는 땅 위, 차도 아래. 그 밖은 구멍만 메운다
    add(i => [[sg * (hw(i) + .5), top(i) + .25, .5, COL.cap], [sg * (hw(i) - .06), top(i) + .25, -.06, COL.cap]]);           // 벽 위 갓돌
    add(i => [[sg * (hw(i) + .5), top(i) - .3, .8, COL.cap], [sg * (hw(i) + .5), top(i) + .25, .5, COL.cap]]);               // 갓돌 바깥 면
    add(i => { const c = tint(COL.wall, Mn(1, (top(i) - base(i) - .15) / 10)); return [[sg * (hw(i) - .06), top(i) + .25, top(i) - base(i) - .15, c], [sg * hw(i), base(i) + .4, 0, c]]; }); // 석축 벽
    add(i => [[sg * hw(i), base(i) + .4, 0, COL.walk], [sg * (hw(i) - wk), base(i) + .4, wk, COL.walk]]);                    // 산책로
    add(i => [[sg * (hw(i) - wk), base(i) + (i * st < SILL ? .4 : KERB + .02), 0, COL.bank], [sg * (hw(i) - wk - w[i]), base(i) + BED, 1, COL.bank]]); // 물가 둔덕
  }
  strips.push(i => [[S[i][2] - wk, base(i) + BED, S[i][2] - wk, COL.bed], [-(S[i][3] - wk), base(i) + BED, wk - S[i][3], COL.bed]]); // 물 바닥
  // 수면: 색에 물 깊이와 양쪽 벽까지의 거리를 담는다(깊이 + 0.4 m, 폭 / 25)
  const at = (i, off, d) => [off, base(i) + .12, off, [d + .4, S[i][2] / 25, S[i][3] / 25, 0]];
  wet.push(i => [at(i, S[i][2] - wk, .12 - KERB), at(i, S[i][2] - wk - bk[0][i], .32)], i => [at(i, S[i][2] - wk - bk[0][i], .32), at(i, wk + bk[1][i] - S[i][3], .32)], i => [at(i, wk + bk[1][i] - S[i][3], .32), at(i, wk - S[i][3], .12 - KERB)]);
  const cut = (a, b) => keep.filter(i => i >= a && i <= b), sill = Mn(N - 1, SILL / st);
  for (let s0 = 0; s0 < N - 1; s0 += SEG) part(cut(s0, Mn(N - 1, s0 + SEG)), strips, mat, 'cgc-stone', 0);
  part(cut(0, sill), wet, waterMat, 'cgc-water', 1);
  for (let s0 = sill; s0 < N - 1; s0 = s0 === sill ? SEG : s0 + SEG) part(cut(s0, Mn(N - 1, s0 === sill ? SEG : s0 + SEG)), wet, flow, 'cgc-flow-water', 0);
  grp.userData.cgc = { D, SILL, KERB, BED, RISE, GO, STW, night, time, mat, flow, bank: bk, rows, stairs, edgeY, clear, frame: nrm };
  parent.add(grp);
  let disposed = false;
  return { group: grp, dispose() { if (disposed) return; disposed = true; grp.removeFromParent(); grp.traverse(o => o.geometry?.dispose()); mat.dispose(); flow.dispose(); } };
}
