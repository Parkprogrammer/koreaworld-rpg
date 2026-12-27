// 지방 철도 여행 카드,철도 여행자 도장 판정 (DOM 없음, node 테스트 가능)
// data: rail-data.js 의 RAIL_DATA(KTX,SRT 역, 노선, 분 단위 추정 시간표), toXZ(lat, lon) → [x, z], saved: 도장 저장 객체(.rail 을 씀)
// trip(출발 x, z, 도착 x, z): 순간이동이 15 km 넘고 도착이 역 800 m 안이면 { line, from, to, min } (같은 노선에서 출발점에 가장 가까운 역)
// stamp(x, z): 역 250 m 안에 처음 오면 그 역 도장, 노선 완성, 전체 완성
export const ARRIVE_R = 800, STAMP_R = 250, JUMP_M = 15e3, FROM_MAX = 40e3;

export function createRailCore(data, toXZ, saved) {
  if (!saved.rail || typeof saved.rail !== 'object') saved.rail = {};
  const S = saved.rail;
  const stations = data.stations.map(([name, la, lo], i) => { const [x, z] = toXZ(la, lo); return { i, name, x, z, lines: [] }; });
  const lines = data.lines.map(([id, name, st]) => ({ id, name, st: st.map(i => stations[i]) }));
  for (const l of lines) for (const s of l.st) s.lines.push(l);
  function distance2(s, x, z) {
    const dx = s.x - x, dz = s.z - z;
    return dx * dx + dz * dz;
  }

  function nearest(list, x, z, unstamped = false) {
    let best = null, min = Infinity;
    for (const s of list) {
      const d = distance2(s, x, z);
      if (d < min && (!unstamped || !S[s.name])) {
        min = d;
        best = s;
      }
    }
    return best;
  }

  function trip(fx, fz, tx, tz) {
    const dx = tx - fx, dz = tz - fz;
    if (dx * dx + dz * dz < JUMP_M * JUMP_M) return null;
    const dest = nearest(stations, tx, tz);
    if (!dest || distance2(dest, tx, tz) > ARRIVE_R * ARRIVE_R) return null;
    let origin = null, line, min = Infinity;
    for (const l of dest.lines) for (const s of l.st) {
      if (s === dest) continue;
      const d = distance2(s, fx, fz);
      if (d < min) {
        min = d;
        origin = s;
        line = l;
      }
    }
    if (!origin || min > FROM_MAX * FROM_MAX) return null;
    return { line: line.name, from: origin.name, to: dest.name, min: data.min[origin.i][dest.i] || null };
  }

  function tally(list) {
    let got = 0;
    for (const s of list) if (S[s.name]) got++;
    return { got, n: list.length };
  }
  const lineProgress = l => tally(l.st);
  const progress = () => tally(stations);
  function stamp(x, z, now = Date.now()) {
    const ev = { stamped: [], lines: [], complete: false };
    // Most polls are away from every station. Reject by one axis before
    // reading a save key, without a secondary spatial index.
    for (const s of stations) {
      if (Math.abs(s.x - x) >= STAMP_R) continue;
      if (distance2(s, x, z) < STAMP_R * STAMP_R && !S[s.name]) {
        S[s.name] = now;
        ev.stamped.push(s);
      }
    }
    if (!ev.stamped.length) return ev;
    for (const l of lines) if (ev.stamped.some(s => s.lines.includes(l)) && lineProgress(l).got === l.st.length) ev.lines.push(l);
    ev.complete = progress().got === stations.length;
    return ev;
  }
  // 이 노선에서 아직 도장 없는 역 중 (x, z)에 가장 가까운 곳
  const nextOnLine = (l, x, z) => nearest(l.st, x, z, true);

  return { stations, lines, trip, stamp, progress, lineProgress, nextOnLine, get saved() { return S; } };
}
