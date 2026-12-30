// The merchants behind the goods stands of the covered streets (props-ext/market-stands.js), one to a shop, and the hours of the street.
//   keepers(K, 'gyeongdong')   every lane of props-ext/market-lanes.js whose id begins with that name
import { LANES } from '../props-ext/market-lanes.js';
import { STAND, standShops } from '../props-ext/market-stands.js';
import { hash, merchants, WORK } from './merchants.js';
const TRADE = ['greens', 'fruit', 'fish', 'dried'], BEHIND = STAND.deep / 2 + .4;
/** Where they stand: [{ id, x, z, yaw, trade }] */
export function standKeepers(name) {
  return LANES.filter(l => l.id === name || l.id.startsWith(name + '-')).flatMap(l => standShops(l).map(([x, z, ux, uz, nx, nz, trade], i) => {
    const id = l.id + '/' + i, a = (hash(id) % 100 / 100 - .5) * 1.6;
    return { id, x: x + nx * BEHIND + ux * a, z: z + nz * BEHIND + uz * a, yaw: Math.atan2(-nx, -nz), trade: TRADE[trade], work: WORK[TRADE[trade]].filter(w => w !== 'sit') };          // on a stool nobody would see them over the goods
  }));
}
/** open(hour): the lamps of the roof burn from 6:30 to 22:30, the stands are kept 8 to 21 (추정) */
export function keepers(K, name, { open = h => h >= 8 && h < 21, ...o } = {}) {
  const men = merchants(K, { prefix: name, ...o }); let t = 0, set = false;
  return {
    men,
    step(dt) {
      if (!set && (t -= dt) < 0) { t = 1; const S = K.G().streamer, L = standKeepers(name); if (L.every(q => S.isChunkLoaded(Math.floor(q.x / 500), Math.floor(q.z / 500)))) { set = true; men.set(L.map(q => ({ ...q, y: K.ground(q.x, q.z) }))); } }
      men.step(dt, set && open(K.hour()));
    },
    dispose() { men.clear(); },
  };
}
