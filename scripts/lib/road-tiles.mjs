// Offline Seoul audits use the same structures, neighbouring chunks and
// terrain tile selection as the street renderer. The grader supplies its
// current in-memory heights on each pass, before any files are written.
import { existsSync, readFileSync } from 'node:fs';
import { chunkTerrainOffsets } from '../../src/streamer.js';
import { nearBuilder } from './near-builder.mjs';

const base = new URL('../../public/', import.meta.url);
function read(name) {
  const path = new URL(name, base);
  if (!existsSync(path)) return null;
  const b = readFileSync(path);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}
const chunkFile = (x, z) => read('chunks/c_' + x + '_' + z + '.bin');
const terrainFile = (x, z) => read('chunks/height_' + x + '_' + z + '.bin');

export async function roadTiles(manifest, overview, hanBridges, {
  lod = 'near', chunk = chunkFile, terrain = terrainFile,
} = {}) {
  const structs = read('data/road-structures.bin');
  if (!structs) throw Error('Missing road structures');
  const build = await nearBuilder(manifest.grid, overview, {
    hanBridges, structs, sm: new URL('structs/road-structs.js', base).href,
  });
  return (tx, tz) => {
    const key = tx + ',' + tz, buffer = chunk(tx, tz);
    if (!buffer) {
      if (manifest.chunks[key]) throw Error('Missing road chunk ' + key);
      return null;
    }
    const nbBufs = [];
    if (lod === 'near') for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      if (!a && !b) continue;
      const neighbour = chunk(tx + a, tz + b);
      if (neighbour) nbBufs.push(neighbour);
    }
    const [dem, ...extra] = chunkTerrainOffsets(tx, tz, manifest.chunks[key]?.reach)
      .map(([a, b]) => terrain((tx >> 1) + a, (tz >> 1) + b));
    return build(key, buffer, dem, { lod, extraDemBufs: extra.filter(Boolean), nbBufs });
  };
}
