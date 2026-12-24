// 실제 버스 노선 자료 (번들 밖). 8 km 타일 public/bus/t_{gx}_{gz}.json을 플레이어 둘레만 받아 노선별로 잇는다.
// 원본은 data/bus/routes/<지역>/<시군>.json, 굽기는 scripts/bake-bus.mjs, 적는 법은 data/bus/README.md
// 타일: { s: [[x, z, tx, tz, 이름], ...] (0.1 m, 방향 0.001, 모르면 0),
//         r: [[노선 id, 번호, 종류, 기점, 종점, 돌아가는 차례, 추정, 평일, 토, 일, 조각], ...] }
//   하루: [첫차 분, 막차 분, 횟수] 또는 [분, 분, 분, 분, ...](4개 이상, 실제 출발 시각. 하루 세 번이면 끝에 -1을 붙인다), 횟수 0은 운행 없음, 0은 자료 없음(평일과 같게 봄)
//   조각: [[첫 정류장의 노선 안 차례, 기점부터 거리(10 m), 정류장 번호...], ...]
//
// Real bus routes near the player, streamed as 8 km tiles and joined by route id.
export const TILE = 8000, KINDS = ['city', 'express', 'metro', 'village', 'rural', 'night', 'airport', 'loop'];
/** 추정 표시: 정류장 순서, 하루 횟수, 첫차와 막차 */
export const EST = { stops: 1, runs: 2, hours: 4 };
/** 그날의 출발 시각(분). 횟수만 있으면 첫차와 막차 사이를 고르게 나눈다 */
export function departures(d) {
  if (!d) return [];
  if (d.length !== 3) return d.at(-1) < 0 ? d.slice(0, -1) : d;
  const [a, b, n] = d;
  if (!(n > 0)) return [];
  return n === 1 ? [a] : Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1));
}
/** 요일(0 일 .. 6 토, 휴일은 0)에 맞는 하루 */
export const dayOf = (r, wd) => (wd === 0 ? r.sun || r.sat || r.wd : wd === 6 ? r.sat || r.wd : r.wd);
/** 타일들 → Map(노선 id → { id, no, kind, from, to, turn, est, wd, sat, sun, stops: [{ i, d, x, z, tx, tz, name }] 차례대로 }) */
export function joinTiles(tiles) {
  const R = new Map();
  for (const t of tiles) for (const [id, no, kind, from, to, turn, est, wd, sat, sun, parts] of t.r) {
    let r = R.get(id);
    if (!r) R.set(id, r = { id, no, kind: KINDS[kind], from, to, turn, est, wd, sat, sun, stops: [] });
    for (const [i0, d0, ...S] of parts) {
      let d = d0 * 10, p = null;
      S.forEach((k, j) => { const s = t.s[k], q = { i: i0 + j, d, x: s[0] / 10, z: s[1] / 10, tx: s[2] / 1000, tz: s[3] / 1000, name: s[4] }; if (p) q.d = d += Math.hypot(q.x - p.x, q.z - p.z) * 1.25; r.stops.push(p = q); });
    }
  }
  for (const r of R.values()) r.stops.sort((a, b) => a.i - b.i);
  return R;
}
