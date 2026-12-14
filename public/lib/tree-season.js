// 가로수 철 계산을 소식(public/news/news.js) 같은 번들 밖 모듈도 쓰도록 옮긴 순수 함수. 값은 src/season.js treeSeason, cherryBloom과 같다
// (tests/tree-season-news.mjs가 맞춰 봄). 위도가 남쪽일수록 봄이 약 3일/도 이르고 단풍이 늦다(추정)
const doy = t => { const k = new Date(t + 9 * 36e5); return (k - Date.UTC(k.getUTCFullYear(), 0, 1)) / 864e5 + 1; };
export const BLOOM_DOY = 98, BLOOM_LAT = 3.7; /* 벚꽃 위도 기울기(src/season.js와 같은 값, 평년 개화일 열 곳에 맞춤) */
export function bloomAt(t, lat = 37.5665) {
  const s = Number.isFinite(lat) ? Math.max(-6, Math.min(17, (37.5665 - lat) * BLOOM_LAT)) : 0, x = doy(t) - (BLOOM_DOY - s);
  return x < 0 || x >= 14 ? 0 : x < 4 ? x / 4 : x < 9 ? 1 : (14 - x) / 5;
}
// 단풍 짙기 0~1 (잎 없는 철, 여름은 0)
export function foliageAt(t, lat = 37.5665) {
  const d = Math.floor(doy(t)), s = Number.isFinite(lat) ? Math.max(-6, Math.min(14, Math.round((37.5665 - lat) * 3))) : 0;
  if (d >= 335 + s || d < 288 + s) return 0;
  return Math.min(1, (d - (288 + s)) / 21);
}
// 그날 그 위도 벚꽃 만개(첫날부터 사흘 안) 또는 단풍 절정(짙기 1이 된 날부터 열흘)인가: 'bloom' | 'foliage' | null
export function treePeak(t, lat) {
  const s0 = Number.isFinite(lat) ? Math.max(-6, Math.min(17, (37.5665 - lat) * BLOOM_LAT)) : 0, x = Math.floor(doy(t)) - (BLOOM_DOY - s0);
  if (x >= 4 && x < 7) return 'bloom';
  const d = Math.floor(doy(t)), s = Number.isFinite(lat) ? Math.max(-6, Math.min(14, Math.round((37.5665 - lat) * 3))) : 0;
  return d >= 309 + s && d < 319 + s ? 'foliage' : null;
}
