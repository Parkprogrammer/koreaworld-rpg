// The bare earth of the building sites painted into the ground classes: up to date, off roads and buildings, and drawn as soil without trees
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { WORKER_TABLES } from '../src/worker-tables.js';
import { SOIL, paint } from '../scripts/paint-construction-ground.mjs';

const now = paint({ check: true });
assert.equal(now.changed, 0, 'run node scripts/paint-construction-ground.mjs');
assert(now.soil > 500000, JSON.stringify(now));
assert(now.soil > .8 * (now.points - now.missing), 'most of the ground of a site is bare');
assert(now.missing < now.points * .05, `${now.missing} points without a tile`);

// class 9 is drawn as land cover 12, bare soil, where the game plants nothing
const stream = fs.readFileSync(new URL('../public/app-ext/korea-stream.js', import.meta.url), 'utf8');
const cover = stream.match(/SG_COV\s*=\s*\[([^\]]+)\]/)[1].split(',').map(Number);
assert.equal(cover[SOIL], 12);
const trees = WORKER_TABLES.find(t => Array.isArray(t) && t[4]?.[1] === 2.8)[4];
assert(!trees[12], 'no trees on bare soil');
console.log(`[PASS] construction ground: ${JSON.stringify(now)}`);
