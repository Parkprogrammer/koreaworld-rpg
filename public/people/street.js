// Everybody npc.js puts in the street, a shop or a home, drawn with the realistic people. Same handle as npc-avatars.js, which it
// replaces when the game is opened with ?people=1. While somebody's shape is still on its way the old figure stays visible.
import { loadMotion } from '../avatar/motion-clips.js';
import { citizenAvatar } from '../npc/citizen-avatar.js';
import { plainView } from '../lib/plain-view.js';
import { createPeople } from './people.js';
import { createLevels } from './levels.js';
import { createMind, createHeadTurn, seated, seatLift, seedOf } from './actor.js';
import { lookFrom } from './wardrobe.js';

const PACKS = new URL('../people-packs/', import.meta.url).href, MOTION = new URL('../avatar-assets/motion.bin', import.meta.url).href;
const KEEP = 30; // seconds a person out of the list keeps their shape, in case they come back
const ease = (a, b, k) => a + (b - a) * Math.min(1, k);

export function createNearAvatars({ scene, low, THREE, slots, camera, renderer = globalThis.__game?.renderer }) {
  const cast = new Map(), hidden = new THREE.Matrix4().makeScale(0, 0, 0); let levels = null, bank = null, off = false, clock = 0, home = scene, shown = 0, dirty = 0;
  const ready = (async () => {
    const people = createPeople({ THREE, base: PACKS }); bank = await loadMotion(MOTION);
    const made = await createLevels({ THREE, renderer, camera, base: PACKS, motion: MOTION, bank, people, quality: low || plainView() ? 'phone' : 'high' });
    if (off) return made.dispose(); levels = made; levels.group.visible = false; home.add(levels.group);
  })().catch(e => console.warn('[people]', e));

  // 's' summer, 'm' spring and autumn, 'w' winter: by the live temperature, else by the month
  const JOB = { office: 'office', worker: 'worker', youth: 'youth', child: 'child', senior: 'senior' };
  function season() { const t = globalThis.__game?.weather?.liveData?.tempC, m = new Date(Date.now() + 324e5).getUTCMonth() + 1; return Number.isFinite(t) ? (t < 9 ? 'w' : t > 23 ? 's' : 'm') : m === 12 || m < 3 ? 'w' : m > 5 && m < 10 ? 's' : 'm'; }

  function enter(id, a) {
    const raw = a.avatar ?? citizenAvatar(a.npc, a.arch, a.hs0, a.hM), look = lookFrom(raw, { id, age: +a.npc.age || undefined, season: season(), job: JOB[a.arch?.split('-')[1]] }), body = levels.add(look, id); if (!body) return null;
    const e = { body, raw, look, mind: createMind(bank, look, seedOf(id)), a: null, at: clock, seat: 0, talk: 0, gx: 0, gy: 0, line: '', size: look.scale || 1 }, above = new Map();
    const head = createHeadTurn(THREE, n => { if (!above.size) for (const b of body.info.bones) above.set(b.name, b.parent); return above.get(n); });
    body.onPose = bones => { const c = e.a; if (!c) return; if (seated(c)) { const at = bones.Body.position; at.y = seatLift(at.y, c, e.size, e.seat); } head(bones, c.hdY || 0); };
    cast.set(id, e); return e;
  }
  function leave(id, e) { if (e.a) { e.a._av = 0; e.a = null; } levels.remove(id); cast.delete(id); }
  function rest(e) { if (e.a) { e.a._av = 0; e.a = null; } e.body.visible = false; }

  // One frame of the listed citizens. finish() has to follow before the scene is drawn.
  function step(dt, all, px, pz, selected, lowNow, speaker) {
    if (off || !levels) return; clock += dt;
    const room = all[0]?.guestScene || scene; if (levels.group.parent !== room) { room.add(levels.group); home = room; }
    if (all[0]?.guestLayer != null) levels.group.traverse(o => o.layers.enable(all[0].guestLayer));
    for (const e of cast.values()) e.listed = false; shown = 0;
    for (const a of all) {
      if (!a.npc?.uuid || a.ab || !Number.isFinite(a._gy)) continue; const id = a.npc.uuid; let e = cast.get(id);
      if (e?.listed) continue;                                                                  // the same citizen twice in the list
      if (e && a.avatar && e.raw !== a.avatar) { if (JSON.stringify(e.raw) !== JSON.stringify(a.avatar)) { leave(id, e); e = null; } else e.raw = a.avatar; }
      e ||= enter(id, a); if (!e) continue;
      if (e.a !== a) { if (e.a) e.a._av = 0; e.a = a; } e.listed = true; e.at = clock;
      const { body, mind } = e, speed = a.gaitSpeed || 0, line = a === speaker ? a._bt || '' : ''; body.visible = true;
      mind.step(dt, speed, a, line ? 2 : a.talkT > 0 || a.chat ? 1 : 0, body.leg * e.size);
      body.clip = mind.clip.name; body.phase = mind.phase; body.position.set(a.x, a._gy, a.z); body.yaw = a.yaw; e.seat = ease(e.seat, seated(a) ? 1 : 0, dt * 5);
      if (body.row >= 0) face(e, a, line, dt);
      if (!body.ready) continue;
      a._av = 1; shown++; if (a._idx >= 0) slots.get(a.arch).m.setMatrixAt(a._idx, hidden);
    }
    for (const [id, e] of cast) if (!e.listed) { rest(e); if (clock - e.at > KEEP) leave(id, e); }
    dirty += dt; levels.group.visible = true;
  }
  function face(e, a, line, dt) {
    const talk = ease(e.talk, line ? 1 : 0, dt * 8), smile = a.wv > 0 ? .6 : Math.max(0, a.smile || 0) * .5;
    if (Math.abs(talk - e.talk) > .002 || Math.abs(smile - (e.smile ?? -1)) > .02) { e.talk = talk; e.smile = smile; e.body.mood({ talk, smile }); }
    const x = ease(e.gx, Math.max(-.35, Math.min(.35, a.eyeYaw || 0)), dt * 8), y = ease(e.gy, a.chatGaze?.eye || 0, dt * 8);
    if (Math.abs(x - e.gx) + Math.abs(y - e.gy) > .002) { e.gx = x; e.gy = y; e.body.face.look(x, y); }
  }
  function finish() { if (!levels || !dirty) return; levels.update(dirty); dirty = 0; }
  function hideAll() { if (!levels) return; for (const e of cast.values()) rest(e); levels.group.visible = false; shown = 0; }
  function dispose() { off = true; for (const [id, e] of cast) leave(id, e); if (levels) { levels.group.removeFromParent(); levels.dispose(); levels = null; } }
  return { step, finish, hideAll, dispose, ready, ownShade: true, get levels() { return levels; }, get busy() { return !levels || levels.pending > 0; }, get count() { return shown; }, get built() { return cast.size; } };
}
