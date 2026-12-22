// Real bars on the shop fronts near the camera: door posts, door head, transom, middle post, base rails, lip and pull handle.
//   The shop shader paints these parts flat on one quad per wall. This module reads the same quads (bay count, building seed)
//   and puts a thin box over each painted bar, so the front has edges that catch the light and move against the room behind.
//   The painted bars stay underneath. Beyond RANGE only they remain. Shuttered bays get no bars.
//   Estimates: bar depths and the handle shape are common aluminium shop front sizes, not a survey of each shop.
//   Drawing: one instanced box mesh, one draw call. The layout numbers match the 'shop' section of data/streamer-shaders.json.
import { sample } from './facade-relief.js';

export const RANGE = 46, HEIGHT = 4.2, MAX = 9000;
const STEP = 6, SHUT_DAY = .05, SHUT_NIGHT = .22;
const smooth = v => v <= 0 ? 0 : v >= 1 ? 1 : v * v * (3 - 2 * v);

// The same rule as shOcc and closed in the shader. rate = share of shops that are lit late.
export function shuttered(seed, bay, row, night, rate) {
  const h = sample(seed, bay, 29);
  if (!(night > .85)) return h <= SHUT_DAY && h >= 0;
  const dusk = smooth((night - .2) / .72);
  return h <= SHUT_NIGHT || sample(seed, bay, row) > rate * (.26 + .74 * dusk * dusk);
}

// Shop quads of one chunk: [x, z, rx, rz, nx, nz, y0, height, bay width, first bay, bay step, bays, seed, row]
//   r points to the right as seen from the street. Four vertices per quad: two at the bottom, two at the top.
export function shopFronts(position, normal, uv, px, pz, range = RANGE) {
  const out = [];
  for (let i = 0, j = 0; i + 11 < position.length; i += 12, j += 8) {
    const ax = position[i], az = position[i + 2], bx = position[i + 3], bz = position[i + 5];
    if (Math.min(ax, bx) > px + range || Math.max(ax, bx) < px - range || Math.min(az, bz) > pz + range || Math.max(az, bz) < pz - range) continue;
    const n = Math.round(Math.abs(uv[j + 2] - uv[j])), len = Math.hypot(bx - ax, bz - az), k = Math.hypot(normal[i], normal[i + 2]);
    const block = Math.floor(uv[j + 1] / 512), height = position[i + 10] - position[i + 1];
    if (n < 1 || len < 2.6 || block < 1 || height < 1.8 || !(k > 0)) continue;
    const nx = normal[i] / k, nz = normal[i + 2] / k, rx = nz, rz = -nx;
    const forward = (bx - ax) * rx + (bz - az) * rz > 0, u = Math.round(uv[j]), v = Math.round(uv[j + 2]);
    out.push([forward ? ax : bx, forward ? az : bz, rx, rz, nx, nz, position[i + 1], height, len / n,
      forward ? Math.min(u, v) === u ? u : u - 1 : Math.min(u, v) === v ? v : v - 1, (forward ? v > u : u > v) ? 1 : -1, n, (block - 1) >> 1, 0]);
  }
  return out;
}

// Boxes of one bay: [from, to, bottom, top, depth from, depth to, tone] in metres. Tone 0 = frame, 1 = bright metal.
export function bayBars(width, odd) {
  const door = odd ? .325 : width - 1.275, end = door + .95, a = .205, b = width - .205, out = [];
  const bar = (x0, x1, y0, y1, d, tone = 0) => { if (x1 - x0 > .01) out.push([x0, x1, y0, y1, 0, d, tone]); };
  bar(door - .02, door + .04, 0, 2.355, .055); bar(end - .04, end + .02, 0, 2.355, .055);
  if (width >= 3.65) { const m = (width - 1.05) / 2 + (odd ? 1.05 : 0); bar(m - .025, m + .025, .295, 2.96, .045); }
  bar(door, end, 2.06, 2.12, .05);
  bar(a, b, 2.325, 2.385, .05, .35);
  bar(a, door - .02, .30, .345, .06, .35); bar(end + .02, b, .30, .345, .06, .35);
  bar(a, b, 2.93, 2.99, .07);
  bar(door + .04, end - .04, .0, .09, .03, .35);
  // a round pull bar would cost more triangles than it shows: a slim box held off the door by two short arms
  const h = door + .132;
  out.push([h - .014, h + .014, .75, 1.43, .045, .073, 1], [h - .009, h + .009, .82, .845, 0, .045, 1], [h - .009, h + .009, 1.335, 1.36, 0, .045, 1]);
  return out;
}

export function createShopFrames({ THREE }, scene) {
  const Q = new URLSearchParams(globalThis.location?.search), game = () => globalThis.__game;
  if (Q.get('relief') === '0') return { dispose() {} };
  const stats = globalThis.__shopFrames = { bays: 0, bars: 0, budget: 1.5, longest: 0, busy: false };
  let mesh = null, job = null, key = '', raf = 0, dead = false, wait = 0;
  const m = new THREE.Matrix4(), c = new THREE.Color();

  // shop walls of the loaded chunks around the camera. A chunk being replaced still shows its old walls.
  function walls(tiles, x, z) {
    const out = [];
    for (const e of tiles.values()) {
      if (Math.abs(x - (e.tx + .5) * 500) > 300 + RANGE || Math.abs(z - (e.tz + .5) * 500) > 300 + RANGE) continue;
      const g = (e.waiting ? e.back : e)?.group?.userData.shopGeo;
      if (g) out.push(g);
    }
    return out;
  }
  function* build(px, pz, geos, night, rate) {
    const bays = [];
    for (const g of geos) {
      const { position, normal, uv } = g.attributes;
      if (!position?.array?.length || !normal?.array?.length || !uv?.array?.length) continue;
      for (const f of shopFronts(position.array, normal.array, uv.array, px, pz)) {
        // fronts that face away are hidden by their own building
        if ((px - f[0]) * f[4] + (pz - f[1]) * f[5] < -STEP) continue;
        for (let i = 0; i < f[11]; i++) {
          const mid = (i + .5) * f[8], d = Math.hypot(f[0] + f[2] * mid - px, f[1] + f[3] * mid - pz);
          if (d < RANGE) bays.push([d, f, i]);
        }
      }
      yield;
    }
    bays.sort((a, b) => a[0] - b[0]);
    const M = [], C = [];
    let count = 0;
    for (const [, f, i] of bays) {
      const [x, z, rx, rz, nx, nz, y, height, width, first, dir, , seed, row] = f, bay = first + i * dir;
      if (shuttered(seed, bay, row, night, rate)) continue;
      const bars = bayBars(width, ((bay % 2) + 2) % 2 === 1);
      if (C.length / 3 + bars.length > MAX) break;
      const ky = height / HEIGHT, light = sample(seed, bay, 31) >= .61, s = i * width;
      for (const [x0, x1, y0, y1, d0, d1, tone] of bars) {
        const w = x1 - x0, h = (y1 - y0) * ky, t = s + (x0 + x1) / 2, d = (d0 + d1) / 2 + .004;
        M.push(rx * w, 0, rz * w, 0, 0, h, 0, 0, nx * (d1 - d0), 0, nz * (d1 - d0), 0, x + rx * t + nx * d, y + (y0 + y1) / 2 * ky, z + rz * t + nz * d, 1);
        const base = light ? [.30, .29, .27] : [.052, .058, .064];
        for (const v of base) C.push(v + (.42 - v) * tone);
      }
      if (!(++count & 7)) yield;
    }
    return { M, C, count };
  }
  function show({ M, C, count }) {
    const n = C.length / 3;
    if (!mesh && n) {
      mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ roughness: .42, metalness: .35 }), MAX);
      mesh.name = 'shop-frames'; mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.raycast = () => {};
      mesh.setColorAt(0, c.setRGB(1, 1, 1));
      scene.add(mesh);
    }
    stats.bays = count; stats.bars = n;
    if (!mesh) return;
    mesh.instanceMatrix.array.set(M); mesh.instanceColor.array.set(C);
    for (const [a, k] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * k); a.needsUpdate = true; }
    mesh.count = n; mesh.visible = n > 0;
  }
  function tick(budget = stats.budget) {
    const g = game(), st = g?.streamer;
    if (dead || !st?.relief || !g.camera) return;
    if (!(Q.get('relief') >= 1) && (Q.get('lowspec') === '1' || g.mobile?.lowSpecActive || g.env?.quality === 'low')) { if (mesh) mesh.visible = false; key = ''; job = null; return; }
    const { x, z } = g.camera.position;
    if (!job && ++wait >= 10) {
      wait = 0;
      const dark = st.relief.night?.value ?? 0, rate = st.windowRates?.[3] ?? 1, geos = walls(st.relief.tiles, x, z);
      const k = [Math.round(x / STEP), Math.round(z / STEP), dark > .85 ? rate.toFixed(2) + dark.toFixed(1) : 0, ...geos.map(o => o.id)].join();
      if (k !== key) { key = k; stats.longest = 0; job = build(x, z, geos, dark, rate); }
    }
    stats.busy = !!job;
    if (!job) return;
    const t0 = performance.now();
    do { const r = job.next(); if (r.done) { show(r.value); job = null; stats.busy = false; break; } } while (performance.now() - t0 < budget);
    stats.longest = Math.max(stats.longest, performance.now() - t0);
  }
  stats.tick = tick;
  const loop = () => { if (dead) return; raf = requestAnimationFrame(loop); tick(); };
  if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop);
  return { tick, dispose() { dead = true; cancelAnimationFrame?.(raf); mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh?.material.dispose(); } };
}
