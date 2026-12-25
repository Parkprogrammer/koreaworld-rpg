// 지하철 기관사 근무(번들 밖, jobs/duty.js가 부른다): 역에서 열차에 타 운전실에 앉고, 역마다 세 번 손으로 가리키며 확인한다.
//   정위치 정차, 출입문 열림, 출발 신호. 실제 기관사의 지적확인을 본떴고, 열차의 가속과 정차는 자동운전(ATO)이 맡는 것으로 단순화했다.
// 열차는 metro/metro-walk.js의 시간표대로 달린다. 근무가 열차를 늦추거나 멈추지는 않는다. 확인할 수 있는 시간과 보수는 추정이다.
import { crew as uniform } from './wear.js';
import { card } from '../life/carried.js';

const { hypot, round } = Math, G = () => globalThis.__game;
export const RUN = 4, PAY = 26000, DWELL = 10, BRAKE = 260; // 한 번 운행의 역 수, 보수, 정차 시간(초, metro-rail.js), 역에 다가간다고 보는 거리(m)
export const CHECKS = [['stop', '정위치에 멈추는지 확인하세요', '정위치 확인'], ['door', '출입문이 모두 열렸는지 확인하세요', '출입문 확인'], ['go', '출발 신호를 확인하세요', '출발 신호 확인']];
/** 지금 확인할 것. left: 다음 역까지 남은 거리(m), 서 있을 때는 age 정차 뒤 흐른 시간(초). 없으면 null */
export const checkAt = r => r.speed > 0 ? r.left < BRAKE ? 'stop' : null : r.age < .8 ? 'stop' : r.age < 5 ? 'door' : r.age < DWELL ? 'go' : null;

export function create(c, D) {
  const { st } = c; let told = '', shown = '', near = null, look = 0, J = null;
  const fresh = () => ({ stops: 0, ok: 0, all: 0, at: -1, hit: new Set(), live: false });
  function ask(key, o) { if (key === shown) return; shown = key; o ? card.show(o) : card.hide(); }
  let sub = null; G()?.ensureSubway?.().then(s => { sub = s; }, () => {});
  function station() { const q = sub?.getNearestStation?.(st.pos.x, st.pos.z, 20000), s = q?.station || q; return s?.name ? { name: s.name, x: s.exitX ?? s.x, z: s.exitZ ?? s.z } : null; }
  function press(k, i) { if (J.at !== i || J.hit.has(k)) return; J.hit.add(k); J.ok++; globalThis.__koopSfx?.cue?.('kiosk_tap', .4); G()?.getPerson?.()?.userData?.acts?.start?.('point'); ask('ok' + k + i, null); }
  function rest() {
    const t = st.metro, r = t?.ride;
    if (!t) return { name: near ? `${near.name}역` : '지하철역', line: '역으로 내려가 열차에 타세요', ...(near && { x: near.x, z: near.z }) };
    if (!r) return { name: '지하철 기관사', line: '승강장에서 열차에 타세요' };
    if (!r.cab) return { name: '지하철 기관사', line: '운전실로 가세요' };
    const to = t.run.order[r.speed > 0 ? r.index + 1 : r.index]; return { name: to ? `${to.labelName || to.name}역` : '지하철 기관사', line: J ? `운행 ${J.stops}/${RUN}역, 확인 ${J.ok}/${J.all}` : '다음 운행을 준비하는 중' };
  }
  function cab(t, r) {
    if (!J) J = fresh(); const go = r.speed > 0 || r.age >= DWELL, i = go ? r.index + 1 : r.index, len = t.run.tracks?.[r.index]?.length ?? Infinity;
    if (i >= t.run.order.length) return ask('', null);
    if (i !== J.at) { if (J.live) { J.stops++; } J.at = i; J.hit = new Set(); J.live = go; if (J.live) J.all += 3; if (J.stops >= RUN) return finish(); } // 정차 중에 앉았으면 다음 역부터 센다
    if (!J.live) return ask('', null);
    const k = checkAt({ speed: r.speed, age: r.age, left: len - (r.distance || 0) }), q = k && !J.hit.has(k) && CHECKS.find(x => x[0] === k);
    ask(q ? k + i : '', q ? { title: q[1], line: `${t.run.order[i].labelName || t.run.order[i].name}역`, button: q[2], onPress: () => press(k, i) } : null);
  }
  function finish() { const { ok, all } = J, done = RUN * 3, right = Math.min(1, ok / done); ask('', null); J = null; D.done({ base: round(PAY * (.4 + .6 * right) / 100) * 100, xp: 120 + round(140 * right), tip: right === 1 ? 4000 : 0, text: `🚇 ${RUN}개 역 운행, 확인 ${ok}/${done}` }); }
  return {
    wear: uniform({ shirt: '#dfe5ea', vest: '#1d2b45' }), rest, get run() { return J; },
    step(dt) {
      const t = st.metro, r = t?.ride; if (!t && (look -= dt) <= 0) { look = 2; near = station(); }
      if (t) D.here(); // 열차가 옮겨 준 거리는 순간이동이 아니다
      if (r?.cab) cab(t, r); else { J = null; ask(r ? 'cab' : '', r ? { title: '열차에 탔습니다', button: '운전실로 가기', onPress: () => { st.metro?.ride && !st.metro.ride.cab && st.metro.front(); } } : null); }
      const m = rest(), s = [m.name, m.line, m.x | 0].join('|'); if (s !== told) { told = s; D.show(m); }
    },
    stop() { shown = ''; card.hide(); },
  };
}
