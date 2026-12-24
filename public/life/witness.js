// 사고를 본 사람: 무엇이 보이는가(불, 폭발, 쓰러진 사람)와 누가 신고하는가 (번들 밖 모듈)
// 몸을 움직이는 일은 onlookers.js(npc.js의 시민)와 npc/ambient-crowd.js(먼 군중)가 맡고, 여기에는 장면과 신고 목록만 있다. THREE와 DOM을 쓰지 않는다.
//
// A citizen sees something and phones it in. Shared by the fire engine, the ambulance and the police.
//   const c = witness.call({ id, kind, to, x, y, z, at, see, near, alone, done })
//     id     one per event. Asking again with the same id gives the same call back (without an id, a new one)
//     to     119 or 112.  x, y, z  the place, or at() -> { x, y, z } for one that moves.  see: how far a citizen may stand (m), default 45
//     near   a call of the same kind within this many metres counts for this one too (m), default 0
//     alone  nobody near: somebody out of sight (a driver, a window) calls after this many seconds. Left out: then nobody calls
//     done(called, c)   exactly once. called false: nobody saw it.  c.by = { key, name } or null (out of sight)
//   c.state  'look' -> 'phone' (a citizen has the phone at the ear) -> 'done' | 'none'
//   witness.drop(id)    call it off, done is not called any more
//   witness.show(id, { kind, x, y, z, flee, ring, look, for })   people look at this for `for` seconds (default 60). hide(id)
//     flee: closer than this they run (m).  ring: [from, to] where they stand to look (m).  look: seen from this far (m)
const { hypot, max } = Math;
/** 전화를 걸어 말을 마치기까지(초). 실제 신고 통화는 1분 안팎이다. 놀이를 위해 줄였다(추정) */
export const TALK = 5;
const HANDS = 14;           // 고른 사람이 이 안에 전화를 꺼내지 못하면(달아나는 중) 다른 사람을 찾는다(초)
const KEEP = 90;            // 끝난 신고를 기억하는 시간(초)
// 달아나는 거리, 서서 보는 거리, 보이는 거리(m). 불은 타는 것의 길이만큼 더 물러난다. 모두 추정이다
export const KINDS = {
  fire: { flee: 13, ring: [17, 34], look: 75 },
  blast: { flee: 38, ring: [40, 60], look: 110 },
  fallen: { flee: 0, ring: [3, 9], look: 26 },
  crash: { flee: 0, ring: [6, 16], look: 40 },
};

export function createWitness({ casualties = () => globalThis.__koopCasualties, wear = () => globalThis.__koopWear, fires = () => globalThis.__game?.fires } = {}) {
  const scenes = new Map(), calls = new Map();
  let now = 0, serial = 0, blastN = null, look = 0, eyes = null, eyesAt = -9;

  // ---- 장면 ----
  function show(id, o) {
    const k = KINDS[o.kind] || KINDS.crash, old = scenes.get(id), s = old || { id, n: ++serial, t: now };
    return scenes.set(id, Object.assign(s, k, { until: now + (o.for ?? 60) }, o, { id })), s;
  }
  function gather() {
    const C = casualties();
    if (C) {
      const top = C.blasts.at(-1)?.n || 0;
      if (blastN != null) for (const b of C.blasts) if (b.n > blastN) show('blast' + b.n, { kind: 'blast', x: b.x, y: b.y, z: b.z, for: 9 });
      blastN = top;
      for (const e of C.list) show('fallen' + e.id, { kind: 'fallen', x: e.x, y: e.y, z: e.z, key: e.key, for: 1 });
    }
    const burn = f => { if (f.strength > 0 && !f.aloft) { const w = (f.length || 4) / 2; show('fire' + f.id, { kind: 'fire', x: f.x, y: f.y, z: f.z, flee: 10 + w, ring: [14 + w, 31 + w], for: 1 }); } };
    for (const f of wear()?.fires?.() || []) burn(f);
    for (const f of fires() || []) burn(f);
    for (const [id, s] of scenes) if (s.until < now) scenes.delete(id);
  }

  // ---- 신고 ----
  const place = c => c.at?.() || c;
  const free = c => { const p = c.who; c.who = null; p?.phone(false); };
  function finish(c, called) {
    const who = c.who; c.by = called && who ? { key: who.key, name: who.name } : null; free(c);
    c.state = called ? 'done' : 'none'; c.end = now;
    for (const o of [c, ...(c.also || [])]) try { o.done?.(called, c); } catch (e) { console.warn('[witness]', e); }
  }
  const search = c => { if (!eyes || now - eyesAt > 1) return null; const p = place(c); return eyes(p, c.see, c); };
  function take(c) { const p = search(c); if (!p) return false; c.who = p; c.since = now; c.talk = 0; c.state = 'phone'; p.phone(true); return true; }
  function call(o) {
    const old = o.id != null && calls.get(o.id); if (old) { old.asked = now; return old; }
    const c = { see: 45, near: 0, ...o, id: o.id ?? 'call' + ++serial, state: 'look', t: now, asked: now, by: null, who: null, talk: 0 };
    if (c.near) { const p = place(c); for (const q of calls.values()) { if (q.kind !== c.kind || q.state === 'none') continue; const r = place(q); if (hypot(r.x - p.x, r.z - p.z) < c.near) { calls.set(c.id, q); q.asked = now; if (q.end != null) c.done?.(true, q); else (q.also ||= []).push(c); return q; } } }
    calls.set(c.id, c);
    if (!take(c) && c.alone == null) finish(c, false);
    return c;
  }
  function drop(id) { const c = calls.get(id); if (!c) return; calls.delete(id); if (![...calls.values()].includes(c)) { free(c); c.state = 'none'; } }

  function step(dt) {
    now += dt;
    if ((look -= dt) <= 0) { look = .2; gather(); }
    for (const [id, c] of calls) {
      if (c.end != null) { if (now - max(c.end, c.asked) > KEEP) calls.delete(id); continue; }
      if (id !== c.id) continue;          // 다른 신고에 묻어간 것
      if (c.who && (!c.who.ok() || !c.talk && now - c.since > HANDS)) free(c);
      if (c.who) { if (c.who.ready()) c.talk += dt; if (c.talk >= TALK) finish(c, true); continue; }
      c.state = 'look';
      if (c.alone != null && now - c.t >= c.alone) finish(c, true);
      else if (!((c.next ?? 0) > now)) { c.next = now + .5; if (!take(c) && c.alone == null) finish(c, false); }
    }
  }
  return {
    scenes, calls, call, drop, show, hide: id => scenes.delete(id), step, get now() { return now; },
    /** onlookers.js가 매 프레임 알린다: fn(place, see, call) -> 그 자리를 볼 수 있는 사람 { key, name, ok(), ready(), phone(켬) } 또는 null */
    watch(fn) { eyes = fn; eyesAt = now; },
  };
}

// 모듈을 부르는 주소가 달라도 하나
export const witness = globalThis.__koopWitness ||= createWitness();
