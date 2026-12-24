// Covered market streets of Seoul that stand on a mapped street but had no arcade there: Mangwon, Tongin and Yeongcheon markets.
//   line: the middle of the street in game metres [x, z], from the game's own road data (OSM via Overture, ODbL). Which streets are
//   covered, and from where to where, was read off satellite pictures by eye (nothing of them is stored).
//   Tongin, east part: the middle between the house fronts, where public/visit/seochon.js has its counters (the mapped street touches the southern houses).
//   w and eave: width of the roof and height of its lower edge over the ground in metres, judged by eye (추정).
//   stands: share of the shops that put goods stands out into the street (market-stands.js), open: metres along the line where side streets
//   come in, kept free. No car parks under these roofs (추정: closed to cars but for deliveries before
//   opening; the traffic graph does not have these streets).
//   Used by market-arcade-look.js (the roofs), traffic-ext/parked-spots.js and scripts/bake-real-shops.mjs (the ground floors along them are shops wall to wall).
export const LANES = [
  { id: 'mangwon', w: 8.4, eave: 6, stands: .52, open: [37, 57, 77, 101, 134, 154, 178, 217], line: [[-6374, 1006.5], [-6364.8, 1041.3], [-6359.4, 1061.6], [-6348.3, 1104], [-6334.7, 1155.7], [-6329, 1178.2], [-6319.4, 1216.1], [-6311.4, 1247.4]] },
  { id: 'tongin', w: 5.6, eave: 5.2, line: [[-627, -1588.8], [-651.4, -1584.6], [-668.4, -1581.3], [-690.75, -1578.1], [-715, -1575.25], [-734.75, -1572.9], [-750.4, -1570.25], [-757.2, -1569.4], [-772.1, -1574.7], [-794.4, -1575.7], [-817.6, -1576.8]] },
  { id: 'yeongcheon', w: 7.6, eave: 5.6, line: [[-1505, -477], [-1478.1, -452.5], [-1439.4, -417.3], [-1410.2, -389.9], [-1402.9, -385], [-1380.6, -361], [-1367.1, -353.9]] },
];
// Distance from a point to the middle of a lane, Infinity beyond its two ends.
export function laneDistance(x, z, line) {
  let best = Infinity;
  for (let i = 1; i < line.length; i++) {
    const [ax, az] = line[i - 1], dx = line[i][0] - ax, dz = line[i][1] - az, t = ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz);
    if (i === 1 && t < 0 || i === line.length - 1 && t > 1) continue;
    const c = Math.max(0, Math.min(1, t));
    best = Math.min(best, Math.hypot(ax + dx * c - x, az + dz * c - z));
  }
  return best;
}
// The lane cut into straight pieces of about `step` metres: [x, z] of every joint.
export function joints(line, step = 8) {
  const at = [0];
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
  const n = Math.max(1, Math.round(at.at(-1) / step)), out = [];
  for (let k = 0, i = 1; k <= n; k++) {
    const s = at.at(-1) * k / n;
    while (i < line.length - 1 && at[i] < s) i++;
    const t = (s - at[i - 1]) / (at[i] - at[i - 1]);
    out.push([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]);
  }
  return out;
}
