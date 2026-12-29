import { pages } from './parking-files.js';

const safe = s => typeof s === 'string' && s.trim() && s.length <= 100 && !/[<>\p{Cc}\p{Cf}]/u.test(s);
const inRange = (n, min, max) => Number.isSafeInteger(n) && n >= min && n <= max;

function lot(entry, market) {
  if (!Array.isArray(entry) || entry.length !== 6) throw Error('Invalid lot fields');
  const [name, x, z, fee, bays, gap] = entry;
  if (!safe(name) || !inRange(x,-2560000,4400000) || !inRange(z,-6240000,5040000) ||
      !inRange(fee,0,2) || !inRange(bays,1,100000) || !inRange(gap,0,350) ||
      Math.abs(Math.hypot(x / 10 - market.x, z / 10 - market.z) - gap) > 1) {
    throw Error('Invalid market lot');
  }
  return { name, x:x / 10, z:z / 10, fee, bays, gap };
}

// Rows are sorted by the player's position. Neither the array index nor
// a market name alone identifies a record across provinces or releases.
export function bindLots(page, region, markets, toXZ) {
  if (page?.v !== 1 || page.region !== region || !Array.isArray(page.rows) ||
      page.rows.length > markets.length || page.rows.length > 200) throw Error('Invalid parking page');
  const key = (name,x,z) => name + '/' + x + '/' + z;
  const byPoint = new Map(markets.map(m => [key(m.name,m.x,m.z),m]));
  const index = new Map();
  for (const record of page.rows) {
    if (!Array.isArray(record) || record.length < 4 || record.length > 5) throw Error('Invalid market link');
    const [name, lat, lon, closest, extra] = record;
    if (!safe(name) || !inRange(lat,33000000,39000000) || !inRange(lon,124000000,132000000)) {
      throw Error('Invalid market coordinates');
    }
    const market = byPoint.get(key(name, ...toXZ(lat / 1e6,lon / 1e6)));
    if (!market || index.has(market)) throw Error('Stale market link');
    const nearest = lot(closest, market);
    let free = nearest.fee ? null : nearest;
    if (record.length === 5) {
      const alternative = lot(extra, market);
      if (free || alternative.fee || alternative.gap < nearest.gap) throw Error('Invalid free alternative');
      free = alternative;
    }
    index.set(market, {nearest,free});
  }
  return index;
}

export async function loadLots(region, rows, toXZ, signal) {
  const url = pages.get(region);
  if (!url) return new Map();
  const response = await fetch(url, {signal});
  if (!response.ok) throw Error('Missing market parking');
  return bindLots(await response.json(), region, rows, toXZ);
}
