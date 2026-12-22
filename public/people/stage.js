// One set of people for the whole game: citizens (street.js), and everybody the game makes one by one through
// avatar.makeDouble(): police, riders, workers, friends in together mode, portraits. They share the crowd of levels.js.
import { loadMotion, makePose, samplePose } from '../avatar/motion-clips.js';
import { plainView } from '../lib/plain-view.js';
import { createPeople } from './people.js';
import { createLevels } from './levels.js';
import { createProps } from './props.js';
import { createHeld } from './held.js';
import { lookFrom } from './wardrobe.js';
import { createDriver, createSolo, skeletonView } from './actor.js';

// Preview switch until the new people can do everything the present ones do.
export const wanted = () => /[?&]people=1/.test(globalThis.location?.search || '');

const PACKS = new URL('../people-packs/', import.meta.url).href, MOTION = new URL('../avatar-assets/motion.bin', import.meta.url).href;
let shared = null;
export const getStage = () => (shared ||= open().catch(e => { shared = null; throw e; }));

// 's' summer, 'm' spring and autumn, 'w' winter: by the live temperature, else by the month
export function season() { const t = globalThis.__game?.weather?.liveData?.tempC, m = new Date(Date.now() + 324e5).getUTCMonth() + 1; return Number.isFinite(t) ? (t < 9 ? 'w' : t > 23 ? 's' : 'm') : m === 12 || m < 3 ? 'w' : m > 5 && m < 10 ? 's' : 'm'; }

async function open() {
  const { THREE, renderer, camera, scene } = globalThis.__game, bank = await loadMotion(MOTION), people = createPeople({ THREE, base: PACKS }), props = createProps({ THREE });
  const levels = await createLevels({ THREE, renderer, camera, base: PACKS, motion: MOTION, bank, people, quality: plainView() ? 'phone' : 'high' }), extras = new Set(); let before = performance.now();
  const held = createHeld({ THREE, props, group: levels.group }); scene.add(levels.group);
  // Skin and cloth live from the light that comes back off walls and ceiling. A room without a picture of itself (shops, stations)
  // gets a plain one here, for people only: bright above, warm in the middle, dark below, weaker where the room's own fill is strong.
  // A room with one (homes) holds only the first bounce of its lamps, which leaves faces dark under a ceiling light, so people get more of it.
  const BOUNCES = 2.2; let bounce = null, inRoom = null, air = null; const plain = new Map();
  function fill(room) {
    const own = room?.environment || null; if (inRoom === room && air === own) return; inRoom = room; air = own; let k = 0; if (room && !room.environment) { let hemi = 0; room.traverse(o => { if (o.isHemisphereLight || o.isAmbientLight) hemi += o.intensity; }); k = Math.max(0, 1 - hemi / 3.2); }
    if (k && !bounce) { const w = 16, h = 8, d = new Uint8Array(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = (y + .5) / h, c = v > .75 ? [1.5, 1.42, 1.3] : v > .4 ? [.95, .88, .80] : [.42, .36, .31], o = (y * w + x) * 4; d.set(c.map(x => x * 160), o); d[o + 3] = 255; }
      const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat), pm = new THREE.PMREMGenerator(renderer); t.mapping = THREE.EquirectangularReflectionMapping; t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; bounce = pm.fromEquirectangular(t).texture; t.dispose(); pm.dispose(); }
    levels.group.traverse(o => { const m = o.material; if (!m?.isMeshStandardMaterial) return; if (!plain.has(m)) plain.set(m, m.envMapIntensity); m.envMap = k ? bounce : own; m.envMapIntensity = plain.get(m) * (k ? k * 2.5 : own ? room.environmentIntensity * BOUNCES : 1); m.needsUpdate = true; });
  }
  // Height of the hips in a clip, for people who sit on something the far shape knows nothing about: `away` { clip, hips } of a double.
  const pose = makePose(bank), hipsIn = (name, body) => body.bodyY + samplePose(bank.clips.get(name), 0, pose).root[1] * body.leg;
  const stage = {
    THREE, bank, people, props, levels, held,
    // The crowd is drawn in one place at a time: the street, or the room the player is in.
    room(parent, layer) { if (levels.group.parent !== parent) parent.add(levels.group); fill(parent === scene ? null : parent); if (layer != null && stage.layer !== layer) { stage.layer = layer; levels.group.traverse(o => o.layers.enable(layer)); } },
    // once a frame, after everybody has moved
    finish() { const now = performance.now(), dt = Math.min(.25, (now - before) / 1000); before = now; for (const e of extras) e.follow(); people.clock.value += dt; held.begin(dt); levels.update(dt); held.end(); },

    // the player and other single bodies in full detail
    solo: (profile, options = {}) => createSolo(stage, lookFrom(profile, options), options.id),

    // The handle of avatar.makeDouble(): an object that other code moves, poses by its joints, and steps.
    async double(raw, opts = {}) {
      const need = () => !opts.stillNeeded || opts.stillNeeded(); if (!need()) return null;
      const d = opts.gear?.dye, first = o => o && Object.values(o)[0], dye = d && { top: first(d.top), legs: first(d.legs), feet: first(d.feet), vest: d.top?.Worker_Vest };
      const id = opts.id, look = lookFrom(raw, { id, age: opts.age, season: id != null && !opts.gear ? season() : undefined, job: opts.job, gear: opts.gear, dye }), extra = { profile: raw, key: JSON.stringify(raw), detailFace: () => true, releaseFace: () => ({ dispose() {} }) };
      if (opts.alone) { const solo = await createSolo(stage, look, id); if (!need()) { solo.dispose(); return null; } solo.step(0); return Object.assign(solo, extra); }
      const body = levels.add(look); if (!body) return null; body.visible = false; await levels.prepare(body);
      if (!body.ready || !need()) { levels.remove(body.id); return null; }

      const obj = new THREE.Group(), root = new THREE.Group(), joints = {}, list = body.info.bones, size = look.scale || 1, driver = createDriver(bank, look, id), at = new THREE.Vector3(), turned = new THREE.Quaternion(), scale = new THREE.Vector3(), level = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      for (const b of list) { const o = joints[b.name] = new THREE.Group(); o.position.fromArray(b.offset); o.quaternion.fromArray(b.rest); (b.parent ? joints[b.parent] : root).add(o); }
      obj.name = 'person'; obj.add(skeletonView(THREE, root, joints, list), root); obj.scale.setScalar(size); let step = 0, lift = 0, hands = null, tilt = false, gone = false, mood = null, citizen = null;
      body.onPose = bones => {
        // stepped: the clip leads. Otherwise the pose is what somebody has put on the joints.
        if (step) { const dt = step.dt; mood = driver.pose({ bones, list, leg: body.leg, bodyY: body.bodyY, look }, step.dt, true); for (const n in joints) { joints[n].quaternion.copy(bones[n].quaternion); joints[n].position.copy(bones[n].position); joints[n].matrixAutoUpdate = true; } step = 0; const needs = driver.acts.needs(); if (needs.length || hands) (hands ||= held.owner({ bones, list, marks: driver.marks })).show(needs, [], body.position, body.yaw, body.size, dt); }
        else for (const n in joints) if (!n.startsWith('Skirt')) { bones[n].quaternion.copy(joints[n].quaternion); bones[n].position.copy(joints[n].position); }
        const b = bones.Body; b.position.y -= lift / size; level.copy(root.quaternion);          // joints given in this very frame
         if (tilt) level.premultiply(turned); b.position.add(root.position); if (tilt || root.quaternion.w < .99999) { b.position.applyQuaternion(level); b.quaternion.premultiply(level); }
      };
      const e = {
        away: null, obj, look, body, driver, acts: driver.acts, ...extra,
        step(dt, speed = 0, move, c, line = '') { dt = dt > 0 ? Math.min(dt, .25) : 0; driver.think(dt, speed > 0 ? speed : 0, move, c, line, body.leg * size); body.clip = driver.mind.clip.name; body.phase = driver.mind.phase; citizen = c; step = { dt: (step?.dt || 0) + dt }; },
        still() { step = 0; }, // from now on the joints as somebody else sets them, no clip
        // where the object stands now, whoever moved it
        follow() {
          let o = obj, seen = true; while (o) { seen &&= o.visible; if (o === levels.group.parent) break; o = o.parent; } body.visible = !!(seen && o); if (!body.visible) return; if (e.away) { const far = body.row < 0; body.clip = far ? e.away.clip : driver.mind.clip.name; if (far) body.phase = 0; }
          obj.updateWorldMatrix(true, false); obj.matrixWorld.decompose(at, turned, scale); body.position.copy(at); lift = e.away && body.row < 0 ? e.away.hips - hipsIn(e.away.clip, body) * size : 0; body.position.y += lift;
          const x = 2 * (turned.x * turned.z + turned.w * turned.y), z = 1 - 2 * (turned.x * turned.x + turned.y * turned.y); body.yaw = Math.atan2(x, z);
          turned.premultiply(level.setFromAxisAngle(up, -body.yaw)); tilt = Math.abs(turned.w) < .99995;
          if (mood && body.row >= 0) { body.mood(mood); body.face.look(...driver.eyes(citizen)); mood = null; }
        },
        dispose() { if (gone) return; gone = true; extras.delete(e); hands?.dispose(); levels.remove(body.id); obj.removeFromParent(); },
      };
      extras.add(e); e.step(0); return e;
    },
  };
  return stage;
}
