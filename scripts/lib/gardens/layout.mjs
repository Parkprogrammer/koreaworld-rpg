// How a garden or a zoo is set out on the map of the game. ESTIMATED: every single spot. A piece takes the open ground nearest to the middle of the place:
// built-up ground, grass and bare soil, and the glades that public/data/landmark-tree-clear.json keeps free of trees. Fields are left to the farms.
import fs from 'node:fs';
import { ROLES } from '../../../public/gardens/places.js';
import { HOUSES } from '../../../public/gardens/plants/themes.js';
import { lcAt } from '../korea-landcover.mjs';
import { toWorld } from '../../heritage-kr/ground.mjs';
import { createGround } from '../retreats/ground.mjs';

const OPEN = new Set([0, 2, 12]);
const GLADES = JSON.parse(fs.readFileSync(new URL('../../../public/data/landmark-tree-clear.json', import.meta.url), 'utf8')).circles
  .map(([lat, lon, r]) => { const [x, z] = toWorld(lat, lon); return { x, z, r }; });
const REACH = 330;
const SIZE = Object.fromEntries(ROLES.map(r => [r.id, r.r]));
const RIM = [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]];

/** Whether no tree of the game stands within r metres of (x, z) */
export const treeless = (x, z, r) => GLADES.some(g => Math.hypot(g.x - x, g.z - z) + r <= g.r + 1) || RIM.every(([u, v]) => OPEN.has(lcAt(x + u * r, z + v * r)));
const clearing = r => (x, z) => treeless(x, z, r);

function set(place, names, roleFor, keep) {
  const g = createGround(place.x, place.z, { keep, sizeOf: role => SIZE[role] });
  const front = [...g.spread('board', 1, place.x, place.z, 0, 160, clearing(2))];
  if (place.fee) front.push(...g.spread('booth', 1, front[0]?.x ?? place.x, front[0]?.z ?? place.z, 3, 60, clearing(2)));
  const placed = {};
  const missing = [];
  const pieces = [...front];
  for (const name of names) {
    const role = roleFor(name);
    const [piece] = g.spread(role, 1, place.x, place.z, 0, REACH, clearing(SIZE[role]));
    if (!piece) { missing.push(name); continue; }
    pieces.push(piece);
    (placed[role] ||= []).push(name);
  }
  return { pieces, placed, missing };
}

export const garden = (p, themes, keep) => set(p, themes, name => (HOUSES[name] ? 'glass' : 'bed'), keep);
export const zoo = (p, animals, keep) => set(p, animals, () => 'pen', keep);
