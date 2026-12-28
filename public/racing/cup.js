// 상금 레이스: 참가비를 내고 내 차(또는 빌린 차)로 상대 다섯 대와 겨뤄 등수대로 상금을 받는다. 규칙과 금액은 prize-rules.js, 상대 차는 rivals.js.
//   racing.js가 상금 레이스를 시작할 때만 여기의 것을 쓴다. 지갑과 기록은 내 살림(life/own.js)과 퀘스트 지갑의 것을 그대로 쓴다. 시험: tests/race-rivals.mjs
import { entry, book, taken, settle, repair, RIVALS } from './prize-rules.js';
import { readLine, at, project } from './line-math.js';
import { createField, createBodies, rivalMesh, slot } from './rivals.js';
const { max, min, abs, atan2, hypot } = Math;
const G = () => globalThis.__game, Own = () => globalThis.__koopOwn, L = s => globalThis.__i18n?.tr?.(s) ?? s;
export const fill = (s, v = {}) => L(s).replace(/\{(\w)\}/g, (_, k) => v[k] ?? '');
export const won = v => L('{0}원').replace('{0}', Math.round(v).toLocaleString());
// 거리에서 빌릴 차종. 로드스터는 거리에 없어서 몸만 따로 그린다(mesh)
const BODIES = { light: { kinds: ['kcar_box', 'hatch'] }, mid: { kinds: ['sedan', 'suv', 'suv_mid'] }, big: { kinds: ['sedan_l', 'sedan'] }, sport: { kinds: ['sedan_l', 'sedan'], mesh: 1 }, lent: { kinds: ['sedan_l', 'sedan'], mesh: 1 } };
const WHY = { duty: '근무 중에는 나갈 수 없어요. 근무를 먼저 마쳐 주세요', paid: '이 코스의 오늘 상금은 이미 받았어요. 내일 다시 열려요', poor: '참가비가 모자라요', hurt: '차가 많이 상했어요. 정비소에서 먼저 고쳐 주세요', none: '나갈 수 있는 내 차가 없어요. 빌린 차로 나가 보세요' };

const cupBook = () => { const o = Own()?.cup; return book(o?.get(), o?.day() ?? 0); };
/** 고르는 화면(ui/transport.js racePicker)이 쓰는 것 */
export const cup = {
  cash: () => Own()?.market.cash() ?? 0, won, fill,
  /** 나갈 수 있는 내 차. 지금 타는 차가 맨 앞 */
  cars() { const cur = Own()?.car?.(); return (Own()?.market.list() || []).filter(id => entry(id)).sort((a, b) => (b === cur) - (a === cur)); },
  entry,
  taken: id => taken(cupBook(), id),
  /** 이 급으로 그 코스에서 처음 우승하면 더 받는 돈 */
  first: (e, id) => e.first && !cupBook().won.includes(id + ':' + e.key) ? e.first : 0,
  /** 나갈 수 없는 까닭. 나갈 수 있으면 '' */
  why(e, id) {
    if (globalThis.__koopDuty?.role) return L(WHY.duty); if (!e) return L(WHY.none); if (taken(cupBook(), id)) return L(WHY.paid);
    const c = G()?.st?.car, f = G()?.fleet; if (!e.lent && f?.currentId === e.car && !f.phoneTaxi && (c.wrecked || (c.hp ?? 100) < 50)) return L(WHY.hurt);
    return this.cash() < e.fee ? L(WHY.poor) : '';
  },
};
const wallet = async () => (await G()?.ensureQuests?.()) || null;
async function pay(what, w) { const q = await wallet(); if (!(w > 0)) return true; if (!q?.addWon(-w)) return false; import('../lib/spend-log.js').then(m => m.logSpend('💳', L(what), w)).catch(() => {}); return true; }

let lines = null;
const line = async id => { lines ||= fetch('data/racing-lines.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { lines = null; throw e; }); return readLine((await lines)[id]); };

/** 한 판. 출발선에 선 뒤 frame을 매 프레임 부른다 */
export async function openCup({ THREE, scene, circuit, e, specs, fleet, day = Date.now() }) {
  const T = await line(circuit.id), traffic = await G().ensureTraffic(), kit = BODIES[e.key], spec = specs[e.rival];
  let mesh = null; if (kit.mesh) { const [std, far] = await fleet.light(e.rival); mesh = rivalMesh(THREE, scene, far || std, RIVALS, spec); }
  const gates = []; { let i = 0; for (const p of circuit.checkpoints) { const r = project(T, p.x, p.z, i, 260); gates.push(r.s); i = r.i; } }
  const field = createField(T, spec, { w: circuit.grid.w || circuit.checkpoints[0].w || 14, seed: day % 99991, finish: gates.at(-1) }), me = { hint: 0, s: 0, lo: 0, v: 0 }, q = {};
  field.fresh = true;
  let street = null, bodies = null, wait = 9, ended = false;
  const start = () => { const [s, lo] = slot(RIVALS, circuit.checkpoints[0].w || 14); at(T, s, q); return { x: q.x - q.tz * lo, z: q.z + q.tx * lo, yaw: atan2(-q.tx, -q.tz) }; };
  const open = () => { street = traffic?.dispatch?.street; if (street) bodies = createBodies(street, field, kit.kinds, mesh); };
  return {
    e, field, start: start(), me, get bodies() { return bodies; },
    /** 출발선에 차가 다 설 때까지. 끝내 모자라면 있는 대로 출발한다 */
    ready(dt, P) { if (!bodies) open(); bodies?.update(P, dt); return (wait -= dt) <= 0 || bodies?.lent.length === RIVALS; },
    go() { field.fresh = false; },
    /** t: 출발하고 지난 시간 */
    frame(dt, t, P, v) { field.locate(me, P.x, P.z, v); field.step(dt, t, me); bodies?.update(P, dt); return field.rank(me.s); },
    /** 앞뒤 차와의 거리(m) */
    gap() { let a = Infinity; for (const c of field.cars) if (c.time == null && c.s > me.s) a = min(a, c.s - me.s); return a; },
    /** 줄로 돌아갈 자리: 놓친 체크포인트보다 앞으로는 가지 않는다 */
    back(P, next) { const r = project(T, P.x, P.z, me.hint), s = max(gates[next - 1] ?? 0, min(r.s, (gates[next] ?? T.L) - 25)); at(T, s, q, 0); return { x: q.x, z: q.z, yaw: atan2(-q.tx, -q.tz) }; },
    pay: () => pay('레이스 참가비', e.fee),
    /** 결과를 정하고 돈을 주고받는다. place 0은 완주하지 못함. lost: 깎인 내구도 */
    async finish(place, time, lost) {
      const b = cupBook(), r = settle(b, e, circuit.id, place), bill = repair(e, 100 - lost); Own()?.cup?.put(b);
      const w = await wallet(); if (r.prize + r.first > 0) w?.addWon(r.prize + r.first);
      const fixed = !bill || await pay('레이스 뒤 차 수리', bill);
      const rows = [...field.cars.map(c => ({ no: c.no, t: field.guess(c, time) })), { me: true, t: place ? time : Infinity }].sort((x, y) => x.t - y.t);
      return { ...r, fee: e.fee, bill, fixed, place, rows, net: r.prize + r.first - e.fee - (fixed ? bill : 0) };
    },
    /** 치운다. now: 순간이동하거나 다시 시작할 때 */
    end(now) { if (ended && !now) return; ended = true; if (!bodies || bodies.end(now)) mesh?.dispose(); },
    /** 끝난 뒤에도 남은 차를 보이지 않을 때 뺀다. 다 치웠으면 true */
    clear(dt, P) { bodies?.update(P, dt); if (!bodies || bodies.empty) { mesh?.dispose(); return true; } return false; },
  };
}

const el = (tag, cls = '', text = '') => Object.assign(document.createElement(tag), { className: cls, textContent: text });
/** 결과 화면의 등수, 상금, 순위표. 기존 결과 카드(finTpl)의 기록 칸 아래에 넣는다 */
export function sheet(r, fmtT) {
  const box = el('div', 'rc-cup'), list = el('ol', 'rc-order'), money = el('div', 'rc-money'), row = (k, v, sum) => { const d = el('div', sum ? 'sum' : ''); d.append(el('span', '', k), el('b', '', v)); money.append(d); };
  r.rows.forEach((x, i) => { const li = el('li', x.me ? 'me' : ''); li.append(el('i', '', x.t < Infinity ? i + 1 : ''), el('span', '', x.me ? L('나') : fill('{a}번 차', { a: x.no })), el('b', '', x.t < Infinity ? fmtT(x.t).slice(0, -1) : L('완주 못 함'))); list.append(li); });
  if (r.prize) row(fill('{a}등 상금', { a: r.place }), '+' + won(r.prize)); else row(L('상금'), won(0));
  if (r.first) row(L('이 코스 첫 우승'), '+' + won(r.first));
  row(L('참가비'), '-' + won(r.fee));
  if (r.bill) row(L(r.fixed ? '차 수리비' : '차 수리비 (돈이 모자라 고치지 못함)'), r.fixed ? '-' + won(r.bill) : won(r.bill));
  row(L('합계'), (r.net < 0 ? '-' : '+') + won(abs(r.net)), true);
  box.append(list, money); return box;
}
