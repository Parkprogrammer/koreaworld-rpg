// Everybody npc.js puts in the street, a shop or a home, drawn with the realistic people. Same handle as npc-avatars.js, which it
// replaces when the game is opened with ?people=1. While somebody's shape is still on its way the old figure stays visible.
import { citizenAvatar } from '../npc/citizen-avatar.js';
import { createDriver, inSkirt, seedOf } from './actor.js';
import { createHabits, DRAWN } from './habits.js';
import { lookFrom } from './wardrobe.js';
import { getStage, season } from './stage.js';

const KEEP = 30; // seconds a person out of the list keeps their shape, in case they come back

export function createNearAvatars({ scene, THREE, slots, ground }) {
  const cast = new Map(), hidden = new THREE.Matrix4().makeScale(0, 0, 0); let stage = null, levels = null, off = false, clock = 0, shown = 0;
  const ready = getStage().then(s => { stage = s; levels = s.levels; }).catch(e => console.warn('[people]', e));

  function enter(id, a) {
    const raw = a.avatar ?? citizenAvatar(a.npc, a.arch, a.hs0, a.hM), look = lookFrom(raw, { id, age: +a.npc.age || undefined, season: season(), job: a.arch?.split('-')[1] }), body = levels.add(look, id); if (!body) return null;
    const e = { body, raw, size: look.scale || 1, driver: createDriver(stage.bank, look, id), a: null, at: clock, dt: 0, hands: null, posed: false };
    e.habits = createHabits(e.driver.acts, { seed: seedOf(id), skirt: inSkirt(look) }); const list = () => body.info.bones;
    body.onPose = bones => {
      e.mood = e.driver.pose({ bones, list: list(), leg: body.leg, bodyY: body.bodyY, look }, e.dt, true); const needs = e.driver.acts.needs(), down = e.habits.parked;
      if (needs.length || down.length || e.hands) (e.hands ||= stage.held.owner({ bones, list: list(), marks: e.driver.marks })).show(needs, down, body.position, body.yaw, body.size, e.dt); e.dt = 0; e.posed = true;
    };
    cast.set(id, e); return e;
  }
  function leave(id, e) { rest(e); e.hands?.dispose(); levels.remove(id); cast.delete(id); }
  function rest(e) { if (e.a) { e.a._av = e.a._held = 0; e.a = null; } e.body.visible = false; }

  // One frame of the listed citizens. finish() has to follow before the scene is drawn.
  function step(dt, all, px, pz, selected, lowNow, speaker) {
    if (off || !levels) return; clock += dt; stage.room(all[0]?.guestScene || scene, all[0]?.guestLayer);
    for (const e of cast.values()) e.listed = false; shown = 0; stage.dogs.begin();
    for (const a of all) {
      if (!a.npc?.uuid || a.ab || !Number.isFinite(a._gy)) continue; const id = a.npc.uuid; let e = cast.get(id);
      if (e?.listed) continue;                                                                  // the same citizen twice in the list
      if (e && a.avatar && e.raw !== a.avatar) { if (JSON.stringify(e.raw) !== JSON.stringify(a.avatar)) { leave(id, e); e = null; } else e.raw = a.avatar; }
      e ||= enter(id, a); if (!e) continue;
      if (e.a !== a) { if (e.a) e.a._av = e.a._held = 0; e.a = a; } e.listed = true; e.at = clock; e.dt = Math.min(.25, e.dt + dt);
      const { body, driver } = e; body.visible = true; driver.think(dt, a.gaitSpeed || 0, undefined, a, a === speaker ? a._bt || '' : '', body.leg * e.size); a._size = e.size; e.habits.step(a, dt, driver.mind.clip);
      body.clip = driver.mind.clip.name; body.phase = driver.mind.phase; body.position.set(a.x, a._gy, a.z); body.yaw = a.yaw;
      if (body.row >= 0 && e.mood) { e.mood.smile = Math.max(e.mood.smile, (a.smile || 0) * .5); body.mood(e.mood); body.face.look(...driver.eyes(a)); e.mood = null; }
      if (!body.ready) continue;
      a._av = 1; // far away the arms come out of the baked walks
      let mine = e.posed || !body.seen; body.farClip = null; if (body.row < 0) { e.driver.acts.step(e.dt); e.dt = 0; body.farClip = stage.far.show(body, body.clip, e.driver.acts.active(), e.driver.acts.needs(), e.habits.parked); mine = stage.far.drew; }
      const dog = a.activity === 'dog_walk' && !a.sit && !(a.kdT > 0) && stage.dogs.walk(id, a, seedOf(id), dt, a.guestScene ? null : ground); a._held = (mine ? e.habits.drawn : 0) | (dog ? DRAWN.dog : 0); e.posed = false; shown++; if (a._idx >= 0) slots.get(a.arch).m.setMatrixAt(a._idx, hidden);
    }
    stage.dogs.end();
    for (const [id, e] of cast) if (!e.listed) { rest(e); if (clock - e.at > KEEP) leave(id, e); }
  }
  function hideAll() { for (const e of cast.values()) rest(e); shown = 0; stage?.dogs.begin(); stage?.dogs.end(); stage?.room(scene); }
  function dispose() { off = true; if (levels) for (const [id, e] of cast) leave(id, e); }
  return { step, finish: () => { if (stage && !off) stage.finish(); }, hideAll, dispose, ready, ownShade: true, get levels() { return levels; }, get busy() { return !levels || levels.pending > 0; }, get count() { return shown; }, get built() { return cast.size; } };
}
