// 일과 보상 (12차 비평: 모든 일과가 똑같이 +40 XP, +2,000원이라 6시간 근무와 이웃 수다가 같은 돈이었다).
// 모형 추정이며 실제 임금 명세가 아니다.
//   일: 일 칸 동안 실제로 직장 둘레(150 m)에 있던 게임 시간 x 시급. 출근해 도착만 하고 떠나면 그만큼만 받는다.
//   시급: 그 몸의 월 임금(god/body.js payOf: 연령대 평균 임금 x 시도 임금 비, 지갑과 같은 기준) / 209시간(주 40시간과 주휴, 월 소정근로시간)
//     x 직업 대분류 비(고용노동부 고용형태별근로실태조사의 직업별 시간당 임금을 크게 본 어림, 추정). 2026 최저임금 10,320원 아래로 내리지 않는다.
//   돈 흐름: 일한 몫은 근무가 끝날 때 지갑에 들어오고, 다음 월급날 실수령에서 먼저 받은 몫으로 빠진다
//     (god/body.js settleWallet adv, 저장 칸 seoulworld-rpg.wage.v1). 그래서 월급을 두 번 받지 않는다.
//   여가, 이웃 만남, 출퇴근, 집에서 쉬기: 경험치만, 돈 0원. 식사, 카페, 장보기: 가게에서 낸 값 그대로(결제 때 이미 지갑에서 나감).
import { payOf } from '../god/body.js';

export const MIN_WAGE = 10320, MONTH_H = 209, NEAR_WORK = 150;
// 직업 대분류별 시간당 임금 비(전체 평균 1, 추정). 앞에서부터 먼저 맞는 것
const OCC = [[/관리자|임원|대표이사/, 1.9], [/판매|영업|계산원|점원|모집인|설계사|텔레마케터/, .8], [/단순|경비|청소|포장|배달|운반|가사|돌봄|주차/, .6],
  [/음식|조리|서빙|바텐더|바리스타|미용|숙박|여행|서비스/, .65], [/변호사|의사|약사|회계사|교수|교사|연구원|개발|프로그래머|기술자|전문가|엔지니어|관제사|컨설턴트|보안/, 1.3],
  [/사무|비서|경리|총무|상담원|접수|행정|부사관|공무원/, 1.1], [/운전|조작원|조립|기계|정비|설치/, .9], [/기능|기사|용접|건설/, .95]];
export const NOJOB = /무직|은퇴|구직|주부|학생|해당없음|^없음$/;
export function hourly(n) {
  if (!n) return MIN_WAGE;
  const k = OCC.find(([re]) => re.test(n.occupation || ''))?.[1] ?? 1;
  return Math.max(MIN_WAGE, Math.round(payOf(n) * 1e4 / MONTH_H * k / 10) * 10);
}
// 일 칸 동안 직장 둘레에 있던 시간 쌓기. 시계가 크게 뛴 것(택시, 지하철로 건너뛴 시간)은 넣지 않는다
//   13차 비평: 같은 몸으로 같은 근무에 다시 깃들면 같은 시간을 또 받았다. wk.pd(그날 이미 받은 [시작, 끝] 시각들) 안의 시간은 넣지 않고,
//   새로 넣은 시간은 wk.iv에 [시작, 끝]으로 모아 받을 때 몸의 임금 칸에 적는다
export function accrue(wk, h, maxH) {
  if (Number.isFinite(wk.h)) {
    const dh = (h - wk.h + 24) % 24, a = wk.h, done = (wk.pd || []).reduce((s, [x, y]) => s + y - x, 0);
    if (dh > 0 && dh <= 2.5 && !(wk.pd || []).some(([x, y]) => a >= x - 1e-6 && a < y)) {
      const add = Math.max(0, Math.min(dh, maxH - done - wk.hrs));
      if (add > 0) { wk.hrs += add; const iv = wk.iv ||= [], l = iv.at(-1); if (l && Math.abs(l[1] - a) < 1e-6) l[1] = a + add; else iv.push([a, a + add]); }
    }
  }
  wk.h = h;
  return wk;
}
export const XP = { work_focus: 10, commute_transit: 15, home_rest: 10, social_chat: 35, cafe_break: 20, lunch_local: 20, breakfast_local: 20, dinner_local: 20, errand_shop: 25 };
// 한 일과 칸을 마쳤을 때: { xp, won, t: 알림 틀(한국어, en.json에 영어), a: 채울 값 }
export function slotReward(act, { name = '', place = '', price = 0, manual = false } = {}) {
  const xp = XP[act] ?? 25, w = Math.max(0, Math.round(price) || 0);
  if (act === 'work_focus') return { xp, won: 0, t: '💼 {0} 출근 ✓ 직장에 머문 시간만큼 임금이 쌓여요 (모형 추정)', a: [place] };
  if (w) return { xp, won: 0, t: '{0} 완료, {1} (+{2} XP, {3}원 결제)', a: [name, place, xp, w.toLocaleString()] };
  return { xp, won: 0, t: manual ? '{0} 완료, {1} (+{2} XP)' : '{0} 완료, {1} 도착 (+{2} XP)', a: [name, place, xp] };
}
// 근무가 끝났을 때 받는 몫
export function workPay(n, hrs) {
  const r = hourly(n), h = Math.round(hrs * 4) / 4, won = Math.round(h * r / 10) * 10;
  return { won, xp: 10 + Math.round(h * 8), h, rate: r, t: '💼 근무 {0}시간 끝, {1}: +{2}원, +{3} XP (시급 {4}원, 모형 추정)' };
}
// 깃들어 번 임금을 몸의 저장 칸에 적는다 (다음 월급날 실수령에서 뺌)
export const WAGE_KEY = 'seoulworld-rpg.wage.v1';
const rdW = ls => { try { return JSON.parse(ls.getItem(WAGE_KEY) || '{}') || {}; } catch { return {}; } };
// paid: 이 몸이 이번 게임 하루에 일 칸(k)마다 이미 받은 [시작, 끝] 시각들. 게임 시계가 자정을 넘기면 newWageDay로 비운다
export function noteAdvance(won, ls = globalThis.localStorage, k, iv) {
  if (!(won > 0) || !ls) return;
  const o = rdW(ls); o.adv = (o.adv || 0) + won;
  if (k != null && iv?.length) { const p = o.paid ||= {}; p[k] = [...(p[k] || []), ...iv.map(([a, b]) => [+a.toFixed(3), +b.toFixed(3)])]; }
  try { ls.setItem(WAGE_KEY, JSON.stringify(o)); } catch {}
}
export const paidIv = (k, ls = globalThis.localStorage) => (ls && rdW(ls).paid?.[k]) || [];
export function newWageDay(ls = globalThis.localStorage) {
  const o = ls && rdW(ls); if (!o?.paid) return;
  delete o.paid; try { ls.setItem(WAGE_KEY, JSON.stringify(o)); } catch {}
}
