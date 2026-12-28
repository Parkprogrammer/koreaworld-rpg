#!/usr/bin/env node
// Posted speed limits outside Seoul: public/data/regional-speed/<gx>_<gz>.bin (16 km tiles, traffic-ext/speed-survey/codec.js),
// index.json (the tiles there are, so the game asks for no missing one) and the report data/roads/regional-speed-coverage.json.
// In: data/roads/osm-maxspeed-kr.bin.gz (OpenStreetMap maxspeed, ODbL; scripts/fetch-osm-maxspeed.mjs then parse-osm-maxspeed.mjs),
//     public/korea/r_*.bin (the game's regional roads, read only).
// Every game road outside Seoul is sampled no more than 50 m apart. A sample takes the limit of the nearest parallel OSM way
// of a fitting kind (scripts/lib/regional-speed/match.mjs) and is written only then. A road with no sample keeps the game's
// estimate by road class. Limits that differ by direction or by hour are not read: one number per place.
// Use: node scripts/bake-regional-speed.mjs [--check]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { encodeSpeed, headingOf, tileOf, TILE } from '../public/traffic-ext/speed-survey/codec.js';
import { decodeSnapshot } from './lib/regional-speed/snapshot.mjs';
import { segmentGrid, postedAt, waySamples } from './lib/regional-speed/match.mjs';
import { regionalRoads } from './lib/regional-speed/roads.mjs';
import { createCoverage } from './lib/regional-speed/coverage.mjs';
import { validateTile, validateIndex, validateCoverage } from './lib/regional-speed/schema.mjs';

const root = new URL('../', import.meta.url), OUT = new URL('public/data/regional-speed/', root), REPORT = new URL('data/roads/regional-speed-coverage.json', root);
const note = JSON.parse(readFileSync(new URL('data/roads/osm-maxspeed-kr.json', root), 'utf8'));
const ways = decodeSnapshot(readFileSync(new URL('data/roads/osm-maxspeed-kr.bin.gz', root)));
const grid = segmentGrid(ways), cover = createCoverage(root), used = new Float64Array(ways.length), byTile = new Map();
const hit = { metres: 0, take: w => { used[w] += hit.metres; } };

for (const r of regionalRoads(root)) for (const [x, z, ux, uz, metres] of waySamples(r.pts)) {
  hit.metres = metres;
  const kmh = postedAt(grid, x, z, ux, uz, r.c, r.w, hit.take);
  cover.road(x, z, r.c, metres, !!kmh);
  if (!kmh) continue;
  const id = tileOf(x, z);
  (byTile.get(id) || byTile.set(id, []).get(id)).push({ x, z, h: headingOf(ux, uz), kmh });
}
// the OSM side: how much of each tagged way gave its limit to a game road (no more than its own length)
ways.forEach((w, i) => {
  let L = 0;
  for (let k = 2; k < w.pts.length; k += 2) L += Math.hypot(w.pts[k] - w.pts[k - 2], w.pts[k + 1] - w.pts[k - 1]);
  cover.osm(w.pts[0], w.pts[1], L, Math.min(L, used[i]));
});

const out = new Map();
let samples = 0;
for (const id of [...byTile.keys()].sort()) { const b = encodeSpeed(id, byTile.get(id)); samples += validateTile(id, b).length; out.set(id + '.bin', Buffer.from(b)); }
const index = { size: TILE, source: note.source, license: note.license, osmBase: note.osmBase, tiles: [...byTile.keys()].sort() };
out.set('index.json', Buffer.from(JSON.stringify(index) + '\n'));
validateIndex(index, [...out.keys()]);
const sizes = [...out.values()].map(b => b.length);
const report = { source: note.source, license: note.license, osmBase: note.osmBase, osmWays: ways.length, osmWaysUsed: used.filter(Boolean).length,
  samples, tiles: byTile.size, bytes: sizes.reduce((a, b) => a + b, 0), largest: Math.max(...sizes), ...cover.report() };
validateCoverage(report);
const reportText = JSON.stringify(report, null, 1) + '\n';
console.log(JSON.stringify({ ...report, provinces: undefined }));

if (process.argv.includes('--check')) {
  const old = existsSync(OUT) ? readdirSync(OUT) : [];
  const bad = [...out].filter(([f, b]) => !old.includes(f) || Buffer.compare(b, readFileSync(new URL(f, OUT)))).map(([f]) => f).concat(old.filter(f => !out.has(f)));
  if (!existsSync(REPORT) || readFileSync(REPORT, 'utf8') !== reportText) bad.push('regional-speed-coverage.json');
  if (bad.length) { console.error('Out of date: ' + bad.slice(0, 5)); process.exit(1); }
} else {
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (!out.has(f)) rmSync(new URL(f, OUT));
  for (const [f, b] of out) writeFileSync(new URL(f, OUT), b);
  writeFileSync(REPORT, reportText);
}
