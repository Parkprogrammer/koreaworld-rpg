// 임금 표와 사람마다 다른 월급 (public/god/body.js, public/npc/npc-sim.js)
// 2024 임금근로 일자리 월평균 소득(만원, 국가데이터처 2026-02 발표): 19세 이하 95, 20대 271, 30대 397, 40대 469, 50대 445, 60대 293, 70대 이상 165
export const PAY = [[20, 95], [30, 271], [40, 397], [50, 469], [60, 445], [70, 293], [999, 165]];
// 같은 자료의 성별, 연령대별 평균(만원): [나이 상한, 남자, 여자]. 성별을 아는 시민은 이 표로(남 442, 여 289; 산업 비와 따로 곱하는 단순화, 추정)
export const PAY_SX = [[20, 103, 88], [30, 286, 255], [40, 428, 354], [50, 544, 363], [60, 548, 306], [70, 362, 200], [999, 234, 95]];
/** 연령대 평균 임금(만원): 성별을 알면 PAY_SX, 모르면 PAY. fem: true 여자, false 남자, null 모름 */
export const payBand = (age, fem = null) => { const r = PAY_SX.find(p => age < p[0]); return fem == null ? PAY.find(p => age < p[0])[1] : r[fem ? 2 : 1]; };

// 거리 직장인의 월급: 업종과 구의 평균에 나이와 성별의 비를 곱하고(PAY_STREET 로 나누어 전체 평균은 그대로), 사람마다 퍼뜨린다. 151회차.
//   하루를 다 일하므로 최저임금(2026년 10,320원 x 209시간) 아래는 없고, 그 위의 몫이 평균 1인 로그정규를 따른다. 퍼진 정도 WAGE_SD 는 같은 자료의
//   소득 구간(월 250만 원 이상에서 250 ~ 350 34.4%, 350 ~ 450 20.0, 450 ~ 550 13.3, 550 ~ 650 9.1, 650 ~ 800 9.6, 800 ~ 1000 6.3, 1000 이상 7.4)에 맞춘 추정.
export const PAY_STREET = 386, WAGE_FLOOR = 216, WAGE_SD = .7;
/** mean: 업종 평균(만원), z: 사람마다 고정된 표준정규 수 -> 월급(만원, 10만 원 단위) */
export const streetWage = (mean, age, fem, z) => {
  const m = mean * payBand(age, fem) / PAY_STREET, s = Math.exp(WAGE_SD * Math.min(3, Math.max(-3, z)) - WAGE_SD * WAGE_SD / 2);
  return Math.round((WAGE_FLOOR + Math.max(0, m - WAGE_FLOOR) * s) / 10) * 10;
};
