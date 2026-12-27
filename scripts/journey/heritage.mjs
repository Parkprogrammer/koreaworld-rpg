// Join by province AND municipality. Never let a new region reassign an existing station.
// Coordinates in gov are Wikidata reference points, not boundaries. 4 km is an
// estimated arrival radius. The site itself always has its own discovery radius.
import { readFileSync } from 'node:fs';

const read = path => JSON.parse(readFileSync(new URL('../../' + path, import.meta.url)));

export function addHeritageCities(out, atlas, full, distance, limit) {
  const sites = read('data/journey/heritage.json');
  const { units } = read('public/data/gov/korea-gov.json');
  const existing = new Set(out.map(c => c.id));
  const names = new Set(out.flatMap(c => c.spots.map(s => s[0])));
  const occupied = out.flatMap(c => c.spots);
  const far = (lat, lon, spot) => distance(lat, lon, spot[2], spot[3]) > 750;
  for (const unit of units) {
    const province = unit.short === '전남광주' ? '전남' : unit.short;
    const id = province + ' ' + unit.name;
    if (existing.has(id) || !sites[id]) continue;
    const { lat, lon } = unit;
    const name = unit.name.slice(0, -1);
    const spots = [];
    const add = (label, kind, la, lo) => {
      if (spots.length >= limit || names.has(label)) return;
      if (distance(lat, lon, la, lo) < 450 || !occupied.every(p => far(la, lo, p))) return;
      const spot = [label, kind, la, lo];
      spots.push(spot);
      occupied.push(spot);
      names.add(label);
    };
    for (const [label, area, kind, la, lo] of atlas.places) {
      if (area === id) add(label.split(',')[0].trim(), kind, la, lo);
    }
    for (const [ref, label, la, lo] of sites[id]) {
      if (!/^\d{13}$/.test(ref) || !Number.isFinite(la + lo)) throw Error(id + ': ' + ref);
      add(label.startsWith(name) ? label : name + ' ' + label, ref.startsWith('135') ? 'p' : 'l', la, lo);
    }
    if (!spots.length) throw Error('No reachable site for ' + id);
    const disambiguate = ['고성', '광주'].includes(name);
    out.push({ id, name: disambiguate ? province + ' ' + name : name,
      full: full[province] + ' ' + unit.name, lat, lon, regions: [[lat, lon, 4]], spots });
  }
}
