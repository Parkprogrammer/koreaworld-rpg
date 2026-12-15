// KO-Personas-Full-51M 기반 경량 전국 시민 샘플러 (DOM 없음, node 시험 가능, 번들 밖 모듈).
// public/data/npc/ko-personas-tables.json (5,121만 명 전수 통계에서 추출한 < 25 KB 표)을 써서
// 17개 시도별 성별 x 직업(KSCO-7), 산업(KSIC-16), 경제활동참가율(LFP), 취미 32종, 경어체, 날씨 대피 탄력성을 결정적으로 뽑는다.

const PROV_NORM = {
  서울특별시: '서울', 서울: '서울',
  부산광역시: '부산', 부산: '부산',
  대구광역시: '대구', 대구: '대구',
  인천광역시: '인천', 인천: '인천',
  광주광역시: '광주', 광주: '광주',
  대전광역시: '대전', 대전: '대전',
  울산광역시: '울산', 울산: '울산',
  세종특별자치시: '세종', 세종: '세종',
  경기도: '경기', 경기: '경기',
  강원특별자치도: '강원', 강원도: '강원', 강원: '강원',
  충청북도: '충북', 충북: '충북',
  충청남도: '충남', 충남: '충남',
  전북특별자치도: '전북', 전라북도: '전북', 전북: '전북',
  전라남도: '전남', 전남: '전남',
  경상북도: '경북', 경북: '경북',
  경상남도: '경남', 경남: '경남',
  제주특별자치도: '제주', 제주도: '제주', 제주: '제주',
};

export function normProvince(sido) {
  if (!sido) return '서울';
  const s = String(sido).trim().split(/[\s-]/)[0];
  return PROV_NORM[s] || PROV_NORM[s.slice(0, 2)] || '서울';
}

function hash32(x) {
  let h = (x | 0) + 0x9e3779b9;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

const u01 = (seed, salt) => (hash32(seed ^ Math.imul(salt + 1, 0x27d4eb2f)) & 0xffffff) / 0x1000000;

export function pickWeighted(weights, u) {
  let total = 0;
  for (let i = 0; i < weights.length; i++) total += weights[i];
  if (!(total > 0)) return 0;
  let r = Math.min(0.9999999, Math.max(0, u)) * total;
  for (let i = 0; i < weights.length; i++) {
    r -= weights[i];
    if (r < 0) return i;
  }
  return weights.length - 1;
}

function ageBandIdx(age, bands) {
  for (let i = 0; i < bands.length; i++) {
    if (age >= bands[i][0] && age <= bands[i][1]) return i;
  }
  return bands.length - 1;
}

/**
 * 결정적 KO-Personas 표본 추출.
 * @param {object} tables - public/data/npc/ko-personas-tables.json
 * @param {{ sido?: string, sex?: string|number, age?: number, seed?: number, employed?: boolean }} opt
 */
export function sampleKoPersona(tables, opt = {}) {
  if (!tables || !tables.provinces) return null;
  const prov = normProvince(opt.sido);
  const pIdx = Math.max(0, tables.provinces.indexOf(prov));
  const sx = opt.sex === '여자' || opt.sex === 'f' || opt.sex === 1 ? 1 : 0;
  const age = Number.isFinite(opt.age) ? opt.age : 35;
  const seed = (opt.seed ?? 0) >>> 0;
  const ag = age < 35 ? 0 : age < 55 ? 1 : 2;
  const band = ageBandIdx(Math.max(19, age), tables.ageBands || [[19, 29], [30, 39], [40, 49], [50, 59], [60, 69], [70, 120]]);

  const lfpRate = tables.lfp?.[sx]?.[band] ?? 0.65;
  const employed = opt.employed != null ? !!opt.employed : (age >= 19 && u01(seed, 1) < lfpRate);

  let ksco = '비취업';
  let ksic = '';
  let ksicCode = '';
  let occupation = age < 19 ? '학생' : age >= 65 ? '은퇴' : '가사';
  if (employed) {
    const k7 = pickWeighted(tables.kscoSido[pIdx][sx], u01(seed, 2));
    const ks = pickWeighted(tables.ksicSido[pIdx], u01(seed, 3));
    ksco = tables.ksco[k7] || '사무';
    ksic = tables.ksic[ks] || '서비스';
    ksicCode = tables.ksicCode?.[ks] || '';
    occupation = `${ksic} ${ksco}`;
  }

  const hWeights = tables.hobbyAge?.[ag] || [];
  const h1 = pickWeighted(hWeights, u01(seed, 4));
  let h2 = pickWeighted(hWeights, u01(seed, 5));
  if (h2 === h1 && hWeights.length > 1) h2 = (h1 + 1 + (hash32(seed + 7) % (hWeights.length - 1))) % hWeights.length;
  const hobbies = tables.hobbies ? [tables.hobbies[h1], tables.hobbies[h2]].filter(Boolean) : [];

  const regIdx = pickWeighted(tables.registerAge?.[ag] || [0.1, 0.7, 0.15, 0.05], u01(seed, 6));
  const register = tables.registers?.[regIdx] || '해요체';

  const wBase = tables.weatherElastAge?.[ag] ?? 0.55;
  const mBase = tables.mpcAge?.[ag] ?? 0.65;
  const wJitter = (u01(seed, 7) - 0.5) * 0.24;
  const mJitter = (u01(seed, 8) - 0.5) * 0.18;

  return {
    sido: prov,
    sex: sx,
    employed,
    ksco,
    ksic,
    ksicCode,
    occupation,
    hobbies,
    register,
    weatherElast: +Math.min(0.95, Math.max(0.15, wBase + wJitter)).toFixed(3),
    mpc: +Math.min(0.95, Math.max(0.25, mBase + mJitter)).toFixed(3),
  };
}
