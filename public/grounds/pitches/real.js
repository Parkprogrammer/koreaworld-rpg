// The pitches and tracks round the player, read once for the ground (theme.js) and for those who play there (public/countryside/people/crews/players)
import { createStore } from '../store.js';
import { decodePitch } from './format.js';
import { partsOf, reachOf } from './parts.js';

/** A pitch as the store lists it. Its sites are made when the player first comes near */
export function itemOf(row, x, z) {
  const pitch = decodePitch(row, x, z);
  let parts = null;
  return { x, z, r: reachOf(pitch), pitch, get parts() { return parts ||= partsOf(pitch); } };
}

export const store = createStore('pitches', itemOf);
