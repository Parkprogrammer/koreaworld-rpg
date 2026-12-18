// Build original parametric geometry. See docs/NORTH.md for source measurements and estimates.
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { packModels } from './model-kit.mjs';
import * as riverfront from './riverfront.mjs';
import * as towers from './towers.mjs';
import * as venues from './venues.mjs';
import * as streetscape from './streetscape.mjs';
const file = name => new URL('../../public/north/' + name + '.bin', import.meta.url);
const { sites } = JSON.parse(inflateRawSync(readFileSync(file('atlas'))));
const result = packModels(sites, { ...riverfront, ...towers, ...venues, ...streetscape });
writeFileSync(file('models'), result);
console.log('model bytes', result.length);
