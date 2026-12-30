// Verify where the activity app actually sends a walker. Use the game's
// models, counters and seat availability, without a renderer or streamed terrain.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from '../src/three-ns.js';
import { THINGS, goThing } from '../public/ui/things-to-do.js';
import { xz } from '../public/visit/places.js';
import { DOORS } from '../public/rides/magic-island.js';
import { RIDES } from '../public/rides/everland/list.js';
import { unpack } from '../public/rides/everland/unpack.js';
import { createPark } from '../public/rides/everland/park.js';
import { createSeoulLand } from '../public/rides/regional/seoulland.js';
import { createGyeongju } from '../public/rides/regional/gyeongju.js';
import { createGuide } from '../public/skywalks/guide.js';
import { BOARD_AT } from '../public/skywalks/works.js';
import { createPlaces as gardens } from '../public/gardens/places.js';
import { createLive } from '../public/gardens/live/index.js';
import { pointOf } from '../public/gardens/zoo/plan.js';
import { createPlaces as retreats } from '../public/retreats/places.js';
import { momentOf } from '../public/retreats/calendar.js';
import { stateOf } from '../public/retreats/guests.js';
import { createSeats } from '../public/retreats/live/seats.js';
import { gap } from '../public/skywatch/site.js';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url));
const data = path => JSON.parse(read('data/' + path + '.json'));
const st = { mode: 'walk', pos: new THREE.Vector3() }, scene = new THREE.Scene();
const origin = { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 };
const game = globalThis.__game = { st, scene, manifest: { origin }, heightAt: () => 0, clockH: 12,
  setMode: mode => { st.mode = mode; },
  ensureSearch: async () => ({ visit: row => {
    // Teleport chooses the landing height before returning. Switching to walk afterwards is too late.
    if (st.mode !== 'walk') failures.push(row[0] + ' (airborne)');
    st.pos.set(row[3], 0, row[4]);
  } }) };
const kit = { G: () => game, L: k => k, hour: () => 12, onFoot: () => true, kept: {} };
const rows = THINGS.flatMap(([, group]) => group), failures = [];
let count = 0;
async function check(title, label, test) {
  const row = rows.find(r => r[0] === title)?.[2]?.find(r => r[0] === label);
  assert.ok(row, label);
  st.mode = 'fly'; st.pos.set(NaN, 0, NaN);
  assert.ok(await goThing(game, title, row), label);
  if (!await test(st.pos.x, st.pos.z)) failures.push(label);
  count++;
}

// Transform the same rectangles and polygons as buildLandmarkFootprints.
// A point inside the ride's action radius can also be inside its walls.
// settleArrival() pushes a walker clear of walls by 40 cm before the next interaction.
const meta = data('landmarks-meta').meta;
function footprints(id, [x, z]) {
  const model = meta.find(m => m.id === id);
  return (model?.coll || []).map(c => {
    const point = pointOf({ x, z, yaw: c.ry ?? c[5] ?? model.ry ?? 0 });
    const points = c.pts ?? [[c[0], c[2]], [c[1], c[2]], [c[1], c[3]], [c[0], c[3]]];
    return { pts: new Float32Array(points.flatMap(([a, b]) => point(a, b))) };
  });
}

// Street entrance, actual moving ride gates and the regional park models.
const island = read('rides/magic-island.bin');
const center = JSON.parse(island.subarray(0, island.indexOf(10))).origin;
const [ix, iz] = xz(center.lat, center.lon);
await check('놀이기구', '잠실 매직아일랜드', (x, z) => DOORS.some(([u, v]) => Math.hypot(x - ix - u, z - iz - v) < 7));
const raw = read('rides/everland/everland.bin');
const { head, ways } = unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length));
const park = createPark(ways, head.feet);
const parkWalls = Object.entries(head.sites).flatMap(([id, at]) => footprints(id, xz(...at)));
await check('놀이기구', '에버랜드', (x, z) => {
  if (parkWalls.some(f => gap(f, x, z) <= .4)) return false;
  return RIDES.some(r => {
    const [a, b] = xz(...head.sites[park.at[r.kinds[0]]]), [u, v] = park.gate[r.name];
    return !r.bay && Math.hypot(x - a - u, z - b - v) < r.r;
  });
});
for (const [label, create] of [['서울랜드', createSeoulLand], ['경주월드', createGyeongju]]) {
  const carriage = new THREE.Group();
  game.landmarks = { entries: [{ id: 'gyeongju-carousel', carriage }] };
  const rides = await create({ THREE, scene });
  await check('놀이기구', label, (x, z) => {
    rides.update(.6, st.pos, null, true);
    carriage.parkStep?.(() => 0);
    const out = []; rides.near(x, z, out);
    return out.some(o => o.kind === 'ride');
  });
  rides.dispose();
}

// Loading ground before the park should never hand the first tap to a car.
for (const [label, gate] of [['잠실 매직아일랜드', true], ['에버랜드', false]]) {
  const pin = rows.find(r => r[0] === '놀이기구')[2].find(p => p[0] === label);
  assert.ok(await goThing(game, '놀이기구', pin));
  const trip = st.activityTrip, car = { kind: 'car', d: 0, r: 4 }, other = { kind: 'gate', d: .1, r: 7 };
  const wait = trip.select([car, other]);
  assert.match(wait?.label ?? '', /준비/, label);
  const ride = { kind: gate ? 'gate' : 'ride', rideGate: gate, d: 1, r: 4 };
  assert.equal(trip.select([other, car, ride]), ride);
  assert.ok(!trip.preparing(), 'boarding ended the wait');
  assert.ok(!trip.select([car, other]), 'no loading lock after leaving the ride');
}

// A point by the stairs must reach the board even on a day with no entrance fee.
const bridges = data('skywalks/footbridges');
for (const [label, id] of Object.entries({ '여주 남한강': 'yeoju', '영천 보현산댐': 'bohyeon', '원주 소금산': 'ulleong', '강진 가우도': 'mangho', '진천 초평호': 'mir309' })) {
  const b = bridges.find(b => b.id === id);
  const boards = [-1, 1].map(e => [e * (b.len / 2 + BOARD_AT), Math.max(.9, b.w / 2 + .15) - .5, 2.6]);
  const guide = createGuide(kit, b, b, boards);
  await check('출렁다리 건너기', label, (x, z) => {
    const out = []; guide.offers(x, z, out);
    return out.some(o => o.icon === '🌉' && o.d < o.r);
  });
}

const parks = gardens(data('country/gardens'));
let boards;
game.interact = { register: o => { boards = o; } };
const garden = createLive({ THREE }, scene);
for (const label of ['세종수목원', '순천만', '전주동물원']) {
  await check('수목원 꽃구경, 동물원', label, (x, z) => {
    garden.tick(parks.near(x, z, 30).filter(p => p.name.includes(label)));
    const out = []; boards?.near(x, z, out);
    return out.some(o => o.d < o.r);
  });
}
garden.tick([]);

// Flat terrain, no occupied seat. Use the real opening calendar and the
// seeded fire state rather than assuming every tent always has a campfire.
const sites = retreats(data('country/retreats')), seats = createSeats(kit);
for (const label of ['유성온천', '수안보온천', '동래온천', '망상 캠핑장']) {
  await check('족욕, 야영데크, 모닥불', label, (x, z) => {
    const camp = label === '망상 캠핑장';
    const pieces = sites.near(x, z, 30).filter(p => label.startsWith(p.name)).flatMap(p => p.pieces)
      .filter(p => p.role === (camp ? 'pitch' : 'bath'));
    const offered = (month, hour) => {
      const t = momentOf(Date.UTC(2026, month - 1, 10, hour - 9));
      for (const p of pieces) {
        p.spot = { y: 0, yaw: p.yaw, point: pointOf(p) };
        p.state = stateOf(p, t, { celsius: 12 });
      }
      const out = []; seats.near(pieces, x, z, () => false, out, () => {});
      return out.some(o => o.d < o.r);
    };
    return camp ? offered(1, 20) && offered(8, 20) && !offered(8, 13) : offered(1, 13) && !offered(1, 23);
  });
}

const sitesOfSky = data('skywatch/sites').sites;
for (const [label, region] of Object.entries({ 영월: 'yeongwol', 화천: 'hwacheon', 양구: 'yanggu', 증평: 'jeungpyeong', 대전: 'daejeon', 김해: 'gimhae', 무주: 'muju', 제주: 'jeju' })) {
  const site = sitesOfSky.find(p => p.use === 'public' && p.id.split('-')[1] === region);
  const walls = footprints(site.id, xz(site.lat, site.lon));
  await check('망원경으로 별 보기', label, (a, b) => {
    const d = Math.min(...walls.map(f => gap(f, a, b)));
    return d > .4 && d <= 4.5;
  });
}
assert.deepEqual(failures, [], 'Unreachable activity app pins');
console.log('activity pins ok:', count);
