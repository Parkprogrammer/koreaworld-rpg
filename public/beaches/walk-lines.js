// The sand of the beaches as walks for the street crowd: public/npc/npc.js gives the lines to promChains (regional-crowd.js), which lets citizens stroll along the
// back of the beach and near the water, many on summer evenings and few in winter (promSeason there).
// ESTIMATED: the line lies 24 m inland of the water, less on a narrow beach; its lanes near the water are 10 and 20 m before it.
import { hash } from '../nature/kit.js';
import { frame, read } from './places.js';

// these have a walk of their own in public/props/promenades.json
const OWN = new Set(['haeundae', 'gwangalli', 'gyeongpo', 'yeongildae', 'ilsan', 'sokcho', 'songjeong-busan']);
const STEP = 30;
const STRAY = 5; // metres: people do not walk in a line

/** [{ P: [[x, z], ...], water: 1 (the sea is to the right of the way), beach: 1 }] */
export function walkLines(beaches) {
  return beaches.filter(b => !OWN.has(b.id) && b.long > 90 && !b.has('pebble')).map(b => {
    const back = Math.min(24, 4 + b.wide * .6);
    const n = Math.ceil(b.long / STEP);
    return { P: Array.from({ length: n + 1 }, (_, i) => { const f = frame(b, b.long * i / n); const d = back + (hash(b.index, i, 3) - .5) * 2 * STRAY; return [f.x + f.nx * d, f.z + f.nz * d]; }), water: 1, beach: 1 };
  });
}

export const load = async () => walkLines(read(await fetch(new URL('data/country/beaches.json', document.baseURI)).then(r => r.json())));
