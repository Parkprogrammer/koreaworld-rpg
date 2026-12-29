// Rebuild the banks together, starting with the grids in docs/places/seorae.md.
// A second pass over a blended bank would deepen the channel and move the paths.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setHanRiverData } from '../src/hanriver.js';
import { BRIDGES, WY } from '../public/nature/banpo.js';
import { editBank, surface } from './lib/han-meter.mjs';
import { gradeSeorae } from './lib/seorae-grade.mjs';

const [action, source, dest, ...extra] = process.argv.slice(2);
const preview = action === '--preview';
if (!source || extra.length || (preview ? !dest : dest !== undefined || !['--check', '--write'].includes(action))) {
  throw Error('Use --check or --write with the original pair, or --preview INPUT NEW_DIRECTORY for another bank');
}
const data = new URL('../public/', import.meta.url);
setHanRiverData(JSON.parse(readFileSync(new URL('data/han-river.json', data))));
const originals = [
  '853a3124c808df453861096466cb126fc616844a6b72638c8f7eb4dd996f877b',
  '6f21e6b91a7ccef7f6aeea5ca5eb7c8475c8483a9f88087e62b9f9b540c79bc3',
];
const banks = originals.map((hash, tx) => {
  const name = 'height_' + tx + '_6.bin';
  const input = readFileSync(join(source, name));
  if (!preview) assert.equal(createHash('sha256').update(input).digest('hex'), hash, 'Check the original ' + name);
  const bank = editBank(Buffer.from(input));
  assert.equal(bank.tile.tx, tx);
  assert.equal(bank.tile.tz, 6);
  assert(input.equals(Buffer.from(bank.encode())), 'Unsupported bank format in ' + name);
  return { ...bank, input, file: preview ? join(dest, name) : new URL('chunks/' + name, data) };
});
// Refit after a change to the levee, never blend twice into a cut channel.
const height = (x, z) => surface(banks[Math.floor(x / 1000)].tile, x, z);
const middle = ([a, b, c, d]) => height((a + c) / 2, (b + d) / 2);
assert(middle(BRIDGES[0]) > WY, 'Start with the uncut ground under Seorae 1');
gradeSeorae(banks);
for (const bridge of BRIDGES) {
  const [x, z, u, v, name] = bridge;
  assert(middle(bridge) < WY && Math.min(height(x, z), height(u, v)) > WY, name);
}
// Validate both sides of the tile edge before writing either one.
for (const bank of banks) {
  bank.output = Buffer.from(bank.encode());
  if (preview) continue;
  const saved = readFileSync(bank.file);
  bank.done = saved.equals(bank.output);
  if (action === '--check') assert(bank.done, 'Seorae survey differs ' + bank.file);
  else assert(bank.done || saved.equals(bank.input), 'Other changes in ' + bank.file);
}
if (preview) {
  // An independent grade can move the same path. Inspect both candidates
  // before adopting a new pair of inputs. Never write through an old path.
  mkdirSync(dest);
  for (const b of banks) writeFileSync(b.file, b.output, { flag: 'wx' });
}
if (action === '--write') for (const b of banks) if (!b.done) writeFileSync(b.file, b.output);
console.log('Seorae channel and footbridge landings', banks.map(b => b.output.length));
