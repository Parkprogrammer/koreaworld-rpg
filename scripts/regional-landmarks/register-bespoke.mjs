#!/usr/bin/env node
// Register models of real buildings (scripts/regional-landmarks/bespoke/*.json, written by finishSite in
// scripts/lib/modern-kit.mjs) in the shared landmark tables. A place that used a shared archetype keeps its id.
//   node scripts/regional-landmarks/register-bespoke.mjs [group.json ...]
//   node scripts/regional-landmarks/register-bespoke.mjs --check
// After a merge conflict in the tables take main's version and run it again.
import fs from 'node:fs';
import path from 'node:path';

const HERE = import.meta.dirname, ROOT = path.resolve(HERE, '../..');
const files = dir => fs.existsSync(path.join(HERE, dir))
  ? fs.readdirSync(path.join(HERE, dir)).filter(f => f.endsWith('.json')).sort().map(f => path.join(HERE, dir, f)) : [];
const read = f => JSON.parse(fs.readFileSync(f, 'utf8'));
export const bespokeIds = () => new Set(files('bespoke').flatMap(f => read(f).landmarks.map(e => e.hero.id)));

const text = (v, space) => JSON.stringify(v, (_k, x) => (Object.is(x, -0) ? '__NEG_ZERO__' : x), space).replaceAll('"__NEG_ZERO__"', '-0');

function main() {
  const args = process.argv.slice(2), check = args.includes('--check');
  const picked = args.filter(a => !a.startsWith('--')).map(a => path.resolve(a));
  const tables = {
    ws: ['public/data/world-static.json', 2], lm: ['public/data/landmarks-meta.json', 0],
    tc: ['public/data/landmark-tree-clear.json', 2], en: ['public/i18n/en.json', 2],
  };
  const T = {}, before = {};
  for (const [k, [f]] of Object.entries(tables)) T[k] = JSON.parse(before[k] = fs.readFileSync(path.join(ROOT, f), 'utf8'));
  // Labels of the tree clearings that belonged to the replaced archetypes.
  const oldClear = new Map(['reusable', 'batches'].flatMap(files).flatMap(f => (read(f).landmarks || [])
    .filter(e => Array.isArray(e.treeClear)).map(e => [e.hero.id, e.treeClear[3]])));
  const put = (list, row, key) => { const i = list.findIndex(o => o[key] === row[key]); if (i < 0) list.push(row); else list[i] = row; };
  let n = 0;
  for (const f of picked.length ? picked : files('bespoke')) for (const { hero, demY, meta, treeClear, i18n } of read(f).landmarks) {
    put(T.ws.heroLandmarks, hero, 'id');
    T.ws.landmarkDemY[hero.id] = demY;
    put(T.lm.meta, meta, 'id');
    const drop = oldClear.get(hero.id);
    if (drop && drop !== treeClear[3]) T.tc.circles = T.tc.circles.filter(c => c[3] !== drop);
    put(T.tc.circles, treeClear, 3);
    for (const [k, v] of Object.entries(i18n)) T.en[k] ??= v;
    n++;
  }
  const stale = [];
  for (const [k, [f, space]] of Object.entries(tables)) {
    const next = text(T[k], space || undefined) + (before[k].endsWith('\n') ? '\n' : '');
    if (next === before[k]) continue;
    stale.push(f);
    if (!check) fs.writeFileSync(path.join(ROOT, f), next);
  }
  if (check && stale.length) { console.error('Not registered: ' + stale.join(', ') + '. Run node scripts/regional-landmarks/register-bespoke.mjs'); process.exit(1); }
  console.log(`[register-bespoke] ${n} places, ${stale.length ? 'updated ' + stale.join(', ') : 'up to date'}`);
}
if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) main();
