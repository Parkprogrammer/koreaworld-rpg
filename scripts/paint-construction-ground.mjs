// Bare earth of the building sites outside Seoul: the 10 m ground classes of public/korea/sg_*.bin get "bare soil" (class 9, land cover 12 in the game) inside the
//   outlines that scripts/bake-grounds-construction.mjs keeps. It is seen from far, costs no triangle, no tree or crop of the game stands on it, and
//   public/props/block-yards.js lays none of its guessed car parks there. MEASURED: OpenStreetMap through Overture (ODbL). ESTIMATED: that all of a site is bare.
// Mapped school grounds, courts, plazas, car parks, cemeteries and golf turf keep their class, points on roads, rails and buildings too. Water is never changed.
// Run it again after scripts/build-korea-school-grounds.py, and after the bake. Usage: node scripts/paint-construction-ground.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { keptRings } from './bake-grounds-construction.mjs';
import { isFree } from './lib/grounds/clear.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const [N, CELL, MACRO] = [1600, 10, 16000];
const MAGIC = 0x47534b53;
export const SOIL = 9;
const OVER = new Set([0, 3, 8, 10]);

/** Whole points i of a row at z that lie inside a ring: [from, to] pairs */
function* spans(ring, z) {
  const cuts = [];
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [[ax, az], [bx, bz]] = [ring[i], ring[j]];
    if ((az > z) !== (bz > z)) cuts.push((bx - ax) * (z - az) / (bz - az) + ax);
  }
  cuts.sort((a, b) => a - b);
  for (let i = 0; i + 1 < cuts.length; i += 2) yield [Math.ceil(cuts[i] / CELL), Math.floor(cuts[i + 1] / CELL)];
}

export function paint({ check = false } = {}) {
  const tiles = new Map();
  const counts = { points: 0, changed: 0, soil: 0, 'something else': 0, taken: 0, missing: 0 };
  const tile = k => {
    if (!tiles.has(k)) {
      const file = path.join(ROOT, `public/korea/sg_${k}.bin`);
      const bytes = fs.existsSync(file) ? zlib.inflateRawSync(fs.readFileSync(file)) : null;
      if (bytes && (bytes.readUInt32LE(0) !== MAGIC || bytes.length !== 8 + N * N)) throw Error(file);
      tiles.set(k, { file, bytes, changed: false });
    }
    return tiles.get(k);
  };
  const point = (i, j) => {
    const [gx, gz] = [i, j].map(q => Math.floor(q * CELL / MACRO));
    const t = tile(gx + '_' + gz);
    counts.points++;
    if (!t.bytes) {
      counts.missing++;
      return;
    }
    const o = 8 + (j - gz * N) * N + i - gx * N;
    if (t.bytes[o] === SOIL) counts.soil++;
    else if (!OVER.has(t.bytes[o])) counts['something else']++;
    else if (!isFree(i * CELL, j * CELL, 0)) counts.taken++;
    else {
      t.bytes[o] = SOIL;
      t.changed = true;
      counts.changed++;
    }
  };
  for (const ring of keptRings()) {
    const zs = ring.map(p => p[1]);
    for (let j = Math.ceil(Math.min(...zs) / CELL); j * CELL < Math.max(...zs); j++) {
      for (const [a, b] of spans(ring, j * CELL + .01)) for (let i = a; i <= b; i++) point(i, j);
    }
  }
  const changed = [...tiles.values()].filter(t => t.changed);
  if (!check) for (const t of changed) fs.writeFileSync(t.file, zlib.deflateRawSync(t.bytes, { level: 9 }));
  return { ...counts, tiles: changed.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const check = process.argv.includes('--check');
  const counts = paint({ check });
  console.log(`[construction-ground] ${check ? 'still to paint' : 'painted'}`, counts);
  if (check && counts.changed) throw Error('run node scripts/paint-construction-ground.mjs');
}
