#!/usr/bin/env node
// Hot springs outside Seoul -> public/data/country/springs.json, drawn by public/countryside/springs
//   Which: the bus stops named after one (public/korea/bs_*.json: Ministry of Land, Infrastructure and Transport and Korea Transportation Safety Authority, no restrictions
//     on use; OpenStreetMap via Overture Maps, ODbL). Which names count and which do not: scripts/lib/country-stops/names.mjs.
//   Where: the bath house is one of the buildings of the map tiles beside the stop, known by the firms in it (Overture Maps places) or else by its size.
//   ESTIMATED: the choice of building, and the free ground of sign tower, foot bath and well. Nothing here says that a spring is open today, or what its water is like.
// Usage: node scripts/bake-country-springs.mjs [--check] [--list]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOM, encodeSpring } from '../public/countryside/springs/format.js';
import { springs } from './lib/country-stops/clusters.mjs';
import { createRaster } from './lib/country-stops/raster.mjs';
import { buildingsOf, openGround } from './lib/country-stops/spring-ground.mjs';
import { koreaStops } from './lib/country-stops/stops.mjs';
import { createTaken } from './lib/country-stops/taken.mjs';

const OUT = path.resolve(import.meta.dirname, '../public/data/country/springs.json');

export function bake(stops = koreaStops()) {
  const taken = createTaken();
  const { places, dropped } = springs(stops);
  const rows = [];
  const without = [];
  const known = [];
  for (const place of places) {
    const half = Math.max(...place.stops.map(s => Math.hypot(s.x - place.x, s.z - place.z))) + 380;
    const found = buildingsOf(place, createRaster(place.x, place.z, half));
    if (!found || taken.busy(found.bath.x, found.bath.z, 5)) {
      without.push(place.name);
      continue;
    }
    if (found.bath.says) known.push(place.name);
    const open = openGround(place, found.bath, taken.busy);
    for (const [k, p] of Object.entries(open)) taken.add(p.x, p.z, ROOM[k]);
    rows.push(encodeSpring({ name: place.name, ...found, open }));
  }
  return { rows, places, dropped, without, known };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { rows, places, dropped, without, known } = bake();
  const text = `{"v":1,"estimated":true,"source":"National bus stops (data.go.kr, no restrictions) and OpenStreetMap via Overture Maps (ODbL), firms from Overture Maps places (CDLA-Permissive-2.0), roads and buildings of the game (V-World KOGL Type 1, OpenStreetMap ODbL); scripts/bake-country-springs.mjs","places":[\n${rows.map(r => JSON.stringify(r)).join(',\n')}\n]}\n`;
  const count = i => rows.filter(r => r[i]).length;
  console.log(`[springs] ${places.length} named by stops, ${rows.length} with a building, ${known.length} of them known by their firms, inns ${rows.reduce((n, r) => n + r[4].length, 0)}, towers ${count(5)}, foot baths ${count(6)}, wells ${count(7)}, ${text.length} bytes`);
  if (process.argv.includes('--list')) console.log('without a building:', without.join(', '), '\nby their firms:', known.join(', '), '\nnames that mean something else:', [...new Set(dropped)].join(', '));
  if (!process.argv.includes('--check')) fs.writeFileSync(OUT, text);
  else if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-country-springs.mjs');
}
