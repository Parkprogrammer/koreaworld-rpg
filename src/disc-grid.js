// Which discs can hold a point: items with x, z, r go into square cells once, and the returned at(x, z) gives the indices (ascending)
// of every item whose bounding square touches the point's cell, or undefined. A point inside a disc is always in a cell that disc
// was put in, so testing only these gives the same answer as testing all. The items must not move afterwards. A point that is not
// a number gets undefined: no disc holds it. An item without a finite place or size passed the old distance test everywhere, so
// with one of those every index is returned.
export function discGrid(items, c = 64) {
  const g = new Map(), f = Math.floor, all = items.map((e, i) => i);
  for (const i of all) {
    const { x, z, r } = items[i];
    if (!(x + z + r < 1 / 0)) return () => all;
    for (let a = f((x - r) / c); a <= f((x + r) / c); a++)
      for (let b = f((z - r) / c); b <= f((z + r) / c); b++) g.get(a * 65536 + b)?.push(i) ?? g.set(a * 65536 + b, [i]);
  }
  return (x, z) => g.get(f(x / c) * 65536 + f(z / c));
}
