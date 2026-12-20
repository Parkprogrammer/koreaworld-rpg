// 지방 시민 출퇴근길 길이: 시민 일과는 서울 시민 묶음에서 구워져 출퇴근길이 30분~1시간(scripts/bake-npc-routines.mjs com, 평균 약 43분)이다.
// 2025 인구주택총조사 표본 표 28 시도별 통근, 통학 평균 소요시간(분)을 서울 값으로 나눈 비로 지방 시민의 출퇴근 행을 줄인다:
//   출근길은 늦게 나서고(집에 더 있음), 퇴근길은 일찍 닿는다(다음 행이 그만큼 앞당겨짐). 서울보다 긴 곳은 없어 늘리지 않음 (모형 추정)
export const COMMUTE_MIN = {
  서울: 40.7, 부산: 32.5, 대구: 30.1, 인천: 39.7, 광주: 28.3, 대전: 29.3, 울산: 25.2, 세종: 29.4, 경기: 38.9,
  강원: 21.6, 충북: 24.5, 충남: 24.4, 전북: 23.1, 전남: 21.3, 경북: 22.0, 경남: 24.3, 제주: 23.4,
};
export const COMMUTE_FLOOR = .2; // 가장 짧은 출퇴근 행(시간): 12분
const mn = h => Math.round(h * 60) / 60; // 분 단위
export const commuteK = sido => (COMMUTE_MIN[sido] ? Math.min(1, COMMUTE_MIN[sido] / COMMUTE_MIN.서울) : 1);
/** plan [시작, 끝, 활동, 앵커, ...] 의 commute_transit 행을 k배로 줄인 새 일과 (k >= 1이면 그대로) */
export function shortCommute(plan, k) {
  if (!Array.isArray(plan) || !(k < 1) || !plan.some(r => r[2] === 'commute_transit')) return plan;
  const out = plan.map(r => r.slice());
  for (let i = 0; i < out.length; i++) {
    const r = out[i]; if (r[2] !== 'commute_transit') continue;
    const L = r[1] - r[0], cut = L - Math.max(Math.min(L, COMMUTE_FLOOR), L * k);
    if (!(cut > 1e-6)) continue;
    const nx = out[i + 1], pv = out[i - 1], toWork = nx && nx[3] === 'work';
    if (toWork && pv && Math.abs(pv[1] - r[0]) < 1e-6) { r[0] = mn(r[0] + cut); pv[1] = r[0]; } // 출근길: 앞 행(집)이 길어짐
    else if (!toWork && nx && Math.abs(nx[0] - r[1]) < 1e-6) { r[1] = mn(r[1] - cut); nx[0] = r[1]; } // 퇴근길: 다음 행이 앞당겨짐
  }
  return out;
}
