// One acting person with the same handle that avatar.makeDouble() returns, so every place that shows a person today
// (street, shops, home, police, together mode, portraits) can use the new people without being rewritten.
// Decides which recorded clip plays, how fast, and what the face does. Shape and drawing live in people.js.
import { makePose, samplePose, mixPose, applyPose, phaseStep, naturalSpeed } from '../avatar/motion-clips.js';
import { walkClip, standClip, sitClip, timing } from '../npc/motion-pick.js';
import { STYLES } from '../npc/walk-style.js';

const FADE = .28, SETTLE = 14, SEAT_PAD = .09;          // seconds, seconds, metres from the seat to the pelvis joint
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const ease = (a, b, k) => a + (b - a) * Math.min(1, k);

// The clip for a moment. `c` is the street citizen when there is one (npc.js fields), otherwise only the speed counts.
export function pickClip(speed, c, { seed, female, age = 30, slot = 0, talking = 0 }) {
  const style = STYLES[(c?.ws ?? 0) & 15]?.[0] || 'plain', cane = c?.cane || c?.carry?.cane ? 1 : 0, kid = age < 13;
  if (c?.sit && c.st?.seatHeight > 0) return sitClip({ seed, slot, talking, phone: !!c.sph, back: !!c.st.back });
  const running = c?.gaitMode === 2 || (c?.gaitMode == null && speed > 2.6), moving = c?.gaitMode == null ? speed > .1 : c.gaitMode > 0;
  if (running) return walkClip(style, { seed, running: Math.max(speed, 2.2), kid });
  if (moving) return walkClip(kid && style === 'plain' ? 'kid' : style, { seed, female, cane });
  return standClip(style, { seed, slot, talking, cane, waiting: !!c?.waiting });
}

// Which clip a person is in and how far through it. Shared by the bodies drawn here and by the crowd in levels.js.
export function createMind(bank, look, seed) {
  const own = timing(seed), female = look.sex === 'f'; let slot = 0, since = own.phase * SETTLE, fresh = true;
  const mind = {
    clip: null, phase: own.phase, changed: false,
    // leg: metres from the hip to the ground. talking: 0 no, 1 listening, 2 speaking.
    step(dt, speed, c, talking, leg) {
      if ((since += dt) > SETTLE && !mind.clip?.stride) { since = 0; slot++; }
      const next = bank.clips.get(pickClip(speed, c, { seed, female, age: look.age, slot, talking })) || bank.clips.get('stand');
      mind.changed = next !== mind.clip;
      if (mind.changed) {
        // walking clips all start on the same foot, so a change of gait keeps the step; the first step comes from the citizen
        if (next.stride > 0 && fresh && Number.isFinite(c?.p)) mind.phase = c.p - Math.floor(c.p);
        else if (!(mind.clip?.stride > 0 && next.stride > 0)) mind.phase = next.stride > 0 || next.once ? 0 : own.phase;
        mind.clip = next; fresh = false;
      }
      const clip = mind.clip, natural = clip.stride > 0 ? naturalSpeed(clip, leg) : 0;
      const phase = mind.phase + phaseStep(clip, dt * (natural ? 1 : own.tempo), natural ? speed || natural : 0, leg);
      mind.phase = clip.once ? Math.min(1, phase) : phase % 1;
      return mind;
    },
  };
  return mind;
}

// Turns the head by `yaw` about the upright axis, a third of it in the neck. parent(name) names the joint above.
export function createHeadTurn(THREE, parent) {
  const above = new THREE.Quaternion(), turn = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const one = (bones, name, yaw) => {
    const b = bones[name]; if (!b) return; above.set(0, 0, 0, 1);
    for (let n = parent(name); n && bones[n]; n = parent(n)) above.premultiply(bones[n].quaternion);
    turn.setFromAxisAngle(up, yaw); b.quaternion.premultiply(above).premultiply(turn).premultiply(above.invert());
  };
  return (bones, yaw) => { if (Math.abs(yaw) < .01) return; one(bones, 'Neck', yaw * .35); one(bones, 'Head', yaw * .65); };
}

export const seated = c => !!c?.sit && c.st?.seatHeight > 0;
export const seatLift = (y, c, size, k) => y + ((c.st.seatHeight + SEAT_PAD) / size - y) * k;
export const seedOf = hash;

export function createActors({ THREE, people, bank, lookFrom }) {
  // raw: a saved avatar or citizen profile. opts are those of makeDouble; clothes for the weather come in through them.
  async function make(raw, opts = {}) {
    const { stillNeeded } = opts, need = () => !stillNeeded || stillNeeded();
    if (!need()) return null;
    const look = lookFrom(raw, opts), person = await people.make(look);
    if (!need()) { person.dispose(); return null; }
    const obj = new THREE.Group(), mind = createMind(bank, look, hash(opts.id ?? raw?.uuid ?? JSON.stringify(raw))), pose = makePose(bank), last = makePose(bank);
    obj.name = 'person'; obj.add(person.group); if (look.scale) person.group.scale.setScalar(look.scale);
    const size = look.scale || 1, leg = person.leg * size, head = createHeadTurn(THREE, n => person.bones[n]?.parent?.name);
    let fade = 0, seat = 0, talk = 0, gazeX = 0, gazeY = 0, gone = false;

    return {
      obj, look, person, profile: raw, key: JSON.stringify(raw),
      // the old bodies swapped faces for close views; the new ones carry one face at every distance
      detailFace() { return true; }, releaseFace() { return { dispose() {} }; },
      // speed in m/s. move: 'wave' and the like. c: the citizen. line: the words being said right now.
      step(dt, speed = 0, move, c, line = '') {
        if (gone) return; dt = dt > 0 ? Math.min(dt, .25) : 0; speed = speed > 0 ? speed : 0;
        const before = mind.clip; mind.step(dt, speed, c, line ? 2 : c?.talkT > 0 || c?.chat ? 1 : 0, leg); const { clip, phase } = mind;
        if (mind.changed) { if (before) { last.root.set(pose.root); last.q.set(pose.q); fade = 1; } person.hands.clip(bank, clip); }
        samplePose(clip, phase, pose);
        if (fade > 0) { fade = Math.max(0, fade - dt / FADE); mixPose(pose, last, fade * fade * (3 - 2 * fade)); }
        applyPose(bank, pose, person.bones, person.leg, person.bodyY);
        const sitting = seated(c); seat = ease(seat, sitting ? 1 : 0, dt * 5);
        if (sitting) { const at = person.bones.Body.position; at.y = seatLift(at.y, c, size, seat); }
        head(person.bones, c?.hdY || 0); opts.pose?.(person, { dt, move, citizen: c, clip, phase });
        talk = ease(talk, line ? 1 : 0, dt * 8); person.face.set({ talk, ...(move === 'wave' ? { smile: .6 } : null) });
        gazeX = ease(gazeX, Math.max(-.35, Math.min(.35, c?.eyeYaw || 0)), dt * 8); gazeY = ease(gazeY, c?.chatGaze?.eye || 0, dt * 8); person.face.look(gazeX, gazeY);
        person.settle(dt);
      },
      dispose() { if (gone) return; gone = true; person.dispose(); obj.removeFromParent(); },
    };
  }
  return { make };
}
