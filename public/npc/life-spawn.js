// 깃든 몸을 그 시각 일과가 말하는 자리에 둔다 (12차 비평: 근무 시간에 깃들었는데 몸이 직장에서 9 ~ 14 km 떨어진 거리에 있었다).
//   머무는 일과(일, 집에서 쉬기와 잠, 카페, 식사, 장보기, 여가): 그 일과 장소(HUD 목표와 같은 자리) 둘레의 보도.
//   출퇴근길: 앞 일과 장소에서 이 일과 장소까지 지난 시간 비율만큼 간 곳 (직선으로 단순화, 실제 경로는 아님) 둘레의 보도.
//   보도: 실제 청크 충돌의 바닥 종류가 보도(2)이고 건물에 걸리지 않으며 차로가 아닌 곳. 80 m 안에 없으면 차도와 건물만 피한 곳.
export const STAY = 150; // 이 거리 안이면 '그 자리에 있음'으로 본다 (비평 기준)

// 시각 h의 일과 목표 (위도, 경도): lifeStep과 같은 규칙으로 여가 대체 자리(nearLeisure)를 쓴다
export function spotAt(n, h, near) {
  const plan = n?.plan || [], i = plan.findIndex(r => h >= r[0] && h < r[1]), b = plan[i] || plan[0];
  if (!b) return null;
  const A = n.anchors || {}, home = A.home, at = r => (r && (near?.(n, r[2], A[r[3]], null, null) || A[r[3]])) || home;
  const to = at(b);
  if (!to) return null;
  if (b[2] !== 'commute_transit') return { lat: to.lat, lon: to.lon, b, f: 1 };
  const from = at(plan[i - 1]) || home, f = Math.min(1, Math.max(0, (h - b[0]) / Math.max(.01, b[1] - b[0])));
  return { lat: from.lat + (to.lat - from.lat) * f, lon: from.lon + (to.lon - from.lon) * f, b, f };
}

// (x, z) 둘레에서 서 있을 보도 한 점. 충돌 칸이 아직 없으면 null
//   wet(u, v): water (cover 3). Ground there is the river bed, so the loose fallback never stands on it (a Banpo Han park
//   anchor put the possessed body in the river, swimming).
export function sidewalkNear(col, x, z, R = 80, hAt, wet) {
  if (!col?.kindAt) return null;
  const free = (u, v) => !col.push?.({ x: u, z: v }, .4) && !col.inTrafficLane?.(u, v, Math.max(col.sidewalkAt?.(u, v) ?? -Infinity, hAt?.(u, v) ?? 0));
  let loose = null;
  for (let r = 0; r <= R; r += r < 12 ? 2 : 4) {
    const k = r ? Math.max(8, Math.round(r / 2)) : 1;
    for (let j = 0; j < k; j++) {
      const a = j / k * Math.PI * 2, u = x + Math.sin(a) * r, v = z + Math.cos(a) * r, kind = col.kindAt(u, v, true);
      if (kind === 2 && free(u, v)) return { x: u, z: v, r, kind };
      if (!loose && kind === 0 && !wet?.(u, v) && free(u, v) && [0, 1, 2, 3].every(q => col.kindAt(u + Math.sin(q * 1.571) * 1.2, v + Math.cos(q * 1.571) * 1.2, true) !== 1)) loose = { x: u, z: v, r, kind };
    }
  }
  return loose;
}

// 몸을 옮긴다: 목표 둘레로 먼저 옮겨 청크를 받은 뒤 보도로. { x, z, r(목표에서 m), kind } 또는 null
export async function placeAt(g, x, z) {
  if (!g?.teleport) return null;
  const P = g.st?.pos, far = P && Math.hypot(x - P.x, z - P.z) > 2e4;
  await (far && g.safeTeleport ? g.safeTeleport(x, z) : g.teleport(x, z)); // 다른 지역(전국 시민)은 그 지역 청크부터
  const col = g.streamer?.collider;
  // 청크 자료가 와서 도로 충돌 칸이 만들어질 때까지 (최대 약 6초)
  const C = v => Math.floor(v / 500), wait = () => new Promise(r => setTimeout(r, 100));
  for (let k = 0; k < 40 && col?.hasRoad && !col.hasRoad(C(x), C(z)); k++) await wait();
  for (let k = 0; k < 20 && col?.roadReady?.(x, z, 90) === false; k++) await wait();
  const wet = g.coverAt && ((u, v) => g.coverAt(u, v) === 3);
  // Nothing dry within 80 m (an anchor out on the river): look further before standing on the anchor itself.
  const s = sidewalkNear(col, x, z, 80, g.heightAt, wet) || (wet?.(x, z) ? sidewalkNear(col, x, z, 300, g.heightAt, wet) : null);
  if (s && (s.r > .5)) await g.teleport(s.x, s.z);
  return s || { x, z, r: 0, kind: col?.kindAt?.(x, z, true) ?? -1 };
}
