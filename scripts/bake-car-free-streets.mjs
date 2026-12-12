#!/usr/bin/env node
// [BLDG-A] V64 car-free downtown streets of the regional cities (public/traffic-ext/car-free.json, read by public/traffic-ext/car-free.js):
// OSM (ODbL) highway=pedestrian and highway=living_street ways (not areas) inside estimated downtown circles (ZONES), where the national
// road tiles carry some of them as car roads (gpu-a shots-1213-y Dongseong-ro 1: Daegu Jungang-daero 35.8698,128.5938 to 128.5956 and
// Dongseong-ro, both OSM living_street, are tile class 1 with half width 13 and 4 m, so regional traffic queued through the shopping
// street and the camera stood among the cars). The runtime cuts these spans out of the regional traffic graph and keeps parked cars off
// them. Which streets count as car-free is an estimate: every OSM pedestrian or living street inside a circle, whatever its access tags.
// Input: raw/osm/car-free-korea.json (Overpass, fetched with --fetch; raw/ is not in git). Output rows [kind (0 pedestrian, 1 living
// street), x0, z0, x1, z1, ...] in world metres (manifest origin), 0.1 m.
// Usage: node scripts/bake-car-free-streets.mjs [--fetch] [--check]   (no raw and no --fetch: nothing to do)
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..'), RAW = path.join(ROOT, 'raw/osm/car-free-korea.json'), OUT = path.join(ROOT, 'public/traffic-ext/car-free.json');
const CHECK = process.argv.includes('--check'), FETCH = process.argv.includes('--fetch');
// [id, lat, lon, radius m]: downtown shopping cores (estimated circles)
export const ZONES = [
  ['daegu-dongseong', 35.8691, 128.5953, 900],
  ['busan-nampo', 35.0985, 129.0305, 900],
  ['busan-seomyeon', 35.1565, 129.0590, 800],
  ['gwangju-chungjang', 35.1480, 126.9165, 900],
  ['daejeon-eunhaeng', 36.3285, 127.4275, 900],
  ['ulsan-seongnam', 35.5545, 129.3215, 700],
];
const O = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/chunks/manifest.json'), 'utf8')).origin;
const toXZ = (lat, lon) => [(lon - O.lon) * O.kx, -(lat - O.lat) * O.kz];
if (FETCH) {
  const box = ([, la, lo, r]) => { const dla = r / 111000, dlo = r / (111000 * Math.cos(la * Math.PI / 180)); return `${(la - dla).toFixed(5)},${(lo - dlo).toFixed(5)},${(la + dla).toFixed(5)},${(lo + dlo).toFixed(5)}`; };
  const q = `[out:json][timeout:120];(${ZONES.map(z => `way["highway"~"^(pedestrian|living_street)$"](${box(z)});`).join('')});out tags geom;`;
  // Overpass answers 502/504 when busy: up to 4 tries, 20 s apart
  let r = null;
  for (let t = 0; t < 4 && !r?.ok; t++) {
    if (t) await new Promise(f => setTimeout(f, 20000));
    r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'seoulworld-rpg-bake' }, body: 'data=' + encodeURIComponent(q) }).catch(() => null);
  }
  if (!r?.ok) throw new Error('overpass ' + r?.status);
  const j = await r.json();
  fs.mkdirSync(path.dirname(RAW), { recursive: true });
  fs.writeFileSync(RAW, JSON.stringify({ src: 'OpenStreetMap contributors (ODbL), Overpass ' + new Date().toISOString().slice(0, 10), ways: j.elements.filter(e => e.type === 'way').map(e => ({ id: e.id, hw: e.tags.highway, area: e.tags.area === 'yes', g: e.geometry.map(p => [p.lat, p.lon]) })) }));
  console.log(`[car-free] fetched ${j.elements.length} ways`);
}
if (!fs.existsSync(RAW)) { console.log('[car-free] raw/osm/car-free-korea.json missing (skipped; --fetch to get it)'); process.exit(0); }
const J = JSON.parse(fs.readFileSync(RAW, 'utf8'));
const r1 = v => Math.round(v * 10) / 10, inZone = (la, lo) => ZONES.some(([, a, b, r]) => Math.hypot((la - a) * 111000, (lo - b) * 111000 * Math.cos(a * Math.PI / 180)) < r);
const rows = [];
for (const w of [...J.ways].sort((a, b) => a.id - b.id)) {
  if (w.area || w.g.length < 2 || !w.g.some(([la, lo]) => inZone(la, lo))) continue;
  rows.push([w.hw === 'pedestrian' ? 0 : 1, ...w.g.flatMap(([la, lo]) => toXZ(la, lo).map(r1))]);
}
const out = JSON.stringify({ src: J.src, note: 'OSM pedestrian and living_street ways in estimated downtown circles; estimated car-free', zones: ZONES, w: rows }) + '\n';
if (CHECK) {
  const ok = fs.existsSync(OUT) && fs.readFileSync(OUT, 'utf8') === out;
  console.log(ok ? `[car-free] check ok (${rows.length} ways)` : '[car-free] check: public/traffic-ext/car-free.json is stale'); process.exit(ok ? 0 : 1);
}
fs.writeFileSync(OUT, out);
console.log(`[car-free] ${rows.length} ways (${rows.filter(r => r[0] === 0).length} pedestrian, ${rows.filter(r => r[0] === 1).length} living street) -> ${path.relative(ROOT, OUT)} (${out.length} B)`);
