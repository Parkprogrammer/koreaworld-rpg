// Offline candidates only. A source row is a reference point, never an
// entrance, an opening-hours guarantee or permission to enter private land.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { toWorld } from '../heritage-kr/ground.mjs';
import { groundAt } from '../lib/korea-landcover.mjs';
import { restricted } from '../journey/district-walk-choose.mjs';
import { metres } from '../regional-relay/districts.mjs';
import { REGIONS } from '../../public/journey/regional-pass/relay/directory.js';
import { usableName } from './points.mjs';

const read = path => readFileSync(new URL('../../' + path, import.meta.url), 'utf8');
const json = path => JSON.parse(read(path));

// Use the two portal snapshots only where regional map search recognizes
// the same name and point. Ignore Wikidata-only results and old aliases.
function* portal(catalog, kind, file, id, dates) {
  const group = json('data/places/portal-' + file + '.json').groups[kind];
  if (group.url !== 'https://www.data.go.kr/data/' + id + '/standard.do' ||
      group.license !== '이용허락범위 제한 없음' || group.dates.join('/') !== dates) {
    throw Error('Review culture source and dates: ' + kind);
  }
  const mapped = new Set();
  for (const box of catalog.nearby[kind]) {
    const key = box.at(-1);
    if (!/^[a-f0-9]{20}$/.test(key)) throw Error('Invalid culture page key');
    const text = read('public/korea/regional-pages/' + key + '.json').replaceAll('\r\n', '\n');
    if (createHash('sha256').update(text).digest('hex').slice(0, 20) !== key) {
      throw Error('Stale regional page ' + key);
    }
    for (const [name, x, z, type] of JSON.parse(text)) {
      if (type !== kind) throw Error('Unexpected culture category');
      mapped.add(JSON.stringify([name, x, z]));
    }
  }
  for (const [name, lat, lon] of group.rows) {
    const [x, z] = toWorld(lat, lon);
    if (mapped.has(JSON.stringify([name, Math.round(x), Math.round(z)]))) {
      yield { kind, name, lat, lon };
    }
  }
}

function* sources() {
  const catalog = json('public/app-ext/regional-index.json');
  yield* portal(catalog, 'museum', 'leisure', 15017323, '2019-09-17/2026-11-25');
  yield* portal(catalog, 'traditional', 'regions', 15012894, '2026-11-09/2026-11-09');
  for (const region of REGIONS) {
    const file = region.id === 'jj' ? 'jeju' : region.id;
    const data = json('public/data/heritage-local/' + file + '.json');
    if (data.v !== 1 || data.province !== region.name) throw Error('Unexpected heritage pack');
    for (const [, county, name, type, lat, lon] of data.rows) {
      if (type !== 'tomb') yield { kind: 'heritage', name, lat, lon, county, province: region.id };
    }
  }
}

export function collectCulture(lookup, land, rows = sources()) {
  const result = new Map();
  for (const { kind, name, lat, lon, county, province } of rows) {
    if (!usableName(name) || restricted.test(name) ||
        /미개장|미운영|공사중|예정|임시|휴업|폐업|휴관/.test(name.replace(/\s+/g, ''))) continue;
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat <= 33 || lat >= 39 || lon <= 124 || lon >= 132) continue;
    const center = lookup({ lat, lon });
    if (!center || (county && (center.name !== county || center.region !== province))) continue;
    const [x, z] = toWorld(lat, lon);
    if (!land(x, z) || groundAt(x, z).some(v => v === 13 || v === 255)) continue;
    const point = { district: center.id, kind, name, lat, lon, x, z };
    const group = result.get(center.id) || [];
    if (group.some(p => metres(p, point) < (p.name === name ? 250 : 40))) continue;
    group.push(point);
    result.set(center.id, group);
  }
  return result;
}
