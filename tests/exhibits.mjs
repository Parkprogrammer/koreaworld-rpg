// Ships, aircraft and engines to walk round (public/exhibits): real sizes, clear of roads and buildings of the game map, decks one can walk on, gates that
// keep the published hours.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { landAt } from '../scripts/bake-salt-pans.mjs';
import { inPoly, near, segD, xz } from '../scripts/lib/korea-cells.mjs';
import { YARDS, berthed } from '../public/exhibits/taken.js';
import { cell, lines } from '../public/exhibits/board.js';
import { frameOf, gangway, rampSolids, world } from '../public/exhibits/frame.js';
import { kindsOf } from '../public/exhibits/kinds.js';
import { EXHIBITS } from '../public/exhibits/list.js';
import { uvOf } from '../public/exhibits/mesh.js';
import { SITES } from '../public/exhibits/places.js';
import { hoursOn, restsToday, stateOf } from '../public/exhibits/rules.js';
import { boardLines, gateLines, shutLine } from '../public/exhibits/text.js';
import { sculpt } from '../public/nature/kit.js';
import { createSolids } from '../public/traffic-ext/moving-solids.js';
import { dateOf, dayNumber } from '../public/visit/east/when.js';

const words = JSON.parse(readFileSync('public/i18n/en.json', 'utf8')), day = (y, m, d, h) => ({ ...dateOf(dayNumber(y, m, d)), h });
const known = s => assert(words[s], `no English for ${s}`);

// ---- the small list and the table agree ----
assert.deepEqual(EXHIBITS.map(e => e[0].slice(8)), Object.keys(SITES));
for (const [id, lat, lon, wake] of EXHIBITS) { const s = SITES[id.slice(8)]; assert.deepEqual([lat, lon], [s.lat, s.lon]); assert(wake >= 300 && wake <= 1200); }

for (const [id, site] of Object.entries(SITES)) {
  const [x0, z0] = xz(site.lon, site.lat), kinds = await kindsOf(site.show), frames = [];
  let total = 0;
  for (const e of site.show) {
    const kind = kinds[e.kind], gates = e.gate ? [[e.gate.z, e.gate.side]] : [], S = sculpt().at(0, 0, 0), faces = [];
    for (const step of kind.build(S, { ...e, gates }, faces)) assert.equal(step, undefined);
    total += S.tris;
    const o = S.done(), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (let i = 0; i < o.p.length; i++) { assert(Number.isFinite(o.p[i]), `${id} ${e.ko}: broken corner`); if (o.p[i - i % 3 + 1] < .02 && e.on === 'ground' && !e.hull) continue; lo[i % 3] = Math.min(lo[i % 3], o.p[i]); hi[i % 3] = Math.max(hi[i % 3], o.p[i]); } // track and footings do not count
    // published length and breadth, to 4 parts in 100; oars and rudders of the wooden ships reach out
    const [wide, , long] = [0, 1, 2].map(k => hi[k] - lo[k]), rowed = e.hull ? 4.2 : 0, breadth = e.span || e.beam || e.wide;
    assert(Math.abs(long - e.length) < e.length * .04, `${id} ${e.ko}: ${long.toFixed(1)} m long, not ${e.length}`);
    if (breadth) assert(wide > breadth * .96 && wide < breadth * 1.06 + rowed, `${id} ${e.ko}: ${wide.toFixed(1)} m wide, not ${breadth}`);
    if (e.span || e.wide) assert(Math.abs(hi[1] - e.high) < e.high * .05, `${id} ${e.ko}: ${hi[1].toFixed(1)} m high, not ${e.high}`);
    frames.push([e, frameOf(e, x0, z0, () => 0)]);
    // words
    for (const s of [e.ko, e.type, ...e.notes]) if (/[가-힣]/.test(s)) known(s);
    for (const [s] of boardLines(e, s => s)) known(s);
    assert(lines(e).length >= 3 && lines(e).length <= 4, `${e.ko}: the board has its lines`);
  }
  assert(total < 19000, `${id}: ${total} triangles`);

  // ---- on the map: hull and body clear of roads, of buildings, of each other ----
  const spots = frames.map(([e, f]) => { const out = [], l = (e.hull || e.length) / 2, w = (e.span || e.beam || e.wide) / 2; for (let b = -l; b <= l; b += l / 8) for (const a of [-w, 0, w]) out.push(world(f, a, b)); return out; });
  frames.forEach(([e], i) => {
    for (const [x, z] of spots[i]) near(x, z, c => {
      for (const p of c.b) assert(!inPoly(x, z, p), `${id} ${e.ko} stands in a building of the map`);
      for (const [half, p] of c.r) for (let k = 0; k + 3 < p.length; k += 2) assert(segD(x, z, p[k], p[k + 1], p[k + 2], p[k + 3]) > half, `${id} ${e.ko} stands on a road`);
    });
    if (e.on === 'sea') assert(spots[i].every(p => berthed(...p)) && !berthed(x0 + 400, z0 + 400), `${id} ${e.ko}: fishing boats keep clear of the hull`);
    if (e.on === 'ground' && id !== 'yeosu') assert(spots[i].filter(p => YARDS.some(r => inPoly(...p, r))).length > spots[i].length * .95, `${id} ${e.ko}: no guessed car park round it`);
    if (e.on === 'ground') assert(spots[i].every(([x, z]) => !landAt(x, z)?.sea), `${id} ${e.ko} stands on land`);
    frames.slice(i + 1).forEach(([other, g], k) => { // rectangles apart along one of the four axes
      const box = (q, h) => { const l = q.length / 2, w = (q.span || q.beam || q.wide) / 2; return [[-w, -l], [w, -l], [w, l], [-w, l]].map(([a, b]) => world(h, a, b)); }, [A, B] = [box(e, frames[i][1]), box(other, g)];
      const apart = [frames[i][1].yaw, frames[i][1].yaw + Math.PI / 2, g.yaw, g.yaw + Math.PI / 2].some(a => { const s = P => P.map(([x, z]) => x * Math.sin(a) + z * Math.cos(a)), [p, q] = [s(A), s(B)]; return Math.max(...p) < Math.min(...q) || Math.max(...q) < Math.min(...p); });
      assert(apart, `${id}: ${e.ko} and ${frames[i + 1 + k][0].ko} are apart`);
    });
  });
  for (const s of [site.ko]) known(s);
  for (const [s] of [...gateLines(site, hoursOn(site, day(2026, 6, 3, 12)), s => s), ...['works', 'rest', 'early', 'late', 'shut'].map(k => shutLine(k, [9, 18]))]) known(s);
}

// ---- up the gangway and over the deck, whichever is higher, quay or deck ----
for (const quay of [2.2, 4.6, 9.5]) for (const id of ['gunsan', 'yeosu', 'tongyeong']) {
  const site = SITES[id], [e] = site.show, kind = (await kindsOf([e]))[e.kind], shore = e.on === 'sea', f = frameOf(e, 0, 0, () => quay), H = () => quay;
  const out = (x, z) => { const [px, pz] = [e.gate.side * Math.cos(f.yaw), -e.gate.side * Math.sin(f.yaw)]; return (x - f.x) * px + (z - f.z) * pz; };
  const edge = kind.edge(e, e.gate.z), g = gangway(e, f, edge, H, (x, z) => shore && out(x, z) < edge.x + 4), solids = createSolids();
  assert(g, `${id}: a gangway reaches the quay at ${quay} m`);
  assert(Math.abs(g.top) <= g.long * .6 + .05, `${id}: gangway of ${g.long.toFixed(1)} m for ${g.top.toFixed(1)} m`);
  for (const [parts, at] of [[kind.solids({ ...e, gates: [[e.gate.z, e.gate.side]] }), f], [rampSolids(g), g]]) solids.move(solids.add(parts), at.x, at.y, at.z, Math.sin(at.yaw), Math.cos(at.yaw));
  const p = { x: g.x, z: g.z }; let y = g.y;
  for (let t = 0; t < g.long + 1.6; t += .1) { // steps of 10 cm, never more than 30 cm up at once
    [p.x, p.z] = world(g, 0, t);
    const top = solids.top(p.x, p.z, y + .3), q = { ...p }, was = y;
    y = Math.max(top, t < .2 ? g.y : -99);
    assert(y > was - .35, `${id}, quay ${quay}: the way on board has a hole at ${t.toFixed(1)} m`);
    assert(!solids.push(q, .35, y + .4, y + .4, {}), `${id}, quay ${quay}: something is in the way at ${t.toFixed(1)} m`);
  }
  assert(Math.abs(y - f.y - edge.y) < .2, `${id}: on deck`);
  // the rail holds a walker on the other side
  const q = { x: 0, z: 0 }; [q.x, q.z] = world(f, -e.gate.side * (edge.x - .1), e.gate.z);
  assert(solids.push(q, .35, y + .4, y + .4, {}), `${id}: a rail on the far side`);
}

// ---- into the cabin of the C-54 at Sacheon, and not while the museum is shut ----
{
  const [kind, e] = [(await kindsOf([{ kind: 'plane' }])).plane, SITES.sacheon.show.find(q => q.model === 'c54')], solids = createSolids(), parts = kind.solids(e), foot = kind.chain(e)[0].pts, x = (foot[0][0] + foot[1][0]) / 2;
  solids.move(solids.add(parts), 0, 0, 0, 0, 1);
  let y = 0;
  const go = (px, pz) => { const top = solids.top(px, pz, y + .3), q = { x: px, z: pz }, was = y; y = Math.max(0, top); assert(y > was - .35 && !solids.push(q, .22, y + .4, y + .4, {}), `the way into the cabin is clear at ${px.toFixed(1)}, ${pz.toFixed(1)}, ${y.toFixed(1)}`); };
  const nose = e.length / 2, doorZ = nose - 18.8;
  for (let z = foot[0][1] - .4; z < doorZ; z += .1) go(x, z);
  assert(Math.abs(y - 2.75) < .06, `at the door: ${y}`);
  for (let q = x; q > 0; q -= .1) go(q, doorZ);
  for (let z = doorZ; z < nose - 6; z += .1) go(0, z);
  assert(Math.abs(y - 2.75) < .06, 'through the cabin to the front');
  solids.move(solids.add(kind.chain(e)), 0, 0, 0, 0, 1);
  assert(solids.push({ x, z: foot[0][1] + .02 }, .3, .4, .4, {}), 'the bar holds a visitor back');
}

// ---- hours ----
const at = (id, ...d) => stateOf(SITES[id], day(...d));
assert.equal(at('gunsan', 2026, 12, 29, 12), 'open');
assert.equal(at('gunsan', 2026, 12, 28, 12), 'rest', 'Monday');
assert.equal(at('gunsan', 2026, 12, 29, 17.2), 'shut', 'closes at five in winter');
assert.equal(at('gunsan', 2026, 7, 14, 17.2), 'open', 'closes at six in summer');
assert.equal(at('gunsan', 2026, 7, 14, 17.7), 'late');
assert.equal(at('yeosu', 2026, 1, 1, 3), 'open', 'the square is never shut');
assert.equal(at('sapgyo', 2026, 12, 29, 12), 'works');
assert.equal(at('tongyeong', 2026, 12, 29, 16.9), 'open');
assert.equal(at('sacheon', 2026, 12, 28, 12), 'rest');
assert.equal(at('uiwang', 2026, 7, 14, 9.2), 'early');
assert.equal(restsToday(SITES.namhae, day(2026, 12, 28, 12)), false);

// ---- board faces: inside the picture, everything else without one ----
const uv = uvOf({ n: 12 }, [[2, cell(1, 2)]]);
assert(uv.slice(0, 12).every(v => v === 65535) && uv.slice(12, 24).every(v => v < 65001));
console.log('exhibits ok:', Object.keys(SITES).length, 'places,', Object.values(SITES).flatMap(s => s.show).length, 'exhibits');
