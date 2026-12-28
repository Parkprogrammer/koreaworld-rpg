// The animals of the zoos as plans of public/countryside/animals/index.js, one for every enclosure that is built.
import { momentOf } from '../../retreats/calendar.js';
import { lean } from '../../countryside/animals/ground.js';
import { animal } from '../../countryside/animals/member.js';
import { BREEDS } from '../../countryside/animals/species.js';
import { createPlaces } from '../places.js';
import { celsiusNow } from '../weather.js';
import { isOut } from './behaviour.js';
import { herdSpots, level, pointOf } from './plan.js';
import { ANIMALS } from './species.js';

const SEEN = 230;
const HUSH = 30; // metres: nobody goes in or comes out while somebody stands at the rail

function plan(piece, env) {
  const { place } = piece;
  const kind = ANIMALS[place.animals[piece.n]];
  return {
    key: `zoo:${piece.x},${piece.z}`, x: piece.x, z: piece.z, r: piece.r, seen: SEEN, hush: HUSH, breed: kind.herd[0][0],
    state(day, hour) {
      if (globalThis.__koopGardens === false) return '';
      const t = momentOf(env.dayMs, { hour });
      return isOut(place, t, kind, celsiusNow(globalThis.__game, t.month)) ? 'out' : '';
    },
    * place(_, put) {
      if (!level(env, piece)) return [];
      const at = pointOf(piece);
      for (const [i, { breed, u, v, roam }] of herdSpots(kind, piece.seed % 9973).entries()) {
        yield;
        const [x, z] = at(u, v);
        const plane = lean(env, x, z, roam + BREEDS[breed].reach * .5, { steep: .4, off: .5 }) || lean(env, x, z, .8, { steep: .6, off: .6 });
        if (plane) put(animal(breed, { x, z, ...plane }, piece.seed % 9973 * 11 + i, { place: 'zoo', free: false, roam, yaw: i * 2.1 + piece.seed % 6 }));
      }
      return []; // the walls of the enclosure stop walkers, see pen.js
    },
  };
}

/** Plans near the player; empty until the list of places is there */
export function createZoos(env) {
  let places = null;
  const plans = new Map();
  env.json('country/gardens.json').then(d => { places = createPlaces({ places: d.places.filter(p => p.kind === 'zoo') }); }, () => {});
  return (x, z) => {
    if (!places) return [];
    const near = places.near(x, z, SEEN).flatMap(p => p.pieces.filter(q => q.role === 'pen'));
    for (const q of near) if (!plans.has(q)) plans.set(q, plan(q, env));
    return near.map(q => plans.get(q));
  };
}
