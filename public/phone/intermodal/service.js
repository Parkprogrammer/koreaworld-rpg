// The timetable snapshot is immutable. Use zero-copy views on little-endian
// devices. DataView handles uncommon big-endian hosts without an extra copy.
const nativeLE = new Uint8Array(new Uint16Array([1]).buffer)[0] === 1;
export function decode(buffer, meta) {
  const data = new DataView(buffer);
  const count = data.getUint32(4, true);
  if (data.getUint32(0, false) !== 0x4b574931 || count !== meta.marker ||
      count > 65535 || data.getUint32(8 + count * 4, true) !== buffer.byteLength) {
    throw Error('Incompatible timetable');
  }
  const rows = [];
  let pos = 12 + 4 * count;
  const word = at => data.getUint16(at, true);
  const view = (at, length) => nativeLE ? new Uint16Array(buffer, at, length)
    : Uint16Array.from({ length }, (_, i) => word(at + i * 2));
  for (let r = 0; r < count; r++) {
    if (pos !== data.getUint32(8 + r * 4, true)) throw Error('Bad pattern');
    const line = meta.labels[word(pos)], mask = word(pos + 2);
    const n = word(pos + 4), k = word(pos + 6);
    const calls = view(pos + 8, 3 * n), runs = view(pos + 8 + 6 * n, k);
    if (!line || !(mask & 127) || n < 2 || !k) throw Error('Bad service');
    let end = 0;
    for (let j = 0; j < calls.length; j += 3) {
      if (calls[j] >= meta.size || calls[j + 1] < end || calls[j + 2] < calls[j + 1]) throw Error('Bad stop');
      end = calls[j + 2];
    }
    for (let j = 0; j < runs.length; j++) {
      if (runs[j] >= 2880 || (j && runs[j] <= runs[j - 1])) throw Error('Bad departure');
    }
    rows.push({ line, base: meta.base, days: mask & 127, flags: mask >> 8, calls, runs });
    pos += 8 + 6 * n + 2 * k;
  }
  if (pos !== buffer.byteLength) throw Error('Truncated timetable');
  return rows;
}

export function lowerBound(values, minute) {
  let lo = 0, hi = values.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if (values[mid] < minute) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

// Keep the service day of the first stop. A 24:30 call from yesterday and a
// 00:45 call from today compete on a single clock, even on Sunday night.
export function nextRun(row, weekday, ready, limit) {
  let result = Infinity;
  for (let day = -1; day <= 1; day++) {
    if (!(row.days & (1 << ((weekday + day + 7) % 7)))) continue;
    const start = 1440 * day;
    if (start >= result || start > limit) continue;
    const i = lowerBound(row.runs, ready - start);
    if (i < row.runs.length) result = Math.min(result, row.runs[i] + start);
  }
  return result <= limit ? result : Infinity;
}
