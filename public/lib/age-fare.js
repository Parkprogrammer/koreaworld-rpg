// 나이별 교통카드 요금 (city-interact.json fare.age 표): 개찰구(city-interact)와 휴대폰 지하철 앱이 같이 쓴다.
// 만 6세 미만 무료, 어린이 6~12, 청소년 13~18, 어르신 무임 나이는 시도 표(region[시도][bus|subway] = [[해, 나이]...])가 있으면 그해 값,
// 없으면 도시철도 65세(노인복지법), 버스는 유료. childFree: 그 시도 어린이 무료 수단.
// 돌려줌 { cat: 'free'|'child'|'youth', n } 또는 null(어른 요금, 나이 모름 포함)
export function ageFareOf(A, kind, age, sido, t = Date.now()) {
  const a = +age;
  if (!(a >= 0) || !A) return null;
  const K = kind === 'busNight' ? 'bus' : kind, RS = A.region?.[sido], R = RS?.[K], y = new Date(t + 9 * 36e5).getUTCFullYear();
  const eAge = R ? (R.filter(([yy]) => yy <= y).at(-1) ?? R[0])[1] : A[kind]?.elder === 0 ? 65 : Infinity;
  const free = a < 6 || a >= eAge || a <= 12 && !!RS?.childFree?.includes(K), cat = free ? 'free' : a <= 12 ? 'child' : a <= 18 ? 'youth' : null, n = free ? 0 : A[kind]?.[cat];
  return cat && n != null ? { cat, n } : null;
}
