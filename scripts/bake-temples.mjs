#!/usr/bin/env node
// The day of the great mountain temples: data/temples/temples.json (hours, orders of striking, sources) and the map of the game ->
//   public/data/country/temples.json, played by public/temples. ESTIMATED: every spot and way, scripts/lib/temples/layout.mjs.
// Usage: node scripts/bake-temples.mjs [--check]
import fs from 'node:fs';
import path from 'node:path';
import { encode } from '../public/temples/places.js';
import { toWorld } from './heritage-kr/ground.mjs';
import { createYard, outlines } from './lib/temples/ground.mjs';
import { layout } from './lib/temples/layout.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const OUT = path.join(ROOT, 'public/data/country/temples.json');
const read = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
const REACH = 190; // metres round the landmark that are searched

/** The usual hours, moved with the one of the round and the service of the dawn that a temple does give */
function hours(usual, own) {
  const between = usual.dawn - usual.round;
  const day = { ...usual, ...own };
  if (own.round !== undefined && own.dawn === undefined) day.dawn = own.round + between;
  if (own.dawn !== undefined && own.round === undefined) day.round = own.dawn - between;
  return day;
}

export function bake() {
  const { usual, usualOrder, temples } = read('data/temples/temples.json');
  const heroes = read('public/data/world-static.json').heroLandmarks;
  const metas = new Map(read('public/data/landmarks-meta.json').meta.map(m => [m.id, m]));
  return temples.map(t => {
    const hero = heroes.find(h => h.id === t.hero);
    const [hx, hz] = toWorld(hero.lat, hero.lon);
    const yard = createYard(hx, hz, REACH, outlines(heroes, metas, toWorld, hx, hz, REACH));
    const { pieces, way, door, yaw } = layout(t, hx, hz, yard);
    const [x, z] = [Math.round(hx + t.yard[0]), Math.round(hz + t.yard[1])];
    const flat = line => line.flatMap(([a, b]) => [Math.round((a - x) * 10), Math.round((b - z) * 10)]);
    const point = q => (q ? flat([[hx + q[0], hz + q[1]]]) : undefined);
    const wide = Math.ceil(Math.max(...pieces.map(p => Math.hypot(p.x - x, p.z - z) + 4)));
    return {
      id: t.id, name: t.ko, x, z, wide,
      day: hours(usual, t.day), said: Object.keys(t.day), order: { ...usualOrder, ...t.order },
      door: flat([door]), front: Math.round(yaw * 100) / 100, pavilion: point(t.pavilion), bell: point(t.bell),
      drummers: t.drummers, chime: t.chime, kimchi: t.kimchi, sect: t.sect,
      ways: Object.fromEntries(Object.entries(way).map(([k, line]) => [k, flat(line)])), at: encode(pieces, x, z),
    };
  });
}

if (process.argv[1] === import.meta.filename) {
  const temples = bake();
  const text = `{"v":1,"estimated":"every spot and way","source":"data/temples/README.md","places":[\n${temples.map(t => JSON.stringify(t)).join(',\n')}\n]}\n`;
  if (process.argv.includes('--check')) { if (fs.readFileSync(OUT, 'utf8') !== text) throw Error('run node scripts/bake-temples.mjs'); }
  else fs.writeFileSync(OUT, text);
  console.log(`${temples.length} temples, ${text.length} bytes`);
}
