// Build original parametric geometry. See docs/NORTH.md for source measurements and estimates.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { packModels } from './model-kit.mjs';
import * as riverfront from './riverfront.mjs';
import * as towers from './towers.mjs';
import * as venues from './venues.mjs';
import * as regional from './regional.mjs';
import * as stations from './stations.mjs';
import * as streetscape from './streetscape.mjs';
const file = name => new URL('../../public/north/' + name + '.bin', import.meta.url);
const { sites } = JSON.parse(inflateRawSync(readFileSync(file('atlas'))));
for (const [key, group, recipes] of [
  ['models', sites.filter(s => !s.city), { ...riverfront, ...towers, ...venues, ...streetscape }],
  ['cities', sites.filter(s => s.city), { ...regional, ...stations }],
]) {
  const data = packModels(group, recipes);
  writeFileSync(file(key), data);
  console.log(key, 'bytes', data.length);
}
