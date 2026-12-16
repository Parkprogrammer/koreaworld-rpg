// Seoul Arts Center surface approaches. Source geometry from the two Seoul
// chunks, checked against OSM ways 523257332, 550649022, 218877836 and 560607464.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { decodeChunk } from '../src/chunk-decode.js';
import { buildRoadGraph } from '../src/traffic/index.js';
import { pickDests } from '../src/props/guide-signs.js';

const json = path => JSON.parse(fs.readFileSync('public/' + path, 'utf8'));
const m = json('chunks/manifest.json');
const g = buildRoadGraph(m.mapRoads, [], [], m.mapOW, m.mapW);
const edge = ri => {
  const list = g.edges.filter(e => e.ri === ri);
  assert.equal(list.length, 1, 'One directed edge for road ' + ri);
  return list[0];
};
const roads = [18, 19].flatMap(z => decodeChunk(fs.readFileSync('public/chunks/c_6_' + z + '.bin')).roads);
for (const ri of [12011, 12012, 12013, 12015, 12017, 12019, 12020]) {
  const e = edge(ri);
  assert.ok(e.pts.length > 4);
  for (let i = 0; i < e.pts.length; i += 2) {
    assert.ok(roads.some(r => r.c === 1 && (r.flags & 2) && Math.abs(r.w - e.w) < .01 &&
      r.pts.some((x,j) => j % 2 === 0 && Math.hypot(e.pts[i]-x, e.pts[i+1]-r.pts[j+1]) < .75)),
      'Follow the rendered one-way surface, road ' + ri + ', point ' + i/2);
  }
}
for (const ri of [12013, 12017, 12020]) {
  const incoming = edge(ri), northbound = edge(12021);
  assert.equal(incoming.v, northbound.u);
  assert.deepEqual(incoming.pts.slice(-2), northbound.pts.slice(0,2));
}
const ix = json('data/intersections.json').rows.find(r => r[0] === '예술의전당');
assert.equal(ix[1], 'Seoul Arts Center');
const {lon,lat,kx,kz} = m.origin;
const signs = json('data/guide-sign-dests.json').map(r => [...r, (r[3]-lon)*kx, (lat-r[2])*kz]);
const sac = signs.find(r => r[0] === ix[0]);
assert.ok(Math.hypot(sac[5]-ix[2],sac[6]-ix[3]) < 1);
assert.ok(pickDests(signs, 2717, 8520, .38, 1, -28, 28).includes(sac));
assert.ok(!pickDests(signs, 2717, 8520, -.38, -1, -28, 28).includes(sac));
console.log('[PASS] Seoul Arts Center approach geometry, northbound merge and sign directions');
