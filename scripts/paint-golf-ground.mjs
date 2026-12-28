// Ground of the golf courses outside Seoul: the 10 m ground classes of public/korea/sg_*.bin inside the outlines of data/grounds/golf.json.gz and MARGIN round them, so that
//   the turf is seen from far, costs no triangle, and no tree of the game stands on it. MEASURED: OpenStreetMap through Overture (ODbL). ESTIMATED: the margin.
//   Mown (fairways, greens, tees, bunkers, ponds, ranges): class 36, which the game draws as land cover 32, lawn without trees (it reads classes from 20 on as cover + 4).
//   Rough: class 3, land cover 5, darker grass with a tree here and there. Where both lie, the mown turf wins.
// Mapped school grounds, courts, plazas, car parks and cemeteries keep their class, points on roads, rails and buildings too. Water is never changed: the game skips these classes there.
// Run it again after scripts/build-korea-school-grounds.py. Usage: node scripts/paint-golf-ground.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { shapes } from './bake-grounds-golf.mjs';
import { isFree } from './lib/grounds/clear.mjs';
import { gapTo } from './lib/grounds/golf/outline.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const [N, CELL, MACRO] = [1600, 10, 16000];
const MAGIC = 0x47534b53;
export const MOWN = 36;
export const ROUGH = 3;
const OVER = { [MOWN]: new Set([0, 3, 8, 10]), [ROUGH]: new Set([0, 8, 10]) };
/** Trees of the game stand up to 7 m off their point each way, 10 m in all */
export const MARGIN = { fairway: 10, green: 10, tee: 10, bunker: 10, driving_range: 0, water: 0, rough: 0 };

/** Points of the ground to paint: Map 'i,j' -> class, with x = 10 i, z = 10 j */
export function points() {
  const { by } = shapes();
  const out = new Map();
  for (const [kind, margin] of Object.entries(MARGIN)) {
    const v = kind === 'rough' ? ROUGH : MOWN;
    for (const { points: P } of by[kind]) {
      const [xs, zs] = [0, 1].map(k => P.map(p => p[k]));
      const [i1, j1] = [xs, zs].map(a => Math.floor((Math.max(...a) + margin) / CELL));
      for (let i = Math.ceil((Math.min(...xs) - margin) / CELL); i <= i1; i++) {
        for (let j = Math.ceil((Math.min(...zs) - margin) / CELL); j <= j1; j++) {
          const k = i + ',' + j;
          if (!out.has(k) && gapTo(i * CELL, j * CELL, P) <= margin) out.set(k, v);
        }
      }
    }
  }
  return out;
}

export function paint({ check = false } = {}) {
  const tiles = new Map();
  const counts = { mown: 0, rough: 0, changed: 0, 'something else': 0, taken: 0, missing: 0 };
  const tile = k => {
    if (!tiles.has(k)) {
      const file = path.join(ROOT, `public/korea/sg_${k}.bin`);
      const bytes = fs.existsSync(file) ? zlib.inflateRawSync(fs.readFileSync(file)) : null;
      if (bytes && (bytes.readUInt32LE(0) !== MAGIC || bytes.length !== 8 + N * N)) throw Error(file);
      tiles.set(k, { file, bytes, changed: false });
    }
    return tiles.get(k);
  };
  for (const [k, v] of points()) {
    const [i, j] = k.split(',').map(Number);
    const [gx, gz] = [i, j].map(q => Math.floor(q * CELL / MACRO));
    const t = tile(gx + '_' + gz);
    if (!t.bytes) counts.missing++;
    else if (!isFree(i * CELL, j * CELL, 0)) counts.taken++;
    else {
      const o = 8 + (j - gz * N) * N + i - gx * N;
      const old = t.bytes[o];
      if (old !== v && !OVER[v].has(old)) counts['something else']++;
      else counts[v === MOWN ? 'mown' : 'rough']++;
      if (!OVER[v].has(old)) continue;
      t.bytes[o] = v;
      t.changed = true;
      counts.changed++;
    }
  }
  const changed = [...tiles.values()].filter(t => t.changed);
  if (!check) for (const t of changed) fs.writeFileSync(t.file, zlib.deflateRawSync(t.bytes, { level: 9 }));
  return { ...counts, tiles: changed.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const counts = paint({ check });
  console.log(`[golf-ground] ${check ? 'still to paint' : 'painted'}`, counts);
  if (check && counts.changed) throw Error('run node scripts/paint-golf-ground.mjs');
}
