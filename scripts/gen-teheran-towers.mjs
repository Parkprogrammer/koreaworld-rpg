// Run from the repository root with --write or --check.
// Source notes and which dimensions are estimates are in contributions/assets.
import assert from 'node:assert/strict';
import { sites, installTower } from './lib/teheran-sites.mjs';
import { gsTower } from './lib/yeoksam-tower.mjs';
import { dbTower } from './lib/daechi-tower.mjs';

for (const site of sites) {
  const build=site.id==='gs-tower'?gsTower:dbTower;
  const {asset,coll,far}=await build(site);
  assert.ok(asset.tris<16000 && asset.buffer.length<215*1024);
  installTower(site,asset,coll,far);
}
