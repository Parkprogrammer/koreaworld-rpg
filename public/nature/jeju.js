// All of Jeju's own meshes, fetched the first time a player stands on the island: rocks, canola, running falls, palms (one draw call each, near its place only).
import { createJejuRocks } from './jeju-rocks.js';
import { createCanola } from './canola-field.js';
import { createJejuFalls } from './jeju-falls.js';
import { createPalms } from './jeju-palms.js';
export function createJeju(env, scene) {
  const all = [createJejuRocks(env, scene), createCanola(env, scene), createJejuFalls(env, scene), createPalms(env, scene)];
  return { all, tick(px, pz, ready, lamp) { for (const m of all) m.tick(px, pz, ready, lamp); }, dispose() { for (const m of all) m.dispose(); } };
}
