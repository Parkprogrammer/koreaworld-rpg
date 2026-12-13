// 월급 실수령(원, 근로자 몫, 단순화): 세전 월급에서 4대 보험과 근로소득세(지방소득세 10% 포함)를 뺀다.
// 보험 요율(근로자 몫): 국민연금 2026 4.75%, 2027 5% (국민연금법 부칙, 2026 개정 연금개혁), 건강보험 3.595% (7.19%의 절반, 2027 동결),
//   장기요양 2026 소득 대비 0.4724%, 2027 0.4997% (장기요양위원회 2026-10-30 의결), 고용보험 0.9% (2027 인상안은 시행령 미확정이라 그대로).
//   국민연금 기준소득월액은 해마다 7월 고시 상하한 안에서 (2025-07~2026-06 40만~637만, 2026-07~2027-06 41만~659만 원; 다음 고시는 아직 반영 안 함).
// 근로소득세: 국세청 근로소득 간이세액표(부양가족 1명) 예시 값을 이어 씀(200만 19,520, 300만 61,110, 400만 132,250, 500만 224,580원).
//   500만 원 위는 누진 기울기를 늘려 어림(추정). 부양가족, 비과세 수당, 연말정산은 따지지 않음
const RATES = [
  { from: '2026-01-01', np: .0475, hi: .03595, ltc: .004724, ei: .009 },
  { from: '2027-01-01', np: .05, hi: .03595, ltc: .004997, ei: .009 },
];
// [적용 시작, 하한, 상한] (보건복지부 고시)
export const NP_BASE = [['2025-07-01', 400000, 6370000], ['2026-07-01', 410000, 6590000]];
export const npBaseAt = (t = Date.now()) => { const d = kstDate(t); let r = NP_BASE[0]; for (const x of NP_BASE) if (x[0] <= d) r = x; return r; };
export const NP_CAP = NP_BASE[NP_BASE.length - 1][2];
// [세전 월급, 소득세] 사이는 곧게 잇는다. 700만, 1000만은 어림(추정)
export const ITAX = [[0, 0], [1060000, 0], [2000000, 19520], [3000000, 61110], [4000000, 132250], [5000000, 224580], [7000000, 620000], [10000000, 1500000]];
const kstDate = t => new Date(t + 9 * 36e5).toISOString().slice(0, 10);
export const ratesAt = (t = Date.now()) => { const d = kstDate(t); let r = RATES[0]; for (const x of RATES) if (x.from <= d) r = x; return r; };
export function incomeTax(g) {
  if (!(g > 0)) return 0;
  for (let i = 1; i < ITAX.length; i++) if (g <= ITAX[i][0]) { const [a, ta] = ITAX[i - 1], [b, tb] = ITAX[i]; return ta + (tb - ta) * (g - a) / (b - a); }
  const [a, ta] = ITAX[ITAX.length - 2], [b, tb] = ITAX[ITAX.length - 1]; return tb + (tb - ta) / (b - a) * (g - b);
}
/** 세전 월급(원) -> { net, ins, tax } 원. net은 10원 단위 버림 */
export function takeHome(gross, t = Date.now()) {
  const g = Math.max(0, +gross || 0), r = ratesAt(t);
  const [, lo, cap] = npBaseAt(t), ins = (g > 0 ? Math.min(Math.max(g, lo), cap) : 0) * r.np + g * (r.hi + r.ltc + r.ei), tax = incomeTax(g) * 1.1;
  return { net: Math.floor(Math.max(0, g - ins - tax) / 10) * 10, ins: Math.round(ins), tax: Math.round(tax) };
}
export const netPay = (gross, t) => takeHome(gross, t).net;
// 연말정산(2월 월급에 함께): 국세청 2024년 귀속 결과(2026-10 국정감사 제출 자료 보도): 근로자 2,108만 명 가운데 70.5 %가 평균 84만 7천 원 환급,
// 17.9 %가 평균 117만 1천 원 추가 납부, 나머지는 0. 사람마다 고정된 운(seed)으로 갈래를 고르고, 금액은 월급이 평균(월 361만 원,
// 2024 평균 총급여 어림)의 몇 배인지로 0.3 ~ 3배 늘이고 줄임 (추정)
const fnv = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ h >>> 15) >>> 0; };
export const YEAR_END = { m: 2, refund: [.705, 847000], pay: [.179, 1171000], avgGross: 3610000 };
export function yearEnd(gross, seed = '') {
  if (!(gross > 0)) return 0;
  const r = (fnv('ye' + seed) % 10000) / 10000, k = Math.min(3, Math.max(.3, gross / YEAR_END.avgGross));
  return r < YEAR_END.refund[0] ? Math.round(YEAR_END.refund[1] * k / 1000) * 1000 : r < YEAR_END.refund[0] + YEAR_END.pay[0] ? -Math.round(YEAR_END.pay[1] * k / 1000) * 1000 : 0;
}
