// Everybody npc.js puts in the street, a shop, a station or a home, drawn with the realistic people. Same handle as
// npc-avatars.js, which it replaces when the game is opened with ?people=1.
import { citizenAvatar } from '../npc/citizen-avatar.js';
import { createDriver, seedOf } from './actor.js';
import { lookFrom } from './wardrobe.js';
import { getStage, season } from './stage.js';
import { createHeld } from './held.js';
import { createDoing, doing } from './doing.js';
import { gesture } from './gestures.js';

const KEEP = 30; // seconds a person out of the list keeps their shape, in case they come back

// What somebody at work in a shop wears over a shirt: the colour of the shop, an apron where food is made or served.
const APRON = /cook|server|barista|cafe|baker|staff/, WHITE = /doctor|pharm|nurse/;
export function dressFor(a) {
  if (!a.duty) return { season: a.inside && season() === 'w' ? 'm' : season(), job: a.arch?.split('-')[1] };          // coats come off indoors
  const c = a.avatar?.colors?.top || '#3f4a55', white = WHITE.test(a.duty), chest = [['name']]; if (!white && APRON.test(a.duty)) chest.unshift(['apron', c]);
  return { gear: { chest, sleeve: white ? '#f1f1ee' : '#e9e6df' }, dye: { top: '#e9e6df', legs: '#2b2d32', feet: '#1c1d20' } };
}
// The plain figure under it: no coat of the season and no trim of the profile.
const work = av => ({ ...av, trim: null, outer: null, top: av.body === 'f' ? 'f-adventurer-top' : 'm-adventurer-top', legs: av.body === 'f' ? 'f-suit-legs' : 'm-suit-legs', feet: av.body === 'f' ? 'f-casual-feet' : 'm-casual2-feet' });

export function createNearAvatars({ scene, THREE, slots }) {
  const cast = new Map(), hidden = new THREE.Matrix4().makeScale(0, 0, 0), grip = new THREE.Vector3(), axis = new THREE.Vector3(); let stage = null, levels = null, held = null, off = false, clock = 0, shown = 0;
  const ready = getStage().then(s => { stage = s; levels = s.levels; if (!off) held = createHeld({ THREE: s.THREE, props: s.props, group: levels.group }); }).catch(e => console.warn('[people]', e));

  function enter(id, a) {
    const raw = a.avatar ?? citizenAvatar(a.npc, a.arch, a.hs0, a.hM), look = lookFrom(a.duty ? work(raw) : raw, { id, age: +a.npc.age || undefined, ...dressFor(a) });
    let body = levels.add(look, id); if (!body && forget()) body = levels.add(look, id); if (!body) return null;
    const e = { id, body, raw, duty: a.duty, inside: !!a.inside, size: look.scale || 1, skirt: look.wear.some(w => /skirt|dress/.test(w.name)), driver: createDriver(stage.bank, look, seedOf(id)), hands: null, a: null, at: clock, dt: 0, line: '' };
    e.follow = createDoing(e.driver.acts, gesture);
    body.onPose = bones => pose(e, bones, look); cast.set(id, e); return e;
  }
  // The person furthest in the past makes room.
  function forget() { let old = null; for (const e of cast.values()) if (!e.listed && (!old || e.at < old.at)) old = e; if (old) leave(old.id, old); return !!old; }
  function leave(id, e) { rest(e); e.hands?.drop(); levels.remove(id); cast.delete(id); }
  function rest(e) { if (e.a) { e.a._av = 0; e.a = null; } e.body.visible = false; }

  // a point of the world in the space of the person's joints, and back
  const into = (a, s) => p => { const x = p.x - a.x, z = p.z - a.z, c = Math.cos(a.yaw), n = Math.sin(a.yaw); return [(c * x - n * z) / s, (p.y - a._gy) / s, (n * x + c * z) / s]; };
  const world = (a, s, p, v) => { const c = Math.cos(a.yaw), n = Math.sin(a.yaw); return v.set(a.x + (c * p[0] + n * p[2]) * s, a._gy + p[1] * s, a.z + (c * p[2] - n * p[0]) * s); };

  function pose(e, bones, look) {
    const { a, driver, body } = e; if (!a) return; const s = body.info.scale, list = doing(a, { spot: into(a, s), line: e.line, clip: driver.mind.clip, skirt: e.skirt });
    e.follow(list); e.mood = driver.pose({ bones, list: body.info.bones, leg: body.leg, bodyY: body.bodyY, look }, e.dt, true);
    for (const g of list) { // the spoon and the cup go where the hand has them
      if (g.name === 'spoon' && g.arg.grip && a.spoon?.place && a.spoon.weight > .98) { const c = Math.cos(a.yaw), n = Math.sin(a.yaw), d = g.arg.axis; a.spoon.place(world(a, s, g.arg.grip, grip), axis.set(c * d[0] + n * d[2], d[1], c * d[2] - n * d[0])); }
      if (g.name === 'drink' && g.arg.at) a.cup.place(world(a, s, g.arg.at, grip), g.arg.tilt);
    }
    e.hands ||= held.hands(bones, body.info.bones, look); e.hands.hold(list.filter(g => g.prop).map(g => ({ ...g.prop, side: g.side }))); e.hands.place(body, e.dt); e.dt = 0;
  }

  // One frame of the listed citizens. finish() has to follow before the scene is drawn.
  function step(dt, all, px, pz, selected, lowNow, speaker) {
    if (off || !levels) return; clock += dt; stage.room(all[0]?.guestScene || scene, all[0]?.guestLayer);
    for (const e of cast.values()) e.listed = false; shown = 0;
    for (const a of all) {
      if (!a.npc?.uuid || a.ab || !Number.isFinite(a._gy)) continue; const id = a.npc.uuid; let e = cast.get(id);
      if (e?.listed) continue;                                                                  // the same citizen twice in the list
      if (e && a.avatar && e.raw !== a.avatar) { if (JSON.stringify(e.raw) !== JSON.stringify(a.avatar)) { leave(id, e); e = null; } else e.raw = a.avatar; }
      if (e && (e.duty !== a.duty || e.inside !== !!a.inside)) { leave(id, e); e = null; }          // changed clothes: work, indoors
      e ||= enter(id, a); if (!e) continue;
      if (e.a !== a) { if (e.a) e.a._av = 0; e.a = a; } e.listed = true; e.at = clock; e.dt = Math.min(.25, e.dt + dt);
      const { body, driver } = e; body.visible = true; e.line = a === speaker ? a._bt || '' : ''; driver.think(dt, a.gaitSpeed || 0, a.wv > 0 ? 'wave' : undefined, a, e.line, body.leg * e.size);
      body.clip = driver.mind.clip.name; body.phase = driver.mind.phase; body.position.set(a.x, a._gy, a.z); body.yaw = a.yaw;
      if (body.row >= 0 && e.mood) { e.mood.smile = Math.max(e.mood.smile, (a.smile || 0) * .5); body.mood(e.mood); body.face.look(...driver.eyes(a)); e.mood = null; }
      a._av = 1; shown++; if (a._idx >= 0) slots.get(a.arch).m.setMatrixAt(a._idx, hidden);          // never two figures for one person, not even while the shape is on its way
    }
    for (const [id, e] of cast) if (!e.listed) { rest(e); if (clock - e.at > KEEP) leave(id, e); }
  }
  function hideAll() { for (const e of cast.values()) rest(e); shown = 0; stage?.room(scene); }
  function dispose() { off = true; if (levels) for (const [id, e] of cast) leave(id, e); held?.dispose(); }
  return { step, finish: () => { if (stage && !off) { held.begin(); stage.finish(); held.end(); } }, hideAll, dispose, ready, ownShade: true, get levels() { return levels; }, get held() { return held; }, get busy() { return !levels || levels.pending > 0; }, get count() { return shown; }, get built() { return cast.size; } };
}
