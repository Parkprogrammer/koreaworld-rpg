// Exercise the real Seoul overview index, including the rows shared with regional tiles.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene } from 'three';
import { decodeTerrainOverview, TERRAIN_TILE_SIZE as tile } from '../src/chunk-format.js';
import { buildTerrainOverview, initTerrainOverview, setOvMask, setStreamerShaders } from '../src/streamer.js';

const read = name => readFileSync(new URL('../public/' + name, import.meta.url));
const { grid, terrain } = JSON.parse(read('chunks/manifest.json'));
const data = new Uint8Array(read(terrain.overview)).buffer;
const { x0, z0, nx, nz, cell } = decodeTerrainOverview(data);
setStreamerShaders(JSON.parse(read('data/streamer-shaders.json')));
initTerrainOverview(grid, data);
const { mesh } = buildTerrainOverview(new Scene());
const index = mesh.geometry.index, original = index.array.slice();
const west = x0 / tile, north = z0 / tile;
const east = (x0 + (nx - 1) * cell) / tile, south = (z0 + (nz - 1) * cell) / tile;
const side = tile / cell;
assert.ok([west, north, east, south, side].every(Number.isInteger));
assert.equal(index.count, (nx - 1) * (nz - 1) * 6);

function outside(tiles) {
  const before = index.array.slice(), version = index.version;
  index.clearUpdateRanges();
  const changed = () => index.array.reduce((n, value, i) => n + (value !== before[i]), 0);
  for (const [tx, tz] of tiles) setOvMask(tx, tz, true);
  const hidden = changed();
  for (const [tx, tz] of tiles) setOvMask(tx, tz, false);
  assert.deepEqual({ hidden, afterEviction: changed() }, { hidden: 0, afterEviction: 0 });
  assert.equal(index.version, version, 'off-map tiles must not trigger a full index upload');
  assert.equal(index.updateRanges.length, 0, 'no zero-length or negative GL ranges');
}

// (-22,-16) used to call fill(0, 0, -60), erasing almost the entire overview.
// A second west tile then overwrote the backup at the same offset.
outside([[west - 2, north], [west - 3, north]]);
outside([[west - 1, 0], [east, 0], [east + 1, 0], [0, north - 1], [0, south]]);

for (const [tx, tz] of [[west, north], [0, 0], [east - 1, south - 1]]) {
  const expected = original.slice(), ranges = [];
  for (let row = 0; row < side; row++) {
    const start = (((tz - north) * side + row) * (nx - 1) + (tx - west) * side) * 6;
    ranges.push({ start, count: side * 6 });
    expected.fill(0, start, start + side * 6);
  }
  index.clearUpdateRanges();
  for (const on of [true, false]) {
    const version = index.version;
    setOvMask(tx, tz, on);
    setOvMask(tx, tz, on);
    assert.equal(index.version, version + 1, 'the rendered overview must update exactly once');
    assert.deepEqual(index.updateRanges, ranges, 'only the selected tile rows should be uploaded once');
    const target = on ? expected : original;
    assert.ok(index.array.every((value, i) => value === target[i]), `wrong terrain after mask(${tx},${tz},${on})`);
    // The tile across the western boundary shares a row start with a valid tile.
    outside([[west - 1, tz], [west - 2, tz]]);
  }
}
console.log('[PASS] Seoul HDEO masks stay inside their tile and restore every index after regional evictions');
