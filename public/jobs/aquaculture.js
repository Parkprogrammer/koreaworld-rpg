// 지방 양식 직업: 검증된 시설 좌표를 만들지 않고 플레이어가 선택한 지역 작업점에서 게임 모형으로 진행한다.
import { createCatchBatch, settleCatchBatch } from './fishery.js';
import { worth, SEC } from './pay.js';

export const RULE = Object.freeze({
  stages: ['준비', '성장 관리', '수확', '지역 배송'],
  seconds: [12, 36, 8, 18],
  species: '전복',
  harvestKg: [18, 42],
});

export function startShift({ id = 'aquaculture:shift', x = 0, z = 0, day = 0 } = {}) {
  return { id: String(id), x, z, day, stage: 0, elapsed: 0, totalKg: 0, batch: null, finished: false };
}

export function advanceShift(state, seconds) {
  if (!state || state.finished || !Number.isFinite(seconds) || seconds < 0) return state;
  state.elapsed += seconds;
  while (state.stage < RULE.stages.length && state.elapsed >= RULE.seconds[state.stage]) {
    state.elapsed -= RULE.seconds[state.stage];
    state.stage++;
    if (state.stage === 3) {
      const span = RULE.harvestKg[1] - RULE.harvestKg[0];
      state.totalKg = RULE.harvestKg[0] + ((Math.abs(Math.trunc(state.x)) + Math.abs(Math.trunc(state.z)) + state.day) % (span + 1));
      state.batch = createCatchBatch({
        id: state.id, source: 'aquaculture', portId: 'regional-farm:' + Math.round(state.x) + ':' + Math.round(state.z),
        catchRows: [{ species: RULE.species, kg: state.totalKg }], totalKg: state.totalKg,
      });
    }
  }
  return state;
}

export function settleShift(state, now = Date.now()) {
  if (!state?.batch || state.finished) return null;
  const sale = settleCatchBatch(state.batch, {
    base: worth('fish', SEC.fish()) * state.totalKg / 50,
    buyer: 'regional-market', now,
  });
  state.finished = true;
  return sale;
}

export function create(c, D) {
  const { st } = c;
  let state = null, stopped = false;
  const me = () => D.me();
  const start = () => {
    if (stopped || state) return;
    const p = me();
    state = startShift({ id: 'aquaculture:' + D.count + ':' + Math.round(p.x) + ':' + Math.round(p.z), x: p.x, z: p.z, day: Math.floor(Date.now() / 864e5) });
    D.here();
  };
  const rest = () => {
    if (!state) return { name: '양식장 직업 체험', line: '지역 양식 작업을 시작하세요', x: me().x, z: me().z, acts: [['start', '양식 시작', start]] };
    return { name: '양식장 직업 체험', line: RULE.stages[Math.min(state.stage, RULE.stages.length - 1)] + ' 중 · ' + state.totalKg + 'kg', x: state.x, z: state.z };
  };
  return {
    rest,
    step(dt) {
      if (!state || stopped) return;
      const before = state.stage;
      advanceShift(state, dt);
      if (before < 3 && state.stage >= 3 && state.batch) D.say('수확이 끝났습니다. 지역 시장으로 배송합니다');
      if (state.stage >= RULE.stages.length && !state.finished) {
        const sale = settleShift(state);
        if (sale) D.done({ base: sale.base, xp: 180, text: sale.text });
      }
    },
    stop() { stopped = true; state = null; },
    get shift() { return state; },
  };
}
