// Bare granite on the mountains of the regions: where satellites see rock, the wood goes and the ground stands up as crags and fins that the 30 m elevation
//   model smooths away. Works on the heights and cover of a terrain tile (app-ext/korea-stream.js), so it costs no draw and no triangle.
// Sources: rock on a 10 m grid from Copernicus Sentinel-2, lower beside mapped paths (OpenStreetMap, ODbL): scripts/nature/crags.py.
//   ESTIMATED: how far a crag rises (about 8 m, up to 40 m in the middle of a great face), its notches.
import { hash } from './kit.js';
const { min, max, floor, sqrt } = Math;
/** name: tiles (1 km) from tx0, tz0 to tx1, tz1 */
export const PLACES = { wolchulsan: [-28, 307, -21, 313] };
export const place = (tx, tz) => Object.keys(PLACES).find(k => { const [a, b, c, d] = PLACES[k]; return tx >= a && tz >= b && tx <= c && tz <= d; });
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
/** { x, z, nx, nz, low, rise: metres each cell stands up, kind: cover, 12 bare rock, 5 low growth round it (few trees), 0 as it was } */
export function decode(d) {
  const { nx, nz } = d, s = new Float32Array(nx * nz), rise = new Float32Array(nx * nz), kind = new Uint8Array(nx * nz);
  for (let i = 0; i < d.rock.length; i++) { const v = ABC.indexOf(d.rock[i]); s[i * 2] = (v >> 3) / 7; s[i * 2 + 1] = (v & 7) / 7; }
  const at = (i, j) => s[min(nz - 1, max(0, j)) * nx + min(nx - 1, max(0, i))];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const q = j * nx + i, v = s[q]; let round = 0; for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) round += at(i + a, j + b);
    round /= 25; // how much rock lies round it: 1 in the middle of a great face
    kind[q] = v > .15 ? 12 : round > .06 && hash(i, j, 7) < .3 + round * 2 ? 5 : 0;
    if (v) rise[q] = sqrt(v) * (8 + 26 * round) * (.55 + .9 * hash(floor(d.x / 10) + i, floor(d.z / 10) + j, 23));
  }
  return { ...d, rise, kind };
}
/** Heights and cover of a terrain tile, changed in place. Water, towns and fields keep theirs. */
export function paint(D, x0, z0, n, cell, heights, cover) {
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = (x0 + i * cell - D.x) / 10, b = (z0 + j * cell - D.z) / 10, q = j * n + i, k = cover[q]; if (a < 0 || b < 0 || a >= D.nx || b >= D.nz || heights[q] < D.low || k !== 1 && k !== 2 && k !== 12) continue;
    const p = floor(b) * D.nx + floor(a); heights[q] += D.rise[p]; if (D.kind[p]) cover[q] = D.kind[p];
  }
}
const got = {};
/** Rock of a place, read once; null when it cannot be read (asked again with the next tile) */
export const load = k => got[k] ||= fetch(new URL(`../data/nature/crags-${k}.json`, import.meta.url)).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(decode).catch(() => { got[k] = null; return null; });
