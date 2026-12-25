// 경찰서, 지구대, 소방서, 응급실 병원의 건물 표(data/base-buildings/<지역>.json) 읽기. 번들 밖 모듈.
// 표는 scripts/fit-base-buildings.mjs가 만든다. 한 줄: { k 종류, n 이름, x, z 거점 자리, m 방식(MODE), f 층, h 처마 높이(m), e 정면 벽 번호, p 바닥 윤곽(x, z에서 잰 m), r 정면에서 길까지 m, est 추정 }
// 쓰는 곳 둘: app-ext/korea-stream.js가 서울 밖 칸을 지을 때 fitBases로 그 건물의 종류와 높이를 맞추고 지도에 없던 건물을 더한다(그래서 충돌, 멀리서 보이는 모습, 나무와 주차 칸이 저절로 맞는다).
//   traffic-ext/base-buildings.js가 가까운 건물에 외벽, 간판, 차고, 현관을 입힌다.
import { regionsNear } from './bases.js';
export const MODE = { wall: 0, fresh: 1, model: 2, part: 3, none: 4 };
/** 이 칸(500 m)의 건물이 들어 있을 수 있는 표의 이름들 */
export const tablesFor = (x, z, O) => regionsNear(x, z, O, 800).map(r => r.id);
/** 읽은 표를 500 m 칸으로 나눈다: 'tx,tz' -> 줄들. box: 윤곽의 상자 */
export function indexRows(rows) {
  const M = new Map();
  for (const r of rows) {
    if (!r.p || r.m === MODE.part) continue;
    let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < r.p.length; i += 2) { x0 = Math.min(x0, r.p[i]); x1 = Math.max(x1, r.p[i]); z0 = Math.min(z0, r.p[i + 1]); z1 = Math.max(z1, r.p[i + 1]); }
    const q = { r, x0: x0 + r.x, z0: z0 + r.z, x1: x1 + r.x, z1: z1 + r.z };
    for (let a = Math.floor(q.x0 / 500); a <= Math.floor(q.x1 / 500); a++) for (let b = Math.floor(q.z0 / 500); b <= Math.floor(q.z1 / 500); b++) { const k = a + ',' + b; (M.get(k) || M.set(k, []).get(k)).push(q); }
  }
  return M;
}
const boxOf = P => { let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity; for (let i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return [x0, z0, x1, z1]; };
/** 새 건물 줄(이 칸에 가운데가 든 것)을 칸의 건물 목록에 넣는 모양으로 */
export const freshIn = (list, tx, tz) => (list || []).filter(q => q.r.m === MODE.fresh && Math.floor((q.x0 + q.x1) / 1000) === tx && Math.floor((q.z0 + q.z1) / 1000) === tz)
  .map(q => ({ h: q.r.h, k: 4, hEst: 1, base: q.r, pts: q.r.p.map((v, i) => v + (i % 2 ? q.r.z : q.r.x)), x0: q.x0, z0: q.z0, x1: q.x1, z1: q.z1, cx: (q.x0 + q.x1) / 2, cz: (q.z0 + q.z1) / 2, score: 1e9 }));
/** 고른 건물의 종류를 공공(4)으로, 높이를 표의 높이로. paint(b): 지붕 색과 유리 표시를 지운다. 가게 간판과 유리 외벽이 사라지고 상한에 걸려 빠지지 않는다 */
export function fitBases(list, blds, paint) {
  if (list?.length) for (const b of blds) {
    if (b.base) continue; const [x0, z0, x1, z1] = boxOf(b.pts);
    const q = list.find(q => Math.abs(q.x0 - x0) < .6 && Math.abs(q.z0 - z0) < .6 && Math.abs(q.x1 - x1) < .6 && Math.abs(q.z1 - z1) < .6);
    if (q) { b.k = 4; b.h = q.r.h; b.score = 1e9; b.base = q.r; paint(b); }
  }
}

/** 서울 칸: 줄의 s = [tx, tz, 건물 번호]가 가리키는 건물의 종류와 높이를 워커로 보낼 사본에 바로 고쳐 쓴다(가게 앞면, 차양, 튀어나온 간판이 생기지 않는다). 형식은 src/chunk-decode.js: 항목 머리 [높이 2, 종류, 표시, 점 수 2] */
export function fitChunk(buf, list) {
  if (!list?.length) return buf;
  const v = new DataView(buf), kind = v.getUint8(3), n = v.getUint16(10, true), all = n + v.getUint16(12, true); let o = 20;
  const put = (r, at) => { const h = Math.round(r.h * 10); v.setUint8(at(0), h & 255); v.setUint8(at(1), h >> 8); v.setUint8(at(2), 4 | v.getUint8(at(2)) & 128); v.setUint8(at(3), v.getUint8(at(3)) & 253); };
  if (kind === 51) { for (const r of list) if (r.s[2] < n) put(r, f => 20 + f * all + r.s[2]); return buf; } // 'SEO3': 머리가 바이트 자리별로 모여 있다
  if (kind === 50) return buf;
  const by = new Map(list.map(r => [r.s[2], r])); for (let i = 0; i < n && by.size; i++) { const r = by.get(i), a = o; if (r) { put(r, f => a + f); by.delete(i); } o += 6 + v.getUint16(o + 4, true) * 4; }
  return buf;
}
/** src/streamer.js가 서울 칸을 짓기 전에 부른다: (tx, tz, 사본) -> 사본 */
export async function seoulFit(url) {
  const M = new Map(); for (const r of (await (await fetch(url)).json()).rows) if (r.s) { const k = r.s[0] + ',' + r.s[1]; (M.get(k) || M.set(k, []).get(k)).push(r); }
  return (tx, tz, buf) => fitChunk(buf, M.get(tx + ',' + tz));
}
