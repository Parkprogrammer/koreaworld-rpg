// Use the existing hall list, without decoding or building any distant sites.
import { open } from '../calendar.js';
import { hallFor, pieceAt } from './lesson.js';
import { studioFor, clothAt, fibres } from './weave.js';

function station(place, role) {
  // Ground placement may have shifted the model after a visit. Before
  // that, use the same offset as createPlaces and label it approximate.
  const built = place.pieces?.find(p => p.role === role && p.spot && !p.nowhere);
  if (built) return [built.spot.x, built.spot.z];
  const at = place.at.find(([kind]) => kind === role);
  return at && [place.x + at[1], place.z + at[2]];
}

export function tourStops(places, current, pos, moment, kept) {
  const out = [];
  for (const place of places) {
    const pot = hallFor(place);
    const loom = studioFor(place);
    if (!pot && !loom) continue;
    const point = station(place, pot ? 'wheel' : 'loom');
    if (!point || !point.every(Number.isFinite)) continue;
    const [x, z] = point;
    const distance = Math.hypot(pos.x - x, pos.z - z);
    const done = !!(pot ? pieceAt(kept, pot) : clothAt(kept, loom));
    out.push({
      name: place.name, x, z, distance, done,
      title: pot ? pot.title : fibres[loom.yarn],
      here: current.name === place.name, open: open(place, moment),
    });
  }
  return out.sort((a, b) => Number(a.here) - Number(b.here) || Number(a.done) - Number(b.done) ||
    Number(b.open) - Number(a.open) || a.distance - b.distance);
}

// The phone is lazy. Never replace a route if the player has left or
// switched screens while it was loading.
export async function guideTo(K, stop, current) {
  if (stop.here || !current()) return false;
  const phone = await K.G().phone();
  if (!phone?.setNav || !current()) return false;
  phone.setNav({ name: K.L(stop.name), x: stop.x, z: stop.z, route: true });
  return true;
}
