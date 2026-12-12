// Re-sign the per-map-road data files (public/data/road-lanes.json, speed-limits.json) for edited map roads when their raw inputs
// (the OSM lanes extract for match-osm-lanes.mjs, raw/overture/speed-limits.json for build-speed-limits.mjs; both gitignored) are
// not at hand. Only when the road count is unchanged: the values stay per road index, and the roads whose points changed against
// --from=<git rev> are listed (their values carried over, not rematched). Rebake with the real builders when the inputs are back.
// The game skips a file whose sig is not the one of manifest.mapRoads (lane paint, street traffic, speed limits all off).
// Use: node scripts/resign-road-data.mjs --from=<git rev of the manifest the files were built for> [--check]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHECK = process.argv.includes('--check');
const from = process.argv.find(a => a.startsWith('--from='))?.slice(7);
// the same map road signature as build-speed-limits.mjs, match-osm-lanes.mjs and the game
export const roadSig = rs => { let h = 2166136261; for (const r of rs) for (let i = 0; i < r.length; i += 7) h = Math.imul(h ^ Math.round(r[i] * 10), 16777619); return (h >>> 0).toString(36) + ':' + rs.length; };
const roads = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).mapRoads, sig = roadSig(roads);
// file, characters per road
const FILES = [['public/data/road-lanes.json', 2], ['public/data/speed-limits.json', 1]];

let stale = 0;
for (const [f] of FILES) { const j = JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8')); if (j.sig !== sig) { stale++; console.log(`[resign] ${f}: stale (${j.sig}, map roads ${sig})`); } }
if (CHECK) { console.log(stale ? '[resign] DIFFERS' : '[resign] up to date'); process.exit(stale ? 1 : 0); }
if (!stale) { console.log('[resign] up to date'); process.exit(0); }
if (!from) { console.error('need --from=<git rev of the manifest the files were built for>'); process.exit(2); }
const old = JSON.parse(execFileSync('git', ['-C', ROOT, 'show', `${from}:public/chunks/manifest.json`], { maxBuffer: 1 << 28 }).toString()).mapRoads;
if (old.length !== roads.length) { console.error(`[resign] road count changed (${old.length} -> ${roads.length}): rebake with the builders`); process.exit(1); }
const changed = [];
for (let i = 0; i < roads.length; i++) if (JSON.stringify(old[i]) !== JSON.stringify(roads[i])) changed.push(i);
for (const [f, w] of FILES) {
  const p = path.join(ROOT, f), j = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (j.sig !== roadSig(old)) { console.error(`[resign] ${f} was not built for ${from}'s map roads: rebake with the builders`); process.exit(1); }
  if (j.v.length !== roads.length * w) { console.error(`[resign] ${f}: ${j.v.length} values for ${roads.length} roads`); process.exit(1); }
  j.sig = sig;
  const raw = fs.readFileSync(p, 'utf8');
  fs.writeFileSync(p, JSON.stringify(j) + (raw.endsWith('\n') ? '\n' : ''));
  console.log(`[resign] ${f}: sig ${sig}; values carried over for the changed roads ${changed.map(i => i + '=' + j.v.slice(i * w, i * w + w)).join(' ')}`);
}
