// 사고를 본 시민의 몸: 가까우면 달아나고, 떨어져 있으면 서서 보거나 폰으로 찍고, 한 사람은 전화로 신고한다 (번들 밖 모듈, npc/npc.js가 부른다)
// 무엇이 보이는가와 신고 목록은 witness.js. 걷는 길, 신호, 비켜 가기는 npc.js 그대로이고 여기서는 방향, 빠르기, 멈춤만 정한다.
// 몫(누가 멈추고 누가 찍는가), 거리, 머무는 시간은 모두 추정이다. 가까운 군중이 모자라면 먼 군중(ambient-crowd.js)이 같은 장면을 본다.
//
//   a.sc = { s 장면, act, v 뛰는 속도(없으면 0), still 서 있는가 }   act: 'run' | 'go' | 'watch' | 'film' | 'call' | 'pass'
const { hypot, atan2, max, min } = Math;
// 멈추는 사람 가운데: [찍는다, 지켜본다]. 나머지는 고개만 돌리고 지나간다
const SHARE = { fire: [.34, .38], blast: [.3, .5], fallen: [.1, .34], crash: [.12, .3] };
const MOST = { fire: 26, blast: 30, fallen: 9, crash: 10 };          // 한 장면 앞에 서는 사람
const LINES = {
  fire: '여보세요, 119죠? 여기 불이 났어요!', fallen: '여보세요, 119죠? 사람이 쓰러졌어요!', hitrun: '여보세요, 112죠? 차가 사람을 치고 달아났어요!', other: '여보세요, 여기 사고가 났어요!',
  run: ['불이야! 피하세요!', '위험해요, 물러나세요!'], ask: '저기요, 괜찮으세요?',
};
export const roll = (seed, n) => { let h = Math.imul(seed ^ Math.imul(n, 0x9e3779b1), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
/** 이 사람이 이 장면 앞에서 하는 일 */
export function roleOf(kind, r) { const [film, watch] = SHARE[kind] || SHARE.crash; return r < film ? 'film' : r < film + watch ? 'watch' : 'pass'; }

/** open(x, z): 건물이 없는 자리. turnBack(a): 오던 길로 돌린다. leaveTrip(a): 정해 둔 길을 버리고 보도로 */
export function createOnlookers({ witness, open = () => true, turnBack = () => false, leaveTrip = () => {}, player = () => null }) {
  let now = 0, tick = 0, engaged = 0, people = [], scenes = [];
  const standing = new Map();
  const far = (a, p) => hypot(a.x - p.x, a.z - p.z), age = a => +a.npc?.age || 35;
  // 벽 너머는 못 본다. 불은 벽에 붙어 있기도 하므로 끝 2.5 m는 보지 않는다
  function sees(a, p) {
    const d = far(a, p); if (Math.abs((a.y ?? p.y ?? 0) - (p.y ?? a.y ?? 0)) > 6) return false;
    for (let s = 1.5; s < d - 2.5; s += 1.5) if (!open(a.x + (p.x - a.x) * s / d, a.z + (p.z - a.z) * s / d)) return false;
    return true;
  }
  // 하던 일을 놓을 수 있는 사람. 장사하는 사람, 줄 선 승객, 길을 건너는 사람, 플레이어와 얘기하는 사람은 고개만 돌린다
  const able = a => !(a.ab || a.kdT > 0 || a.xg || a._crossWalk || a.stall || a.wt > 99 || a._rd || a.hl || a.talkT > 0 && a.w && a.w === player() || a.ch?.sky);
  const led = a => a.cmp || a.npc?.guardianUuid;
  const begin = (a, s, act, o) => { if (a.sc && a.sc.s !== s) skip(a, a.sc.s); a.sc = { s, n: s.n, act, t: now, v: 0, still: false, best: 1e9, until: 0, stand: 0, ...o }; a.wsT = 0; };
  function settle(a, act) { const c = a.sc; c.act = act; c.v = 0; c.t = now; c.until = now + (act === 'pass' ? 6 : act === 'call' ? 1e9 : 14 + roll(a.hs0, c.n + 7) * 44); a.wsT = 0; }
  function end(a) { const c = a.sc; if (!c) return; skip(a, c.s); if (c.still && a.wt < 1) a.wt = 0; a.sc = null; a.wsT = 0; }

  function meet(a) {
    if (led(a) || !able(a) && !(a._rd && !a.ab && !(a.kdT > 0))) return;
    let best = null, bd = 1e9, run = false;
    for (const s of scenes) {
      if (s.key && s.key === a.npc?.uuid) continue;
      const d = far(a, s), hot = d < s.flee && !(a.scPen > now); if (d > s.look || run && !hot || a.sc && !(hot && a.sc.act !== 'run' && a.sc.act !== 'call')) continue;
      if (!hot && (a.scOld?.includes(s.n) || s.hot)) continue;          // 불길 옆에 쓰러진 사람에게는 다가가지 않는다
      if (hot && !run || d < bd) { best = s; bd = d; run = hot; }
    }
    if (!best) return;
    const r = roll(a.hs0, best.n);
    if (run && !a._rd) { if (best.kind !== 'blast' && !sees(a, best)) return; begin(a, best, 'run', { gone: 0, goneAt: now + 1, v: speedOf(a), after: roleOf(best.kind, r), wait: roll(a.hs0, 3) * .5 }); if (r < .3) say(a, LINES.run[r < .15 ? 0 : 1], 2); return; }
    if (a.st || a.sit || a._rd) return void (sees(a, best) ? begin(a, best, 'pass', { until: now + 25, seat: true }) : skip(a, best));
    let act = roleOf(best.kind, r); if (act !== 'pass' && (standing.get(best) || 0) >= (MOST[best.kind] || 10) || age(a) < 13) act = 'pass';
    if (!sees(a, best)) return void (a.scLook = now + 1.5);
    const [r0, r1] = best.ring; begin(a, best, act === 'pass' ? 'pass' : 'go', { after: act, until: now + (act === 'pass' ? 6 : 16), stand: r0 + roll(a.hs0, best.n + 3) * (r1 - r0) });
    if (act !== 'pass') standing.set(best, (standing.get(best) || 0) + 1);
  }
  function skip(a, s) { const L = a.scOld ||= []; if (!L.includes(s.n)) L.push(s.n); if (L.length > 6) L.shift(); }
  const danger = p => { let best = null, bd = 1e9; for (const s of scenes) { const d = far(p, s); if (d < s.flee && d < bd) { best = s; bd = d; } } return best; };
  const speedOf = a => { const y = age(a), k = roll(a.hs0, 11); return y >= 75 ? 1.7 + k * .4 : y >= 60 ? 2.4 + k * .8 : 3.4 + k * 1.3; };
  const say = (a, line, sec) => { if (!(a.gm > now)) { a.gl = line; a.gm = now + sec; } };

  // 신고할 사람: 어른이고, 볼 수 있고, 달아나는 중이 아니고, 가까운 사람부터
  function find(p, see, c) {
    const list = [];
    for (const a of people) {
      if (!able(a) || led(a) || age(a) < 13 || a.st || a.sit || a.sc?.act === 'call' || a.npc?.uuid === p.key || c.tried?.has(a)) continue;
      const d = far(a, p); if (d > see) continue;
      list.push([d + (a.sc?.act === 'run' || danger(a) ? 25 : 0) - (a.sc?.still ? 6 : 0), a]);
    }
    list.sort((x, y) => x[0] - y[0]);
    const a = list.slice(0, 8).find(q => sees(q[1], p))?.[1]; if (!a) return null;
    (c.tried ||= new Set()).add(a);
    const mine = () => a.sc?.of === c;
    return {
      key: a.npc?.uuid, name: a.npc?.displayName || a.npc?.name || '', a,
      ok: () => mine() && now - a.scT < 1.5 && !a.ab && !(a.kdT > 0), ready: () => mine() && a.sc.still && now - a.sc.t > .9,
      phone(on) {
        if (!on) { if (mine()) { a.sc.of = null; if (a.sc.act === 'call') settle(a, 'watch'); a.sc.after = 'watch'; } return; }
        const hot = danger(a), s = hot || scenes.find(q => far(q, p) < 6 && q.kind !== 'blast') || { id: 'call', n: 0, kind: 'crash', x: p.x, y: p.y, z: p.z, flee: 0, ring: [4, 40], look: see }, run = !!hot;
        begin(a, s, run ? 'run' : 'call', { gone: 0, goneAt: now + 1, of: c, after: 'call', v: run ? speedOf(a) : 0 }); if (!run) settle(a, 'call'); a.sc.line = LINES[c.kind] || LINES.other; a.scT = now;
      },
    };
  }

  return {
    sees,
    get on() { return engaged > 0 || scenes.length > 0; },
    // 한 프레임에 한 번, 시민들이 걷기 전에
    frame(simT, all) {
      now = simT; people = all; witness.watch(find); scenes = witness.scenes.size ? [...witness.scenes.values()] : [];
      if (!scenes.length && !engaged) return;
      tick++; engaged = 0; standing.clear();
      for (const s of scenes) { const h = danger(s); s.hot = !s.flee && !!h; }
      for (const a of all) if (a.sc) { engaged++; if (a.sc.act !== 'pass' && a.sc.act !== 'run') standing.set(a.sc.s, (standing.get(a.sc.s) || 0) + 1); }
      if (scenes.length) for (let i = tick % 8; i < all.length; i += 8) if (!(all[i].scLook > now)) meet(all[i]);
    },
    // 한 사람의 한 걸음 앞: 멈출지, 어느 쪽으로 얼마나 빨리 갈지
    step(a) {
      const c = a.sc; if (!c) return;
      a.scT = now; const { s } = c, d = far(a, s), live = scenes.includes(s) || !!c.of;
      if (a.ab || a.kdT > 0) { a.sc = null; return; }
      if (c.act === 'pass') { if (now > c.until || !live || d > s.look + 10) end(a); return; }
      if (c.act === 'run') {
        if (now - c.t < (c.wait || 0)) return;
        a.wt = 0; a.sit = 0; a.wv = 0; if (a.talkT > 0) a.talkT = 0; a.ang = now + .3;
        if (a._np && !a.xg && !c.left) { c.left = true; leaveTrip(a); }
        if (!(c.next > now) && !a.xg && !a._crossWalk) { c.next = now + .6; aim(a, s, 1); }
        // 넉넉히 떨어졌으면 돌아본다. 3초 동안 더 멀어지지 못하는 막다른 길이면 거기서 선다
        if (d > c.gone + .5) { c.gone = d; c.goneAt = now; }
        const pen = now - c.goneAt > 3; if (pen) a.scPen = now + 12;
        if (d > s.flee + 3 + roll(a.hs0, 5) * 12 || !live && now - c.t > 3 || pen) { if (a.xg || a._crossWalk) return; settle(a, c.after === 'pass' ? 'pass' : c.after); }
        return;
      }
      if (!able(a) && !c.still) { if (c.of) return; end(a); return; }
      if (c.act === 'go') {
        if (!live) return void end(a);
        if (!(c.next > now)) { c.next = now + 1; if (d > c.stand) aim(a, s, -1); }
        c.best = min(c.best, d);
        if (d <= c.stand || d > c.best + 3 || now > c.until) { if (d > s.look || !sees(a, s)) return void end(a); settle(a, c.after); if (s.kind === 'fallen' && c.after === 'watch' && roll(a.hs0, 9) < .35) say(a, LINES.ask, 2.5); }
        else return;
      }
      // 서서 본다
      if (now > c.until || !live && now - (c.over ??= now) > 1 + roll(a.hs0, 13) * 5) return void end(a);
      c.still = true; a.wt = max(a.wt || 0, .5); a.ph = 0; a.smk = 0; a.restYaw = atan2(s.x - a.x, s.z - a.z);
      if (c.act === 'call' && c.line && now - c.t > .9) { a.gm = 0; say(a, c.line, 4.5); c.line = ''; }
    },
  };
  // 가는 쪽이 장면에서 멀어지는 쪽(away 1)이나 다가가는 쪽(-1)이 아니면 오던 길로 돌린다
  function aim(a, s, away) { if (a._tx == null) return; const hx = a._tx - a.x, hz = a._tz - a.z, L = hypot(hx, hz) || 1, d = far(a, s) || 1; if ((hx * (a.x - s.x) + hz * (a.z - s.z)) / (L * d) * away < -.15) turnBack(a); }
}
