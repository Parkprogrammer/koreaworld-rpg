import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { compact } from '../scripts/cycle-atlas/bake.mjs';
import { prepare, find } from '../public/journey/cycle-atlas/catalog.js';

const source = JSON.parse(readFileSync('data/places/cycle-atlas.json'));
const bytes = readFileSync('public/data/cycle-atlas/sites.json');
const data = JSON.parse(bytes);
const atlas = prepare(data, text => text === '송악산' ? 'Songaksan' : text);

test('compact data keeps each service and never publishes a Seoul place', () => {
  assert.deepEqual(compact(source), data);
  assert(bytes.length <= 32000 && gzipSync(bytes).length <= 12000);
  assert.equal(atlas.points.length, 729);
  assert.equal(new Set(atlas.points.map(p => p.road)).size, 13);
  assert(atlas.areas.every(area => !area.startsWith('서울')));
  assert.deepEqual([1,2,4,8].map(bit => atlas.points.filter(p => p.mask & bit).length), [80,520,100,61]);
  for (const [lat,lon,type,,road,,gap,area] of source.sites) {
    const rows = atlas.points.filter(p => Math.round(p.lat*1e6) === lat &&
      Math.round(p.lon*1e6) === lon && p.road === road && p.mask & (1 << type));
    assert.equal(rows.length, 1);
    assert.equal(rows[0].gap, gap);
    assert.equal(atlas.areas[rows[0].area], area);
  }
});

test('multi-service filters apply at the exact location, including translated names', () => {
  const pick = (query, required, road) => find(atlas.points, { query, required, road });
  assert.equal(pick('송악산', 9, 13).length, 1);
  assert.equal(pick('송악산', 15, 13).length, 0);
  assert.equal(pick('SONGAKSAN 서귀포', 8, 13).length, 1);
  assert.equal(pick('송악산', 1, 11).length, 0);
});

test('distance updates use the caller position without changing the register', () => {
  const origin = atlas.points.at(-1);
  const ranked = find(atlas.points, { query: '', required: 0, origin });
  assert.equal(ranked[0].metres, 0);
  assert(ranked.every((row,i) => i === 0 || ranked[i-1].metres <= row.metres));
  assert.equal(atlas.points.at(-1), origin);
});

test('reject incomplete or malformed rows before rendering', () => {
  const row = data.points[0];
  for (const invalid of [row.with(0,-1), row.with(1,NaN), row.with(2,0), row.with(3,999),
    row.with(4,16), row.with(5,251), row.with(6,''), null]) {
    assert.throws(() => prepare({ ...data, points:[invalid] }, String));
  }
});
