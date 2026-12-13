// Waiting for a walk signal and crossing on green are separate movement states.
export const canStop = a => !(a.ab || a.kdT || a.xg || a._crossWalk);

// Same slope allowance as the pavement approach. Planar simulations omit y.
export function sameLevel(a,b) {
  if (a.y == null || b.y == null) return true;
  const rise = Math.abs(a.y - b.y);
  return rise <= .45 || rise <= .45 + .15 * Math.hypot(a.x-b.x,a.z-b.z);
}

// IDs are from the synthetic census. A shared building does not identify a household or employer.
export function censusTie(a, b) {
  if (a?.pop !== 'census' || b?.pop !== 'census' || a.agent === b.agent) return 0;
  if (a.household_id > 0 && a.household_id === b.household_id) return 'fam';
  if (a.school_id && a.school_id === b.school_id) return 'sch';
  if (a.workplace_id > 0 && a.workplace_id === b.workplace_id) return 'cow';
  return a.home_building_id > 0 && a.home_building_id === b.home_building_id ? 'nb' : 0;
}

const known = new Set(['fam','sch','cow','colleague','friend']);
export const tipKind = kind => known.has(kind) ? kind : 'nb';

// Sharing a school, workplace or building does not establish personal trust.
export const closeTie = tie => tie === 'fam' || tie === 'friend' || tie === 'colleague';

function namedTie(a,b) {
  return a.rel?.find(r => r[0] === b.uuid)?.[1];
}

export function introductionTie(a,b) {
  if (a.sim?.pop === 'census' || b.sim?.pop === 'census')
    return censusTie(a.sim,b.sim) || 'nb';
  const tie = namedTie(a,b) || namedTie(b,a);
  return tie === 'c' ? 'colleague' : tie === 'f' ? 'friend' : 'nb';
}
