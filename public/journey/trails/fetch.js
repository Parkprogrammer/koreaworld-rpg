import { decode } from './line.js';

async function load(file, signal) {
  const response = await fetch(new URL('../../data/trails/' + file + '.json', import.meta.url), { signal });
  if (!response.ok) throw new Error('Missing survey');
  const data = await response.json();
  if (data.version !== 1) {
    globalThis.dispatchEvent?.(new Event('koop:skew'));
    throw new Error('Incompatible survey');
  }
  return data;
}
export async function catalog(signal) {
  const { rows } = await load('catalog', signal);
  if (!Array.isArray(rows) || rows.length > 1000) throw new Error('Invalid catalog');
  const keys = new Set();
  for (const r of rows) {
    if (!/^\d{1,12}-\d{1,4}-\d{1,4}$/.test(r.key) || keys.has(r.key) ||
        !r.key.endsWith('-' + r.run + '-' + r.part) || !/^[a-f0-9]{12}$/.test(r.revision) ||
        ![r.part, r.parts, r.run, r.gain, r.views, r.high].every(Number.isSafeInteger) ||
        r.part < 1 || r.parts < r.part || r.run < 1 || r.views < 0 || r.high < 0 || r.gain < 0 ||
        !Number.isSafeInteger(r.pack) || r.pack < 0 || typeof r.name !== 'string' ||
        !Number.isFinite(r.lat + r.lon + r.length) || r.length < 400 || r.length > 14000) {
      throw new Error('Invalid stage');
    }
    keys.add(r.key);
  }
  return rows;
}
export async function survey(row, signal) {
  const pack = await load('pack-' + row.pack, signal);
  const raw = pack.paths[row.key];
  if (row.revision !== raw.revision) globalThis.dispatchEvent?.(new Event('koop:skew'));
  return decode(row, raw);
}
