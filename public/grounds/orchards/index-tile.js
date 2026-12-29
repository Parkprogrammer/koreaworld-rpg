// An orchard tile can have over 17,000 sites. Keep offsets into the downloaded tile
// until a square is visited, then keep the same sites for rendering and picking.
import { tileReader } from '../format.js';
import { KINDS } from './format.js';
import { FRUITS } from './fruits.js';

const BATCH = 4096; // only scanning numbers, no tree rows, geometry or site keys
const REACH = 26; // metres, checked for every site by tests/grounds-orchards-data.mjs

export async function indexTile(bytes, x, z, squareOf, decode, current) {
  const reader = tileReader(bytes);
  const squares = new Map();
  const row = [];
  for (let i = 0; i < reader.count; i++) {
    if (i && i % BATCH === 0) {
      await new Promise(done => { setTimeout(done); });
      if (!current()) return;
    }
    const offset = reader.offset();
    reader.row(row);
    const kind = KINDS[row[2]];
    if (!kind || row.length < 5 || (kind === 'rows' && (!FRUITS[row[4]] || row.length < 9 || !(row.length % 2)))) {
      throw new Error('invalid orchard row');
    }
    const key = squareOf(x + row[0] / 10, z + row[1] / 10);
    if (!squares.has(key)) squares.set(key, []);
    squares.get(key).push(offset);
  }
  reader.finish();

  function get(key) {
    const list = squares.get(key);
    if (list && typeof list[0] === 'number') {
      for (let i = 0; i < list.length; i++) {
        reader.row(row, list[i]);
        list[i] = decode(row, x + row[0] / 10, z + row[1] / 10);
      }
    }
    return list;
  }
  return { of: { get }, most: REACH };
}
