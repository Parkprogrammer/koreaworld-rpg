// Heights of the ground from the elevation tiles of the running game (AWS elevation-tiles-prod, Terrarium, zoom 14, public data gathered by Mapzen: SRTM, GMTED and
// others), read at points of the game's own grid, for the scripts that store them for the bakes. Needs the network.
import { PNG } from 'pngjs';
import { O } from '../korea-cells.mjs';

export const SOURCE = 'Terrain Tiles on AWS Open Data (Mapzen; SRTM, GMTED2010, ETOPO1 and others)';
const TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/14/';
const WORLD = 2 ** 14 * 256; // pixels round the earth
const KEEP = 24; // tiles

const tiles = new Map();
async function tile(tx, ty) {
  const k = `${tx}/${ty}`;
  if (tiles.has(k)) return tiles.get(k);
  for (let go = 0; ; go++) {
    const r = await fetch(TILES + k + '.png').catch(() => null);
    if (r?.ok) {
      const { data } = PNG.sync.read(Buffer.from(await r.arrayBuffer()));
      tiles.set(k, data);
      break;
    }
    if (go === 4) throw new Error('no tile ' + k);
    await new Promise(done => setTimeout(done, 1000 * 2 ** go));
  }
  if (tiles.size > KEEP) tiles.delete(tiles.keys().next().value);
  return tiles.get(k);
}

async function pixel(px, py) {
  const d = await tile(px >> 8, py >> 8);
  const o = ((py & 255) * 256 + (px & 255)) * 4;
  return d[o] * 256 + d[o + 1] + d[o + 2] / 256 - 32768;
}

/** Height at a place of the game, between the four pixels round it */
export async function height(x, z) {
  const [lon, lat] = [O.lon + x / O.kx, (O.lat - z / O.kz) * Math.PI / 180];
  const px = (lon + 180) / 360 * WORLD - .5;
  const py = (1 - Math.asinh(Math.tan(lat)) / Math.PI) / 2 * WORLD - .5;
  const [i, j] = [Math.floor(px), Math.floor(py)];
  const [a, b] = [px - i, py - j];
  const [p, q, r, s] = [await pixel(i, j), await pixel(i + 1, j), await pixel(i, j + 1), await pixel(i + 1, j + 1)];
  return (p * (1 - a) + q * a) * (1 - b) + (r * (1 - a) + s * a) * b;
}

/** A row of relief.json.gz for the box round a shape: [step, i0, j0, wide, heights ...], the first as it is and each other one as the difference to the one before */
export async function reliefRow(points, step, unit) {
  const [xs, zs] = [0, 1].map(k => points.map(p => p[k] / step));
  const [i0, i1, j0, j1] = [Math.floor(Math.min(...xs)) - 1, Math.ceil(Math.max(...xs)) + 1, Math.floor(Math.min(...zs)) - 1, Math.ceil(Math.max(...zs)) + 1];
  const row = [step, i0, j0, i1 - i0 + 1];
  let last = 0;
  for (let j = j0; j <= j1; j++) {
    for (let i = i0; i <= i1; i++) {
      const h = Math.round(await height(i * step, j * step) / unit);
      row.push(h - last);
      last = h;
    }
  }
  return row;
}
