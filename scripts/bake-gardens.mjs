#!/usr/bin/env node
// Arboretums, garden parks and public zoos outside Seoul -> public/data/country/gardens.json, drawn by public/gardens
//   Lists with a source for every row: data/gardens/*.csv, see data/gardens/README.md. Ground: buildings, roads, water and land cover of the game.
//   Told on every run: theme gardens and species for which the map has no open ground. They are left out, not squeezed in.
// Usage: node scripts/bake-gardens.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { encode } from '../public/gardens/places.js';
import { readCsv } from './heritage-kr/csv.mjs';
import { toWorld } from './heritage-kr/ground.mjs';
import { garden, zoo } from './lib/gardens/layout.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/gardens.json');
const HERO = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-static.json'), 'utf8')).heroLandmarks
  .map(h => { const [x, z] = toWorld(h.lat, h.lon); return { x, z, r: h.exclusionRadius || 20 }; });
export const rows = name => readCsv(path.join(ROOT, 'data/gardens', name));

const span = (s, by = '-') => (s ? s.split(by).map(Number) : null);
const list = (s, by) => (s ? s.split(by) : []);
/** Models of the game that already stand there, with the ground they keep free */
const kept = ({ x, z }) => HERO.filter(h => Math.hypot(h.x - x, h.z - z) < 700);

function base(kind, r) {
  const [x, z] = toWorld(+r.lat, +r.lon).map(Math.round);
  return { kind, name: r.name, lat: +(+r.lat).toFixed(3), lon: +(+r.lon).toFixed(3), x, z, hours: span(r.hours), cold: span(r.winterhours), winter: span(r.winter), closed: list(r.closed, ' '), fee: r.fee === '' ? null : +r.fee };
}

export function bake() {
  const places = [];
  const missing = [];
  const taken = [];
  const add = (p, { pieces, placed, missing: none }) => {
    for (const name of none) missing.push(`${p.name}: ${name}`);
    const wide = Math.ceil(Math.max(0, ...pieces.map(q => Math.hypot(q.x - p.x, q.z - p.z) + q.r)));
    taken.push(...pieces);
    const own = p.kind === 'zoo' ? { animals: placed.pen } : { themes: placed.bed || [], houses: placed.glass || [] };
    places.push({ ...p, ...own, wide, at: encode(pieces, p.x, p.z) });
  };
  // the tigers of Baekdudaegan live in the arboretum: their ground is set after its gardens
  for (const r of rows('gardens.csv')) {
    const p = base('garden', r);
    add(p, garden(p, r.themes.split('|'), kept(p)));
  }
  for (const r of rows('zoos.csv')) {
    const p = base('zoo', r);
    add(p, zoo(p, r.animals.split(' '), [...kept(p), ...taken]));
  }
  return { places, missing };
}

if (process.argv[1] === import.meta.filename) {
  const { places, missing } = bake();
  const text = `{"v":1,"estimated":"every single spot","source":"data/gardens/README.md","places":[\n${places.map(p => JSON.stringify(p)).join(',\n')}\n]}\n`;
  for (const p of places) console.log(p.name, p.wide, [...(p.themes || []), ...(p.houses || []), ...(p.animals || [])].length);
  console.log(`${places.length} places, ${text.length} bytes, no room for:\n  ${missing.join('\n  ')}`);
  if (!process.argv.includes('--check')) fs.writeFileSync(OUT, text);
  else if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-gardens.mjs');
}
