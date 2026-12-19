// 수배 추격 (traffic-meta wanted, src/traffic/index.js가 처음 수배될 때 받아 createPursuit(ctx)를 부른다. 번들 밖 모듈)
// 플레이어가 지나온 길(간선 순서)을 적어 두면 쫓는 순찰차는 갈림길에서 그 길을 그대로 따라간다(예전: 갈림길마다 플레이어 쪽 방향만 보고 골라
//   한 번 엇갈리면 수백 m 떨어진 채 맴돌았다). 멀리 처진 차는 보이지 않을 때 그 길 뒤쪽에서 다시 합류한다(다른 순찰차가 지원 오는 것, 추정).
// ★ wanted.block 이상은 앞길을 막고, ★ wanted.heli 이상은 경찰 헬기(police-heli.js)가 위에서 따라온다.
import { createPoliceHeli } from './police-heli.js';

const { min: Mmin, max: Mmax, abs: Mabs, floor: Mfloor, sin: Msin, cos: Mcos, atan2: Matan2, sqrt: Msqrt, hypot: Mhypot } = Math;

// ctx는 번들 크기를 줄이려 이름 대신 순서로 받는다(src/traffic/index.js와 같은 순서)
export function createPursuit(ctx) {
  const [THREE, scene, heightAt, coll, lowSpec, WS, edges, nodes, edgeBuckets, eachNear, segProj, sampleEdgeAt, laneOffset, laneCount, pickLane,
    spawnAgent, freeAt, unseen, inShot, canRetire, writeInstanceMatrix, updateAgentPose, cops, PURSUIT_R, lifeText, onToast, T, R] = ctx;
  let HE = null, heliSaw = false, pSpeed = 23, rbSaid = 0, tE = null, tS = 0, tX = NaN, tZ = NaN, tHx = 0, tHz = 0, tT = 0, rbT = 0;
  const trail = [], trailNx = new Map(), _lp = new Float64Array(8);
  const trailReset = () => { trail.length = 0; trailNx.clear(); tE = null; tX = NaN; };
  // 플레이어 자리의 간선: 진행 방향이 맞는 가장 가까운 간선(차도 반폭 + 5 m 안)
  function matchEdge(x, z, hx, hz) {
    let be = null, bs = 0, bd = Infinity;
    eachNear(edgeBuckets, Mfloor(x / 250), Mfloor(z / 250), id => {
      const e = edges[id], P = e.pts; if (e.dead || !P) return;
      for (let j = 0; j + 3 < P.length; j += 2) {
        const p = segProj(x, z, P[j], P[j + 1], P[j + 2], P[j + 3]), L = Msqrt(p[4]) || 1, d = p[3] - (e === tE ? 4 : 0);
        if ((hx * (P[j + 2] - P[j]) + hz * (P[j + 3] - P[j + 1])) / L > 0.5 && d < bd && p[3] < (e.w / 2 + 5) ** 2) { bd = d; be = e; bs = e.cumLen[j >> 1] + p[0] * L; }
      }
    });
    if (be) { tE = be; tS = bs; }
    return be;
  }
  function trackPlayer(px, pz, dt) {
    if ((tT -= dt) > 0) return;
    tT = 0.2;
    const dx = px - tX, dz = pz - tZ, d = Mhypot(dx, dz);
    if (!(d < 80)) { tX = px; tZ = pz; if (d === d) trail.length = 0; return; }
    if (d < 0.6) return;
    tHx = dx / d; tHz = dz / d; tX = px; tZ = pz;
    const prev = tE, e = matchEdge(px, pz, tHx, tHz);
    if (!e || e === prev) return;
    if (prev && e.u === prev.v) trailNx.set(prev.id, e);
    trail.push(e); if (trail.length > 24) trail.shift();
  }
  // 거꾸로 가는 짝 간선(양방향 길): 지나친 플레이어 쪽으로 돌아설 때 쓴다
  const reverseOf = e => { for (const id of nodes[e.v]?.[3] || []) { const r = edges[id]; if (r.v === e.u && !r.dead && Mabs(r.L - e.L) < 2) return r; } return null; };
  // 지나온 길 위, 플레이어 뒤 back m 자리 [간선, s] (끊긴 데서 멈춤)
  function trailBehind(back) {
    let acc = 0;
    for (let i = trail.length - 1; i >= 0; i--) {
      const e = trail[i], top = i === trail.length - 1 ? tS : e.L;
      if (i < trail.length - 1 && e.v !== trail[i + 1].u) return null;
      if (acc + top >= back) return [e, top - (back - acc)];
      acc += top;
    }
    return null;
  }
  // 뒤처진 순찰차의 재합류: 지나온 길 위 플레이어 뒤 보이지 않는 자리, 없으면 둘레 150 ~ 360 m
  function pursuitSpawn(ag, px, pz, salt) {
    ag.cuT = T() + 6;
    for (const back of [105, 135, 165, 80]) {
      const at = trailBehind(back + (salt % 5) * 6);
      if (!at) break;
      _lp[0] = at[1]; sampleEdgeAt(at[0], _lp, _lp);
      if (!unseen(_lp[0], _lp[1], px, pz) || !freeAt(at[0], at[1], ag.len + 8)) continue;
      if (spawnAgent(ag, px, pz, salt, null, 0, at) !== false && ag.active) { ag.kb = 0; ag.motion[1] = Mmin(pSpeed, 16); return; }
    }
    spawnAgent(ag, px, pz, salt, PURSUIT_R);
  }
  // 차단선은 플레이어가 30 m 넘게 지나쳤거나 40초가 지났을 때, 앞질러 간 순찰차는 플레이어가 25 m 넘게 뒤에 있을 때 보이지 않으면
  //   제자리에서 돌아선다(양방향 길만, 일방통행은 다음 갈림길에서 돈다)
  function policeTurn(ag, m, px, pz, d2) {
    if (ag.rb) {
      if ((!ag.pursuit || T() > ag.rb || (px - m[4]) * ag.edge.dx1 + (pz - m[6]) * ag.edge.dz1 > 30) && unseen(m[4], m[6], px, pz) && !inShot(ag)) { ag.rb = 0; m[2] = 0; }
      return;
    }
    if (m[2] > 0 || ag.uT > T() || d2 > 250000 || ag.cv || ag === R() || (px - m[4]) * m[7] + (pz - m[6]) * m[8] > -25 || !unseen(m[4], m[6], px, pz) || inShot(ag)) return;
    ag.uT = T() + 5;
    const r = reverseOf(ag.edge);
    if (!r) return;
    m[0] = Mmax(0, Mmin(r.L, r.L - m[0])); ag.edge = r; ag.lane = pickLane(ag, r);
    ag.nf = ag.nx = ag.n2 = ag.n2e = ag.shiftE = ag.otE = ag._pE = null; ag.turn = ag.pt = ag.swT = 0; m[1] = Mmin(m[1], 8);
    updateAgentPose(ag, 1);
  }
  // 플레이어 앞 갈 길(가장 곧은 다음 간선)로 dist m 앞 [간선, s]
  function aheadAt(dist) {
    if (!tE) return null;
    let e = tE, acc = e.L - tS, guard = 0;
    while (acc < dist) {
      let best = null, bd = -2;
      for (const id of nodes[e.v]?.[3] || []) { const n = edges[id]; if (n.dead || n.v === e.u || n.ys) continue; const d = e.dx1 * n.dx0 + e.dz1 * n.dz0; if (d > bd) { bd = d; best = n; } }
      if (!best || ++guard > 14) return null;
      e = best; acc += e.L;
    }
    const s = e.L - (acc - dist);
    return e.L > 24 && s > 8 && s < e.L - 8 ? [e, s] : null;
  }
  // ★ wanted.block 이상: 앞길 300 m 쯤에 순찰차 두 대가 비스듬히 서서 차로를 막는다(경찰 차단 검문, 배치는 추정). 지나치거나 40초 뒤,
  //   보이지 않을 때 다시 쫓는다
  function roadblock(px, pz) {
    let at = null;
    for (const d of [320, 400, 260, 480]) {
      const c = aheadAt(d);
      if (!c) continue;
      _lp[0] = c[1]; sampleEdgeAt(c[0], _lp, _lp);
      if (unseen(_lp[0], _lp[1], px, pz) && freeAt(c[0], c[1], 14)) { at = c; break; }
    }
    if (!at) return false;
    const [e, s] = at, n = Mmin(2, laneCount(e));
    let k = 0;
    for (const ag of cops) {
      if (k >= n || !ag.pursuit || ag.rb || ag === R()) continue;
      if (ag.active && !canRetire(ag, px, pz)) continue;
      if (spawnAgent(ag, px, pz, 31 + k, null, 0, [e, s]) === false || !ag.active) continue;
      const m = ag.motion, l = laneOffset(e, Mmin(k, laneCount(e) - 1), ag.wid, s) + (n === 1 ? 0 : (k ? 0.6 : -0.6));
      _lp[0] = s; sampleEdgeAt(e, _lp, _lp);
      const yaw = Matan2(_lp[2], _lp[3]) + (k ? -1.05 : 1.05);
      m[4] = _lp[0] - _lp[3] * l + _lp[2] * (k ? 3 : -3); m[6] = _lp[1] + _lp[2] * l + _lp[3] * (k ? 3 : -3);
      m[7] = Msin(yaw); m[8] = Mcos(yaw); m[9] = yaw; m[1] = 0; m[2] = 1e6; ag.kb = 0; ag.lane = k; ag.rb = T() + 40;
      writeInstanceMatrix(ag); k++;
    }
    return k > 0;
  }

  // 한 프레임: 지나온 길 적기, 차단선, 헬기. 돌려주는 값: 헬기가 지금 플레이어를 보는가
  function frame(dt, px, py, pz, lvl, car, night) {
    pSpeed = WS.speed?.[lvl] || 23;
    if (lvl) trackPlayer(px, pz, dt); else if (trail.length || tE) trailReset();
    if (lvl >= (WS.block ?? 9) && car && Mabs(car.speed) > 8 && rbT < T()) {
      rbT = T() + (roadblock(px, pz) ? 30 : 4);
      if (rbT - T() > 20 && !rbSaid) { rbSaid = 1; onToast?.(lifeText('block')); }
    }
    if (!lvl) rbSaid = 0;
    const on = lvl >= (WS.heli ?? 9);
    if (on && !HE) HE = createPoliceHeli({ THREE, scene, heightAt, spec: WS, lowSpec });
    if (!HE) return false;
    // 터널, 고가나 다리 아래, 땅 밑에서는 헬기가 보지 못한다
    const hid = tE?.tun?.(px, pz) != null || (coll?.roadCeilAt?.(px, pz, py, py + 60) ?? Infinity) < py + 60 || py < heightAt(px, pz) - 4;
    const sees = HE.update(dt, px, py, pz, on, night, hid);
    if (sees && !heliSaw) onToast?.(lifeText('heli'));
    else if (!sees && heliSaw && on) onToast?.(lifeText('heliLost'));
    heliSaw = sees;
    return sees;
  }
  return {
    frame, turn: policeTurn,
    // 쫓는 순찰차: 플레이어가 그 갈림길에서 간 길
    next(cur) { const t = trailNx.get(cur.id); return t && !t.dead && t.u === cur.v ? t : null; },
    spawn: pursuitSpawn,
    get heli() { return HE; },
    dispose() { HE?.dispose(); HE = null; trailReset(); },
  };
}
