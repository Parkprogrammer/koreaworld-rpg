import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { attachBoards, boardingIndex, nearbyDepartures } from '../public/phone/transit/nearby.js';
import { build, compile, signs } from '../tools/regional-transit/nearby.mjs';

const arrayBuffer = buf => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
const sign = { x: -42.5, z: 163.4, name: 'River Lane' };
const far = { ...sign, z: 149.8 };
const stop = { id: 'n4', shelter: [sign.x, sign.z], name: 'RiverLane' };
const end = { id: 'n5', shelter: [far.x, far.z], name: far.name };
const local = [[sign, 11], [far, 20]];
const area = {
  id: 'osm-a', stops: [stop, end], routes: [
    { stops: [0, 1], departures: [560, 738] },
    { stops: [1, 0], departures: [] }
  ]
};
const bytes = arrayBuffer(compile([area], [sign, far]));
const rows = attachBoards(local, [area], bytes);
assert.equal(rows[0][0].boardArea, area.id);
assert.equal(rows[0][1], 11);
assert.equal(rows[1], local[1]); // End of the line, reverse has no service.
assert.equal(sign.boardArea, undefined);
assert.equal(boardingIndex(area, rows[0][0]), 0);
assert.equal(boardingIndex({ ...area, routes: [] }, rows[0][0]), -1);
assert.equal(boardingIndex(area, { ...rows[0][0], name: 'Old name' }), -1);
assert.equal(boardingIndex(area, { ...rows[0][0], x: -42.6 }), -1);
assert.equal(boardingIndex({ ...area, id: 'osm-other' }, rows[0][0]), -1);
assert.equal(boardingIndex({ ...area, stops: [stop, stop] }, rows[0][0]), -1);
assert.equal(attachBoards(local, [], bytes), local);
assert.equal(attachBoards(local, [area], bytes.slice(0, 12)), local);
assert.deepEqual(attachBoards(local, [area], arrayBuffer(compile([area], [sign, sign]))), local);

const other = { ...area, id: 'osm-b', routes: [{ stops: [0, 1] }, { stops: [0, 1, 0, 1] }] };
const both = arrayBuffer(compile([area, other], [sign, far]));
assert.equal(attachBoards(local, [other, area], both)[0][0].boardArea, other.id);
const ambiguous = { ...other, id: 'county' };
assert.deepEqual(attachBoards(local, [area, ambiguous],
  arrayBuffer(compile([area, ambiguous], [sign, far])))[0], local[0]);

// The request can finish after the original player has left. A later
// visit must get a new opportunity to load the missing lookup.
const previous = globalThis.fetch;
try {
  let calls = 0;
  const controller = new AbortController();
  globalThis.fetch = async (url, { signal }) => {
    calls++;
    assert.equal(url.pathname.endsWith('/phone/transit/nearby.bin'), true);
    if (calls === 1) {
      assert.equal(signal, controller.signal);
      return { ok: true, arrayBuffer: async () => { controller.abort(); return bytes; } };
    }
    if (calls === 2) throw Error('offline');
    if (calls === 3) return { ok: false };
    return { ok: true, arrayBuffer: async () => bytes };
  };
  assert.deepEqual(await nearbyDepartures([], [area]), []);
  assert.equal(calls, 0);
  assert.equal(await nearbyDepartures(local, [area], controller.signal), local);
  assert.equal(await nearbyDepartures(local, [area], controller.signal), local);
  assert.equal(calls, 1);
  assert.equal(await nearbyDepartures(local, [area]), local);
  assert.equal(await nearbyDepartures(local, [area]), local);
  assert.deepEqual(await nearbyDepartures(local, [area]), rows);
} finally {
  globalThis.fetch = previous;
}

const read = file => readFileSync(new URL('../public/' + file, import.meta.url));
const data = read('phone/transit/nearby.bin');
assert.deepEqual(data, build());
const { regions } = JSON.parse(read('data/regional-transit/index.json'));
const packs = new Map(regions.map(({ id }) => [id, JSON.parse(read('data/regional-transit/' + id + '.json'))]));
const indexed = attachBoards(Array.from(signs(), s => [s, 0]), regions, arrayBuffer(data));
let count = 0;
for (const [s] of indexed) {
  if (!s.boardArea) continue;
  const pack = packs.get(s.boardArea);
  const i = boardingIndex(pack, s);
  assert.ok(i >= 0, 'A displayed shortcut must open an exact departure platform');
  assert.deepEqual(pack.stops[i].shelter, [s.x, s.z]);
  count++;
}
assert.equal(count, data.readUInt32LE(4));
assert.ok(count > 0);
console.log('PASS nearby bus boards', { checked: indexed.length, mapped: count, gzip: gzipSync(data).length });
