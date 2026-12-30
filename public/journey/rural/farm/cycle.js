// Simulated labor, yields and machine hire, not real rental inventory.
const crops = {
  gimje: ['rice'], pyeongchang: ['corn', 'cabbage'], hoengseong: ['corn', 'beef'],
  goesan: ['corn', 'chili'], uiseong: ['garlic'], namhae: ['garlic'],
  muan: ['onion'], haenam: ['sweetpotato'],
};
const field = ['till', 'sow', 'water', 'weed', 'pick'];
const barn = ['clean', 'feed', 'water', 'check', 'process'];
const record = x => x !== null && typeof x === 'object' && !Array.isArray(x);
const bounded = (x, max) => Number.isSafeInteger(x) && x >= 0 && x <= max;
const empty = () => ({ stage: 0, crates: 0, delivered: 0 });
export function supports(region, crop) {
  return typeof region === 'string' && Object.hasOwn(crops, region) && crops[region].includes(crop);
}

export function validFarm(farm, day, lot) {
  if (!record(farm) || !record(farm.plots) || !bounded(farm.day, day) ||
      !bounded(farm.energy, 20) || !bounded(farm.fuel, 4) ||
      (farm.lease !== null && (typeof farm.lease !== 'string' || !Object.hasOwn(crops, farm.lease))) ||
      Boolean(farm.fuel) !== Boolean(farm.lease)) return false;
  for (const [key, p] of Object.entries(farm.plots)) {
    const [region, crop] = key.split('/');
    if (key !== region + '/' + crop || !supports(region, crop) || !record(p) ||
        !bounded(p.stage, 4) || !bounded(p.crates, 12) ||
        !bounded(p.delivered, Number.MAX_SAFE_INTEGER)) return false;
  }
  if (farm.cargo === null) return true;
  if (!record(lot) || !supports(lot.region, lot.crop) || !bounded(lot.quantity, 12) || !lot.quantity ||
      farm.cargo !== lot.region + '/' + lot.crop || !Object.hasOwn(farm.plots, farm.cargo)) return false;
  const p = farm.plots[farm.cargo];
  return p.crates + lot.quantity <= 12 && Number.isSafeInteger(p.delivered + lot.quantity);
}

function today(farm, day) {
  if (farm?.day === day) return farm;
  return { plots: farm?.plots ?? {}, cargo: farm?.cargo ?? null, day, energy: 20, lease: null, fuel: 0 };
}

export function inspect(farm, day, region, crop) {
  if (!supports(region, crop)) return null;
  const f = today(farm, day);
  const p = f.plots[region + '/' + crop] ?? empty();
  const work = (crop === 'beef' ? barn : field)[p.stage];
  const feed = f.plots['hoengseong/corn']?.crates ?? 0;
  const gain = p.stage === 4 ? (crop === 'beef' ? 2 : 3) : 0;
  const actions = [];
  function offer(id, cost, yieldCount = 0, reason) {
    const blocked = reason || (cost > f.energy ? 'energy' : p.crates + yieldCount > 12 ? 'space' : '');
    actions.push({ id, cost, gain: yieldCount, blocked });
  }
  offer(work, work === 'till' || work === 'pick' ? 3 : 1, gain, work === 'feed' && !feed ? 'feed' : '');
  if (crop !== 'beef') {
    if (!f.lease) offer('rent', 2);
    else if (f.lease === region) {
      if (work === 'till') offer('tractor', 1);
      if (work === 'pick' && (crop === 'rice' || crop === 'corn')) offer('combine', 1, 4);
    }
  }
  if (f.lease) offer('release', 0);
  return { ...p, actions, energy: f.energy, fuel: f.fuel, lease: f.lease, feed };
}

export function workFarm(farm, day, region, crop, id) {
  const f = today(farm, day);
  if (f.cargo || day < (farm?.day ?? 0)) return null;
  const action = inspect(f, day, region, crop)?.actions.find(a => a.id === id);
  if (!action || action.blocked) return null;
  const next = { ...f, energy: f.energy - action.cost };
  if (id === 'rent') return { ...next, lease: region, fuel: 4 };
  if (id === 'release') return { ...next, lease: null, fuel: 0 };
  if (id === 'tractor' || id === 'combine') {
    next.fuel--;
    if (!next.fuel) next.lease = null;
  }
  const key = region + '/' + crop;
  const p = f.plots[key] ?? empty();
  next.plots = { ...f.plots, [key]: { ...p, stage: (p.stage + 1) % 5, crates: p.crates + action.gain } };
  if (id === 'feed') {
    const corn = f.plots['hoengseong/corn'];
    next.plots['hoengseong/corn'] = { ...corn, crates: corn.crates - 1 };
  }
  return next;
}

// Called only after ordinary shipment checks, in the same save transaction.
export function loadFarm(farm, lot) {
  const key = lot.region + '/' + lot.crop;
  const p = farm?.plots[key];
  if (!p || farm.cargo || !bounded(lot.quantity, p.crates) || !lot.quantity ||
      !Number.isSafeInteger(p.delivered + lot.quantity)) return null;
  return { ...farm, cargo: key, plots: { ...farm.plots, [key]: { ...p, crates: p.crates - lot.quantity } } };
}

export function finishFarm(farm, lot, delivered) {
  const key = farm.cargo;
  const p = farm.plots[key];
  const field = delivered ? 'delivered' : 'crates';
  return { ...farm, cargo: null, plots: { ...farm.plots, [key]: { ...p, [field]: p[field] + lot.quantity } } };
}
