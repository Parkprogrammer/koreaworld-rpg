// Regular traditional performances outside Seoul: published days and hours, yards on free ground of the map, rhythms, and motion without jumps, collisions or
// feet in the ground.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ACTS, castOf, lengthOf, sceneAt } from '../public/stages/acts/index.js';
import { ROPE, SALPAN } from '../public/stages/acts/feats.js';
import { BAND, ROLE, band } from '../public/stages/acts/players.js';
import { LOOKS } from '../public/stages/dress.js';
import { HIP, SHOULDER, createPose, sink } from '../public/stages/figure.js';
import { JANGDAN, createDrums, hit, phase, strokes } from '../public/stages/jangdan.js';
import { STAGES as LIST } from '../public/stages/list.js';
import { STAGES, carried, stageOf } from '../public/stages/programme.js';
import { LONG, SHORT, trail } from '../public/stages/ribbon.js';
import { RADIUS } from '../public/stages/yard.js';
import { dateOf, dayNumber, nextOf, program } from '../public/visit/east/when.js';
import { isRun } from '../public/lib/ski-ground.js';
import { xz } from '../public/visit/places.js';
import { clear } from '../scripts/lib/country/ground.mjs';
import { lcAt } from '../scripts/lib/korea-landcover.mjs';

// ---- the list that the game loads, against the programme and the map
assert.deepEqual(LIST.map(p => p[0]), STAGES.map(s => 'stage-' + s.id));
for (const [i, [id, lat, lon]] of LIST.entries()) {
  const s = STAGES[i], [x, z] = xz(lat, lon);
  assert(Math.hypot(x - s.at[0], z - s.at[1]) < 1, `${id}: list and programme`);
  assert(clear(...s.at, RADIUS + 1.5), `${id}: a building or a road in the yard`);
  for (let a = 0; a < 8; a++) assert.notEqual(lcAt(s.at[0] + Math.sin(a * Math.PI / 4) * 12, s.at[1] + Math.cos(a * Math.PI / 4) * 12), 3, `${id}: water`);
}
const cleared = JSON.parse(fs.readFileSync(new URL('../public/data/landmark-tree-clear.json', import.meta.url))).circles;
for (const [id, lat, lon] of LIST) assert(cleared.some(c => c[0] === lat && c[1] === lon && c[2] >= 8.4 + 7.5 && isRun(c)), `${id}: plants may grow in the yard or under the benches`);
const near = (id, x, z, m) => { const [a, b] = stageOf(id).at; assert(Math.hypot(a - x, b - z) < m, `${id}: ${Math.hypot(a - x, b - z) | 0} m from its place`); };
const heroes = JSON.parse(fs.readFileSync(new URL('../public/data/world-static.json', import.meta.url))).heroLandmarks, hero = id => { const h = heroes.find(q => q.id === id); return xz(h.lat, h.lon); };
near('miryang', ...hero('miryang-yeongnamnu'), 40);
near('gangneung', ...hero('gangneung-ojukheon'), 80);

// ---- days and hours as published
const on = (id, y, m, d) => stageOf(id).rows.filter(r => r.on({ ...dateOf(dayNumber(y, m, d)), h: r.from })).map(r => r.from);
assert.deepEqual([on('anseong', 2026, 4, 4), on('anseong', 2026, 11, 29), on('anseong', 2026, 12, 5), on('anseong', 2026, 6, 5)], [[14], [14], [], []]);
assert.deepEqual(on('yongin', 2026, 12, 29), [11.5, 12.5, 16], 'a Tuesday in winter');
assert.deepEqual(on('yongin', 2026, 6, 30), [11, 12, 16], 'a Tuesday in summer');
assert.deepEqual(on('yongin', 2026, 12, 25), [12, 16], 'Christmas, a Friday');
assert.deepEqual(on('yongin', 2027, 3, 1), [12, 16], 'a holiday on a Monday');
for (let n = 0; n < 90; n++) { const d = dateOf(dayNumber(2026, 12, 1) + n); for (const s of STAGES) assert(s.id === 'yongin' || !s.rows.some(r => r.on(d)), `${s.id}: nothing is published for the winter, ${d.md}`); }
assert.deepEqual([on('pyeongtaek', 2026, 4, 11), on('pyeongtaek', 2026, 4, 18), on('pyeongtaek', 2026, 5, 16), on('pyeongtaek', 2026, 5, 24)], [[14], [16], [], []]);
assert.deepEqual([on('yangju', 2026, 5, 9), on('yangju', 2026, 5, 16), on('yangju', 2026, 7, 11)], [[15], [], []]);
assert.deepEqual([on('incheon', 2026, 10, 10), on('incheon', 2026, 10, 4), on('incheon', 2026, 10, 11)], [[17], [15], []]);
assert.deepEqual([on('miryang', 2026, 6, 27), on('miryang', 2026, 7, 4), on('miryang', 2026, 9, 5)], [[15], [], [15]]);
assert.deepEqual([on('gangneung', 2026, 7, 18), on('gangneung', 2026, 8, 21), on('gangneung', 2026, 8, 23)], [[19, 19], [19], []]);
assert.deepEqual([on('imsil', 2026, 7, 4), on('imsil', 2026, 9, 5), on('imsil', 2026, 9, 12)], [[20], [20], []]);
assert.deepEqual([on('buyeo', 2026, 3, 7), on('buyeo', 2026, 8, 8)], [[14], []]);
for (let n = 0; n < 365; n++) { const d = dateOf(dayNumber(2026, 1, 1) + n); for (const r of stageOf('pyeongtaek').rows) if (r.on(d)) assert.equal(d.dow, 6, `Pyeongtaek plays on Saturdays: ${d.md}`); }
for (const s of STAGES) { const next = nextOf(s.rows, { ...dateOf(dayNumber(2026, 12, 29)), h: 8 }); assert(next, `${s.id}: never again`); assert.equal(carried(s, 2027), s.year > 0); }
assert.equal(program(stageOf('gangneung').rows, { ...dateOf(dayNumber(2026, 7, 18)), h: 19.5 }).id, 'opening', 'the tightrope is there on the first night only');

// ---- rhythms
const struck = (name, sign) => { const j = JANGDAN[name], out = []; strokes(name, 0, j.n * j.small, (s, t) => { if (s === sign) out.push(Math.round(t / j.small) + 1); }); return out; };
assert.equal(struck('chilchae', 'G').length, 7, 'seven strokes of the gong');
assert.deepEqual(JANGDAN.chilchae.beats.map((b, i, a) => (a[i + 1] || 37) - b), [3, 2, 3, 2, 3, 3, 3, 2, 3, 2, 2, 3, 3, 2]);
assert(struck('samchae', 'D').includes(8), 'the strong stroke on the second third of the third beat');
assert.deepEqual([...struck('taryeong', 'J'), ...struck('taryeong', 'D')].sort((a, b) => a - b), [1, 4, 6, 7, 9, 12]);
const tempo = name => 60 / (JANGDAN[name].small * JANGDAN[name].n / JANGDAN[name].beats.length);
assert(tempo('gutgeori') >= 60 && tempo('gutgeori') <= 70 && tempo('samchae') >= 80 && tempo('samchae') <= 110);
for (const name of Object.keys(JANGDAN)) {
  let last = -1;
  for (let t = 0; t < 12; t += .05) { const { beat } = phase(name, t); assert(beat >= last); last = beat; }
  assert(hit(name, ['J'], 0) === 1);
}
{ // however long the frames are, each stroke sounds once and in time
  const heard = [];
  let t = 0;
  const d = createDrums((v, g, wait) => { if (v === 'buk') heard.push(t + wait); });
  for (const dt of Array.from({ length: 400 }, (_, i) => [.016, .033, .05, .021][i % 4])) { d.step('a', 'samchae', t, 1); t += dt; }
  heard.forEach((h, i) => assert(Math.abs(h - i * .585) < .002, `beat ${i} at ${h}`));
  assert(heard.length > 18);
}

// ---- every act: finite, inside the yard, nobody through another, no leap from one frame to the next, nobody under the ground
for (const s of STAGES) for (const r of s.rows) {
  for (const a of r.acts) assert(ACTS[a], `${s.id}: ${a}`);
  assert.equal(r.acts.at(-1), 'together');
  assert(castOf(r.acts).length <= 18 && lengthOf(r.acts) < 300, `${s.id} ${r.id}`);
}
for (const [id, role] of Object.entries(ROLE)) assert(LOOKS[role], id);
for (const [name, act] of Object.entries(ACTS)) {
  const ids = act.needs.length ? act.needs : ['soe', 'jing', 'jang1', 'buk', 'mok1', 'halmi'], tops = [];
  const C = { ids, cast: Object.fromEntries(ids.map(i => [i, createPose()])), rope: {}, plays: () => true, streamers() {}, hoop(i, who, up) { tops.push(up); } }, before = {}, q = {};
  for (let t = 0; t < act.seconds; t += 1 / 30) {
    sceneAt([name], t, q);
    for (const i of ids) C.cast[i].on = false;
    act.pose(C, q.t, q.k, q.rhythm, q.s);
    if (!act.own) band(C, q.rhythm, q.s, q.k);
    for (const i of ids) {
      const p = C.cast[i];
      if (!p.on) { delete before[i]; continue; }
      const hips = p.y + (HIP - (p.plant ? sink(p) : 0)) * p.size, at = [p.x, hips, p.z];
      assert([...at, p.yaw, p.pitch, p.roll, ...p.head, ...p.arms.flat(), ...p.legs.flat()].every(Number.isFinite), `${name} ${i} ${t}`);
      assert(hips > .1, `${name}: ${i} sinks at ${t.toFixed(1)}`);
      assert(name === 'pangut' || i === 'walker' || Math.hypot(p.x, p.z) < RADIUS, `${name}: ${i} leaves the yard`);
      if (before[i]) { const v = Math.hypot(at[0] - before[i][0], at[1] - before[i][1], at[2] - before[i][2]) * 30; assert(v < 13, `${name}: ${i} jumps at ${t.toFixed(1)} (${v.toFixed(0)} m/s)`); }
      before[i] = at;
      for (const j of ids) if (j < i && C.cast[j].on && Math.abs(C.cast[j].y - p.y) < 1) assert(Math.hypot(p.x - C.cast[j].x, p.z - C.cast[j].z) > .15, `${name}: ${i} through ${j} at ${t.toFixed(1)}`);
    }
  }
  if (name === 'beona') assert(Math.max(...tops) > 2 && Math.min(...tops) === 0, 'hoops fly up and come back to the stick');
}
assert(BAND.every(id => ROLE[id]));
{ // the walker is on the rope, the rope gives under them, three stand on top of each other
  const C = { ids: [], cast: Object.fromEntries(ACTS.eoreum.needs.map(i => [i, createPose()])), rope: {} };
  for (const t of [6, 9, 12, 16, 20, 43]) { ACTS.eoreum.pose(C, t, t, 'gutgeori', t); const p = C.cast.walker; assert(Math.abs(p.y - (ROPE.high - C.rope.sag)) < .01 && C.rope.sag > 0 && Math.abs(p.x) < ROPE.half); }
  const M = { ids: [], cast: Object.fromEntries(ACTS.mudong.needs.map(i => [i, createPose()])), streamers() {} };
  ACTS.mudong.pose(M, 15, 20, 'samchae', 15);
  const { hand2, hand3, kid2 } = M.cast;
  assert(hand3.y > 1.1 && hand3.y < HIP + SHOULDER + .1 && kid2.y > 2.4 && kid2.y < 3 && Math.hypot(kid2.x - hand2.x, kid2.z - hand2.z) < .01);
  for (const f of SALPAN) assert(Math.abs(f.x + f.d) <= 3.9);
}

// ---- streamers: unbroken, no longer than they are, the long one reaches over the yard
for (const kind of ['round', 'both', 'long']) {
  const length = kind === 'long' ? LONG : SHORT;
  let far = 0;
  for (let k = 0; k < 16; k += .13) {
    let way = 0, last = null;
    for (let i = 0; i <= 64; i++) {
      const p = [...trail(kind, k, i / 64 * length, length, 1.7, [0, 0, 0])];
      if (last) way += Math.hypot(...p.map((v, j) => v - last[j]));
      last = p; far = Math.max(far, Math.hypot(p[0], p[2]));
    }
    assert(way < length * 1.6 && way > length * .5, `${kind}: ${way.toFixed(1)} m of ${length}`);
  }
  assert(kind === 'long' ? far > 2 : far < 1);
}

// ---- words: Korean for the signs, English for the rest
const en = JSON.parse(fs.readFileSync(new URL('../public/i18n/en.json', import.meta.url)));
for (const w of [...STAGES.map(s => s.name), ...Object.values(ACTS).map(a => a.text)]) assert(en[w], `${w}: no English`);
console.log(`stages: ${STAGES.length} yards, ${Object.keys(ACTS).length} acts, ${Object.keys(JANGDAN).length} rhythms, days and motion hold`);
