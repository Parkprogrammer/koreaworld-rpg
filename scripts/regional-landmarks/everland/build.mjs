#!/usr/bin/env node
// Builds the attractions of Everland and Caribbean Bay and writes their placement to ../bespoke.
//   node scripts/regional-landmarks/everland/build.mjs [id ...]      then ../register-bespoke.mjs
// finishSite reads the terrain tiles again for its own check, so it needs the network or a filled cache.
import fs from 'node:fs';
import path from 'node:path';
import { finishSite } from '../../lib/modern-kit.mjs';
import { SITES } from './sites.mjs';

const only = process.argv.slice(2);
for (const s of SITES) {
  const { pads, yards, ...site } = s.site();
  if (only.length && !only.includes(site.id)) continue;
  await finishSite(s.build(), { gu: '경기 용인시', enGu: 'Yongin, Gyeonggi', town: false, clear: 1, near: 1300, ...site });
  if (!pads && !yards) continue;
  const file = path.join(import.meta.dirname, '../bespoke', site.id + '.json'), e = JSON.parse(fs.readFileSync(file, 'utf8'));
  fs.writeFileSync(file, JSON.stringify({ ...e, ...(pads && { pads }), ...(yards && { yards }) }, null, 1) + '\n');
}
