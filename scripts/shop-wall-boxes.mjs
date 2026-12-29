// Generate only the model bounds that can stop a shop sign from following
// its window band. A worker must not read the landmark catalogue or decode
// other buildings to decide about a single tile.
import fs from 'node:fs';
import './lib/world-static.mjs';
import { SEOUL_HERO_LANDMARKS, SEOUL_ORIGIN as O, heroLandmarkExclusion } from '../src/districts.js';
import { decodeChunk } from '../src/chunk-decode.js';
import { WALL_REACH } from '../public/props-ext/storefronts.js';
import SIGNS from '../public/data/sign-brands.json' with { type: 'json' };
import MANIFEST from '../public/chunks/manifest.json' with { type: 'json' };
import REAL_SHOPS from '../data/real-shops.json' with { type: 'json' };

function extent(p, margin) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  for (let i = 0; i < p.length; i += 2) {
    a = Math.min(a, p[i]); c = Math.max(c, p[i]);
    b = Math.min(b, p[i + 1]); d = Math.max(d, p[i + 1]);
  }
  return [a - margin, b - margin, c + margin, d + margin];
}

// The sign planner tests the model centre against a tile, then checks
// individual points along the board. Round the bounds outwards. Shops just
// outside a curved or irregular model can keep their original window pitch.
export function shopWallBoxes() {
  const byTile = new Map(), used = new Set();
  function reserve(x, z, reach, [a, b, c, d]) {
    if (![x, z, a, b, c, d].every(Number.isFinite) || c < a || d < b)
      throw Error('Invalid model bounds near ' + x + ',' + z);
    const box = [Math.floor(a), Math.floor(b), Math.ceil(c), Math.ceil(d)];
    for (let i = Math.floor((x - reach) / 500); i <= Math.floor((x + reach) / 500); i++)
      for (let j = Math.floor((z - reach) / 500); j <= Math.floor((z + reach) / 500); j++) {
        const key = i + ',' + j;
        if (!REAL_SHOPS[key] || Math.abs(x - i * 500 - 250) > reach || Math.abs(z - j * 500 - 250) > reach) continue;
        if (!byTile.has(key)) byTile.set(key, []);
        byTile.get(key).push(box);
      }
  }
  const square = (x, z, r) => [x - r, z - r, x + r, z + r];
  for (const l of SEOUL_HERO_LANDMARKS) {
    const e = heroLandmarkExclusion(l, lon => (lon - O.lon) * O.kx, lat => (O.lat - lat) * O.kz);
    if (!e) continue;
    const { x, z, r, poly, margin } = e;
    reserve(x, z, 450, poly ? extent(poly, margin) : square(x, z, r));
  }
  const models = SIGNS.look.models;
  for (let i = 0; i < models.length; i += 3) {
    const x = models[i], z = models[i + 1];
    reserve(x, z, 400, square(x, z, models[i + 2]));
  }
  for (const [key, boxes] of byTile) {
    const bytes = fs.readFileSync(new URL('../public/chunks/' + MANIFEST.chunks[key].file, import.meta.url));
    const tile = decodeChunk(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length));
    for (const { k, pts } of tile.buildings) {
      if (k !== 3) continue;
      const [x, z, u, v] = extent(pts, WALL_REACH + .1);
      for (const box of boxes) if (x <= box[2] && u >= box[0] && z <= box[3] && v >= box[1]) used.add(box);
    }
  }
  return [...used].sort(([a, b, c, d], [x, z, u, v]) => a - x || b - z || c - u || d - v);
}
