// Waiting for a walk signal and crossing on green are separate movement states.
export const canStop = a => !(a.ab || a.kdT || a.xg || a._crossWalk);

// Both census and local cast members can be drawn by the crowd renderer.
// Only an unoccupied adult on a break may pause for a conversation.
const localBreaks = ['park_leisure','social_chat','errand_shop','lunch_local','cafe_break'];
export function canPauseForChat(a, partner) {
  const n = a.npc;
  return canStop(a) && n?.age >= 19 && !n.syntheticChildCompanion && !!n.uuid &&
    (n.uuid.startsWith('census:') || (n.plan?.length && n.anchors?.home)) &&
    !(a.st || a.sit || a._escort || a.cmp || a._cp || a._rd || a.hl ||
      (a.talkT > 0 && (!partner || a.w !== partner)) || a.grT > 0 || a.specT > 0 || a.dgT > 0) &&
    localBreaks.includes(a.activity);
}

// Do not ask either person to wait in traffic, or through the gap between
// two kerbs. Indoor and plaza surfaces need not have a pavement triangle.
export function clearForChat(a, p, coll) {
  return !coll?.kindAt || coll.kindAt(p.x,p.z,true) !== 1 &&
    coll.kindAt(a.x,a.z,true) !== 1 && coll.kindAt((a.x+p.x)/2,(a.z+p.z)/2,true) !== 1;
}

// A schedule boundary can fall between two lines. Keep only the actual
// person in earshot, never another actor with the same UUID or a phone contact.
export function inConversation(a, p, selected, paved) {
  if (!p || !a.npc?.uuid) return false;
  const manual = a.npc === selected, auto = a.w === p && a.talkT > 0;
  if (!(manual || auto) || !canStop(a) || a.st || a.sit || a.hl || a.cmp || a._escort ||
      a.npc.syntheticChildCompanion || !sameLevel(a,p) ||
      Math.hypot(a.x-p.x,a.z-p.z) > (manual ? 4.5 : 2.6)) return false;
  return !a.isCrowd || canPauseForChat(a,p) && paved(a.x,a.z);
}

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

// A short opportunity to check on the person you just bumped into. Both clocks
// are simulation seconds. A streamed replacement must not inherit the button.
export function canApologize(contact, a, p, now) {
  return !!(a && p && contact && a.npc?.uuid === contact.id && a.bkT === contact.hit &&
    now >= contact.hit && now - contact.hit < 7 && a.npc.age >= 19 &&
    !a.hl && !a.sit && canStop(a) && sameLevel(a,p) &&
    Math.hypot(a.x - p.x, a.z - p.z) <= 4.5);
}

// A bump isn't a way to make a friend. An apology can undo only this loss.
// Remember it on this exact deed, never over a newer or protected memory.
export function settleBump(contact, deed, affinity) {
  const after = affinity === contact.after ? contact.before : affinity;
  const record = deed?.[0] === 'b' && !deed[1] && deed[2] === contact.stamp
    ? ['b', 'sorry', deed[2]] : null;
  return { affinity:after, record };
}
