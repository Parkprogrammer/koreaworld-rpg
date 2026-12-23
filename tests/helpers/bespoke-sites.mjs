// Places whose shared archetype was replaced by a model of the real building.
// The catalogs keep their placement history. Registration is checked in
// tests/bespoke-landmarks.mjs instead.
import { readFileSync, readdirSync } from 'node:fs';

const dir = new URL('../../scripts/regional-landmarks/bespoke/', import.meta.url);
export const bespokeEntries = readdirSync(dir).filter(f => f.endsWith('.json')).sort()
  .flatMap(f => JSON.parse(readFileSync(new URL(f, dir), 'utf8')).landmarks.map(e => ({ ...e, file: f })));
export const bespokeSites = new Set(bespokeEntries.map(e => e.hero.id));
