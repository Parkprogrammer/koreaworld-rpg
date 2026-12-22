// Reads the packs written by scripts/people/pack.py: a JSON header, then byte planes, deflated.
const KIND = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array, u4: Uint32Array, f4: Float32Array };

export async function openPack(buf) {
  const u = new Uint8Array(buf);
  if (String.fromCharCode(u[0], u[1], u[2], u[3]) !== 'KPL1') throw new Error('not a people pack');
  const n = new DataView(buf).getUint32(4, true), head = JSON.parse(new TextDecoder().decode(u.subarray(8, 8 + n)));
  const raw = new Uint8Array(await new Response(new Blob([u.subarray(8 + n)]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  let at = 0;
  const arrays = {};
  for (const { name, type, shape, step, delta } of head.arrays) {
    const T = KIND[type], size = T.BYTES_PER_ELEMENT, rows = shape[0], cols = shape.slice(1).reduce((a, b) => a * b, 1), len = rows * cols;
    const out = new T(len), bytes = new Uint8Array(out.buffer);
    // stored column by column, low bytes first
    for (let b = 0; b < size; b++) { let k = at + b * len; for (let c = 0; c < cols; c++) for (let r = 0; r < rows; r++) bytes[(r * cols + c) * size + b] = raw[k++]; }
    at += len * size;
    if (delta) for (let i = cols; i < len; i++) out[i] += out[i - cols];
    if (step) { const f = new Float32Array(len); for (let i = 0; i < len; i++) f[i] = out[i] * step; arrays[name] = f; } else arrays[name] = out;
  }
  delete head.arrays;
  return { ...head, a: arrays };
}

// Loads packs once, whoever asks.
export function createStore(base, fetcher = u => fetch(u)) {
  const kept = new Map();
  return name => {
    if (!kept.has(name)) kept.set(name, fetcher(`${base}${name}.kpl`).then(async r => { if (!r.ok) throw new Error(`${name} ${r.status}`); return openPack(await r.arrayBuffer()); }).catch(e => { kept.delete(name); throw e; }));
    return kept.get(name);
  };
}
