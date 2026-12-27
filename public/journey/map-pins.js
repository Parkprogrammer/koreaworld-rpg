// Each activity can hold one marker on a game's map. The phone keeps its
// own live goal even when another marker is visible.
const maps = new WeakMap();

export function releasePin(map, marker) {
  const pins = maps.get(map), prior = pins?.get(marker);
  if (!prior) return;
  pins.delete(marker);
  // A can finish while B covers it. When B finishes, skip A.
  for (const [other, saved] of pins) if (saved.dest === marker) pins.set(other, prior);
  if (map.dest === marker)
    map.dest = prior.phone && map.phoneGoal !== prior.dest ? null : prior.dest;
}

export function setPin(map, marker, next, explicit = true) {
  if (!explicit && (marker || map.dest) && map.dest !== marker) {
    // Advance a covered tour without taking the map away from its owner.
    if (marker) Object.assign(marker, next);
    return marker;
  }
  if (marker) releasePin(map, marker);
  let pins = maps.get(map);
  if (!pins) maps.set(map, pins = new Map());
  pins.set(next, { dest: map.dest || null, phone: map.dest === map.phoneGoal });
  return map.dest = next;
}
