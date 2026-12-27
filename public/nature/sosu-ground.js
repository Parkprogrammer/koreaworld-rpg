// The court of the Sosu Museum, Yeongju, and the terrace of the Gyeongnyeomjeong pavilion of Sosuseowon above the stream. Both are level in
//   photographs; the 30 m elevation model tilts the court by 7 m over its 60 m and lets the bank run through the pavilion.
//   Pure functions on world metres. app-ext/korea-stream.js calls paint() for this one terrain tile, scripts/lib/yeongju-houses.mjs uses level()
//   so that the model stands on the same ground. ESTIMATED: the level (the middle of the slope) and the width of the banks around it.
const { min, max, hypot } = Math;
export const COURT = { x: 141573.8, z: 71103.2, a: 19, b: 27, y: 234.6, bank: 14 }, TERRACE = { x: 141375.8, z: 71225, a: 5, b: 5.5, y: 229.2, bank: 5 };
/** Ground height at a world place, from the height h of the elevation model */
export function level(x, z, h) {
  for (const p of [COURT, TERRACE]) { const t = min(1, hypot(max(0, Math.abs(x - p.x) - p.a), max(0, Math.abs(z - p.z) - p.b)) / p.bank); h = p.y + (h - p.y) * t * t * (3 - 2 * t); }
  return h;
}
export const near = (tx, tz) => tx === 141 && tz === 71;
export function paint(x0, z0, n, cell, heights) {
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) heights[j * n + i] = level(x0 + i * cell, z0 + j * cell, heights[j * n + i]);
}
