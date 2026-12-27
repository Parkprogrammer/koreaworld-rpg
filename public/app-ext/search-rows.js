// Keep references to existing names and rows, not a second string copy of every
// label, subtitle and projected coordinate. Only homonyms need an overflow list.
export function searchRows() {
  const db = [], first = new Map(), others = new Map();
  const same = (a, b) => a[3] === b[3] && a[4] === b[4] && a[2] === b[2] && (a[1] ?? '') === (b[1] ?? '');
  function enrich(existing, row) {
    if (row.en) existing.en = row.en;
  }
  function pushDb(row) {
    const name = row[0], prior = first.get(name);
    if (!prior) first.set(name, row);
    else {
      if (same(prior, row)) return enrich(prior, row);
      const list = others.get(name);
      if (list) {
        for (const other of list) if (same(other, row)) return enrich(other, row);
        list.push(row);
      } else others.set(name, [row]);
    }
    db.push(row);
  }
  return { db, pushDb };
}
