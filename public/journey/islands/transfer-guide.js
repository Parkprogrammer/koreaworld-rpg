// Land legs represent the short road connection between island calls.
// Keep the stop identity explicit so the return panel can tell the traveller
// where to get off before following the connecting bus.
export function alightingGuide(line) {
  if (!line?.land || typeof line.to !== 'string' || !line.to) return null;
  return Object.freeze({ kind: 'bus', stop: line.to });
}

export function alightingGuides(legs) {
  if (!Array.isArray(legs)) return [];
  return legs.map(alightingGuide).filter(Boolean);
}
