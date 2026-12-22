// One acting person with the same handle that avatar.makeDouble() returns, so every place that shows a person today
// (street, shops, home, police, together mode, portraits) can use the new people without being rewritten.
// Decides which recorded clip plays, how fast, and what the face does. Shape and drawing live in people.js.
import { makePose, samplePose, mixPose, applyPose, clipHands, phaseStep, naturalSpeed } from '../avatar/motion-clips.js';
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

export function createActors({ THREE, people, bank, lookFrom }) {
  // raw: a saved avatar or citizen profile. opts are those of makeDouble; clothes for the weather come in through them.
  async function make(raw, opts = {}) {
    const { stillNeeded } = opts, need = () => !stillNeeded || stillNeeded();
    if (!need()) return null;
    const look = lookFrom(raw, opts), person = await people.make(look);
    if (!need()) { person.dispose(); return null; }
    const obj = new THREE.Group(), seed = hash(opts.id ?? raw?.uuid ?? JSON.stringify(raw)), own = timing(seed), pose = makePose(bank), last = makePose(bank);
    obj.name = 'person'; obj.add(person.group); if (look.scale) person.group.scale.setScalar(look.scale);
    const size = look.scale || 1, leg = person.leg * size;
    let clip = null, phase = own.phase, fade = 0, slot = 0, since = own.phase * SETTLE, seat = 0, talk = 0, gazeX = 0, gazeY = 0, gone = false;

    function play(name) {
      const next = bank.clips.get(name) || bank.clips.get('stand'); if (next === clip) return;
      if (clip) { last.root.set(pose.root); last.q.set(pose.q); fade = 1; }
      // walking clips all start on the same foot, so a change of gait keeps the step
      if (!(clip?.stride > 0 && next.stride > 0)) phase = next.stride > 0 || next.once ? 0 : own.phase;
      clip = next; clipHands(bank, person.bones, clip);
    }

    return {
      obj, look, person, profile: raw, key: JSON.stringify(raw),
      // the old bodies swapped faces for close views; the new ones carry one face at every distance
      detailFace() { return true; }, releaseFace() { return { dispose() {} }; },
      // speed in m/s. move: 'wave' and the like. c: the citizen. line: the words being said right now.
      step(dt, speed = 0, move, c, line = '') {
        if (gone) return; dt = dt > 0 ? Math.min(dt, .25) : 0; speed = speed > 0 ? speed : 0;
        const talking = line ? 2 : c?.talkT > 0 || c?.chat ? 1 : 0;
        if ((since += dt) > SETTLE && !clip?.stride) { since = 0; slot++; }
        play(pickClip(speed, c, { seed, female: look.sex === 'f', age: look.age, slot, talking }));
        const natural = clip.stride > 0 ? naturalSpeed(clip, leg) : 0;
        phase += phaseStep(clip, dt * (natural ? 1 : own.tempo), natural ? speed || natural : 0, leg);
        phase = clip.once ? Math.min(1, phase) : phase % 1;
        // a citizen seen from afar keeps the same foot forward when the near body takes over, and the other way round
        if (natural && c?._av && Number.isFinite(c.p)) c.p = phase;
        samplePose(clip, phase, pose);
        if (fade > 0) { fade = Math.max(0, fade - dt / FADE); mixPose(pose, last, fade * fade * (3 - 2 * fade)); }
        applyPose(bank, pose, person.bones, person.leg, person.bodyY);
        const height = c?.sit && c.st?.seatHeight > 0 ? 1 : 0; seat = ease(seat, height, dt * 5);
        if (seat > .001 && height) { const y = person.bones.Body.position.y; person.bones.Body.position.y = y + ((c.st.seatHeight + SEAT_PAD) / size - y) * seat; }
        opts.pose?.(person, { dt, move, citizen: c, clip, phase });
        talk = ease(talk, line ? 1 : 0, dt * 8); person.face.set({ talk, ...(move === 'wave' ? { smile: .6 } : null) });
        gazeX = ease(gazeX, Math.max(-.35, Math.min(.35, c?.eyeYaw || 0)), dt * 8); gazeY = ease(gazeY, c?.chatGaze?.eye || 0, dt * 8); person.face.look(gazeX, gazeY);
        person.settle();
      },
      dispose() { if (gone) return; gone = true; person.dispose(); obj.removeFromParent(); },
    };
  }
  return { make };
}
