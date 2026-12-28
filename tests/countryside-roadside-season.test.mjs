import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { needsBuild, siteJob } from '../public/nature/index.js';
import { appendSite, naturePool, LOW } from '../public/nature/kit.js';
import * as roadside from '../public/countryside/roadside/index.js';
import { date } from '../public/countryside/roadside/calendar.js';
import { active, bedOf } from '../public/countryside/roadside/flowers.js';
import { choose, createPlaces } from '../public/countryside/roadside/places.js';
import { CELL } from '../public/countryside/roadside/survey.js';
import { buildSite } from './lib/countryside.mjs';

const winter = date(1, 1), summer = date(6, 20);

// A single loaded road cell surrounded by missing chunks. Exercise the same
// clock, calm period and key/version handoff used by the shared renderer.
function visit(i, { hill = false, notices = false } = {}) {
  const x = (i + .5) * CELL, z = 80;
  const way = { pts: [[x - 240, z], [x + 240, z]], c: 3, w: 7 };
  const village = { x, z: 160, r: 2, gate: { x, z: 160 } };
  let probes = 0, occupied = false, checks = 0;
  const env = {
    day: winter, hour: 11, H: a => hill ? 400 + .04 * a : 4, cover: () => 11,
    road(a, b, r) {
      probes++;
      return Math.abs(b - z) - way.w / 2 < r ? { way } : null;
    },
    free() { checks++; return !occupied; },
    county: () => ({ name: '성주군' }),
    villages: { stats: { tiles: 1, villages: 1 }, near: () => notices ? [village] : [], town: () => null },
  };
  const sites = roadside.createRoadside((a, b) => a === x && b === z);
  const read = (day, hour = 11) => {
    env.day = day;
    env.hour = hour;
    return sites(null, x, z, roadside.R, env)[0];
  };
  for (let n = 0; n < 5; n++) read(winter);
  assert.equal(probes, 25);
  return {
    env, read, fresh: () => choose(i, 0, env), build: s => buildSite(roadside, s, env),
    occupied(value) { occupied = value; },
    counts: () => ({ probes, checks }),
  };
}

test('flower beds appear after a winter visit, grow and retire on the same verge', () => {
  const v = visit(1);
  assert.equal(v.read(winter), undefined);
  const bloom = v.read(summer);
  const before = v.counts();
  assert.equal(before.probes, 50, 'a dormant bed gets one placement when first in season');
  assert.equal(bloom.kind, 'flowers');
  for (let i = 0; i < 100; i++) assert.equal(v.read(summer, i % 24), bloom);
  const autumn = v.read(date(9, 20));
  assert.notEqual(autumn.bed, bloom.bed);
  assert.notEqual(autumn.version, bloom.version);
  assert.equal(autumn.k, bloom.k);
  assert.deepEqual(v.counts(), before, 'an established bed needs no new survey or collider queries');
  assert.deepEqual(autumn, v.fresh());
  assert(v.build(autumn).tris[0] > 0);
  const empty = v.read(winter);
  assert.equal(empty.k, bloom.k);
  assert(empty.hidden);
  assert.deepEqual(v.build(empty).tris, [0, 0]);
  assert.equal(v.read(winter), empty);
  assert.deepEqual(v.read(summer), bloom);
});

test('a fixed hut closes at 19:30, reopens at 08:00 and stays bare outside the sale season', () => {
  const v = visit(0);
  const bare = v.read(winter);
  assert(bare.hut && !bare.sold);
  const clock = v.counts();
  // While a previously drawn hut exists, free() would reject its own position.
  v.occupied(true);
  const open = v.read(summer, 8);
  assert.equal(open.sold, 'chamoe');
  assert.equal(v.read(summer, 19.49), open);
  const closed = v.read(summer, 19.5);
  assert.equal(v.read(summer, 7.99), closed);
  assert.equal(closed.k, open.k);
  assert.notEqual(closed.version, open.version);
  assert.deepEqual(v.counts(), clock);
  assert.deepEqual(v.build(closed).solids, [], 'foreign obstacles still respected at build time');
  v.occupied(false);
  // A yielded job keeps its original appearance, even across a clock jump.
  const day = v.build(open), night = v.build(closed);
  assert(day.tris[1] > night.tris[1] + 60);
  assert.deepEqual(day.solids, night.solids);
  assert(night.tris[0] > v.build(bare).tris[0]);
  assert.deepEqual(v.read(winter), bare);
});

test('retiring an awning cancels a queued build and does not leave solids', () => {
  const v = visit(-1);
  assert.equal(v.read(winter), undefined);
  const active = v.read(summer);
  assert(!active.hut && v.build(active).solids.length);
  const key = roadside.id + ':' + active.k;
  const jobs = [siteJob(roadside, active, key)];
  const empty = v.read(winter);
  assert.equal(empty.k, active.k);
  assert(needsBuild(key, empty, new Map(), jobs, () => true));
  assert.equal(jobs.length, 0);
  const out = v.build(empty);
  assert.deepEqual(out.solids, []);
  assert.deepEqual(out.texts, []);
  assert.deepEqual(out.tris, [0, 0]);
  const built = new Map([[key, { version: empty.version }]]);
  assert(!needsBuild(key, empty, built, [], () => true));
  assert(needsBuild(key, v.read(summer), built, [], () => true));
});

test('an open stall closes and reopens in the rendered mesh without moving the player', t => {
  const v = visit(0);
  const pool = naturePool(THREE, new THREE.Scene());
  t.after(() => pool.dispose());
  const built = new Map(), key = 'roadside:stand0_0';
  const vertices = pool.mesh.geometry.attributes.position;
  function draw(hour) {
    const site = v.read(summer, hour);
    assert.equal(roadside.id + ':' + site.k, key);
    if (needsBuild(key, site, built, [], () => true, { observed: () => true })) {
      const { shapes: [far, near] } = v.build(site);
      built.set(key, { version: site.version, far, near, R: roadside.R, F: roadside.FINE });
    }
    const parts = [];
    appendSite(parts, [], key, built.get(key), 1, true);
    assert.deepEqual(parts.map(p => p.id), [key, key + '+']);
    const count = pool.show(parts, LOW);
    assert.equal(pool.count, count, 'draw range matches the selected vertex count');
    return count;
  }
  const day = draw(11);
  const first = vertices.version;
  assert.equal(draw(12), day);
  assert.equal(vertices.version, first);
  const night = draw(20);
  assert(night > 0 && night < day);
  assert.equal(vertices.version, first + 1);
  assert.equal(draw(8), day);
  assert.equal(vertices.version, first + 2);
});

test('snow supplies observe both edges of the winter season on a steep road', () => {
  const v = visit(-6, { hill: true });
  const box = v.read(date(3, 15));
  assert.equal(box.kind, 'grit');
  assert(v.build(box).solids.length);
  const gone = v.read(date(3, 16));
  assert(gone.hidden);
  assert.deepEqual(v.build(gone).solids, []);
  assert.equal(v.read(date(11, 14)), gone);
  assert.equal(v.read(date(11, 15)), box);
});

test('notices change only with displayed text and leave fixed roadside signs alone', () => {
  const v = visit(89, { notices: true });
  const jan = v.read(winter);
  assert.match(jan.rows[0].text, /눈/);
  assert.equal(v.read(winter + 1), jan);
  const jun = v.read(summer);
  assert.match(jun.rows[0].text, /물놀이/);
  assert.deepEqual(jun, v.fresh());
  assert.deepEqual(v.build(jun).solids, v.build(jan).solids);
  const fixed = visit(8);
  const sign = fixed.read(winter);
  assert.equal(sign.kind, 'warning');
  assert.equal(fixed.read(summer), sign);
});

test('late activation respects road readiness and the shared three-cell survey limit', () => {
  const v = visit(0);
  const way = { pts: [[-600, 80], [1500, 80]], c: 3, w: 7 };
  let calls = 0, loaded = true;
  v.env.road = (a, b, r) => {
    calls++;
    return Math.abs(b - 80) - 3.5 < r ? { way } : null;
  };
  const sites = roadside.createRoadside((x, z) => loaded && z === 80);
  const scan = day => {
    v.env.day = day;
    const before = calls;
    const list = sites(null, 400, 80, 760, v.env);
    assert(calls - before <= 75);
    return list;
  };
  for (let n = 0; n < 12; n++) scan(winter);
  const cold = calls;
  loaded = false;
  assert(!scan(summer).some(s => s.kind === 'flowers'));
  assert.equal(calls, cold);
  loaded = true;
  for (let n = 0; n < 5; n++) scan(summer);
  assert(scan(summer).filter(s => s.kind === 'flowers').length >= 3);
  assert(calls > cold + 75, 'activation needed more than one batch');
  const warm = calls;
  scan(winter);
  scan(summer);
  assert.equal(calls, warm);
});

test('the dormant check matches the full flower calendar, including the southern rapeseed season', () => {
  for (const region of [null, { sido: '제주', county: '제주시' }]) {
    for (let day = 0; day <= 365; day++) assert.equal(active(region, day), !!bedOf(region, day, .5));
  }
});

test('a long trip caps the roadside cache without evicting a hut on the return approach', () => {
  const v = visit(0);
  const grid = createPlaces(() => true);
  const read = i => grid.near((i + .5) * CELL, 80, 60, v.env)[0];
  const hut = read(0);
  assert(hut.hut);
  for (let i = 1; i < 144; i++) read(i);
  assert.equal(grid.known.size, 144);
  v.occupied(true);
  read(-1);
  assert.equal(read(0), hut);
  for (let i = 1; i < 300; i++) read(-i);
  assert.equal(grid.known.size, 144);
  assert(![...grid.known.values()].some(entry => entry?.current === hut));
});
