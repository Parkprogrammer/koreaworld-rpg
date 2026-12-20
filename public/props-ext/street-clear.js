// Street decoration landmarks (models/heroes/*-street.glb: canopies, stalls, lamp posts, planters dressed along famous streets)
//   were modelled from street outlines and some pieces land on the carriageway: a canopy post in the middle of a lane, a stall
//   across a side road. Cars drove through them (the models have no colliders). Real streets keep the carriageway clear.
// When such a model loads near the player, each separate piece (connected triangles) is checked once:
//   - its footprint centre lies on a carriageway (road class 0 to 4, inside the kerb by 0.2 m) and it starts lower than 4.5 m
//     above the ground (posts, stalls, low canopies; signs and arches high over the road stay): the piece is folded away
//   - a post that stays (taller than 2 m, under 0.7 m wide, standing on the ground) gets a small solid collider
//   Pieces larger than 20 m across are left alone (a whole welded canopy is not cut in half).
// Out of the main bundle (public/props-ext, loaded by sign-extras.js); it polls the hero landmark group every 2 s.
const NAME = /^lm-near-.*-street$/, MAXW = 20, LOW = 4.5;

export function createStreetClear({ THREE }, scene) {
  const G = () => globalThis.__game, done = new WeakSet(), colls = new Map(), stats = scene.userData.streetClear = {};
  let root = null, dead = 0;
  const v = new THREE.Vector3();
  function onCar(st, x, z) {
    for (const s of st.roadSegsAround(x, z, 30, 4)) {
      const dx = s.bx - s.ax, dz = s.bz - s.az, L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / L));
      if (Math.hypot(s.ax + dx * t - x, s.az + dz * t - z) < s.w / 2 - .2) return true;
    }
    return false;
  }
  // returns false while the roads under the model are not loaded yet. A generator: a big street model has tens of thousands of
  //   vertices and hundreds of pieces, so the work runs in slices of a few ms (pump) instead of one long frame; same result
  function* cleanG(o) {
    const g = G(), st = g?.streamer;
    if (!st?.roadSegsAround || !g.heightAt) return false;
    o.updateWorldMatrix(true, true);
    const meshes = [];
    o.traverse(m => m.isMesh && m.geometry?.index && meshes.push(m));
    const c = o.getWorldPosition(new THREE.Vector3());
    if (!st.roadSegsAround(c.x, c.z, 400, 7).length) return false;
    // every chunk under the model must be loaded, with the near-detail roads in the middle one, now and when the last slice ends:
    //   a model 500 m away can load while its chunks are near detail and run after they drop to mid detail (no road list), which
    //   left every piece standing (the checks are no longer one synchronous pass, so this can no longer be left to timing)
    const bx = new THREE.Box3().setFromObject(o), mx = (bx.min.x + bx.max.x) / 2, mz = (bx.min.z + bx.max.z) / 2, under = () => {
      if (!st.isChunkLoaded) return true;
      if (st.roadsOfChunk && !st.roadsOfChunk(Math.floor(mx / 500), Math.floor(mz / 500)).length) return false;
      for (let tx = Math.floor(bx.min.x / 500); tx <= Math.floor(bx.max.x / 500); tx++) for (let tz = Math.floor(bx.min.z / 500); tz <= Math.floor(bx.max.z / 500); tz++) if (!st.isChunkLoaded(tx, tz)) return false;
      return true;
    };
    if (!under()) return false;
    let cut = 0, kept = 0;
    const boxes = [], seen = new Set();
    for (const m of meshes) {
      const geo = m.geometry, P = geo.attributes.position, I = geo.index, n = P.count, par = new Int32Array(n);
      for (let i = 0; i < n; i++) par[i] = i;
      const f = i => { while (par[i] !== i) { par[i] = par[par[i]]; i = par[i]; } return i; };
      for (let t = 0; t < I.count; t += 3) { const a = f(I.getX(t)), b = f(I.getX(t + 1)), e = f(I.getX(t + 2)); par[b] = a; par[e] = a; }
      yield;
      const bb = new Map();
      for (let i = 0; i < n; i++) {
        const r = f(i);
        v.fromBufferAttribute(P, i).applyMatrix4(m.matrixWorld);
        let b = bb.get(r);
        if (!b) bb.set(r, b = [v.x, v.y, v.z, v.x, v.y, v.z, i]);
        else { b[0] = Math.min(b[0], v.x); b[1] = Math.min(b[1], v.y); b[2] = Math.min(b[2], v.z); b[3] = Math.max(b[3], v.x); b[4] = Math.max(b[4], v.y); b[5] = Math.max(b[5], v.z); }
      }
      yield;
      const drop = new Set();
      let np = 0;
      for (const [r, b] of bb) {
        if ((++np & 31) === 0) yield;
        const x = (b[0] + b[3]) / 2, z = (b[2] + b[5]) / 2, w = Math.max(b[3] - b[0], b[5] - b[2]), gy = g.heightAt(x, z);
        if (w > MAXW || !Number.isFinite(gy)) continue;
        if (b[1] - gy < LOW && onCar(st, x, z)) { drop.add(r); continue; }
        // one collider per post (a post is often several pieces: shaft, collar, lamp arm)
        const key = Math.round(x * 3) + ',' + Math.round(z * 3);
        if (b[4] - b[1] > 2 && w < .7 && b[1] - gy < .5 && !seen.has(key)) {
          seen.add(key); kept++;
          const hx = Math.max(.12, (b[3] - b[0]) / 2), hz = Math.max(.12, (b[5] - b[2]) / 2);
          boxes.push({ pts: new Float32Array([x - hx, z - hz, x + hx, z - hz, x + hx, z + hz, x - hx, z + hz]), x0: x - hx, z0: z - hz, x1: x + hx, z1: z + hz, top: b[4], sclear: 1 });
        }
      }
      if (!drop.size) continue;
      // fold every vertex of a dropped piece onto one of its own vertices (zero-area triangles, nothing drawn, no new buffers)
      for (let i = 0; i < n; i++) { const r = f(i); if (drop.has(r)) { const k = bb.get(r)[6]; P.setXYZ(i, P.getX(k), P.getY(k), P.getZ(k)); } }
      P.needsUpdate = true; if (P.isInterleavedBufferAttribute) P.data.needsUpdate = true;
      geo.computeBoundingSphere();
      cut += drop.size;
      yield;
    }
    if (!under()) return false;
    const ex = st.collider?.extra;
    if (ex && boxes.length) { ex.push(...boxes); colls.set(o, boxes); }
    stats[o.name] = { cut, posts: kept };
    return true;
  }
  const iv = setInterval(() => {
    if (dead) return;
    if (!root?.parent) root = scene.getObjectByName('seoul-hero-landmarks') || null;
    const ex = G()?.streamer?.collider?.extra;
    // a landmark that unloaded takes its posts' colliders with it
    for (const [o, boxes] of colls) if (!o.parent) { if (ex) for (const b of boxes) { const i = ex.indexOf(b); if (i >= 0) ex.splice(i, 1); } colls.delete(o); }
    if (!root) return;
    for (const o of root.children) if (NAME.test(o.name) && !done.has(o) && !jobs.has(o)) { jobs.set(o, cleanG(o)); pump(o); }
  }, 2000);
  // each model runs as its own job in 4 ms slices, so a big model does not hold back the next one (they start when they load, as before)
  const jobs = new Map();
  function pump(o) {
    const g = jobs.get(o);
    if (dead || !g) return;
    if (!o.parent) { jobs.delete(o); return; }
    const t = performance.now();
    let r;
    do r = g.next(); while (!r.done && performance.now() - t < 4);
    if (!r.done) { setTimeout(pump, 0, o); return; }
    jobs.delete(o);
    if (r.value) done.add(o);
  }
  return {
    dispose() {
      dead = 1; clearInterval(iv); jobs.clear();
      const ex = G()?.streamer?.collider?.extra;
      if (ex) for (const boxes of colls.values()) for (const b of boxes) { const i = ex.indexOf(b); if (i >= 0) ex.splice(i, 1); }
      colls.clear();
    },
  };
}
