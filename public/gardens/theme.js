// Arboretums, garden parks and public zoos outside Seoul: beds of the published theme gardens, small glasshouses, ponds and rockeries that follow the flowering
// calendar of their region, and in the zoos enclosures for the species that live there.
// A site module of public/countryside: every piece is part of the one shared mesh there and costs no draw call. The animals join the mesh of the farm animals
// (zoo/herds.js), the gardeners that of the people at work (live/crew.js), both only near such a place.
//   Where: places.js, public/data/country/gardens.json (scripts/bake-gardens.mjs, data/gardens/).  When: calendar.js, plants/bloom.js, zoo/behaviour.js.
//   What: plants/species.js, plants/themes.js, zoo/species.js.  Form: plants/{forms,bed,features,house}.js, zoo/{pen,fittings}.js, board.js.
// ESTIMATED: forms, and every spot that the map does not name; the lists, hours and species have sources, see data/gardens/README.md.
import { booth } from '../retreats/forest/gate.js';
import { momentOf } from '../retreats/calendar.js';
import { board } from './board.js';
import { hoursLine, isOpen } from './calendar.js';
import { createPlaces } from './places.js';
import { bed } from './plants/bed.js';
import { lookOf, shiftOf, wordOf, wrapped } from './plants/bloom.js';
import { house } from './plants/house.js';
import { HOUSES, THEMES } from './plants/themes.js';
import { boardNote } from './zoo/behaviour.js';
import { pen } from './zoo/pen.js';
import { ANIMALS } from './zoo/species.js';
import { celsiusNow } from './weather.js';

export const id = 'garden';
export const R = 190;
export const FINE = 40;
/** A piece whose state is over is taken away */
export const follows = 'at:';

export const BUILD = {
  board, bed, pen,
  glass: house,
  booth: (p, env, out, { state }) => booth(p, env, out, { open: state.includes('open'), dark: state.includes('dark') }),
};

/** The state of a piece as short words: what has to be built anew when it changes */
export function stateOf(piece, t, celsius) {
  const { place, role, n } = piece;
  place.shift ||= shiftOf(place);
  switch (role) {
    case 'board': return hoursLine(place, t);
    case 'booth': return (isOpen(place, t) ? 'open' : '') + (t.dark ? ' dark' : '');
    case 'bed': {
      const word = wordOf(THEMES[place.themes[n]].plants.map(p => lookOf(p, t.day, place.shift)));
      return word + (wrapped(t.day, place.shift) ? ' w' : '') + (celsius < -1 ? ' i' : '');
    }
    case 'glass': return wordOf(HOUSES[place.houses[n]].plants.map(p => lookOf(p, t.day, place.shift, true))) + (t.dark ? ' d' : '');
    default: return `${celsius < -1 ? 'i' : ''}|${boardNote(place, t, ANIMALS[place.animals[n]], celsius)}`;
  }
}

export async function load(env) {
  return { places: createPlaces(await env.json('country/gardens.json')), live: null, asked: false };
}

/** The live part is fetched the first time a garden is near */
function wake(data, near, env) {
  if (data.live) data.live.tick(near);
  else if (near.length && !data.asked) {
    data.asked = true;
    import('./live/index.js').then(m => { data.live = m.createLive(env, globalThis.__game.scene); }, () => { data.asked = false; });
  }
}

export function sites(data, x, z, r, env) {
  const near = globalThis.__koopGardens === false ? [] : data.places.near(x, z, r); // the switch is for scripts/perf-ab.mjs
  if (globalThis.__game?.scene) wake(data, near, env);
  if (!near.length) return near;
  const moment = momentOf(env.dayMs, { hour: env.hour });
  const celsius = celsiusNow(globalThis.__game, moment.month);
  const out = [];
  for (const place of near) {
    for (const p of place.pieces) {
      if (Math.hypot(p.x - x, p.z - z) > r + p.r) continue;
      const state = stateOf(p, moment, celsius);
      if (state !== p.state) {
        p.was = p.state === undefined ? undefined : p.k;
        p.state = state;
        p.k = `${follows}${p.role}${p.x},${p.z}:${state}`;
      }
      out.push({ k: p.k, was: p.was, x: p.x, z: p.z, r: p.r, piece: p, state, line: state });
    }
  }
  return out;
}

export function* build(site, env, out) {
  yield* BUILD[site.piece.role](site.piece, env, out, site);
}

/** Back in Seoul nothing is left to do: what is live went when the last garden was left */
export const away = () => [];
