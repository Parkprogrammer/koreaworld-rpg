// What other modules have built on and beside the beaches, as circles [x, z, radius]: nothing of public/beaches/ is put there. Read from the modules where they
// tell their places. The rest is written down here with the file it belongs to.
import { FENCES, FOUNTAIN, GROINS } from '../../../public/props-ext/busan-beach-dadaepo.js';
import { STRAW } from '../../../public/props-ext/busan-beach-gwangalli.js';
import { BENCHES } from '../../../public/props-ext/busan-beach-haeundae.js';
import { PIER } from '../../../public/props-ext/busan-beach-songjeong.js';
import { SITE } from '../../../public/visit/east/surf/plan.js';
import { toXZ } from './cover.mjs';

const STEP = 6;

/** Circles of radius r along a line of points */
export function along(line, r) {
  const out = [];
  for (let i = 1; i < line.length; i++) {
    const [[a, b], [c, d]] = [line[i - 1], line[i]];
    const n = Math.max(1, Math.ceil(Math.hypot(c - a, d - b) / STEP));
    for (let k = i > 1 ? 1 : 0; k <= n; k++) out.push([a + (c - a) * k / n, b + (d - b) * k / n, r]);
  }
  return out;
}

const map = L => L.map(([lon, lat]) => toXZ(lat, lon));

export const structures = () => [
  // Busan
  ...FENCES.flatMap(l => along(l, 4)),
  ...GROINS.flatMap(l => along(l, 4)),
  [FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r + 2],
  ...STRAW.flatMap(([a, b, c, d]) => along([[a, b], [c, d]], 4)),
  ...along([[188860, 267761], [188876, 267770]], 4), // the walk of Gwangalli
  ...BENCHES.map(([x, z]) => [x, z, 6]),
  ...along([[192512.6, 267134.6], [192520.7, 267171.1]], 4), // the walks of Haeundae
  ...along([[192973, 267052], [192977, 267082]], 4),
  ...along([[PIER.x0 - 4, PIER.z], [PIER.x1, PIER.z]], PIER.head / 2 + 3),
  // props-ext/south-coast.js: Jinha (stage, house, floating bridge), the pier of Hakdong, the jetty and the plaza of Sangju
  ...map([[129.346504, 35.388598]]).map(p => [...p, 16]),
  ...map([[129.347736, 35.38568]]).map(p => [...p, 9]),
  ...along(map([[129.349183, 35.385893], [129.34952, 35.38581], [129.34966, 35.385792]]), 6),
  ...along(map([[128.64, 34.77283], [128.64159, 34.77241]]), 10),
  ...along(map([[127.98552, 34.71976], [127.98605, 34.71935], [127.98662, 34.71878]]), 7),
  ...map([[127.9848, 34.7182]]).map(p => [...p, 20]),
];

/** The rack, the waves and the surfers of Jukdo: sand and sea */
export const SURF = [[...toXZ(...SITE.at), 130]];
