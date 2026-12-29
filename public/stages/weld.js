// The parts of a yard become one indexed geometry, a performer at a time. Corners that are alike are stored once: a third of the memory of loose triangles, and no
// single long frame at the end as when all shapes are finished together. Same attributes as shapes().finish() of visit/rig.js.
const WORDS = 9;          // of 32 bits for a corner: position 3, normal, colour 2, picture 2, bone and glow

export function createWelder(THREE, shapes) {
  const pieces = [];
  let corners = 0, faces = 0;
  return {
    get triangles() { return faces / 3; },
    get corners() { return corners; },
    /** draw(T) adds shapes; they are finished, welded and forgotten */
    add(draw) {
      const T = shapes(THREE), back = draw(T);
      if (!T.triangles) return back;
      const g = T.finish(true), a = g.attributes, n = a.position.count;
      const raw = new ArrayBuffer(n * WORDS * 4), f = new Float32Array(raw), u = new Uint32Array(raw), P = a.position.array, U = a.uv.array, N = a.normal.array, C = a.color.array, B = a.skinIndex.array, W = a.aWave.array, wave = W instanceof Int8Array ? 1 : 127;
      for (let i = 0; i < n; i++) {
        const w = i * WORDS;
        f[w] = P[i * 3]; f[w + 1] = P[i * 3 + 1]; f[w + 2] = P[i * 3 + 2];
        u[w + 3] = (N[i * 3] & 255) | (N[i * 3 + 1] & 255) << 8 | (N[i * 3 + 2] & 255) << 16;
        u[w + 4] = C[i * 3] | C[i * 3 + 1] << 16; u[w + 5] = C[i * 3 + 2];
        f[w + 6] = U[i * 2]; f[w + 7] = U[i * 2 + 1];
        u[w + 8] = B[i * 4] | (Math.round(W[i] * wave) & 255) << 16;
      }
      let size = 64;
      while (size < n * 2) size *= 2;
      const table = new Int32Array(size).fill(-1), index = new Uint32Array(n);
      let kept = 0;
      for (let i = 0; i < n; i++) {
        const w = i * WORDS;
        let h = 2166136261;
        for (let k = 0; k < WORDS; k++) h = Math.imul(h ^ u[w + k], 16777619) ^ h >>> 15;
        let slot = (h >>> 0) & size - 1;
        for (; ; slot = slot + 1 & size - 1) {
          const q = table[slot];
          if (q < 0) { table[slot] = kept; if (kept !== i) u.copyWithin(kept * WORDS, w, w + WORDS); index[i] = kept++; break; }
          let same = true;
          for (let k = 0; same && k < WORDS; k++) same = u[q * WORDS + k] === u[w + k];
          if (same) { index[i] = q; break; }
        }
      }
      pieces.push({ words: raw.slice(0, kept * WORDS * 4), index, first: corners, kept });
      corners += kept; faces += n;
      g.dispose();
      return back;
    },
    finish() {
      const position = new Float32Array(corners * 3), normal = new Int8Array(corners * 3), color = new Uint16Array(corners * 3), uv = new Float32Array(corners * 2), bone = new Uint16Array(corners * 4), weight = new Uint8Array(corners * 4), glow = new Int8Array(corners);
      const index = corners > 65535 ? new Uint32Array(faces) : new Uint16Array(faces);
      let at = 0;
      for (const p of pieces) {
        const f = new Float32Array(p.words), u = new Uint32Array(p.words);
        for (let i = 0; i < p.kept; i++) {
          const w = i * WORDS, v = p.first + i, n = u[w + 3], c = u[w + 4], b = u[w + 8];
          for (let k = 0; k < 3; k++) { position[v * 3 + k] = f[w + k]; normal[v * 3 + k] = n >>> k * 8 & 255; }
          color[v * 3] = c & 65535; color[v * 3 + 1] = c >>> 16; color[v * 3 + 2] = u[w + 5];
          uv[v * 2] = f[w + 6]; uv[v * 2 + 1] = f[w + 7];
          bone[v * 4] = b & 65535; weight[v * 4] = 255; glow[v] = b >>> 16 & 255;
        }
        for (const i of p.index) index[at++] = p.first + i;
      }
      pieces.length = 0;
      const g = new THREE.BufferGeometry(), put = (name, array, size, normalized) => g.setAttribute(name, new THREE.BufferAttribute(array, size, normalized));
      put('position', position, 3); put('normal', normal, 3, true); put('color', color, 3, true); put('uv', uv, 2);
      put('skinIndex', bone, 4); put('skinWeight', weight, 4, true);
      // one lone byte for a corner has no vertex format in WebGPU (visit/rig.js)
      if (globalThis.__game?.renderer?.isWebGPURenderer) put('aWave', Float32Array.from(glow, v => v / 127), 1); else put('aWave', glow, 1, true);
      g.setIndex(new THREE.BufferAttribute(index, 1));
      return g;
    },
  };
}
