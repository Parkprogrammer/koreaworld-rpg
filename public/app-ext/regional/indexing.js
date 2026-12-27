// Shared with the offline compiler. Keep digits, discard spaces and
// punctuation so a name can be entered with or without separators.
export const compact = name => name.normalize('NFC').toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
export const MAX_ROWS = 640;
export const PAGE_BYTES = 32768;
export const MAX_PAGES = 3;

export function boxDistance([left, top, right, bottom], { x, z }) {
  return Math.hypot(Math.max(left - x, 0, x - right), Math.max(top - z, 0, z - bottom));
}

export function spatialPlan(boxes, position) {
  return boxes.map((box, page) => ({ page, distance: boxDistance(box, position) }))
    .sort((a, b) => a.distance - b.distance);
}

// Repeated names can straddle a leaf boundary. Seek by the last key
// instead of the first one, so both copies remain reachable.
export function namePlan(ranges, prefix) {
  if (!prefix) return [];
  const pages = [];
  const limit = prefix + '\uffff';
  for (let i = 0; i < ranges.length; i++) {
    const [first, last] = ranges[i];
    if (first > limit) break;
    if (last >= prefix) pages.push({ page: i });
  }
  return pages;
}
