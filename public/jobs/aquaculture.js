// 지방 양식 직업: 검증된 시설 좌표를 만들지 않고 플레이어가 선택한 지역 작업점에서 게임 모형으로 진행한다.
import { createCatchBatch, settleCatchBatch } from './fishery.js';
import { worth, SEC } from './pay.js';

export const RULE = Object.freeze({
  stages: ['준비', '성장 관리', '수확', '지역 배송'],
  seconds: [12, 36, 8],
  species: '전복',
  harvestKg: [18, 42],
  deliveryReach: 32,
});

export function startShift({ id = 'aquaculture:shift', x = 0, z = 0, day = 0 } = {}) {
  return { id: String(id), x, z, day, market: { x: x + 320, z: z + 240 }, stage: 0, elapsed: 0, totalKg: 0, batch: null, finished: false };
}

export function advanceShift(state, seconds) {
  if (!state || state.finished || state.stage >= 3 || !Number.isFinite(seconds) || seconds < 0) return state;
  state.elapsed += seconds;
  while (state.stage < 3 && state.elapsed >= RULE.seconds[state.stage]) {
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

export function deliverShift(state, position, now = Date.now()) {
  if (!state?.batch || state.finished || state.stage !== 3 || !position ||
      Math.hypot(position.x - state.market.x, position.z - state.market.z) > RULE.deliveryReach) return null;
  const sale = settleCatchBatch(state.batch, {
    base: worth('fish', SEC.fish()) * state.totalKg / 50, buyer: 'regional-market', now,
  });
  state.finished = true;
  state.stage = 4;
  return sale;
}

export function recordShift(state) {
  if (!state || typeof state !== 'object') return null;
  return JSON.parse(JSON.stringify(state));
}

export function restoreShift(saved) {
  if (!saved || typeof saved.id !== 'string' || !Number.isFinite(saved.x) || !Number.isFinite(saved.z) ||
      !saved.market || saved.market.x !== saved.x + 320 || saved.market.z !== saved.z + 240 ||
      !Number.isInteger(saved.stage) || saved.stage < 0 || saved.stage > 4 ||
      !Number.isFinite(saved.elapsed) || saved.elapsed < 0) return null;
  return recordShift(saved);
}

export function create(c, D) {
  const { st } = c;
  let state = null, stopped = false;
  const me = () => D.me();
  const view = () => D.show(rest());
  const start = () => {
    if (stopped || state) return;
    const p = me();
    state = startShift({ id: 'aquaculture:' + D.count + ':' + Math.round(p.x) + ':' + Math.round(p.z), x: p.x, z: p.z, day: Math.floor(Date.now() / 864e5) });
    D.here();
    view();
  };
  const rest = () => {
    if (!state) return { name: '양식장 직업 체험', line: '지역 양식 작업을 시작하세요', x: me().x, z: me().z, acts: [['start', '양식 시작', start]] };
    if (state.stage === 3) return { name: '지역 시장 배송', line: state.totalKg + 'kg을 지역 시장으로 직접 운송하세요', x: state.market.x, z: state.market.z };
    if (state.stage >= 4) return { name: '양식장 직업 체험', line: '배송을 완료했습니다' };
    return { name: '양식장 직업 체험', line: RULE.stages[state.stage] + ' 중', x: state.x, z: state.z };
  };
  return {
    rest,
    step(dt) {
      if (!state || stopped) return;
      const before = state.stage;
      advanceShift(state, dt);
      if (state.stage !== before) view();
      if (state.stage === 3 && Math.hypot(me().x - state.market.x, me().z - state.market.z) <= RULE.deliveryReach) {
        const sale = deliverShift(state, me());
        if (sale) {
          state = null;
          D.done({ base: sale.base, xp: 180, text: sale.text });
        }
      }
    },
    stop() { stopped = true; state = null; },
    get shift() { return state; },
  };
}
