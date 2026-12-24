// 긴급 출동 공용 부분 (번들 밖 모듈, src/traffic/index.js가 화면이 있을 때 부른다): 구급차와 소방차를 신고 자리로 보내고, 세우고, 다시 떠나보낸다.
// 차는 길거리 교통의 구급차, 소방차 자리(traffic-meta agentSpec)를 그대로 쓴다. 갈 길은 버스 부르기(bus-boarding.js)처럼 ag.way에 적는다.
// 무엇을 하러 가는지는 이 파일이 모른다: 구급은 ambulance.js, 화재는 자기 모듈이 call()로 부르고 도착 뒤의 일을 맡는다.
// 게임적 단순화: 실제 현장 도착은 7~10분쯤이다. 여기서는 가까운 소방서나 안 보이는 길에서 출발해 1분 안팎에 온다.
//
// Shared emergency dispatch. One call sends one vehicle:
//   const run = traffic.dispatch.call({ kind, x, z, y, along, min, reach, onStop, onEnd });   // null: see dispatch.why
//     kind    'ambulance' | 'firetruck'
//     along   where the vehicle stops, metres along its road from the place: -6 = 6 m past it (rear towards it), 15 = 15 m short of it
//     min     never stop closer than this (m), default 0.   reach: how far the road may be from the place (m), default 90
//     onStop(run)       it has stopped: put the crew out
//     onEnd(run, why)   the call is over: 'done' (after release), 'far' (player left), 'gone' (vehicle taken, wrecked or replaced),
//                       'stuck' (could not get through), 'cancel'. Take away crew and tools here. Called exactly once.
//   run.state  'drive' | 'there' | 'end'.   run.ag: the traffic vehicle (ag.motion).   run.left: metres still to drive
//   run.place(side, ahead) -> [x, z]   a spot by the vehicle in its own axes: side > 0 is its left (road side), ahead from its middle
//   run.aim(x, z)      the place moved. A new stop is only worked out while it is still driving
//   run.quiet = true   lights on, siren off (set by itself on arrival)
//   run.release({ siren })   everybody is aboard again: it drives off, with siren: true still on its way with lights and siren
//   run.cancel()       call it off
// dispatch.why after a null: 'busy' (all vehicles out), 'road' (no road near the place, or none leads there), 'wait' (try again in a few seconds)
const { min, max, abs, hypot, floor } = Math;
const LIMIT = 3;                  // 한꺼번에 나와 있는 출동 차
const SPAN = 1500;                // 거슬러 올라가 출발 자리를 찾는 길이(m)
const SEND = [170, 620], FROM = 260; // 거점이 없을 때 출발 자리까지 길 따라(m), 가장 좋은 거리
const LOST = 700;                 // 플레이어가 현장에서 이만큼 멀어지면 끝낸다(m)
const STILL = 45;                 // 이만큼(초) 못 움직이면 길이 막힌 것으로 본다
const NEARLY = [[5, 28], [14, 75]]; // 막힌 지 이만큼(초) 됐고 이만큼(m) 가까우면 거기서 내린다
const BESIDE = [8, 24];           // 설 자리로 가는 길을 바로 그 사고 차가 막았다: 이만큼(초) 섰고 신고 자리가 이만큼(m) 안에 보이면 거기서 내린다
const JAM = 18;                   // 안 보이는 데서 이만큼(초) 막히면 막힌 줄 앞에서 이어 온다
const HOLD = 1e6;

// 작은 이진 힙: [비용, 값]
function heap() {
  const a = [];
  return {
    get size() { return a.length; },
    push(c, v) { let i = a.length; a.push([c, v]); while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } },
    pop() {
      const top = a[0], last = a.pop();
      if (a.length) { a[0] = last; for (let i = 0; ;) { let k = i * 2 + 1; if (k >= a.length) break; if (k + 1 < a.length && a[k + 1][0] < a[k][0]) k++; if (a[i][0] <= a[k][0]) break; [a[k], a[i]] = [a[i], a[k]]; i = k; } }
      return top;
    },
  };
}

/** 길 e의 s m 자리로 이어지는 길을 거꾸로 훑는다: Map(길 -> { n 다음 길, d 이 길 끝에서 그 자리까지 m }) */
export function routesTo(e, s, edges, banned) {
  const into = new Map(), tree = new Map(), best = new Map(), Q = heap();
  for (const a of edges) { const L = into.get(a.v); if (L) L.push(a); else into.set(a.v, [a]); }
  Q.push(0, e);
  while (Q.size) {
    const [c, t] = Q.pop(), here = tree.get(t);
    if (here && c > best.get(t)) continue;
    const d = here ? here.d + t.L : s;
    if (d > SPAN) continue;
    for (const a of into.get(t.u) || []) {
      if (a === e || a === t || a.dead || a.cf || a.u === t.v || banned?.(a, t)) continue;
      const dot = a.dx1 * t.dx0 + a.dz1 * t.dz0;
      if (dot < -.6 || a.laneRoutes && !a.laneRoutes.some(r => r?.includes(t))) continue;
      const w = c + (here ? t.L : s) + (dot < .8 ? 40 : 0);
      if (w >= (best.get(a) ?? Infinity)) continue;
      best.set(a, w); tree.set(a, { n: t, d }); Q.push(w, a);
    }
  }
  return tree;
}

/** 신고 자리 둘레에서 차가 설 [길, s, 벌점] 후보를 좋은 것부터 */
export function stopsNear(p, edges, sample, { along = 0, min: gap = 0, reach = 90, len = 5.5 } = {}) {
  const out = [], at = [0, 0, 0, 0];
  for (const e of edges) {
    if (e.dead || e.cf || e.ys || e.ring || e.L < len + 8) continue;
    let bs = 0, bc = Infinity;
    for (let s = len / 2 + 2; s <= e.L - len / 2 - 3; s += 2) {
      at[0] = s; sample(e, at, at);
      const off = max(0, (e.w || 6) / 2 - 1.4), x = at[0] - at[3] * off, z = at[1] + at[2] * off, dx = p.x - x, dz = p.z - z;
      const d = hypot(dx, dz);
      if (d > reach + abs(along)) continue;
      const f = dx * at[2] + dz * at[3], r = abs(dz * at[2] - dx * at[3]);
      // 앞뒤로 어긋난 만큼, 옆으로 떨어진 만큼(건너편 차로는 길을 건너야 하므로 더), 너무 가까우면 크게
      const c = abs(f - along) + r + (dz * at[2] - dx * at[3] < -2 ? 3 : 0) + max(0, gap - d) * 25 + (e.c === 0 && e.kr ? 60 : 0);
      if (c < bc) { bc = c; bs = s; }
    }
    if (bc < reach + 40) out.push([e, bs, bc]);
  }
  return out.sort((a, b) => a[2] - b[2]);
}

export function createDispatch(c) {
  const { st, agents } = c, P = st.pos, runs = [];
  const stats = { calls: 0, arrived: 0, done: 0, ended: {}, refused: {} };
  let bases = null, why = '', clock = 0;
  const G = () => globalThis.__game;
  const around = (x, z, r) => { const L = [], seen = new Set(); c.eachNear(x, z, e => { if (!e.dead && !seen.has(e)) { seen.add(e); L.push(e); } }, r); return L; };
  const at = (e, s) => { const o = [s, 0, 0, 0]; c.sample(e, o, o); return o; };
  const no = w => { why = w; stats.refused[w] = (stats.refused[w] || 0) + 1; return null; };
  // 거점(소방서, 응급 병원): 떠돌이 출동과 같은 목록(emergency.js)
  function stations(x, z) { bases = c.bases?.() || bases; return (bases || []).filter(b => hypot(b[0] - x, b[1] - z) < 1000); }

  function plan(o, from) {
    const near = around(o.x, o.z, 1), spec = { along: o.along, min: o.min, reach: o.reach, len: o.kind === 'firetruck' ? 8.5 : 5.5 };
    const S = stopsNear(o, near, c.sample, spec).filter(([e, s]) => { const q = at(e, s); return abs(c.surf(q[0], q[1], o.y) - o.y) < 5; });
    if (!S.length) return null;
    const all = around(o.x, o.z, 6);
    let best = null;
    for (const [e, s, cost] of S.slice(0, 3)) {
      if (best && cost > best.cost + 25) break;
      const tree = routesTo(e, s, all.filter(a => !!a.kr === !!e.kr), c.banned), p = { e, s, tree, cost };
      if (from) { const d = left(from, p); if (d >= 0 && (!best || cost + d * .08 < best.cost + best.d * .08)) best = { ...p, d }; continue; }
      const v = pickVehicle(o.kind, p);
      if (v && (!best || cost + v.d * .08 < best.cost + best.d * .08)) best = { ...p, ...v };
    }
    return best;
  }
  const left = (a, p) => a.edge === p.e ? (a.motion[0] < p.s + 1 ? max(0, p.s - a.motion[0]) : -1) : p.tree.has(a.edge) ? a.edge.L - a.motion[0] + p.tree.get(a.edge).d : -1;
  const usable = a => !a.em && !a.sch && !a.pursuit && !a.skid && a.condition !== 0 && !a.c0 && a !== c.rider();
  // 이미 그 길 위를 다니는 차가 가까우면 그 차가 가고, 아니면 안 보이는 데 있는 차를 거점 앞이나 길 위에 놓는다
  function pickVehicle(kind, p) {
    let on = null, spare = null;
    for (const a of agents) {
      if (a.kind !== kind || !usable(a)) continue;
      if (a.active) { const d = left(a, p); if (d > 40 && d < 700 && (!on || d < on.d)) on = { ag: a, d }; }
      if (!spare && (!a.active || hypot(a.motion[4] - P.x, a.motion[6] - P.z) > 150 && c.canRetire(a, P.x, P.z))) spare = a;
    }
    if (on) return on;
    if (!spare) return null;
    const spots = [], home = stations(P.x, P.z);
    for (const [a, q] of [[p.e, null], ...p.tree]) for (let s = 6; s < a.L - 8; s += 14) {
      const d = a === p.e && !q ? p.s - s : a.L - s + q.d;
      if (d < SEND[0]) continue;
      const [x, z] = at(a, s), far = hypot(x - P.x, z - P.z);
      if (far > 850 || far < 110 || !c.unseen(x, z, P.x, P.z)) continue;
      const base = d < 1200 && home.some(b => hypot(b[0] - x, b[1] - z) < 90);
      if (base || d < SEND[1]) spots.push([base ? d * .2 : 200 + abs(d - FROM), a, s, d, base]);
    }
    if (!spots.length) return null;
    spots.sort((a, b) => a[0] - b[0]);
    return { spare, spots, d: spots[0][3] };
  }

  function call(o) {
    if (!c.ready()) return no('wait');
    if (runs.length >= LIMIT || !agents.some(a => a.kind === o.kind && usable(a))) return no('busy');
    o = { y: c.ground(o.x, o.z), along: 0, min: 0, reach: 90, ...o };
    const p = plan(o);
    if (!p) return no(stopsNear(o, around(o.x, o.z, 1), c.sample, o).length ? 'wait' : 'road'); // 길 그래프를 다 받기 전에도 road일 수 있다: 몇 번 더 불러 본다
    let ag = p.ag, base = false;
    if (!ag) {
      for (const [, e, s, d, b] of p.spots.slice(0, 14)) {
        p.spare.off = false;
        if (c.spawnAgent(p.spare, P.x, P.z, 1, null, 0, [e, s]) === false || !p.spare.active) continue;
        ag = p.spare; ag.kb = 0; ag.motion[1] = b ? 3 : 10; p.d = d; base = b; break;
      }
      if (!ag) return no('wait');
    }
    stats.calls++; why = '';
    const run = {
      kind: o.kind, x: o.x, z: o.z, y: o.y, ag, state: 'drive', left: p.d, quiet: false, base, spawn: ag.spawnN, t: 0, still: 0, d0: p.d, look: 0, lost: 0, plan: p, o, stopped: 0,
      place(side, ahead) { const m = ag.motion; return [m[4] + m[7] * ahead + m[8] * side, m[6] + m[8] * ahead - m[7] * side]; },
      aim(x, z) { if (hypot(x - o.x, z - o.z) > 4 && run.state === 'drive') run.look = 1; run.x = o.x = x; run.z = o.z = z; },
      release({ siren = false } = {}) { if (run.state !== 'end') { end(run, 'done', siren); } },
      cancel() { end(run, 'cancel'); },
    };
    follow(run);
    ag.sr = true; ag.run = run; c.barNow(ag);
    if (ag.motion[2] > 0) ag.motion[2] = .01;
    runs.push(run);
    return run;
  }
  // 갈 길을 차에 적는다
  function follow(run) {
    const { ag, plan: p } = run;
    ag.way = new Map([...p.tree].map(([a, b]) => [a, b.n])); ag.em = run;
    ag.nf = ag.n2e = null; ag.hl = null;
  }
  function end(run, w, siren) {
    if (run.state === 'end') return;
    const { ag } = run, m = ag.motion, mine = ag.em === run;
    run.state = 'end'; run.why = w; runs.splice(runs.indexOf(run), 1);
    stats.ended[w] = (stats.ended[w] || 0) + 1; if (w === 'done') stats.done++;
    if (mine) {
      ag.em = ag.way = ag.hl = null; ag.sig = 0; ag.quiet = false;
      if (ag.spawnN === run.spawn) { ag.sr = !!siren; ag.nf = ag.n2e = null; if (m[2] > 1e5) m[2] = .6; }
    }
    try { run.o.onEnd?.(run, w); } catch (e) { console.warn('[dispatch]', e); }
  }
  function arrive(run) {
    const m = run.ag.motion;
    m[1] = 0; m[2] = HOLD; run.ag.sig = 3; run.ag.quiet = run.quiet = true;
    run.state = 'there'; run.left = 0; run.stopped = clock; stats.arrived++;
    try { run.o.onStop?.(run); } catch (e) { console.warn('[dispatch]', e); }
  }
  // 안 보이는 데서 막힌 줄에 갇혔다: 같은 길의 더 앞, 역시 안 보이는 빈 자리에서 이어 온다(단순화)
  function hop(run, now) {
    run.hop = now + 6;
    const { ag, plan: p } = run, spots = [];
    for (const [a, q] of [[p.e, null], ...p.tree]) for (let s = 6; s < a.L - 8; s += 14) {
      const d = q ? a.L - s + q.d : p.s - s; if (d < 60 || d > run.left - 25) continue;
      const [x, z] = at(a, s); if (hypot(x - P.x, z - P.z) > 70 && c.unseen(x, z, P.x, P.z)) spots.push([-d, a, s]);
    }
    spots.sort((a, b) => a[0] - b[0]);
    for (const [, e, s] of spots.slice(0, 10)) {
      const ok = c.spawnAgent(ag, P.x, P.z, 1, null, 0, [e, s]) !== false && ag.active;
      run.spawn = ag.spawnN;
      if (!ok) continue;
      ag.kb = 0; ag.sr = true; ag.run = run; follow(run); run.still = 0; ag.motion[1] = 8; stats.hops = (stats.hops || 0) + 1;
      return;
    }
    end(run, 'stuck');
  }
  /** 교통이 매 걸음 묻는 속도 한도: 설 자리 앞에서 고르게 줄인다 */
  function speed(ag, e, s, sp) {
    const run = ag.em, p = run.plan;
    if (run.state !== 'drive') return run.state === 'there' ? 0 : sp;
    if (e !== p.e) return sp;
    const d = p.s - s;
    return d < .4 ? 0 : min(sp, Math.sqrt(4.4 * max(0, d - .3)));
  }
  function frame(dt, now, px, pz, addOb) {
    clock = now;
    for (const run of [...runs]) {
      const { ag, plan: p } = run, m = ag.motion;
      run.t += dt;
      if (!ag.active || ag.spawnN !== run.spawn || ag.em !== run || ag.condition === 0) { end(run, 'gone'); continue; }
      if (hypot(run.x - px, run.z - pz) > LOST) { end(run, 'far'); continue; }
      ag.quiet = run.quiet;
      if (run.state === 'there') { if (m[2] < 1e5) m[2] = HOLD; ag.sig = 3; continue; }
      if (run.state !== 'drive') continue;
      let d = left(ag, p);
      // 길 그래프가 다시 만들어졌거나 다른 길로 들어섰거나 신고 자리가 옮겨졌다: 지금 있는 데서 다시 찾는다
      if (d < 0 || p.e.dead || run.look === 1) {
        if ((run.lost += dt) > 12) { end(run, 'stuck'); continue; }
        if (run.wait > now) continue;
        run.wait = now + .7;
        const q = plan(run.o, ag);
        if (!q) continue;
        run.plan = q; run.look = 0; run.lost = 0; follow(run); d = q.d;
      }
      run.lost = 0; run.left = d;
      if (ag.edge === run.plan.e && !ag.hl && d < 90) ag.hl = { a: run, s: run.plan.s, t: 0 };   // 길가 차로로 붙인다
      if (abs(d - run.d0) > 2) { run.d0 = d; run.still = 0; } else run.still += dt;
      const near = hypot(m[4] - run.x, m[6] - run.z);
      if (d < 1.2 && m[1] < .4 || NEARLY.some(([t, r]) => run.still > t && d < r) && ag.edge === run.plan.e && near >= run.o.min || run.still > BESIDE[0] && near < BESIDE[1] && abs(m[5] - run.y) < 3) arrive(run);
      else if (run.still > JAM && d > 90 && c.canRetire(ag, px, pz) && !(run.hop > now)) hop(run, now);
      else if (run.still > STILL) end(run, 'stuck');
    }
    for (const s of services) try { s.frame?.(dt, now, addOb); } catch (e) { if (!s.bad) console.warn('[dispatch]', s.bad = e); }
  }

  // ---- 맡은 일마다 모듈 하나. frame(dt, now, addOb): 매 프레임, addOb(x, y, z, 반지름, 1, 대상)으로 차들이 피해 갈 자리를 알린다 ----
  const services = [];
  const api = {
    call, frame, speed, stats, runs,
    get why() { return why; }, get now() { return clock; },
    /** 플레이어 둘레에 이 종류의 차가 지금 비어 있나 */
    free: kind => runs.length < LIMIT && agents.some(a => a.kind === kind && usable(a)),
    add(s) { services.push(s); return () => { const i = services.indexOf(s); if (i >= 0) services.splice(i, 1); }; },
    services,
    dispose() { for (const r of [...runs]) end(r, 'cancel'); for (const s of services) s.dispose?.(); services.length = 0; },
  };
  const join = p => p.then(m => { if (!c.closed()) services.push(m.createService({ ...c, dispatch: api, G })); }).catch(e => console.warn('[dispatch]', e));
  join(import('./ambulance.js'));
  join(import('./fires.js'));
  join(import('./accident.js'));
  return api;
}
