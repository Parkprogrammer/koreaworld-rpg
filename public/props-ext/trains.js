// 서울 밖 지방 선로를 달리는 열차(번들 밖, railways.js가 지방 선로를 만들 때 불러 씀). 선로 높이는 railways.js가 그린 그대로(지상은 다듬은 땅, 고가는 교대 사이 직선)
// 쓴다. 차 윗면 기준은 레일 윗면(노반 + 0.3 + 레일 0.17 m).
//   이어 달리기(run): 지방 일반 선로(standard gauge) 조각을 끝점이 같고 꺾임이 20도 안인 것끼리 이어 600 m 넘는 것만 쓴다. 터널 입구, 불러온 1.5 km 끝에서
//     run이 끝나므로 차량은 그 끝에서 한 량씩 나타나고 사라진다(터널에 들어가는 모양).
//   종류: run이 KTX 경부,호남 회랑(rail-corridors.js) 6 km 안에 나란하면 KTX 55 %, 무궁화 25 %, 화물 20 %, 다른 선로는 무궁화 55 %, 화물 45 %(추정).
//     KTX: 동력차 2 + 객차 6(약 156 m, 42 m/s), 무궁화: 디젤 기관차 + 객차 5(약 137 m, 28 m/s), 화물: 디젤 기관차 + 컨테이너 화차,시멘트 탱크 화차 10(약 160 m, 19 m/s).
//   간격: 한 번에 최대 3편, 한 편이 지나가면 15~45초 뒤 다음 편(게임 속 간격, 실제 시간표 아님, 추정). 일반 모양, 상표,글자 없음.
//   그리기 1번: 차종 6가지를 한 기하에 넣고 인스턴스 종류(iKind)와 다른 차종 꼭짓점은 꼭짓점 셰이더가 한 점으로 접는다. 밤에는 객차 창,전조등이 빛난다.
//   정차(V23): run 옆(12 m 안, 나란) OSM 승강장 중 1.5 km 안에 regional_rail 역이 있는 것이 정거장(큰 역 동대구, 부산, 대전, 광주송정은 승강장이 어느
//     run에도 없으면 역 점을 250 m 안 run에 내린 선로 위 자리, 추정. 동대구는 타일 선로가 역 안에서 빠져 있어 railways.js bridgeStationGaps가 이은 추정 선로 위). KTX는 KTX역(종류 1, 2), 무궁화는 모든 역, 화물은 서지 않는다. 열차 가운데가 승강장 가운데에 오도록
//     0.8 m/s²로 줄여 서고(멈춤 자리 오차 0), 큰 역 2분, 다른 역 1분 선 뒤 0.5 m/s²로 떠난다(값은 추정). 정거장 가까이에서 들어오는 열차는 이미 줄이는 속도로 들어온다.
//     도착은 arrivals(최근 32개)와 onArrive(e)로 알린다: e = { t 열차 시계 s, x, z 승강장 가운데, k 역 종류, kind, dwell s }.
import { KTX_CORRIDORS, RAIL_STATIONS } from './rail-corridors.js';
import { createCrossings } from './level-crossings.js';
import { lifeWeekday, lunarLate } from '../lib/kr-holidays.js';

const iba = (T, a, n) => { if (T.InstancedBufferAttribute) return new T.InstancedBufferAttribute(a, n); const b = new T.BufferAttribute(a, n); b.isInstancedBufferAttribute = true; b.meshPerAttribute = 1; return b; };
const { hypot, sin, cos, atan2, floor, min, max, round, PI } = Math;
// 상자(가운데 x, 바닥 y, 가운데 z, 크기, 색, 차종, 밤 발광 0~1)
function box(G, x, y, z, sx, sy, sz, col, part, e = 0) {
  const X = [x - sx / 2, x + sx / 2], Y = [y, y + sy], Z = [z - sz / 2, z + sz / 2], v = (i, j, k) => [X[i], Y[j], Z[k]];
  const quad = (a, b, c, d) => { G.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) { G.c.push(...col); G.k.push(part); G.e.push(e); } };
  quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)); quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0));
  quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)); quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0));
  quad(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0)); quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1));
}
// z축 8각 기둥(탱크): 가운데 높이 cy, z0~z1, 반지름 r
function tank(G, cy, z0, z1, r, col, part) {
  const n = 8, ring = z => Array.from({ length: n }, (_, i) => [r * sin((i + .5) / n * 2 * PI), cy + r * cos((i + .5) / n * 2 * PI), z]);
  const A = ring(z0), B = ring(z1), tri = (a, b, c) => { G.p.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { G.c.push(...col); G.k.push(part); G.e.push(0); } };
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], B[i], B[j]); tri(A[i], B[j], A[j]); }
  for (let i = 1; i + 1 < n; i++) { tri(A[0], A[i + 1], A[i]); tri(B[0], B[i], B[i + 1]); }
}
const DK = [.05, .055, .06], GR = [.22, .23, .24], WH = [.86, .87, .88], GL = [.08, .1, .12], LAMP = [1, .95, .8], WIN = [.55, .5, .38];
// 대차 2개(바퀴 쪽은 짙은 상자): 가운데 z ±b
const bogies = (G, b, part) => { for (const z of [-b, b]) { box(G, 0, 0, z, 2.3, .85, 2.8, DK, part); for (const s of [-1, 1]) box(G, s * .95, .05, z, .12, .6, 2.2, GR, part); } };
// 객차 몸통: 길이 L, 몸통 색, 창 띠(밤에 빛남), 아래 띠
function coach(G, part, L, body, stripe) {
  box(G, 0, .95, 0, 3.0, 2.85, L - .6, body, part); box(G, 0, 3.8, 0, 2.6, .25, L - 1.2, GR, part);
  for (const s of [-1, 1]) {
    box(G, s * 1.51, 2.05, 0, .03, .78, L - 3.2, GL, part); box(G, s * 1.515, 2.12, 0, .02, .62, L - 3.6, WIN, part, 1);
    box(G, s * 1.51, 1.3, 0, .03, .22, L - .8, stripe, part);
    for (const z of [-(L / 2 - 1.4), L / 2 - 1.4]) box(G, s * 1.515, 1.0, z, .02, 2.0, .9, GL, part);
  }
  for (const z of [-(L / 2 - .15), L / 2 - .15]) box(G, 0, 1.0, z, 1.4, 2.4, .3, DK, part);
  bogies(G, L / 2 - 3.2, part);
}
// 0 KTX 동력차(22 m): 앞 6 m를 6조각으로 좁고 낮게 깎은 코, 운전석 유리, 전조등
function ktxPower(G) {
  const p = 0, L = 22, nose = 6, body = WH, band = [.16, .22, .34];
  box(G, 0, .95, -(nose / 2), 2.95, 2.9, L - nose, body, p); box(G, 0, 3.85, -2, 1.6, .25, 9, GR, p);
  for (const s of [-1, 1]) { box(G, s * 1.49, 1.25, -(nose / 2), .03, .35, L - nose, band, p); box(G, s * 1.49, 2.1, -6.5, .03, .5, 3, GL, p); }
  for (let i = 0; i < 6; i++) { const t = (i + .5) / 6, z = L / 2 - nose + i + .5, h = 2.9 * (1 - .62 * t * t), w = 2.95 * (1 - .4 * t * t); box(G, 0, .95, z, w, h, 1.02, body, p); if (i === 1 || i === 2) box(G, 0, .95 + h - .55, z, w * .8, .5, 1.04, GL, p); }
  for (const s of [-.55, .55]) box(G, s, 1.15, L / 2 - .2, .32, .18, .1, LAMP, p, 1);
  box(G, 0, .55, L / 2 - .5, 2.1, .45, 1.2, band, p);
  bogies(G, 7, p);
}
// 2 디젤 기관차(19.5 m): 양쪽 운전석, 앞 노란 띠, 지붕 기관 덮개, 전조등
function loco(G) {
  const p = 2, L = 19.5, body = [.12, .17, .27], yel = [.85, .62, .06];
  box(G, 0, 1.05, 0, 3.0, 3.0, L - .4, body, p); box(G, 0, 4.05, 0, 2.2, .3, 9, [.16, .17, .19], p);
  for (const z of [-(L / 2 - .25), L / 2 - .25]) { const s = Math.sign(z); box(G, 0, 2.5, z + s * .02, 2.6, .8, .04, GL, p); box(G, 0, 1.25, z + s * .03, 3.0, .4, .04, yel, p); for (const x of [-.8, .8]) box(G, x, 1.85, z + s * .05, .3, .2, .06, LAMP, p, s > 0 ? 1 : 0); }
  for (const s of [-1, 1]) { box(G, s * 1.51, 2.45, 7.6, .03, .7, 1.6, GL, p); box(G, s * 1.51, 2.45, -7.6, .03, .7, 1.6, GL, p); box(G, s * 1.51, 1.5, 0, .03, .25, 12, yel, p); }
  bogies(G, 6.2, p);
}
// 4 컨테이너 화차(14 m): 낮은 골격 + 40피트 컨테이너(흰색, 인스턴스 색이 칠함)
function wagonBox(G) {
  const p = 4; box(G, 0, .9, 0, 2.6, .3, 13.6, DK, p); box(G, 0, 1.2, 0, 2.44, 2.6, 12.2, [.95, .95, .95], p);
  for (const s of [-1, 1]) for (let i = 0; i <= 10; i++) box(G, s * 1.225, 1.25, -5.9 + i * 1.18, .02, 2.5, .08, [.72, .72, .72], p);
  bogies(G, 4.6, p);
}
// 5 시멘트 탱크 화차(14 m): 골격 + 회색 8각 탱크 + 위 투입구
function wagonTank(G) {
  const p = 5; box(G, 0, .9, 0, 2.6, .3, 13.6, DK, p); tank(G, 2.55, -6, 6, 1.35, [.62, .63, .62], p);
  for (const z of [-3, 0, 3]) box(G, 0, 3.85, z, .7, .2, .7, [.45, .46, .46], p);
  bogies(G, 4.6, p);
}
// 6 광역전철 전동차(19.5 m, 스테인리스): 한쪽 4개 출입문, 창 띠, 파란 띠(일반 색, 특정 운영사 도장 아님), 양 끝 운전창(앞뒤 같은 차를 뒤집어 씀)
function emu(G) {
  const p = 6, L = 19.5, body = [.76, .77, .78];
  box(G, 0, .95, 0, 3.1, 2.8, L - .4, body, p); box(G, 0, 3.8, 0, 2.6, .2, L - 1.4, GR, p);
  for (const s of [-1, 1]) {
    box(G, s * 1.56, 2.1, 0, .03, .8, L - 2.4, GL, p); box(G, s * 1.565, 2.15, 0, .02, .64, L - 2.8, WIN, p, 1);
    box(G, s * 1.56, 1.35, 0, .03, .2, L - .6, [.12, .32, .62], p);
    for (let i = 0; i < 4; i++) box(G, s * 1.565, 1.05, -L / 2 + 2.3 + i * (L - 4.6) / 3, .02, 2.0, 1.3, GL, p);
  }
  for (const z of [-(L / 2 - .2), L / 2 - .2]) { const sg = Math.sign(z); box(G, 0, 2.3, z + sg * .02, 2.4, .9, .04, GL, p); box(G, 0, 1.3, z + sg * .03, 2.8, .25, .04, [.12, .32, .62], p); }
  bogies(G, L / 2 - 3.2, p);
}
const CARS = [ktxPower, (G) => coach(G, 1, 18.7, WH, [.16, .22, .34]), loco, (G) => coach(G, 3, 23.5, [.78, .75, .66], [.36, .07, .06]), wagonBox, wagonTank, emu];
const LEN = [22, 18.7, 19.5, 23.5, 14, 14, 19.5], GAP = .8;
const SPEC = { ktx: { v: 42, cars: [0, 1, 1, 1, 1, 1, 1, -1] }, mugunghwa: { v: 28, cars: [2, 3, 3, 3, 3, 3] }, freight: { v: 19, cars: [2, 4, 4, 5, 4, 4, 5, 5, 4, 4, 5] },
  // 광역전철 6량(뒤 차는 ~6 = -7로 뒤집음), 최고 25 m/s(90 km/h, 추정), 기동가속도 3.0 km/h/s(기존 전동차 규격, 한국철도학회 JAKO201504641501078)
  emu: { v: 25, a: 3 / 3.6, cars: [6, 6, 6, 6, 6, ~6] } };
// 광역전철은 역마다 EMU_DWELL초 선다(추정: 출퇴근 아닌 때 승하차 20~30초)
export const EMU_DWELL = 30;
// 컨테이너 색: 파랑, 녹슨 빨강, 회색, 초록, 주황, 흰색
const BOX = [[.12, .25, .5], [.45, .12, .08], [.4, .42, .44], [.12, .32, .17], [.7, .3, .1], [.85, .85, .85]];
// murmur3 마무리 섞기
const H = (a, b) => { let h = (Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77) ^ 0x2545f491) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return ((h ^ (h >>> 16)) >>> 8) / 16777216; };

// 여객 열차 운행 시간(게임 시각 h): 5:00 ~ 0:50, h가 없으면(노드 검사) 늘 운행
export const PASSENGER_HOURS = [5, 24 + 50 / 60];
// 설날, 추석 당일과 다음날 밤에는 광역 전동차만 새벽 2시 무렵까지 더 다님(코레일 2025 설: 수도권 전철 일부 노선 다음날 02:00까지 34회 증회, 위키트리 2025-01)
export const EMU_LATE_H = 26;
export const emuLate = (h, t) => { if (!Number.isFinite(h)) return false; const x = h < 3 ? h + 24 : h; return x >= PASSENGER_HOURS[1] && x < EMU_LATE_H && lunarLate(t); };
export const passengerOpen = h => { if (!Number.isFinite(h)) return true; const x = h < 3 ? h + 24 : h; return x >= PASSENGER_HOURS[0] && x < PASSENGER_HOURS[1]; };

// 조각들(각 [[x, z, y], ...])을 이어 달리기로: 끝점(0.1 m)이 같고 꺾임 20도 안인 다음 조각 중 가장 곧은 것
export const DECEL = .8, ACCEL = .5, DWELL = [60, 60, 120];
// v, v - a dt, v - 2a dt, ... 로 줄이며 tick마다 v dt씩 가서 거리 d에 딱 서는 가장 큰 v: v² + a dt v = 2 a d
const brakeV = (d, dt) => { const h = DECEL * dt / 2; return Math.sqrt(2 * DECEL * max(0, d) + h * h) - h; };
// run마다 정거장 [{ s run 위 거리, k 역 종류, x, z, len 승강장 길이 }], s 순
export function findStops(runs, plats = [], stations = RAIL_STATIONS) {
  const near = (x, z, R) => { let best = null, bd = R; for (const st of stations) { const d = hypot(st[0] - x, st[1] - z); if (d < bd) { bd = d; best = st; } } return best; };
  const proj = (r, x, z) => { let bd = Infinity, bs = 0, bi = 0, bx = 0, bz = 0; for (let i = 0; i + 1 < r.pts.length; i++) { const a = r.pts[i], b = r.pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz || 1, t = max(0, min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / l2)), d = hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < bd) { bd = d; bs = r.D[i] + t * (r.D[i + 1] - r.D[i]); bi = i; bx = a[0] + dx * t; bz = a[1] + dz * t; } } return [bd, bs, bi, bx, bz]; };
  const C = runs.map(() => []), hasPlat = new Set();
  runs.forEach((r, ri) => {
    const c = C[ri];
    for (const [x, z, ux, uz, len] of plats) {
      if (len < 40) continue; const [d, sP, i] = proj(r, x, z); if (d > 12) continue;
      const a = r.pts[i], b = r.pts[i + 1], l = hypot(b[0] - a[0], b[1] - a[1]) || 1; if (Math.abs(((b[0] - a[0]) * ux + (b[1] - a[1]) * uz) / l) < .9) continue;
      const st = near(x, z, 1500); if (st) { c.push({ s: sP, k: st[2], x, z, len, st }); hasPlat.add(st); }
    }
  });
  // 승강장이 어느 run에도 없는 큰 역만 역 점으로(추정)
  runs.forEach((r, ri) => {
    const c = C[ri];
    for (const st of stations) if (st[2] === 2 && !hasPlat.has(st)) { const [d, sP, , qx, qz] = proj(r, st[0], st[1]); if (d < 250) { c.push({ s: sP, k: 2, x: qx, z: qz, len: 0, st, est: 1 }); } }
    // 한 역에는 run마다 한 자리(가장 긴 승강장)
    const by = new Map(); for (const q of c) { const o = by.get(q.st); if (!o || q.len > o.len) by.set(q.st, q); }
    r.stops = [...by.values()].map(q => ({ s: q.s, k: q.k, x: q.x, z: q.z, len: q.len, est: q.est || 0 })).sort((a, b) => a.s - b.s);
  });
  return runs;
}
// 고속선: KTX 회랑 run 가운데 가장 급한 곡선 반경이 HS_R m 이상(고속철도 설계 최소 곡선반경 7,000 m; 기존선 경부선은 천안 근처 466~3,520 m)이면
//   고속선으로 본다. 고속선에는 KTX만 다니고(무궁화, 화물은 기존선) 최고 300 km/h(HS_V m/s, KTX 영업 최고 속도). 기존선 KTX는 그대로 42 m/s.
//   반경은 400 m 현 둘의 방향 차(200 m 간격)로 잰다.
export const HS_R = 7000, HS_V = 83;
// 눈, 강풍 서행: 코레일은 폭설과 강풍 구간 고속선 KTX를 시속 170~230 km로 줄인다(2023-01 한파 폭설 보도). 눈이 오면 230(HS_SNOW), 눈이 오면서
//   쌓였거나(snowCover 1, 약 3 cm 넘게) 강풍(실황 또는 평년 풍속 14 m/s, 배와 같은 기준)이면 170(HS_HARD). 기준은 추정(공개 기준 없음).
export const HS_SNOW = 230 / 3.6, HS_HARD = 170 / 3.6;
// 폭염 레일 온도: 코레일 고속열차 운전취급세칙 레일 55~60도 230 km/h, 60~64도 70 km/h, 64도 넘으면 고속열차 운행 중지(서울신문 2018-07-23).
//   레일 온도 = 기온 + 해 받은 몫 x RAIL_SUN(추정: 국내 연구의 평균 최고 레일 온도 55.4도(세계일보 2026-11-30)와 연 최고기온 35도 안팎의 차).
//   해 몫은 14시에 1, 10시와 18시에 0인 삼각형, 구름(cloudO 0..0.75)만큼 줄고 비, 눈, 안개면 0. 기온은 실황이나 평년 날씨의 게임 시각 값.
export const RAIL_SUN = 20, RAIL_HEAT = [[64, 0], [60, 70 / 3.6], [55, 230 / 3.6]];
export function railC(W, h) {
  const T = W?.liveData?.tempC; if (!W || !(W.liveOn || W.climOn) || !Number.isFinite(T)) return null;
  const sun = Number.isFinite(h) && /^(clear|wind)$/.test(W.mode) ? Math.max(0, 1 - Math.abs(h - 14) / 4) * (1 - (W.cloudO || 0)) : 0;
  return T + RAIL_SUN * sun;
}
export function hsWx(W = globalThis.__game?.weather, h = globalThis.__game?.clockH?.() ?? globalThis.__game?.hour) {
  if (!W) return HS_V;
  const wind = (W.liveOn || W.climOn) && W.liveData?.windSpeedMs >= 14 || W.mode === 'wind', snow = W.mode === 'snow';
  const v = snow && ((W.snowCover ?? 0) >= 1 || wind) || wind ? HS_HARD : snow ? HS_SNOW : HS_V, rc = railC(W, +h % 24), hot = rc == null ? null : RAIL_HEAT.find(([c]) => rc >= c);
  return hot ? Math.min(v, hot[1]) : v;
}
export function minRadius(pts, D, L, W = 400, st = 200) {
  const at = s => { let i = 1; while (i < pts.length - 1 && D[i] < s) i++; const f = (s - D[i - 1]) / ((D[i] - D[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; };
  let best = Infinity;
  for (let s = W; s + W <= L; s += st) {
    const a = at(s - W), b = at(s), c = at(s + W); let d = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]));
    if (d > Math.PI) d = 2 * Math.PI - d; best = Math.min(best, W / Math.max(1e-6, d));
  }
  return best;
}
// 곡선 속도 제한: 철도의 건설기준에 관한 규정 곡선반경 R >= 11.8 V^2 / (C + Cd)에 최대 캔트 C 160 mm, 부족 캔트 Cd 100 mm를 넣으면
//   V <= 4.69 sqrt(R) km/h (CURVE_K, 추정: 선로마다 실제 캔트 자료 없음). 반경 466 m 경부선 곡선은 101 km/h라 KTX(151)가 줄인다.
//   curveLimits: run을 따라 CURVE_STEP m마다 m/s 제한(앞뒤 400 m 현으로 잰 반경). 열차는 앞을 보고 DECEL로 미리 줄인다.
export const CURVE_K = 4.69, CURVE_STEP = 100;
export function curveLimits(pts, D, L, W = 400) {
  const at = s => { s = Math.max(0, Math.min(L, s)); let i = 1; while (i < pts.length - 1 && D[i] < s) i++; const f = (s - D[i - 1]) / ((D[i] - D[i - 1]) || 1); return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f]; };
  const n = Math.floor(L / CURVE_STEP) + 1, out = new Float32Array(n);
  for (let k = 0; k < n; k++) {
    const s0 = k * CURVE_STEP, a = at(s0 - W), b = at(s0), c = at(s0 + W), l1 = Math.hypot(b[0] - a[0], b[1] - a[1]), l2 = Math.hypot(c[0] - b[0], c[1] - b[1]);
    if (l1 < 50 || l2 < 50) { out[k] = 1e3; continue; }
    let d = Math.abs(Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0])); if (d > Math.PI) d = 2 * Math.PI - d;
    out[k] = CURVE_K * Math.sqrt((l1 + l2) / 2 / Math.max(1e-6, d)) / 3.6;
  }
  return out;
}
const curveV = t => {
  const A = t.r.vl; if (!A) return Infinity; let m = Infinity; const look = t.v * t.v / (2 * DECEL) + CURVE_STEP;
  for (let d = 0; d <= look; d += CURVE_STEP / 10) { const s = t.u + d; if (s > t.r.L) break; const l = A[Math.min(A.length - 1, Math.floor((t.dir > 0 ? s : t.r.L - s) / CURVE_STEP))]; m = Math.min(m, Math.sqrt(l * l + 2 * DECEL * d)); }
  return m;
};
// 열차 수: run(선로 한 가닥)마다 한 시간에 지나가는 열차(양방향 합, 추정). 고속선 6(경부고속선 평택~오송 2017 하루 176회, 편도 기준 선로용량
//   190회: 하루 18시간에 편도 약 10회를 여러 고속선의 평균으로 줄임), KTX 회랑 기존선 4.5(여객과 화물), 그 밖 2(영동선 같은 지선). 예전엔 15~45초마다
//   아무 run에서나 나와 3 km 안에 늘 3편 가까이 있었다. 출발 간격 = 1 / (run 비율 합), 고를 run도 그 비율로.
//   광역전철역(정거장 종류 0)이 있는 run은 metro 6(동해선 광역전철 15~30분 간격, 열차 모양은 무궁화로 대신).
export const TRAINS_H = { hs: 6, ktx: 4.5, metro: 6, line: 2 };
export const rateOf = r => (r.hs ? TRAINS_H.hs : r.ktx ? TRAINS_H.ktx : r.stops?.some(q => q.k === 0) ? TRAINS_H.metro : TRAINS_H.line) / 3600;
// 광역전철 출퇴근 증편: 동해선 광역전철은 출퇴근 15분, 평시 25분 간격(경향신문 2021-12-28 개통 보도)이라 출퇴근 시간 열차가 평시의 25/15배.
//   metro 6회/시를 하루 평균으로 두고, 평일 METRO_RUSH 시각(아침 7~9시, 저녁 18~20시)에는 METRO_PEAK배, 나머지와 쉬는 날은 METRO_OFF배
//   (1.45 / 0.87 = 1.67, 운행 19시간 중 4시간이 러시라 평균 0.99). 시각은 게임 시계, 요일은 __game.weekday 또는 한국 달력(추정)
export const METRO_PEAK = 1.45, METRO_OFF = 0.87, METRO_RUSH = [[7, 9], [18, 20]];
export const isMetroRun = r => !r.hs && !r.ktx && !!r.stops?.some(q => q.k === 0);
export function metroK(h, wd) {
  if (!Number.isFinite(h)) return 1;
  if (wd === 0 || wd === 6) return METRO_OFF;
  return METRO_RUSH.some(([a, b]) => h >= a && h < b) ? METRO_PEAK : METRO_OFF;
}
// KTX 주말 증편: 경주역(경부고속선) 하루 주중 94회, 주말 111회(KPI뉴스 2026-08, 코레일 시간표는 금~일이 주말) -> 금요일과 쉬는 날
//   고속선 run KTX_WE배, KTX 회랑 기존선은 KTX 몫(.55)만큼만 1 + .55 x .18. 하루 평균은 주중 기준(추정)
export const KTX_WE = 1.18;
export function ktxK(r, wd) { if (!(r.hs || r.ktx) || !(wd === 5 || wd === 6 || wd === 0)) return 1; return r.hs ? KTX_WE : 1 + .55 * (KTX_WE - 1); }
const dayNow = () => { const g = globalThis.__game, h = +(g?.clockH?.() ?? g?.hour), wd = Number.isInteger(g?.weekday) ? g.weekday : lifeWeekday(); return { mk: metroK(h % 24, wd), wd }; };
export const rateNow = (r, d) => rateOf(r) * (isMetroRun(r) ? d.mk : ktxK(r, d.wd));
export function buildRuns(segs, minLen = 600) {
  const key = p => round(p[0] * 10) + ',' + round(p[1] * 10), E = new Map(), used = new Uint8Array(segs.length), runs = [];
  segs.forEach((s, i) => { if (s.length < 2) { used[i] = 1; return; } for (const end of [0, 1]) { const k = key(end ? s[s.length - 1] : s[0]); (E.get(k) || E.set(k, []).get(k)).push([i, end]); } });
  const dir = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = hypot(dx, dz) || 1; return [dx / l, dz / l]; };
  const grow = pts => {
    for (;;) {
      const n = pts.length, d = dir(pts[n - 2], pts[n - 1]); let best = null, bc = .94;
      for (const [j, end] of E.get(key(pts[n - 1])) || []) {
        if (used[j]) continue; const s = segs[j], q = end ? [s[s.length - 1], s[s.length - 2]] : [s[0], s[1]], e = dir(q[0], q[1]), c = d[0] * e[0] + d[1] * e[1];
        if (c > bc) { bc = c; best = [j, end]; }
      }
      if (!best) return; used[best[0]] = 1; const s = segs[best[0]], add = best[1] ? s.slice().reverse() : s;
      for (let i = 1; i < add.length; i++) pts.push(add[i]);
    }
  };
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue; used[i] = 1;
    const pts = segs[i].slice(); grow(pts); pts.reverse(); grow(pts);
    const D = new Float64Array(pts.length); for (let k = 1; k < pts.length; k++) D[k] = D[k - 1] + hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]);
    const L = D[pts.length - 1]; if (L < minLen) continue;
    // KTX 회랑: 중간점이 회랑 꺾은선 6 km 안이고 처음,끝을 잇는 방향이 그 구간과 나란(|cos| > .7)
    const m = pts[pts.length >> 1], [ux, uz] = dir(pts[0], pts[pts.length - 1]); let ktx = false;
    for (const [, P] of KTX_CORRIDORS) for (let k = 0; k + 3 < P.length && !ktx; k += 2) {
      const ax = P[k], az = P[k + 1], bx = P[k + 2], bz = P[k + 3], dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1, t = max(0, min(1, ((m[0] - ax) * dx + (m[1] - az) * dz) / l2));
      if (hypot(m[0] - ax - dx * t, m[1] - az - dz * t) < 6000 && Math.abs(ux * dx + uz * dz) / Math.sqrt(l2) > .7) ktx = true;
    }
    runs.push({ pts, D, L, ktx, hs: ktx && L >= 1500 && minRadius(pts, D, L) >= HS_R, vl: curveLimits(pts, D, L) });
  }
  return runs;
}

export function createTrains({ THREE, scene }) {
  const G = { p: [], c: [], k: [], e: [] }; for (const f of CARS) f(G);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3));
  geo.setAttribute('aPart', new THREE.Float32BufferAttribute(G.k, 1)); geo.setAttribute('aE', new THREE.Float32BufferAttribute(G.e, 1));
  geo.computeVertexNormals();
  const CAP = 36, kindA = iba(THREE, new Float32Array(CAP), 1); geo.setAttribute('iKind', kindA);
  const uNight = { value: 0 }, mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .15 });
  mat.onBeforeCompile = s => {
    s.uniforms.uNight = uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aPart;\nattribute float iKind;\nattribute float aE;\nvarying float vE;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvE = aE;\nif (abs(aPart - iKind) > .5) transformed = vec3(0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNight;\nvarying float vE;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor.rgb * vE * uNight * 1.8;');
  };
  mat.customProgramCacheKey = () => 'trains-part';
  const mesh = new THREE.InstancedMesh(geo, mat, CAP);
  mesh.name = 'regional-trains'; mesh.count = 0; mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = iba(THREE, new Float32Array(CAP * 3).fill(1), 3);
  scene.add(mesh);
  const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), ONE = new THREE.Vector3(1, 1, 1);
  let arrivals = [], runs = [], trains = [], px = NaN, pz = NaN, nextT = 0, now = 0, nSp = 0, raf = 0, last = 0, dead = false;
  const CX = createCrossings({ THREE, scene }); // 건널목 차단기, 경보등(level-crossings.js)
  const stats = { arrivals: 0, stops: 0, runs: 0, ktxRuns: 0, hsRuns: 0, spawned: { ktx: 0, mugunghwa: 0, freight: 0, emu: 0 }, active: 0, cars: 0 };
  // run 위 거리 s의 점 [x, y(레일 윗면), z]
  const at = (r, s) => {
    const D = r.D, n = D.length; s = max(0, min(r.L, s)); let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (D[m] <= s) lo = m; else hi = m; }
    const a = r.pts[lo], b = r.pts[hi], f = (s - D[lo]) / ((D[hi] - D[lo]) || 1);
    return [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f + .47, a[1] + (b[1] - a[1]) * f];
  };
  const spawn = () => {
    // 여객 열차(KTX, 무궁화)는 운행 시간에만: 첫차 5시, 막차가 닿는 0:50 무렵까지(코레일 일반적 운행, 추정). 그 사이에는 화물만 다니고,
    // 여객 차례였던 출발 자리는 비워 둠(null: 다음 출발 간격은 그대로)
    const g = globalThis.__game, h = g?.clockH?.() ?? g?.hour;
    const C = runs.filter(r => r.L >= 600 && !trains.some(t => t.r === r)); if (!C.length) return false;
    const dn = dayNow(), rn = r => rateNow(r, dn);
    let w = H(++nSp, round(now * 10)) * C.reduce((t, r) => t + rn(r), 0), r = C[0];
    for (const c of C) { w -= rn(c); if (w <= 0) { r = c; break; } }
    const a = r.pts[0], b = r.pts[r.pts.length - 1], dir = hypot(a[0] - px, a[1] - pz) >= hypot(b[0] - px, b[1] - pz) ? 1 : -1;
    const u = H(nSp, 7), kind = r.hs ? 'ktx' : r.ktx ? (u < .55 ? 'ktx' : u < .8 ? 'mugunghwa' : 'freight') : isMetroRun(r) ? (u < .6 ? 'emu' : u < .85 ? 'mugunghwa' : 'freight') : u < .55 ? 'mugunghwa' : 'freight', sp = SPEC[kind];
    if (kind !== 'freight' && !passengerOpen(h) && !(kind === 'emu' && emuLate(h))) return null;
    let off = 0; const cars = sp.cars.map((c, i) => { const part = c < 0 ? ~c : c, L = LEN[part], o = off + L / 2; off += L + GAP; return { part, flip: c < 0, L, o, col: part === 4 ? BOX[floor(H(nSp, i + 11) * BOX.length)] : null }; });
    // 설 곳: 열차 가운데(앞에서 lt/2)가 승강장 가운데, 꼬리,머리가 run 안. 머리 거리 U 순
    const lt = off - GAP, plan = kind === 'freight' ? [] : (r.stops || []).filter(q => kind === 'mugunghwa' || kind === 'emu' || q.k >= 1)
      .map(q => ({ q, U: (dir > 0 ? q.s : r.L - q.s) + lt / 2 })).filter(o => o.U - lt > 10 && o.U < r.L - 10).sort((a, b) => a.U - b.U);
    const vm = r.hs ? hsWx() : sp.v; if (vm <= 0) return null; /* 레일 64도 넘으면 고속선 운행 중지(빈 출발 자리) */
    const v0 = plan.length ? min(vm, brakeV(plan[0].U, .1)) : vm;
    const tn = { r, dir, u: 0, v: v0, vmax: vm, kind, cars, len: off, plan, pi: 0, dwell: 0, acc: sp.a || ACCEL }; tn.v = min(v0, curveV(tn)); trains.push(tn);
    stats.spawned[kind]++; return true;
  };
  const tick = dt => {
    now += dt;
    if (Number.isFinite(px)) {
      trains = trains.filter(t => { const h = at(t.r, t.dir > 0 ? t.u : t.r.L - t.u); return t.u - t.len < t.r.L && hypot(h[0] - px, h[2] - pz) < 3000; });
      if (trains.length < 3 && now >= nextT && runs.length) { const dn = dayNow(), R = runs.reduce((t, r) => t + (r.L >= 600 ? rateNow(r, dn) : 0), 0) || 1e-3; nextT = now + (spawn() !== false ? (0.5 + H(nSp, 3)) / R : 5); }
    }
    uNight.value = { night: 1, sunset: .5 }[globalThis.__game?.env?.tod] || 0;
    let n = 0;
    for (const t of trains) {
      if (t.dwell > 0) { t.v = max(0, t.v - DECEL * dt); t.dwell -= dt; if (t.dwell <= 0) { t.dwell = 0; t.pi++; } }
      else {
        const o = t.plan[t.pi];
        // 제동 곡선 아래로(tick마다 a dt씩 줄여 남은 거리 d에 딱 서는 속도), 한 번에 a dt보다 세게 줄이지 않음
        let v = min(t.vmax, t.v + t.acc * dt); if (o) v = max(min(v, brakeV(o.U - t.u, dt)), t.v - DECEL * dt);
        v = max(min(v, curveV(t)), min(v, t.v - DECEL * dt)); /* 곡선 제한(curveLimits) */
        t.v = max(0, v); t.u += t.v * dt;
        if (o && (t.u >= o.U - 1e-4 || (t.v < .02 && o.U - t.u < .002))) {
          // 자리에 맞춤(마지막 걸음 몫만큼 덜 감, 1 mm 안); 속도는 다음 tick에 0(한 tick에 a dt보다 세게 줄이지 않게)
          t.u = o.U; t.dwell = t.kind === 'emu' ? EMU_DWELL : DWELL[o.q.k];
          const e = { t: round(now * 10) / 10, x: o.q.x, z: o.q.z, k: o.q.k, kind: t.kind, dwell: t.dwell }; arrivals.push(e); if (arrivals.length > 32) arrivals.shift(); stats.arrivals++; api.onArrive?.(e);
        }
      }
      for (const c of t.cars) {
        const uc = t.u - c.o; if (uc < c.L * .35 || uc > t.r.L - c.L * .35 || n >= CAP) continue;
        const sf = t.dir > 0 ? uc + c.L * .35 : t.r.L - uc - c.L * .35, sb = t.dir > 0 ? uc - c.L * .35 : t.r.L - uc + c.L * .35;
        // 방향,기울기는 앞뒤 대차 점, 몸통 가운데는 선로 위 점(대차 중점은 곡선,이음 꺾임에서 안쪽으로 b²/8R만큼 들어간다)
        const f = at(t.r, sf), b = at(t.r, sb), cp = at(t.r, t.dir > 0 ? uc : t.r.L - uc), dx = f[0] - b[0], dy = f[1] - b[1], dz = f[2] - b[2], h = hypot(dx, dz) || 1;
        EU.set(-atan2(dy, h), atan2(dx, dz) + (c.flip ? PI : 0), 0);
        mesh.setMatrixAt(n, M.compose(V.set(cp[0], cp[1], cp[2]), Q.setFromEuler(EU), ONE));
        kindA.array[n] = c.part; const cl = c.col || [1, 1, 1]; mesh.instanceColor.array.set(cl, n * 3); n++;
      }
    }
    CX.update(dt, trains, runs);
    mesh.count = n; stats.active = trains.length; stats.cars = n;
    mesh.instanceMatrix.needsUpdate = true; kindA.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
  };
  const loop = ts => { raf = 0; if (dead) return; const dt = last ? min(.1, (ts - last) / 1000) : 0; last = ts; tick(dt); if (runs.length || trains.length) raf = requestAnimationFrame(loop); else last = 0; };
  const kick = () => { if (!raf && !dead && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop); };
  const api = {
    stats, mesh, tick, get trains() { return trains; }, get runs() { return runs; }, get arrivals() { return arrivals; }, onArrive: null,
    // 서 있는 열차: [{ kind, x, z, k, left 남은 초 }]
    get dwelling() { return trains.filter(t => t.dwell > 0).map(t => { const q = t.plan[t.pi].q; return { kind: t.kind, x: q.x, z: q.z, k: q.k, left: t.dwell }; }); },
    // railways.js가 지방 선로를 다시 만들 때: 각 조각 [[x, z, 노반 높이], ...]
    setTracks(segs, plats) { runs = findStops(buildRuns(segs), plats); stats.stops = runs.reduce((n, r) => n + r.stops.length, 0); stats.runs = runs.length; stats.hsRuns = runs.filter(r => r.hs).length; stats.ktxRuns = runs.filter(r => r.ktx).length; kick(); },
    setPlayer(x, z) { px = x; pz = z; kick(); },
    // railways.js가 찾은 건널목(level-crossings.js set), 교통이 서야 할 찻길 위 점(경보 중)
    setCrossings(cs) { CX.set(cs || []); kick(); }, shut: () => CX.shut(), open: () => CX.open(), crossings: CX,
    // 열차와 시계를 처음으로(시험: 실제 시간으로 돈 rAF 몫을 지움)
    reset() { trains = []; arrivals = []; stats.arrivals = 0; now = 0; nSp = 0; nextT = 0; last = 0; mesh.count = 0; },
    dispose() { dead = true; if (raf) cancelAnimationFrame(raf); CX.dispose(); mesh.removeFromParent(); geo.dispose(); mat.dispose(); },
  };
  return api;
}
