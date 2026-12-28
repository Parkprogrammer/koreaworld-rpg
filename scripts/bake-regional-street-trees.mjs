#!/usr/bin/env node
// Surveyed street trees outside Seoul: data/regional-street-trees + the game's roads -> public/data/regional-street-trees/<gx>_<gz>.bin.
// index.json lists the tiles there are, so the game asks for no missing one. Seoul keeps its own grid (scripts/build-seoul-street-trees.mjs).
// Use: node scripts/bake-regional-street-trees.mjs [--check]
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { cellOf, seoulChunk } from './lib/korea-cells.mjs';
import { DATA } from './lib/regional-trees/sources.mjs';
import { unpackSquares } from './lib/regional-trees/reduced.mjs';
import { REACH, roadTrees, treeField } from './lib/regional-trees/lines.mjs';
import { createTiles } from './lib/regional-trees/tiles.mjs';

const OUT = 'public/data/regional-street-trees/', CHUNK = 500, WIDE = 30; // half a wide road and its sidewalk
const sources = JSON.parse(readFileSync(`${DATA}/sources.json`));
const trees = sources.flatMap(s => unpackSquares(readFileSync(`${DATA}/${s.id}.bin`)));

// The chunks with a tree in reach of a road of theirs, in a fixed order
const chunks = new Set(), pad = REACH + WIDE;
for (const { x, z } of trees) for (const a of [-pad, pad]) for (const b of [-pad, pad]) chunks.add(Math.floor((x + a) / CHUNK) + ',' + Math.floor((z + b) / CHUNK));
const near = treeField(trees), tiles = createTiles(), metres = [0, 0, 0, 0, 0, 0, 0, 0];
for (const [tx, tz] of [...chunks].sort().map(k => k.split(',').map(Number))) {
  if (seoulChunk(tx, tz)) continue;
  for (const [half, line, c, bridge] of cellOf(tx, tz).r) for (const p of roadTrees({ half, line, c, bridge }, near)) {
    if (seoulChunk(Math.floor(p.x / CHUNK), Math.floor(p.z / CHUNK))) continue;
    metres[p.code] += 5; tiles.add(p);
  }
}
const packed = tiles.pack(), out = new Map([...packed].map(([id, b]) => [id + '.bin', b]));
out.set('index.json', Buffer.from(JSON.stringify({ sources: sources.map(({ name, page, license, release }) => ({ name, page, license, release })), tiles: [...packed.keys()] }) + '\n'));
const sizes = [...packed.values()].map(b => b.length);
console.log(JSON.stringify({ squares: trees.length, tiles: packed.size, bytes: sizes.reduce((a, b) => a + b, 0), largest: Math.max(...sizes), km: metres.map(m => Math.round(m / 1000)) }));

if (process.argv.includes('--check')) {
  const old = existsSync(OUT) ? readdirSync(OUT) : [];
  const bad = [...out].filter(([f, b]) => !old.includes(f) || Buffer.compare(b, readFileSync(OUT + f))).map(([f]) => f).concat(old.filter(f => !out.has(f)));
  if (bad.length) { console.error('Out of date: ' + bad.slice(0, 5)); process.exit(1); }
} else {
  mkdirSync(OUT, { recursive: true });
  for (const f of readdirSync(OUT)) if (!out.has(f)) rmSync(OUT + f);
  for (const [f, b] of out) writeFileSync(OUT + f, b);
}
