import { loopLen, MIN_STOPS, MAX_STOPS } from './tour-core.js';
import { districtRows } from './district-tour-data.js';

const icons = { p: '📸', f: '🍲', l: '📍', tree: '🌳', h: '🏛️' };

export function projectCircuit(row, city, toXZ) {
  if (!city || city.id !== row[0] || row.length <= MIN_STOPS || row.length > MAX_STOPS + 1) {
    throw Error('Invalid district tour');
  }
  const stops = [];
  for (let i = 1; i < row.length; i++) {
    const [name, kind, lat, lon] = row[i];
    const [x, z] = toXZ(lat, lon);
    if (!name || !Object.hasOwn(icons, kind) || !Number.isFinite(x + z)) throw Error('Invalid district stop');
    stops.push({ name, kind, icon: icons[kind], x, z });
  }
  return { id: 'district:' + city.id, city: city.name, stops, len: loopLen(stops) };
}

// Resume exactly one course. Do not keep a projected national catalogue after close.
export function resolveDistrict(id, cities, toXZ) {
  if (id?.startsWith('district:walk:')) {
    return import('./district-walk-core.js').then(mod => mod.resolveWalk(id, cities, toXZ));
  }
  const city = cities.find(c => 'district:' + c.id === id);
  if (!city) return null;
  const row = districtRows().find(r => r[0] === city.id);
  return row ? projectCircuit(row, city, toXZ) : null;
}

export function circuitIndex(cities, position, toXZ, done) {
  const byId = new Map(cities.map(city => [city.id, city]));
  return districtRows().map(row => {
    const city = byId.get(row[0]);
    if (!city) throw Error('Unknown district');
    const [x, z] = toXZ(row[1][2], row[1][3]);
    return {
      row, city, province: city.id.split(' ')[0], completed: !!done['district:' + city.id],
      distance: Math.hypot(x - position.x, z - position.z),
    };
  }).sort((a, b) => a.distance - b.distance);
}

const fold = s => s.normalize('NFC').toLowerCase().replace(/[\s'-]/g, '');

// Each directory owns its rows. A closed panel or a province change can
// release both spellings without retaining a second national catalogue.
const spellings = new WeakMap();

function routeNames(stops, district, city, en) {
  let saved = spellings.get(stops);
  if (!saved) {
    const [province, county] = district.split(' ');
    const short = county.replace(/[시군]$/, '');
    const places = [...new Set([district, city, province, county, short, province + short])];
    const names = stops[0] === district ? stops.slice(1).map(stop => stop[0]) : stops.map(stop => stop.name);
    saved = { places, names, local: { areas: places.map(fold), sites: names.map(fold) } };
    spellings.set(stops, saved);
  }
  if (en && saved.translator !== en) {
    const translated = text => fold(en(text));
    saved.english = { areas: saved.places.map(translated), sites: saved.names.map(translated) };
    saved.translator = en;
  }
  return saved;
}

export function districtQuery(query, en) {
  const term = fold(query);
  const translate = /[a-z]/.test(term) && en;
  return (district, city, stops) => {
    if (!term) return true;
    const { local, english } = routeNames(stops, district, city, translate);
    const contains = word => word.includes(term);
    if (local.areas.some(contains) || local.sites.some(contains)) return true;
    if (translate && (english.areas.some(contains) || english.sites.some(contains))) return true;
    // Only split after a complete area name. Never combine two unrelated
    // stops, or a district from one route with a stop on a different one.
    const combined = area => {
      if (!area || !term.startsWith(area)) return false;
      const site = term.slice(area.length);
      return local.sites.some(name => name.includes(site)) ||
        (translate && english.sites.some(name => name.includes(site)));
    };
    return local.areas.some(combined) || !!translate && english.areas.some(combined);
  };
}

export function filterCircuits(index, { province, status, query }, en) {
  const matches = districtQuery(query, en);
  return index.filter(entry => {
    if (province && entry.province !== province) return false;
    if (status && (status === 'done') !== entry.completed) return false;
    return matches(entry.city.id, entry.city.name, entry.row);
  });
}
