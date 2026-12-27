// The floating buildings of the Han river in the running game: ./float-shapes.js in one mesh, sorted along the river, of which the stretch round
// the player is drawn (one draw call within REACH, a second in the shadow map within SHADE). Loaded and updated by ./han-water.js.
// Places: public/data/nature/river-floats.json (scripts/nature/river-floats.mjs). Pontoons, rails, piles and gangways: ../nature/river-floats.js.
import { shape } from './float-shapes.js';
import { addKit } from './pier-houses.js';
import { kit, boatGeo, boatMaterial, fineOn, litAt } from '../traffic-ext/boat-geometry.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { hypot, abs, max } = Math;
export const DECK_Y = 3.55 + .75, REACH = 2600, SHADE = 180, NEAR = 260;

/** All houses in one kit. list: rows of river-floats.json, sorted by x. at[i] = first index of house i in G.i */
export function assemble(list) {
  const G = kit(0), at = [0], solids = [];
  for (const [x, z, ux, uz, a, b, r, style, floors] of list) { const s = shape({ x, z, a, b, style, floors }); addKit(G, { c: [x, z], u: [ux, uz] }, s.G, r, DECK_Y); at.push(G.i.length); solids.push(s.S.map(({ P, y0, y1 }) => ({ low: y0 - .1, top: y1, pts: P.map(([u, v]) => [-v, u]) }))); }
  return { G, at, solids };
}
export function createFloatHouses({ THREE, scene, assetUrl }) {
  let dead = false, mesh = null, mat = null, L = [], A = null, lo = -1, hi = -1, last = null; const bodies = new Map();
  fetch(assetUrl('data/nature/river-floats.json')).then(r => r.json()).then(d => {
    if (dead) return; L = d.houses; A = assemble(L); mat = boatMaterial(THREE); mat.side = THREE.DoubleSide; mesh = new THREE.Mesh(boatGeo(THREE, A.G), mat); A.G = null; mesh.name = 'hangang-float-houses'; mesh.visible = false; mesh.receiveShadow = true; scene.add(mesh);
  }).catch(e => console.warn('[float-houses]', e));
  function walls(P) { const reg = solidsOf(); if (!reg) return false; L.forEach(([x, z, ux, uz, a, , r], i) => { const d = hypot(x - P.x, z - P.z) - a, b = bodies.get(i); if (!b && d < NEAR) { const o = reg.add(A.solids[i]); reg.move(o, x, DECK_Y, z, ux * r, uz * r); bodies.set(i, o); } else if (b && d > NEAR + 60) { reg.remove(b); bodies.delete(i); } }); return true; }
  return {
    get mesh() { return mesh; },
    update(dt, P, tod) {
      if (!mesh || !P) return; mat.userData.lit.value = litAt(tod); if (last && hypot(P.x - last.x, P.z - last.z) < 25 && abs(P.y - last.y) < 50) return;
      const far = REACH + max(0, P.y - 60) * 6; let near = 1e9, p = L.length, q = -1; L.forEach(([x, z], i) => { near = Math.min(near, hypot(x - P.x, z - P.z)); if (hypot(x - P.x, z - P.z) < far) { if (i < p) p = i; q = i; } });
      mesh.visible = q >= 0; mesh.castShadow = near < SHADE && fineOn(scene);
      if (q >= 0 && (p !== lo || q !== hi)) { lo = p; hi = q; mesh.geometry.setDrawRange(A.at[p], A.at[q + 1] - A.at[p]); const s = mesh.geometry.boundingSphere, a = L[p], b = L[q]; let z0 = 1e9, z1 = -1e9; for (let i = p; i <= q; i++) { z0 = Math.min(z0, L[i][1]); z1 = max(z1, L[i][1]); } s.center.set((a[0] + b[0]) / 2, DECK_Y, (z0 + z1) / 2); s.radius = hypot(b[0] - a[0], z1 - z0) / 2 + 60; }
      if (walls(P)) last = { x: P.x, y: P.y, z: P.z };
    },
    dispose() { dead = true; const reg = solidsOf(); for (const b of bodies.values()) reg?.remove(b); bodies.clear(); if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); mesh = null; } },
  };
}
