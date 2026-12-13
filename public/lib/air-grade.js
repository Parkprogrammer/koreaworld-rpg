// 미세먼지 등급 (환경부 대기질 예보 기준, ㎍/㎥): 0 좋음, 1 보통, 2 나쁨, 3 매우 나쁨. PM2.5와 PM10 중 나쁜 쪽.
// PM2.5 0~15 / 16~35 / 36~75 / 76 이상, PM10 0~30 / 31~80 / 81~150 / 151 이상. 나쁨부터가 app-ext/weather.js DUST_BAD(36, 81)와 같다
export const AQ_CUT = { pm25: [15, 35, 75], pm10: [30, 80, 150] };
const at = (v, cut) => (Number.isFinite(v) ? cut.filter(c => Math.round(v) > c).length : -1);
export const aqGrade = (pm25, pm10) => Math.max(0, at(pm25, AQ_CUT.pm25), at(pm10, AQ_CUT.pm10));
// 자외선 지수 단계 (기상청 생활기상지수, WHO 기준과 같음): 0 낮음(0~2), 1 보통(3~5), 2 높음(6~7), 3 매우 높음(8~10), 4 위험(11 이상)
export const UV_CUT = [2, 5, 7, 10];
export const uvGrade = v => at(v, UV_CUT);
