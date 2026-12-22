// Walks for the far crowd: each clip is baked once per shared body, the first time somebody far away uses it.
import { createBody } from './pose.js';
import { dataTexture } from './batch.js';
import { FAR_BONES } from './parts-layout.js';

const half = (() => { const f = new Float32Array(1), u = new Uint32Array(f.buffer); return x => { f[0] = x; const b = u[0], s = b >>> 16 & 0x8000, e = (b >>> 23 & 255) - 112, m = b & 0x7fffff; if (e <= 0) return e < -10 ? s : s | ((m | 0x800000) >> (14 - e)); return e >= 31 ? s | 0x7bff : s | e << 10 | m >> 13; }; })();

// The hollow of the right hand, seen from its wrist: where a handle is held (props.js, grip).
export function gripOf(bones) {
  const at = n => bones.find(b => b.name === n), w = at('Wrist.R'), sub = (a, b) => a.map((x, i) => x - b[i]), f = sub(at('Middle2.R').bindP, w.bindP), a = sub(at('Index2.R').bindP, at('Pinky2.R').bindP), n = [a[1] * f[2] - a[2] * f[1], a[2] * f[0] - a[0] * f[2], a[0] * f[1] - a[1] * f[0]], l = .03 / Math.hypot(...n), v = f.map((x, i) => x * .98 + n[i] * l), [x, y, z, q] = w.bindQ;
  const t = [2 * (z * v[1] - y * v[2]), 2 * (x * v[2] - z * v[0]), 2 * (y * v[0] - x * v[1])]; return [v[0] + q * t[0] + (z * t[1] - y * t[2]), v[1] + q * t[1] + (x * t[2] - z * t[0]), v[2] + q * t[2] + (y * t[0] - x * t[1])]; // turned back by the wrist's own rest
}
const wrist = { elements: new Float32Array(12), set(...e) { this.elements.set(e.slice(0, 12)); return this; } };
export function handAt(body, palm) { const m = body.joint('Wrist.R', wrist).elements; return [0, 4, 8].map(r => m[r] * palm[0] + m[r + 1] * palm[1] + m[r + 2] * palm[2] + m[r + 3]); }

export function createWalks({ THREE, bank, rigs, rows = 4096 }) {
  const W = FAR_BONES * 3, data = new Uint16Array(W * 4 * rows), texture = dataTexture(THREE, data, W, rows, { type: 1016 }), bodies = rigs.map(r => createBody(THREE, bank, { ...r, skirt: .08 })), made = new Map(), line = new Float32Array(W * 4); let next = 0;
  // steps, 24 a stride and four a second for slow standing; the last row repeats the first
  const count = c => (c.stride ? 24 : c.once ? Math.ceil(c.T * 12) : Math.max(8, Math.ceil(c.T * 4)));
  // act: something the body does on top of the clip, { key, pose(rig, body) }. Then the entry also keeps where the hollow of the
  // right hand is in every row, for the thing in it.
  function bake(rig, name, act = null) {
    const key = act ? `${rig}${name}+${act.key}` : rig + name; let e = made.get(key); if (e) return e; const c = bank.clips.get(name) || bank.clips.get('stand'), n = count(c), grip = act && new Float32Array((n + 1) * 3), palm = act && gripOf(rigs[rig].bones);
    if (next + n + 1 > rows) return made.get(rig + 'stand') || made.values().next().value;
    e = { row: next, n, once: !!c.once, clip: c, step: c.stride * rigs[rig].leg, grip }; next += n + 1; made.set(key, e); const b = bodies[rig];
    for (let k = 0; k <= n; k++) { b.play(c, c.once ? k / n : k % n / n); act?.pose(rig, b); b.settle(); b.world(); if (act) grip.set(handAt(b, palm), k * 3); b.writeFar(line, 0); const o = (e.row + k) * W * 4; for (let i = 0; i < line.length; i++) data[o + i] = half(line[i]); }
    texture.needsUpdate = true; return e;
  }
  const has = (rig, name, act) => made.has(act ? `${rig}${name}+${act.key}` : rig + name);
  return { texture, bake, has, bodies, rigs, get used() { return next; },
    // two neighbouring rows and the mix between them
    at(rig, clip, phase, out, o) { const e = bake(rig, clip), f = (e.once ? Math.min(.99999, Math.max(0, phase)) : phase - Math.floor(phase)) * e.n, a = Math.floor(f); out[o] = e.row + a + Math.min(.999, f - a); out[o + 1] = e.row + a + 1; } };
}
