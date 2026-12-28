// 광역시 기념품 선반 (DOM 없음, node 테스트 가능): 광역시(부산, 대구, 인천, 광주, 대전, 울산)마다 그 도시 도장 SHELF_GOAL 개를 모으면 선반에 기념품 하나.
// 도장: 그 도시 도착, 숨은 명소, 맛 지도, 사진 명소, 정상 전망, 동네 이야기, 해돋이,해넘이, KTX,SRT 역 (위치가 그 도시 안인 것). 도시철도 역 수집(역이 수십 곳)은 따로라 안 셈.
// 기념품: 도시 첫 도착 상자(souvenir.js)와 다른 것, 그 고장 먹거리나 볼거리를 일반 이름으로(상표, 가게, 특정 상품 없음, 놀이용).
// 선반은 도장에서 바로 셈(저장 코드에 따로 안 넣음). saved.shelf 는 이미 알리고 보상한 도시만 기억: 시작할 때,저장 코드를 들인 뒤 이미 된 곳은 조용히 올림
export const SHELF_GOAL = 5, SHELF_REWARD = [150, 1500];
// [도시 id(city-data.js), 아이콘, 이름]
export const SHELF = [
  ['부산', '🚢', '항구 배 모형'],
  ['대구', '🥟', '납작만두 모형'],
  ['인천', '⛴️', '섬 여객선 모형'],
  ['광주', '🎨', '미술 축제 포스터'],
  ['대전', '🤖', '과학 도시 로봇 모형'],
  ['울산', '🌅', '바닷가 해돋이 엽서'],
];

// Resolve each shared landmark once, using the same city boundaries as play.
// The shelf retains only its six lists. A national review instead counts
// earned stamps directly, without retaining a second nationwide index.
export function cityStampSources(core, photo, view, legends, sun, rail) {
  function visit(add, saved) {
    for (const city of core.cities) {
      add(city.id, 'cities', city.id);
      for (const spot of city.spots) add(city.id, 'spots', spot.id);
      for (const spot of city.food) add(city.id, 'food', spot.id);
    }
    for (const pin of legends.pins) add(pin.city, 'legend', pin.id);
    function locate(group, points, key = 'id') {
      for (const point of points) {
        const id = point[key];
        if (saved && !saved[group]?.[id]) continue;
        const city = core.cityAt(point.x, point.z);
        if (city) add(city.id, group, id);
      }
    }
    locate('photo', photo.spots);
    locate('view', view.views);
    locate('sun', sun.spots);
    locate('rail', rail.stations, 'name');
  }
  const shelf = new Map(SHELF.map(([id]) => [id, []]));
  visit((city, group, id) => shelf.get(city)?.push([group, id]));
  return {
    shelf,
    totals(saved) {
      const counts = new Map();
      visit((city, group, id) => {
        if (saved[group]?.[id]) counts.set(city, (counts.get(city) || 0) + 1);
      }, saved);
      return core.cities.map(c => ({ name: c.name, n: counts.get(c.id) || 0 }));
    },
  };
}

// stampsOf(cityId) → [true/false, ...] (그 도시 도장마다 모았는지)
export function createShelf(saved, stampsOf, list = SHELF) {
  if (!saved.shelf || typeof saved.shelf !== 'object' || Array.isArray(saved.shelf)) saved.shelf = {};
  const S = saved.shelf;
  const item = ([id, icon, name]) => {
    const st = stampsOf(id), got = st.filter(Boolean).length;
    return { id, icon, name, got, n: st.length, goal: SHELF_GOAL, on: got >= SHELF_GOAL, told: !!S[id] };
  };
  const items = () => list.map(item);
  // 새로 선반에 오른 도시들(알릴 것). quiet 이면 기억만 하고 빈 목록
  function sync(quiet = false, now = Date.now()) {
    const out = [];
    for (const row of list) {
      if (S[row[0]]) continue;
      const it = item(row);
      if (it.on) { S[it.id] = now || 1; if (!quiet) out.push(it); }
    }
    return out;
  }
  const progress = () => { const l = items(); return { got: l.filter(i => i.on).length, n: l.length }; };
  return { items, sync, progress, get saved() { return S; } };
}
