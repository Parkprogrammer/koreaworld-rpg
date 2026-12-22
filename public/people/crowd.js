// Walks for the far crowd: each clip is baked once per shared body, the first time somebody far away uses it.
import { createBody } from './pose.js';
import { dataTexture } from './batch.js';
import { FAR_BONES } from './parts-layout.js';

const half = (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return x => { f[0] = x; const b = u[0], s = b >>> 16 & 0x8000, e = (b >>> 23 & 255) - 112, m = b & 0x7fffff; if (e <= 0) return e < -10 ? s : s | ((m | 0x800000) >> (14 - e)); return e >= 31 ? s | 0x7bff : s | e << 10 | m >> 13; }; })();

export function createWalks({ THREE, bank, rigs, rows = 4096 }) {
  const W = FAR_BONES * 3, data = new Uint16Array(W * 4 * rows), texture = dataTexture(THREE, data, W, rows, { type: 1016 }), bodies = rigs.map(r => createBody(THREE, bank, { ...r, skirt: .08 })), made = new Map(), line = new Float32Array(W * 4); let next = 0;
  // steps, 24 a stride and four a second for slow standing; the last row repeats the first
  const count = c => (c.stride ? 24 : c.once ? Math.ceil(c.T * 12) : Math.max(8, Math.ceil(c.T * 4)));
  function bake(rig, name) {
    const key = rig + name; let e = made.get(key); if (e) return e; const c = bank.clips.get(name) || bank.clips.get('stand'), n = count(c);
    if (next + n + 1 > rows) return made.get(rig + 'stand') || made.values().next().value;
    e = { row: next, n, once: !!c.once }; next += n + 1; made.set(key, e); const b = bodies[rig];
    for (let k = 0; k <= n; k++) { b.play(c, c.once ? k / n : k % n / n); b.settle(); b.world(); b.writeFar(line, 0); const o = (e.row + k) * W * 4; for (let i = 0; i < line.length; i++) data[o + i] = half(line[i]); }
    texture.needsUpdate = true; return e;
  }
  return { texture, bake, get used() { return next; },
    // two neighbouring rows and the mix between them
    at(rig, clip, phase, out, o) { const e = bake(rig, clip), f = (e.once ? Math.min(.99999, Math.max(0, phase)) : phase - Math.floor(phase)) * e.n, a = Math.floor(f); out[o] = e.row + a + Math.min(.999, f - a); out[o + 1] = e.row + a + 1; } };
}
