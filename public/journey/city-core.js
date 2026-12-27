// 지방 도시 도착,발견,도장 판정 (DOM 없음, node 테스트 가능)
// data: city-data.js 의 CITY_DATA, toXZ(lat, lon) → [x, z] 미터, saved: 저장된 도장 { cities: {id: 시각}, spots: {id: 시각} }
// step(x, z, now) → { arrive, found, complete }: 도시에 새로 들어왔을 때 arrive(도시), 새로 찾은 발견 found[], 도시 발견을 다 모았을 때 complete
// food(선택): food-data.js 의 FOOD_DATA, 광역시 시장,먹거리 골목. 따로 저장(saved.food)하고 foodFound[], foodComplete 로 알림
export const SPOT_R = { r: 200, s: 300, a: 350, l: 350, p: 350, m: 300, f: 300 };
export const LEAVE_K = 1.3;

export function createCityCore(data, toXZ, saved, food) {
  const S = { cities: {}, spots: {}, ...(saved && typeof saved === 'object' ? saved : {}) };
  if (!S.cities || typeof S.cities !== 'object') S.cities = {};
  if (!S.spots || typeof S.spots !== 'object') S.spots = {};
  if (!S.food || typeof S.food !== 'object') S.food = {};
  const noFood = Object.freeze([]);
  const foodOf = new Map((food?.cities || []).map(f => [f.id, f]));
  const cities = data.cities.map(c => {
    const city = { id: c.id, name: c.name, full: c.full };
    city.regions = c.regions.map(([la, lo, rKm]) => { const [x, z] = toXZ(la, lo); return { x, z, rM: rKm * 1e3 }; });
    city.spots = c.spots.map(([name, kind, la, lo]) => { const [x, z] = toXZ(la, lo); return { id: `${c.id}/${name}`, name, kind, x, z, r: SPOT_R[kind] || 300, city: c.id, cityName: c.name }; });
    const fd = foodOf.get(c.id);
    city.food = fd?.spots?.map(([name, kind, la, lo]) => { const [x, z] = toXZ(la, lo); return { id: `${c.id}/${name}`, name, kind, x, z, r: SPOT_R[kind] || 300, food: 1 }; }) ?? noFood;
    city.blurb = fd?.blurb || null;
    return city;
  });
  const regions = proximityIndex(cities, false);
  const places = proximityIndex(cities, true);
  const d2 = (x, z, p) => (x - p.x) ** 2 + (z - p.z) ** 2;
  let cur = null;

  // 0.5초 폴에서 같은 위치를 여러 놀이가 묻는다. 좌표 판정 한 건만 재사용하고 도장과 현재 도시는 매번 확인한다.
  let lastX, lastZ, lastArea = null;
  const locate = (x, z) => {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    if (x === lastX && z === lastZ) return lastArea;
    lastX = x; lastZ = z;
    // Islands and stations beyond a city circle still belong to their book.
    const place = places(x, z);
    const city = place || regions(x, z);
    lastArea = city && { city, place: !!place };
    return lastArea;
  };
  const cityAt = (x, z) => locate(x, z)?.city ?? null;
  // The daily card can be opened between regions. Use the baked centre
  // (which may differ from the first district), preserving ties by city order.
  function nearestCentre(x, z) {
    let best = null, distance = Infinity;
    for (let i = 0; i < data.cities.length; i++) {
      const c = data.cities[i];
      const [cx, cz] = toXZ(c.lat, c.lon);
      const d = (cx - x) ** 2 + (cz - z) ** 2;
      if (d < distance) { best = cities[i]; distance = d; }
    }
    return best;
  }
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
    cities, step, nextSpot, progress, foodProgress, cityAt, nearestCentre,
    foodCompleteCount: () => cities.filter(c => c.food.length && c.food.every(s => S.food[s.id])).length,
    get current() { return cur; }, get saved() { return S; },
    stampCount: () => cities.filter(c => S.cities[c.id]).length,
    completeCount: () => cities.filter(c => c.spots.every(s => S.spots[s.id])).length,
  };
}

// One x-sorted strip per query type. Keep the original point objects and
// integer owner/order indices instead of cloning every projected coordinate.
// No extra module request or nationwide grid at startup.
function proximityIndex(cities, places) {
  const points = [], owners = [];
  let radius = 0;
  for (let i = 0; i < cities.length; i++) {
    const c = cities[i];
    const add = p => {
      points.push(p);
      owners.push(i);
      radius = Math.max(radius, places ? p.r : p.rM);
    };
    if (places) {
      c.spots.forEach(add);
      c.food.forEach(add);
    } else c.regions.forEach(add);
  }
  const order = Uint32Array.from(points.keys()).sort((a, b) => points[a].x - points[b].x);
  const owner = Uint32Array.from(owners);
  return (x, z) => {
    let lo = 0, hi = order.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (points[order[mid]].x < x - radius) lo = mid + 1;
      else hi = mid;
    }
    let best = -1, distance = Infinity;
    for (let i = lo; i < order.length; i++) {
      const j = order[i], p = points[j];
      if (p.x > x + radius) break;
      const d = (x - p.x) ** 2 + (z - p.z) ** 2;
      // Original input order breaks ties even when the x sort reversed them.
      if (d > distance || (d === distance && j > best)) continue;
      if (places && d >= p.r * p.r) continue;
      best = j;
      distance = d;
    }
    // For regions, nearest centre wins *before* testing its individual radius.
    if (best < 0 || (!places && distance >= points[best].rM ** 2)) return null;
    return cities[owner[best]];
  };
}
