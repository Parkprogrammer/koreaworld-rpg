// Memory given back at once. A finished array otherwise waits for the browser's next big clean up, and while the city loads 130 to
// 180 MB of such arrays pile up (2026-12-23, phone settings at City Hall).

// Empty an array nobody reads again. The caller made it and owns its whole buffer.
export const spent = a => { const b = a?.buffer; if (b instanceof ArrayBuffer && b.byteLength) b.transfer?.(0); };
// The same for an array from elsewhere: only when it does not share its buffer.
export const whole = a => !!a?.buffer && a.byteLength === a.buffer.byteLength;

// Wall packs of a near tile go to the card and are read once more for the parts on the facades (props-ext/facade-relief.js,
// tower-fins.js). Either can come first, so both sides tell when they are finished and the second one empties the arrays.
export const TILE = ['pos', 'detail', 'norm', 'col', 'uv', 'idx'];
const half = new WeakMap();
const finished = (pack, side) => {
  if (!pack) return;
  if ((half.get(pack) ?? side) === side) return void half.set(pack, side);
  half.delete(pack);
  drop(pack);
};
// A pack that no side will read any more: its tile was left before it was drawn.
export const drop = (pack, names = TILE) => { if (pack) for (const f of names) if (whole(pack[f])) spent(pack[f]); };
export const onCard = pack => finished(pack, 'card');
export const wasRead = pack => finished(pack, 'read');

// For a new shape whose arrays nobody else holds: public/lib/geometry-rest.js empties them once the graphics card and the disk have
// the numbers. Code that reads `attribute.array` before that gets the same array, and then it stays a normal one.
export const giveUp = g => {
  for (const a of [...Object.values(g.attributes), g.index]) if (a && '_a' in a) a._own = a._a;
  return g;
};

// A road gives its colours back too, but the width of a zebra and its run-on are written in them, and public/npc/crosswalk.js finds the
// crossings long after the card has the road: citizens cross on them, and tactile paving, bollards and fences keep to them. So the
// two numbers of the zebra corners stay, a few kB a tile. zebra: { id: corner numbers in rising order, tone: [half width / 30, run-on] }
export const keepZebra = pk => {
  const d = pk?.detail, c = pk?.col;
  if (!d || !c?.length || !pk.idx) return;
  const first = new Set();
  for (let i = 0; i < pk.idx.length; i += 3) if (d[pk.idx[i]] === 2) first.add(pk.idx[i]);
  const id = Uint32Array.from(first).sort(), tone = new Float32Array(id.length * 2);
  id.forEach((v, k) => { tone[2 * k] = c[3 * v]; tone[2 * k + 1] = c[3 * v + 1]; });
  pk.zebra = { id, tone };
};
