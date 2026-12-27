// Order is part of the mask stored by scripts/regional-bus-guide/cells.mjs.
export const REGIONS = [
  'gangwon', 'gyeonggi-north', 'gyeonggi-south', 'chungcheong',
  'gyeongbuk', 'gyeongnam', 'jeolla', 'jeju'
];
const TILE = 8000;
export const WALK = 1200;
export const MAX_FILES = 4;

// Include a small margin for coordinates rounded to the nearest decimetre.
function cells(grid, [, , , x, z]) {
  const near = [];
  const r = WALK + 1;
  for (let u = Math.floor((x - r) / TILE); u <= Math.floor((x + r) / TILE); u++) {
    for (let v = Math.floor((z - r) / TILE); v <= Math.floor((z + r) / TILE); v++) {
      const key = u + '_' + v;
      const mask = grid[key];
      if (mask === undefined) continue;
      if (!Number.isInteger(mask) || mask < 1 || mask > 255) throw Error('Invalid bus coverage');
      const gap = Math.hypot(Math.max(0, u * TILE - x, x - (u + 1) * TILE),
        Math.max(0, v * TILE - z, z - (v + 1) * TILE));
      if (gap <= r) near.push({ key, mask, gap });
    }
  }
  return near;
}

// Only a common operating region can give a through ride. Reserve both
// files of a useful pair before trying the next pair at a boundary.
export function planTiles({ v, grid }, a, b) {
  if (v !== 1 || !grid || typeof grid !== 'object' || Array.isArray(grid)) throw Error('Invalid bus grid');
  const left = cells(grid, a), right = cells(grid, b);
  const pairs = [];
  for (const x of left) for (const y of right) {
    const shared = x.mask & y.mask;
    REGIONS.forEach((region, bit) => {
      if (shared & (1 << bit)) pairs.push({ region, a: x.key, b: y.key, score: x.gap + y.gap });
    });
  }
  pairs.sort((x, y) => x.score - y.score);
  const files = new Map();
  let partial = false;
  for (const { region, a, b } of pairs) {
    const keys = a === b ? [a] : [a, b];
    const missing = keys.filter(key => !files.has(region + '/' + key));
    if (missing.length + files.size > MAX_FILES) {
      partial = true;
      continue;
    }
    for (const key of missing) files.set(region + '/' + key, { region, key });
  }
  return { files: [...files.values()], partial };
}
