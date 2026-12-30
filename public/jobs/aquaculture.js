// Regional aquaculture duty. It never invents a farm or market coordinate.
// The host must provide both points from the verified regional catalog.
import { createCatchBatch, settleCatchBatch } from './fishery.js';
import { worth, SEC } from './pay.js';

export const RULE = Object.freeze({
  stages: ['Preparation', 'Growth care', 'Harvest', 'Regional delivery'],
  seconds: [12, 36, 8],
  species: 'abalone',
  harvestKg: [18, 42],
  deliveryReach: 32,
});

const point = p => p && Number.isFinite(p.x) && Number.isFinite(p.z) && typeof p.id === 'string' && p.id && typeof p.source === 'string' && p.source;

export function startShift({ id = 'aquaculture:shift', farm, market, day = 0 } = {}) {
  if (!point(farm) || !point(market) || !Number.isFinite(day)) return null;
  return { id: String(id), farmId: farm.id, farm: { x: farm.x, z: farm.z, source: farm.source }, marketId: market.id, market: { x: market.x, z: market.z, source: market.source }, day, stage: 0, elapsed: 0, totalKg: 0, batch: null, finished: false };
}

export function advanceShift(state, seconds) {
  if (!state || state.finished || state.stage >= 3 || !Number.isFinite(seconds) || seconds < 0) return state;
  state.elapsed += seconds;
  while (state.stage < 3 && state.elapsed >= RULE.seconds[state.stage]) {
    state.elapsed -= RULE.seconds[state.stage];
    state.stage++;
    if (state.stage === 3) {
      const span = RULE.harvestKg[1] - RULE.harvestKg[0];
      state.totalKg = RULE.harvestKg[0] + ((Math.abs(Math.trunc(state.farm.x)) + Math.abs(Math.trunc(state.farm.z)) + state.day) % (span + 1));
      state.batch = createCatchBatch({
        id: state.id, source: 'aquaculture', portId: state.farmId,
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
  if (!saved || typeof saved.id !== 'string' || !saved.farm || !saved.market ||
      saved.farmId !== saved.farm.id || saved.marketId !== saved.market.id ||
      !point({ ...saved.farm, id: saved.farmId }) || !point({ ...saved.market, id: saved.marketId }) ||
      !Number.isInteger(saved.stage) || saved.stage < 0 || saved.stage > 4 ||
      !Number.isFinite(saved.elapsed) || saved.elapsed < 0) return null;
  return recordShift(saved);
}

export function create(c, D) {
  const { st } = c;
  let state = null, stopped = false;
  const me = () => D.me();
  const game = () => globalThis.__game;
  const sites = p => {
    const farm = game()?.fishery?.nearestAquacultureFarm?.(p.x, p.z) || game()?.aquaculture?.nearestFarm?.(p.x, p.z);
    const market = farm && (game()?.fishery?.nearestSeafoodMarket?.(farm.x, farm.z) || game()?.dailyMarkets?.nearestSeafood?.(farm.x, farm.z));
    return point(farm) && point(market) ? { farm, market } : null;
  };
  const rest = () => {
    if (!state) return { name: 'Aquaculture duty', line: 'Find a verified aquaculture site to start', x: me().x, z: me().z };
    if (state.stage === 3) return { name: 'Regional delivery', line: state.totalKg + 'kg to the verified seafood market', x: state.market.x, z: state.market.z };
    if (state.stage >= 4) return { name: 'Aquaculture duty', line: 'Delivery complete' };
    return { name: 'Aquaculture duty', line: RULE.stages[state.stage], x: state.farm.x, z: state.farm.z };
  };
  const start = () => {
    if (stopped || state) return;
    const p = me(), selected = sites(p);
    if (!selected) { D.say('No verified aquaculture site and seafood market are available here'); return; }
    state = startShift({ id: 'aquaculture:' + D.count + ':' + selected.farm.id, farm: selected.farm, market: selected.market, day: Math.floor(Date.now() / 864e5) });
    D.here();
    D.show(rest());
  };
  return {
    rest,
    start,
    step(dt) {
      if (!state || stopped) return;
      const before = state.stage;
      advanceShift(state, dt);
      if (state.stage !== before) D.show(rest());
      if (state.stage === 3 && Math.hypot(me().x - state.market.x, me().z - state.market.z) <= RULE.deliveryReach) {
        const sale = deliverShift(state, me());
        if (sale) { state = null; D.done({ base: sale.base, xp: 180, text: sale.text }); }
      }
    },
    stop() { stopped = true; state = null; },
    get shift() { return state; },
  };
}
