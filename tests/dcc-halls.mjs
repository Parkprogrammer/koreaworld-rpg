import { inspect } from './lib/forum-hall.mjs';
import * as site1 from '../public/places/dcc-2.js';
import * as site0 from '../public/places/dcc.js';
import { build } from '../public/places/dcc-inside.js';
await inspect(
  'dcc',
  site0.create,
  site0.venue,
  build,
  [4, 1],
  1500,
  Array.from({ length: 4 }, () => [16.56125, 36.66, 10.3]),
);
await inspect('dcc-2', site1.create, site1.venue, build, [4], 0, [
  [32.54, 75, 12],
  [32.68, 75, 12],
  [32.68, 75, 12],
  [32.54, 75, 17.5],
]);
