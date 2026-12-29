// Rebuild the banks together, starting with the grids in docs/places/seorae.md.
// A second pass over a blended bank would deepen the channel and move the paths.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setHanRiverData } from '../src/hanriver.js';
import { editBank } from './lib/han-meter.mjs';
import { gradeSeorae } from './lib/seorae-grade.mjs';

const [action, source] = process.argv.slice(2);
if (!source || !['--check', '--write'].includes(action)) {
  throw Error('Pass --check or --write and the directory with the two original bank tiles');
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
  assert.equal(createHash('sha256').update(input).digest('hex'), hash, 'Check the original ' + name);
  const bank = editBank(Buffer.from(input));
  assert.equal(bank.tile.tx, tx);
  assert.equal(bank.tile.tz, 6);
  assert(input.equals(Buffer.from(bank.encode())), 'Unsupported bank format in ' + name);
  return { ...bank, input, file: new URL('chunks/' + name, data) };
});
gradeSeorae(banks);
// Validate both sides of the tile edge before writing either one.
for (const bank of banks) {
  bank.output = Buffer.from(bank.encode());
  const saved = readFileSync(bank.file);
  bank.done = saved.equals(bank.output);
  if (action === '--check') assert(bank.done, 'Seorae survey differs ' + bank.file);
  else assert(bank.done || saved.equals(bank.input), 'Other changes in ' + bank.file);
}
if (action === '--write') for (const b of banks) if (!b.done) writeFileSync(b.file, b.output);
console.log('Seorae channel and footbridge landings', banks.map(b => b.output.length));
