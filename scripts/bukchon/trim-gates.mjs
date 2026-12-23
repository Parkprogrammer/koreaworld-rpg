#!/usr/bin/env node
// Loose gate props (bake slot "hanok-gate") from before the houses had gates of their own. In Bukchon they doubled up with the new gates
// and often stood in the lane. Removes the rows within 25 m of a house in data/palaces/bukchon, the rest of bake.json stays as it is.
// Usage: node scripts/bukchon/trim-gates.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { FILES } from '../bake-props.mjs';
import { AREAS, load } from './build.mjs';
import { ROOT, building, segDist } from './site.mjs';

const SLOT = FILES.indexOf('hanok-gate'), NEAR = 25;
const houses = Object.keys(AREAS).flatMap(a => Object.keys(load(a).houses)).map(k => building(k).pts);
const near = (x, z) => houses.some(P => Math.abs(P[0][0] - x) < 90 && Math.abs(P[0][1] - z) < 90 && P.some((p, i) => segDist(x, z, p, P[(i + 1) % P.length]) < NEAR));
const drop = r => r[0] === SLOT && near(r[1], r[3]);
// Edited in place: a full bakeSlot() would also move props in the rest of Seoul
const DIR = path.join(ROOT, 'public/chunks'), check = process.argv.includes('--check'); let gone = 0;
for (const f of fs.readdirSync(DIR).filter(f => /^bake(_-?\d+_-?\d+)?\.json$/.test(f))) {
  const file = path.join(DIR, f), rows = JSON.parse(fs.readFileSync(file, 'utf8')), keep = rows.filter(r => !drop(r));
  if (keep.length === rows.length) continue;
  if (f === 'bake.json') gone = rows.length - keep.length;
  if (check) { console.error(`[gates] ${f} still holds ${rows.length - keep.length} old gates: run node scripts/bukchon/trim-gates.mjs`); process.exitCode = 1; } else fs.writeFileSync(file, JSON.stringify(keep));
}
console.log(`[gates] ${gone} old gates beside a Bukchon house${check ? '' : ' removed'}`);
