// Check the real audit commands, including the dynamically imported canopy.
// A successful process with zero checked tiles used to mask the omission.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { WORKER_TABLES } from '../src/worker-tables.js';

const [x, z] = WORKER_TABLES[17][6][0];
const root = fileURLToPath(new URL('../', import.meta.url));
const folder = mkdtempSync(join(tmpdir(), 'KOOP station audit '));
const read = f => JSON.parse(readFileSync(join(folder, f), 'utf8'));
const run = (file, ...args) => execFileSync(process.execPath, [file, ...args], {
  cwd: root, encoding: 'utf8', env: { ...process.env, A5CT_OUT: folder },
});
try {
  for (const [name, script] of [['road-terrain', 'scripts/audit-road-terrain.mjs'], ['road-barriers', 'scripts/audit-road-barriers.mjs']]) {
    run(script, '--chunks=' + x + ',' + z, '--json=' + join(folder, name + '.json'));
    const { sum } = read(name + '.json');
    assert.equal(sum.chunks, 1, name);
    if (name === 'road-terrain') assert.ok(sum.roadTris > 0, 'station road mesh was not examined');
  }
  const station = 'c_' + x + '_' + z;
  const buildings = 'scripts/audit-building-defects.mjs';
  run(buildings, '--threads', '1', '--chunks', 'c_' + (x - 1) + '_' + z + ',' + station);
  const { meta } = read('defects.json');
  assert.deepEqual(meta.errors, []);
  assert.equal(meta.ok, 2);
  assert.ok(meta.tris > 0 && meta.buildings > 0);
  // A failed chunk must leave the report useful and fail the command.
  assert.throws(() => run(buildings, '--threads', '1', '--chunks', 'c_90000_90000,' + station),
    e => e.status === 1);
  const partial = read('defects.json').meta;
  assert.equal(partial.ok, 1);
  assert.deepEqual(partial.errors.map(([key]) => key), ['c_90000_90000']);
  console.log('[PASS] Station roads, barriers and building faces measured after a neighbouring tile');
} finally {
  rmSync(folder, { recursive: true, force: true });
}
