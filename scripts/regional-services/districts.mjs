import { PAGE_BYTES, MAX_ROWS } from '../../public/app-ext/regional/indexing.js';

// One small directory per province points into the existing spatial index.
// A leaf straddling district boundaries is referenced by each relevant area,
// but neither names nor coordinates are duplicated in the directory.
export function districtDirectory(names) {
  if (names[0] !== '' || new Set(names).size !== names.length) throw Error('Bad district names');
  const provinces = new Map();
  const areas = names.map((name, id) => {
    if (!id) return null;
    if (!/^[가-힣 ]+$/.test(name)) throw Error('Invalid district name');
    const province = name.split(' ')[0];
    if (!provinces.has(province)) provinces.set(province, []);
    provinces.get(province).push(id);
    return new Map();
  });
  const next = new Map();

  function add(kind, page, rows) {
    if (!/^[a-z]+$/.test(kind) || page !== (next.get(kind) ?? 0)) throw Error('Unexpected district leaf');
    next.set(kind, page + 1);
    for (const [, , , type, id] of rows) {
      if (type !== kind || !Number.isInteger(id) || id < 0 || id >= areas.length) {
        throw Error('Invalid district row');
      }
      if (!id) continue;
      const district = areas[id];
      if (!district.has(kind)) district.set(kind, [kind, 0, []]);
      const entry = district.get(kind);
      entry[1]++;
      if (entry[2].at(-1) !== page) entry[2].push(page);
    }
  }

  function finish(write) {
    const result = [];
    for (const [province, ids] of provinces) {
      let total = 0;
      const rows = ids.map(id => {
        const entries = [...areas[id].values()];
        const count = entries.reduce((n, entry) => n + entry[1], 0);
        total += count;
        return [id, count, entries];
      });
      if (rows.length > MAX_ROWS || Buffer.byteLength(JSON.stringify(rows)) + 1 > PAGE_BYTES) {
        throw Error('District directory too large for ' + province);
      }
      result.push([province, total, write(rows)]);
    }
    return result;
  }
  return { add, finish };
}
