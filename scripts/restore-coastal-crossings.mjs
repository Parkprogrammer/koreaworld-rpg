#!/usr/bin/env node
// After fitting the address roads, repair only the documented breaks.
// node scripts/restore-coastal-crossings.mjs --write  (default: check only)
// Rebuild posted speed samples and coverage after changing any SKRR tiles.
import { fileURLToPath } from 'node:url';
import { readPacks, savePacks } from './lib/regional-packs.mjs';
import { samnangjin, myeongchon } from './lib/southern-bridges.mjs';
import { jindo } from './lib/jindo-bridge.mjs';
import { kimDaejung, dongbaek } from './lib/coastal-crossings.mjs';

const root = fileURLToPath(new URL('../public/korea/', import.meta.url));
const write = process.argv.includes('--write');
if (write && process.argv.includes('--check')) throw Error('Choose --write or --check');

function plan(name,{index,old,fresh,anchors}) {
  const tiles = readPacks(root,index);
  const matches = ([id,r]) => (tiles.get(id)?.roads ?? []).filter(p => p.c === r.c && p.fl === r.fl &&
    p.w10 === r.w10 && p.pts.length === r.pts.length && p.pts.every((x,i) => x === r.pts[i]));
  const original = old.every(r => matches(r).length === 1) && fresh.every(r => !matches(r).length);
  if (original) {
    for (const row of old) {
      const roads = tiles.get(row[0]).roads;
      roads.splice(roads.indexOf(matches(row)[0]), 1);
    }
  } else if (old.some(r => matches(r).length) || fresh.some(r => matches(r).length !== 1)) {
    throw Error('Unrecognized crossing, inspect the source before replacing geometry at ' + name);
  }

  // Require exact contact with an independent road. A new deck alone cannot satisfy this.
  const installed = new Set(fresh.flatMap(matches));
  for (const [id,[x,z]] of anchors) {
    const shared = p => (p[0] === x && p[1] === z) || (p.at(-2) === x && p.at(-1) === z);
    if (!tiles.get(id).roads.some(r => !installed.has(r) && shared(r.pts)) ||
        !fresh.some(([,r]) => shared(r.pts))) throw Error('Detached approach at ' + name + ' ' + id);
  }
  if (original) for (const [id,r] of fresh) {
    const [tx,tz] = id.split(',').map(Number);
    if (!tiles.has(id)) tiles.set(id,{tx,tz,roads:[]});
    tiles.get(id).roads.push(r);
  }
  const result = savePacks(root,root,index,tiles,false);
  if (result.changed && !write) throw Error('Missing crossing at ' + name + ', run with --write');
  return () => console.log(name, write ? savePacks(root,root,index,tiles,true) : result);
}

// Complete all checks before writing the first pack.
const plans = Object.entries({jindo,kimDaejung,dongbaek,samnangjin,myeongchon}).map(([name,spec]) => plan(name,spec));
for (const apply of plans) apply();
