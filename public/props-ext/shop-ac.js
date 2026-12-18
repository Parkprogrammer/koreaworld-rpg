// Shop air conditioner outdoor units (상가 실외기) on the pavement against the shop front: a common sight on older Seoul shopping
//   streets, where a ground floor shop's split air conditioner has its outdoor unit on a low steel stand beside the door.
//   Who: the real shops of the chunk (streamer.shopsAt, the same places as the shop signs); about 45 % of food places and 30 % of
//   other shops (hash per shop). The share is an estimate; newer buildings hide units on roofs or in service yards, so commercial
//   streets keep the same share everywhere (not measured street by street).
//   Where: on the wall of the building that holds the shop point, on the face nearest to it that opens on a pavement, 1.6 to 2.4 m to
//   one side of the point (the door side is unknown), 0.22 m off the wall, only on a face with a road within 10 m and 1.8 m of free
//   ground in front; never on a road, in a building or in baked solid furniture, and at least 2.5 m from another unit.
//   Drawing: one instanced mesh with a merged vertex coloured unit (+1 draw call within 200 m); units are solid (collider extra).
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { hash, isBldg, pip } from './alley-life.js';
const R = 200, MAX = 700;
export const share = cat => (cat === 0 ? .45 : cat <= 5 ? .3 : 0);
// the wall face of building P nearest to (x, z) that fronts a street: free ground at 0.6 and 1.8 m out and a road surface within 10 m
//   (so not a back yard gap between buildings): [ax, az, ux, uz, nx, nz, t, L] or null
export function frontFace(P, x, z, isPave, isRoad) {
  const n = P.length >> 1;
  let s = 0; for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const sg = s < 0 ? -1 : 1;
  let best = null, bd = Infinity;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, L = Math.hypot(dx, dz);
    if (L < 3) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, t = Math.max(0, Math.min(L, (x - ax) * ux + (z - az) * uz)), d = Math.hypot(ax + ux * t - x, az + uz * t - z);
    if (d >= bd) continue;
    const px = ax + ux * t, pz = az + uz * t;
    if (!isPave(px + nx * .6, pz + nz * .6) || !isPave(px + nx * 1.8, pz + nz * 1.8)) continue;
    let road = false;
    for (let e = 2.5; e <= 10 && !road; e += .75) road = isRoad(px + nx * e, pz + nz * e);
    if (!road) continue;
    bd = d; best = [ax, az, ux, uz, nx, nz, t, L];
  }
  return best;
}
function unitGeometry(THREE) {
  const P = [], C = [], I = [];
  const B = (w, h, d, x, y, z, c) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y + h / 2, z); const p = g.attributes.position.array, o = P.length / 3; for (let i = 0; i < p.length; i++) P.push(p[i]); for (let i = 0; i < p.length / 3; i++) { C.push(...c); I.push(o + i); } g.dispose(); };
  // local x along the wall, +z out of the wall, y up; unit 0.86 x 0.62 x 0.3 on a 0.12 m stand
  const steel = [.25, .26, .27], body = [.86, .86, .84], dark = [.1, .11, .12];
  for (const a of [-.36, .36]) { B(.04, .12, .34, a, 0, .17, steel); }
  B(.86, .62, .3, 0, .12, .17, body);
  B(.46, .46, .01, .12, .2, .325, [.22, .23, .24]);      // fan grille
  for (let k = 0; k < 5; k++) B(.46, .012, .012, .12, .23 + k * .09, .332, [.55, .56, .56]); // grille bars
  B(.08, .08, .02, .12, .39, .335, dark);                 // fan hub
  B(.14, .5, .01, -.3, .18, .325, [.7, .7, .68]);         // side panel seam
  B(.04, .04, .24, -.34, .58, -.08, [.8, .8, .78]);       // pipes into the wall (the wall is 0.2 m behind the origin)
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C.map(v => v ** 2.2), 3));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

export function createShopAc({ THREE }, scene) {
  const G = () => globalThis.__game, shops = new Map(), per = new Map(), o3 = new THREE.Object3D();
  let mesh = null, key = '', dead = 0, colls = [];
  const chunkShops = (tx, tz) => {
    const k = tx + ',' + tz;
    if (!shops.has(k)) { shops.set(k, null); Promise.resolve(G()?.streamer?.shopsAt?.(tx, tz)).then(a => { shops.set(k, a || []); key = ''; }, () => shops.set(k, [])); }
    return shops.get(k);
  };
  // units of one chunk: [[x, y, z, yaw, coll]] or null (try later)
  function chunkUnits(tx, tz) {
    const k = tx + ',' + tz;
    if (per.has(k)) return per.get(k);
    const g = G(), st = g.streamer, coll = st.collider, S = chunkShops(tx, tz);
    if (!S || !st.isChunkLoaded?.(tx, tz)) return null;
    const own = coll.byChunk?.get(k);
    if (!own) return null;
    const out = [], BG = new Map();
    for (const q of own) if (isBldg(q)) for (let a = Math.floor(q.x0 / 20); a <= Math.floor(q.x1 / 20); a++) for (let b = Math.floor(q.z0 / 20); b <= Math.floor(q.z1 / 20); b++) (BG.get(a * 4099 + b) || BG.set(a * 4099 + b, []).get(a * 4099 + b)).push(q);
    // wide pavements and forecourts are often plain paved ground (kind 0), not kerbed pavement strips (kind 2)
    const isPave = (x, z) => coll.kindAt(x, z) !== 1 && !coll.hits?.({ x, z }, .05) && g.coverAt?.(x, z) !== 3, isRoad = (x, z) => coll.kindAt(x, z) === 1;
    const yAt = (x, z) => { const y = coll.sidewalkAt(x, z); return y > -1e8 ? y : g.heightAt(x, z); };
    for (const s of S) {
      const [x, z, , cat] = s, seed = Math.round(x * 10) * 7919 + Math.round(z * 10);
      if (hash(seed, 71) >= share(cat)) continue;
      if (coll.warmAt && coll.warmAt(x, z, .4) === false) { return null; }
      const b = (BG.get(Math.floor(x / 20) * 4099 + Math.floor(z / 20)) || []).find(o => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
      if (!b) continue;
      const f = frontFace(b.pts, x, z, isPave, isRoad);
      if (!f) continue;
      const [ax, az, ux, uz, nx, nz, t0, L] = f, side = hash(seed, 72) < .5 ? -1 : 1, off = 1.6 + .8 * hash(seed, 73);
      let put = null;
      for (const t of [t0 + side * off, t0 - side * off]) {
        if (t < .6 || t > L - .6) continue;
        const cx = ax + ux * t + nx * .2, cz = az + uz * t + nz * .2;
        // the whole footprint on plain pavement (no crossing paint), with room to walk past
        const ok = [[-.5, .05], [.5, .05], [-.5, .4], [.5, .4], [0, 1.8]].every(([a, b2]) => { const px = cx + ux * a + nx * b2, pz = cz + uz * a + nz * b2; return isPave(px, pz) && !(coll.kindAt(px, pz) === 1); });
        if (!ok || out.some(q => (q[0] - cx) ** 2 + (q[2] - cz) ** 2 < 6.25)) continue;
        put = [cx, cz]; break;
      }
      if (!put) continue;
      const [cx, cz] = put, y = yAt(cx, cz), yaw = Math.atan2(nx, nz), h = .48, d = .2;
      const pts = new Float32Array(8);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b2], i) => { pts[i * 2] = cx + ux * a * h + nx * (.17 + b2 * d); pts[i * 2 + 1] = cz + uz * a * h + nz * (.17 + b2 * d); });
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < 8; i += 2) { x0 = Math.min(x0, pts[i]); x1 = Math.max(x1, pts[i]); z0 = Math.min(z0, pts[i + 1]); z1 = Math.max(z1, pts[i + 1]); }
      out.push([cx, y, cz, yaw, { pts, x0, z0, x1, z1, top: y + .75, shopAc: 1 }]);
    }
    per.set(k, out);
    return out;
  }
  function rebuild(px, pz) {
    const g = G(), ex = g.streamer.collider.extra;
    for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    colls = [];
    if (!mesh) { mesh = new THREE.InstancedMesh(unitGeometry(THREE), new THREE.MeshLambertMaterial({ vertexColors: true }), MAX); mesh.name = 'shop-ac'; mesh.frustumCulled = false; mesh.castShadow = true; }
    let n = 0, cold = false, t0 = performance.now();
    for (let tx = Math.floor((px - R) / 500); tx <= Math.floor((px + R) / 500); tx++) for (let tz = Math.floor((pz - R) / 500); tz <= Math.floor((pz + R) / 500); tz++) {
      if (!per.has(tx + ',' + tz) && performance.now() - t0 > 6) { cold = true; continue; }
      const U = chunkUnits(tx, tz);
      if (!U) { cold = true; continue; }
      for (const [x, y, z, yaw, c] of U) {
        if ((x - px) ** 2 + (z - pz) ** 2 > R * R || n >= MAX) continue;
        o3.position.set(x, y - .01, z); o3.rotation.set(0, yaw, 0); o3.updateMatrix();
        mesh.setMatrixAt(n++, o3.matrix); colls.push(c);
      }
    }
    if (colls.length) ex.push(...colls);
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.shopsAt || !sr.collider?.kindAt) return;
    for (const k of per.keys()) { const [a, b] = k.split(',').map(Number); if (!sr.isChunkLoaded?.(a, b)) per.delete(k); }
    const k = Math.round(P.x / 50) + ',' + Math.round(P.z / 50) + ',' + (sr.committedCount >> 3);
    if (k === key) return;
    key = k;
    if (!rebuild(P.x, P.z)) key = '';
  }, 1000);
  return {
    get count() { return mesh ? mesh.count : 0; },
    dispose() {
      dead = 1; clearInterval(tick);
      const ex = G()?.streamer?.collider?.extra;
      if (ex) for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
      if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.(); }
    },
  };
}
