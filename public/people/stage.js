// One set of people for the whole game: citizens (street.js), and everybody the game makes one by one through
// avatar.makeDouble(): police, riders, workers, friends in together mode, portraits. They share the crowd of levels.js.
import { loadMotion } from '../avatar/motion-clips.js';
import { plainView } from '../lib/plain-view.js';
import { createPeople } from './people.js';
import { createShelf, createStore } from './pack.js';
import { createPictures } from './pictures.js';
import { createLevels } from './levels.js';
import { createProps } from './props.js';
import { city } from './materials.js';
import { createHeld } from './held.js';
import { createFarThings } from './far-things.js';
import { createDogs } from './dogs.js';
import { lookFrom } from './wardrobe.js';
import { createDriver, createSolo, skeletonView } from './actor.js';
import { reason, onGiveUp, giveUp, lacking, starting, createShaderCheck } from './switch.js';

const DOGS = new URL('../avatar-assets/dogs.bin', import.meta.url).href;
const PACKS = new URL('../people-packs/', import.meta.url).href, MOTION = new URL('../avatar-assets/motion.bin', import.meta.url).href;
const RUSH = 20000; // ms after the first person: until then pictures start in their small version, so the world loads first
const CITY = [.2, .18, .145]; // see materials.js; in the units of the game's own lights. More on low quality, which has no light map of the street
let shared = null;
export const getStage = () => (shared ||= start().catch(e => { shared = null; giveUp('start', e); throw e; }));

const PATIENCE = 6e4; // ms until a first load that has not ended counts as failed; the earlier people stand in the street until then
async function start() {
  if (reason()) throw new Error(reason()); const missing = lacking(globalThis.__game.renderer); if (missing) throw new Error('this device lacks ' + missing);
  starting(); let timer; const opened = open();
  try {
    const stage = await Promise.race([opened, new Promise((_, no) => { timer = setTimeout(() => no(new Error('too slow')), PATIENCE); })]);
    onGiveUp(() => stage.close()); return stage;
  } catch (e) { opened.then(s => s.close(), () => {}); throw e; } finally { clearTimeout(timer); }
}

// 's' summer, 'm' spring and autumn, 'w' winter: by the live temperature, else by the month
export function season() { const t = globalThis.__game?.weather?.liveData?.tempC, m = new Date(Date.now() + 324e5).getUTCMonth() + 1; return Number.isFinite(t) ? (t < 9 ? 'w' : t > 23 ? 's' : 'm') : m === 12 || m < 3 ? 'w' : m > 5 && m < 10 ? 's' : 'm'; }

// what people dress for: the season, the degrees outside and whether rain or snow falls
export function air() { const w = globalThis.__game?.weather, t = w?.liveData?.tempC; return { season: season(), temp: Number.isFinite(t) ? t : undefined, wet: /rain|snow/.test(w?.mode || '') }; }

async function open() {
  const { THREE, renderer, camera, scene } = globalThis.__game, bank = await loadMotion(MOTION), shelf = createShelf(PACKS), later = new Promise(ok => setTimeout(ok, RUSH)), pictures = createPictures({ THREE, renderer, base: PACKS, shelf, later }), people = createPeople({ THREE, base: PACKS, pictures, pack: createStore(PACKS, undefined, { shelf, room: 40e6, open: pictures.open }) }), props = createProps({ THREE });
  const levels = await createLevels({ THREE, renderer, camera, base: PACKS, motion: MOTION, bank, people, pictures, quality: plainView() ? 'phone' : 'high' }), extras = new Set(), shaders = createShaderCheck(renderer); let before = performance.now(), closed = false;
  const held = createHeld({ THREE, props, group: levels.group, people: 224 + (levels.room >> 1) }), dogs = createDogs({ THREE, group: levels.group, camera, url: DOGS }), far = createFarThings({ THREE, bank, props, held, levels }); scene.add(levels.group);
  const stage = {
    close() { if (closed) return; closed = true; extras.clear(); levels.group.removeFromParent(); held.dispose(); dogs.dispose?.(); far.dispose?.(); levels.dispose(); pictures.dispose(); },
    THREE, bank, people, props, levels, held, dogs, far,
    // The crowd is drawn in one place at a time: the street, or the room the player is in.
    room(parent, layer) { if (closed) return; if (levels.group.parent !== parent) parent.add(levels.group); if (layer != null && stage.layer !== layer) { stage.layer = layer; levels.group.traverse(o => o.layers.enable(layer)); } },
    // once a frame, after everybody has moved
    finish() {
      if (closed) return;
      const k = ({ night: 1, sunset: .35 }[globalThis.__game?.env?.tod] || 0) * (renderer.shadowMap.enabled ? 1 : 1.8); for (let i = 0; i < 3; i++) city.value[i] = CITY[i] * k;
      const now = performance.now(), dt = Math.min(.25, (now - before) / 1000); before = now; for (const e of extras) e.follow(); people.clock.value += dt; held.begin(dt); far.begin(dt); levels.update(dt); held.end(); shaders();
    },

    // the player and other single bodies in full detail
    solo: (profile, options = {}) => createSolo(stage, lookFrom(profile, options), options.id),

    // The handle of avatar.makeDouble(): an object that other code moves, poses by its joints, and steps.
    async double(raw, opts = {}) {
      const need = () => !opts.stillNeeded || opts.stillNeeded(); if (!need()) return null;
      const d = opts.gear?.dye, first = o => o && Object.values(o)[0], dye = d && { top: first(d.top), legs: first(d.legs), feet: first(d.feet), vest: d.top?.Worker_Vest };
      const id = opts.id, look = lookFrom(raw, { id, age: opts.age, ...(id != null && !opts.gear ? air() : {}), job: opts.job, gear: opts.gear, dye }), extra = { profile: raw, key: JSON.stringify(raw), detailFace: () => true, releaseFace: () => ({ dispose() {} }) };
      if (opts.alone) { const solo = await createSolo(stage, look, id); if (!need()) { solo.dispose(); return null; } solo.step(0); return Object.assign(solo, extra); }
      const body = levels.add(look); if (!body) return null; body.visible = false; await levels.prepare(body);
      if (!body.ready || !need()) { levels.remove(body.id); return null; }

      const obj = new THREE.Group(), root = new THREE.Group(), joints = {}, list = body.info.bones, size = look.scale || 1, driver = createDriver(bank, look, opts.seed ?? id), at = new THREE.Vector3(), turned = new THREE.Quaternion(), scale = new THREE.Vector3(), level = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
      for (const b of list) { const o = joints[b.name] = new THREE.Group(); o.position.fromArray(b.offset); o.quaternion.fromArray(b.rest); (b.parent ? joints[b.parent] : root).add(o); }
      obj.name = 'person'; obj.add(skeletonView(THREE, root, joints, list), root); obj.scale.setScalar(size); let step = 0, hands = null, tilt = false, gone = false, mood = null, citizen = null;
      body.onPose = bones => {
        // stepped: the clip leads. Otherwise the pose is what somebody has put on the joints.
        if (step) { const dt = step.dt; mood = driver.pose({ bones, list, leg: body.leg, bodyY: body.bodyY, look }, step.dt, true); for (const n in joints) { joints[n].quaternion.copy(bones[n].quaternion); joints[n].position.copy(bones[n].position); joints[n].matrixAutoUpdate = true; } step = 0; const needs = driver.acts.needs(); if (needs.length || hands) (hands ||= held.owner({ bones, list, marks: driver.marks })).show(needs, [], body.position, body.yaw, body.size, dt); }
        else for (const n in joints) if (!n.startsWith('Skirt')) { bones[n].quaternion.copy(joints[n].quaternion); bones[n].position.copy(joints[n].position); }
        const b = bones.Body; level.copy(root.quaternion); if (tilt) level.premultiply(turned); b.position.add(root.position); if (tilt || root.quaternion.w < .99999) { b.position.applyQuaternion(level); b.quaternion.premultiply(level); }
      };
      const e = {
        obj, look, body, driver, acts: driver.acts, ...extra,
        step(dt, speed = 0, move, c, line = '') { dt = dt > 0 ? Math.min(dt, .25) : 0; driver.think(dt, speed > 0 ? speed : 0, move, c, line, body.leg * size); body.clip = driver.mind.clip.name; body.phase = driver.mind.phase; citizen = c; step = { dt: (step?.dt || 0) + dt }; },
        // where the object stands now, whoever moved it
        follow() {
          let o = obj, seen = true; while (o) { seen &&= o.visible; if (o === levels.group.parent) break; o = o.parent; } body.visible = !!(seen && o); if (!body.visible) return;
          obj.updateWorldMatrix(true, false); obj.matrixWorld.decompose(at, turned, scale); body.position.copy(at);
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
