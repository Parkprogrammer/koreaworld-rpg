// 지방 도시 도착,발견,도장 판정 (DOM 없음, node 테스트 가능)
// data: city-data.js 의 CITY_DATA, toXZ(lat, lon) → [x, z] 미터, saved: 저장된 도장 { cities: {id: 시각}, spots: {id: 시각} }
// step(x, z, now) → { arrive, found, complete }: 도시에 새로 들어왔을 때 arrive(도시), 새로 찾은 발견 found[], 도시 발견을 다 모았을 때 complete
// food(선택): food-data.js 의 FOOD_DATA, 광역시 시장,먹거리 골목. 따로 저장(saved.food)하고 foodFound[], foodComplete 로 알림
export const SPOT_R = { r: 200, s: 300, a: 350, l: 350, p: 350, m: 300, f: 300 };
export const LEAVE_K = 1.3;
// Bus-stop estimates use 2 km circles. Existing atlas regions use 5 to
// 15 km. A supplemental centre has no influence outside its own circle.
const TOWN_RADIUS_M = 2000;

export function createCityCore(data, toXZ, saved, food) {
  const S = { cities: {}, spots: {}, ...(saved && typeof saved === 'object' ? saved : {}) };
  if (!S.cities || typeof S.cities !== 'object') S.cities = {};
  if (!S.spots || typeof S.spots !== 'object') S.spots = {};
  if (!S.food || typeof S.food !== 'object') S.food = {};
  const foodOf = new Map((food?.cities || []).map(f => [f.id, f]));
  const cities = data.cities.map(c => {
    const city = { id: c.id, name: c.name, full: c.full };
    city.regions = c.regions.map(([la, lo, rKm]) => { const [x, z] = toXZ(la, lo); return { x, z, rM: rKm * 1e3 }; });
    city.spots = c.spots.map(([name, kind, la, lo]) => { const [x, z] = toXZ(la, lo); return { id: `${c.id}/${name}`, name, kind, x, z, r: SPOT_R[kind] || 300 }; });
    const fd = foodOf.get(c.id);
    city.food = (fd?.spots || []).map(([name, kind, la, lo]) => { const [x, z] = toXZ(la, lo); return { id: `${c.id}/${name}`, name, kind, x, z, r: SPOT_R[kind] || 300, food: 1 }; });
    city.blurb = fd?.blurb || null;
    return city;
  });
  const regions = cities.flatMap(city => city.regions.map(g => ({ ...g, city })));
  // 도심 원 밖의 섬이나 이웃 시내에 더 가까운 역도 자기 도시의 발견 지점이다.
  // 도장 반경 안에서만 지점 소속이 우선. 겹치면 더 가까운 곳을 따른다.
  const places = [];
  for (const city of cities) {
    for (const place of city.spots) places.push({ city, place, order: places.length });
    for (const place of city.food) places.push({ city, place, order: places.length });
  }
  // Index only the small lookup list. The visible order of the cities and
  // their stamp lists stays unchanged, including equal-distance tie breaks.
  const reach = Math.max(300, ...Object.values(SPOT_R));
  places.sort((a, b) => a.place.x - b.place.x);
  const d2 = (x, z, p) => (x - p.x) ** 2 + (z - p.z) ** 2;
  let cur = null;

  // 0.5초 폴에서 같은 위치를 여러 놀이가 묻는다. 좌표 판정 한 건만 재사용하고 도장과 현재 도시는 매번 확인한다.
  let lastX, lastZ, lastArea = null;
  const locate = (x, z) => {
    if (x === lastX && z === lastZ) return lastArea;
    lastX = x; lastZ = z;
    let best = null, bd = Infinity;
    let lo = 0, hi = places.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (places[mid].place.x < x - reach) lo = mid + 1;
      else hi = mid;
    }
    for (let i = lo; i < places.length; i++) {
      const p = places[i];
      if (p.place.x > x + reach) break;
      const d = d2(x, z, p.place);
      if (d < p.place.r * p.place.r && (d < bd || d === bd && p.order < best.order)) { bd = d; best = p; }
    }
    if (!best) {
      for (const g of regions) {
        const d = d2(x, z, g);
        if (d < bd && (g.rM !== TOWN_RADIUS_M || d < TOWN_RADIUS_M ** 2)) { bd = d; best = g; }
      }
      // Keep the atlas rule: test only the nearest centre. A larger,
      // more distant city must not claim unassigned ground on the border.
      if (best && bd >= best.rM * best.rM) best = null;
    }
    lastArea = best;
    return best;
  };
  const cityAt = (x, z) => locate(x, z)?.city ?? null;
  const progress = c => ({ got: c.spots.filter(s => S.spots[s.id]).length, n: c.spots.length });
  const foodProgress = c => ({ got: c.food.filter(s => S.food[s.id]).length, n: c.food.length });

  function step(x, z, now = Date.now()) {
    const ev = { arrive: null, found: [], complete: null, first: false, foodFound: [], foodComplete: null };
    const area = locate(x, z);
    let c = area?.city;
    // 명소를 막 벗어났을 때 도심 판정과 번갈아 도착하지 않게 이탈 폭을 둔다.
    // 다른 도시의 명소 안으로 들어갔으면 즉시 그쪽을 발견할 수 있다.
    if (cur && c !== cur && !area?.place) {
      const near = p => d2(x, z, p) < (p.r * LEAVE_K) ** 2;
      if (cur.spots.some(near) || cur.food.some(near)) c = cur;
      else if (!c && !cur.regions.some(g => d2(x, z, g) < (g.rM * LEAVE_K) ** 2)) cur = null;
    }
    if (c && c !== cur) {
      cur = c; ev.arrive = c;
      if (!S.cities[c.id]) { S.cities[c.id] = now; ev.first = true; }
    }
    const here = cur;
    if (here) {
      for (const s of here.spots) if (!S.spots[s.id] && Math.hypot(x - s.x, z - s.z) < s.r) { S.spots[s.id] = now; ev.found.push(s); }
      if (ev.found.length && progress(here).got === here.spots.length) ev.complete = here;
      for (const s of here.food) if (!S.food[s.id] && Math.hypot(x - s.x, z - s.z) < s.r) { S.food[s.id] = now; ev.foodFound.push(s); }
      if (ev.foodFound.length && foodProgress(here).got === here.food.length) ev.foodComplete = here;
    }
    return ev;
  }

  // 지금 도시에서 아직 못 찾은 가장 가까운 발견: 도시 발견을 먼저, 다 찾았으면 시장,먹거리
  const nextSpot = (x, z) => {
    if (!cur) return null;
    for (const [list, got] of [[cur.spots, S.spots], [cur.food, S.food]]) {
      let best = null, bd = Infinity;
      for (const s of list) if (!got[s.id]) { const d = Math.hypot(x - s.x, z - s.z); if (d < bd) { bd = d; best = s; } }
      if (best) return { spot: best, d: bd };
    }
    return null;
  };

  return {
    cities, step, nextSpot, progress, foodProgress, cityAt,
    foodCompleteCount: () => cities.filter(c => c.food.length && c.food.every(s => S.food[s.id])).length,
    get current() { return cur; }, get saved() { return S; },
    stampCount: () => cities.filter(c => S.cities[c.id]).length,
    completeCount: () => cities.filter(c => c.spots.every(s => S.spots[s.id])).length,
  };
}
