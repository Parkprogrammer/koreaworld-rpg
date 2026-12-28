// A green board at the roadside outside Seoul: the exit board of an interchange (destinations, junction name, exit number or
// the distance left) or a direction board (destinations only). Drawn into the builder of sign-plates.js, so the boards share
// the mesh and the draw of the route number signs. The wording comes from the tile. The size of the board, the height of the
// letters and the two posts follow the look of Korean expressway signs and are estimates.
const GREEN = [.02, .32, .16], WHITE = [.95, .95, .94], BACK = [.44, .45, .46];
export const HALF = 2.1;
const FOOT = 2.6, PAD = .28, GAP = .16;
const rect = (w, h) => [[-w, h], [w, h], [w, -h], [-w, -h]];

// What the board reads, top to bottom: [text, letter height in m]
export function boardLines({ name, ref, dest, km }) {
  if (!name) return dest.slice(0, 3).map(d => [d, .58]);
  const last = km ? km + ' km' : ref ? ref + '번 출구' : '출구';
  return [...(dest.length ? [[dest.join('  '), .58]] : []), [name, dest.length ? .46 : .58], [last, .4]];
}
export const boardHeight = lines => lines.reduce((s, l) => s + l[1] + GAP, PAD * 2 - GAP);

// centre of the board beside the road (right of the travel direction). The bake keeps this strip clear of other roads.
export const beside = hw => Math.min(14, hw) + 1 + HALF;

// B: signPlates builder. row: a board of codec.js. ground(x, z): height of the road there. earth(x, z): height of the terrain
export function board(B, row, ground, earth) {
  const { x, z, ux, uz, hw } = row, rx = -uz, rz = ux, lines = boardLines(row), H = boardHeight(lines);
  const off = beside(hw), cx = x + rx * off, cz = z + rz * off, gy = ground(x, z), mid = gy + FOOT + H / 2;
  // down an embankment the posts reach the slope. Further below is a deck, and they stand at its edge
  const drop = gy - earth(cx, cz), foot = drop > 0 && drop < 6 ? gy - drop : gy;
  // the face looks at the driver coming up the road
  const at = { x: cx, z: cz, nx: -ux, nz: -uz };
  for (const s of [-1, 1]) B.post(cx + rx * s * (HALF - .5) + ux * .12, cz + rz * s * (HALF - .5) + uz * .12, foot, gy + FOOT + H, .09);
  B.plate(at, mid, -.03, rect(HALF + .06, H / 2 + .06), BACK, true);
  B.plate(at, mid, 0, rect(HALF + .06, H / 2 + .06), WHITE);
  B.plate(at, mid, .012, rect(HALF, H / 2), GREEN);
  let y = mid + H / 2 - PAD;
  for (const [text, h] of lines) { y -= h; B.text(at, y, .03, text, HALF - .22, h, WHITE); y -= GAP; }
}
