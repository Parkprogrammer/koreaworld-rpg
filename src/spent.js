// Memory given back at once. A finished array otherwise waits for the browser's next big clean up, and while the city loads 130 to
// 180 MB of such arrays pile up (2026-12-23, phone settings at City Hall).

// Empty an array nobody reads again. The caller made it and owns its whole buffer.
export const spent = a => { const b = a?.buffer; if (b instanceof ArrayBuffer && b.byteLength) b.transfer?.(0); };
// The same for an array from elsewhere: only when it does not share its buffer.
export const whole = a => !!a?.buffer && a.byteLength === a.buffer.byteLength;

// For a new shape whose arrays nobody else holds: public/lib/geometry-rest.js empties them once the graphics card and the disk have
// the numbers. Code that reads `attribute.array` before that gets the same array, and then it stays a normal one.
export const giveUp = g => {
  for (const a of [...Object.values(g.attributes), g.index]) if (a && '_a' in a) a._own = a._a;
  return g;
};
