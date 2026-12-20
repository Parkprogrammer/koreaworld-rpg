// Speed humps (과속방지턱) on Seoul alleys and school zone streets: a round topped hump about 3.6 m long and 10 cm high across the
//   carriageway, painted with yellow and white diagonal bands (the national road safety facility guideline shape and marking).
//   Where (estimates, the city's hump list is not in the project data):
//   - school zones (public/data/school-zones.json): every class 3 to 6 way inside a zone, one hump about every 40 m;
//   - other neighbourhood streets: class 5 ways at least 50 m long, about every 70 m with a 45 % chance per spot;
//   never within 12 m of a way end (junctions), on bridges or decks, where the road surface is not drawn across the full width, or
//   on a painted crossing.
//   Drawing: one instanced mesh, a 9 by 2 cell curved strip whose stripes come from the shader (no texture), +1 draw call within R.
//   Visual only: cars and walkers pass over it as before (simplification).
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js).
import { hash } from './alley-life.js';
import { inZone } from './school-zone.js';
const R = 260, MAX = 500, LEN = 3.6, H = .1;
// hump spots along one way: [[x, z, ux, uz]], u = way direction; zoneAt(x, z) true inside a school zone
export function humpSpots(w, zoneAt, seed) {
  const P = w.pts, out = [];
  if (w.bridge || w.ys || w.c < 3 || w.c > 6 || P.length < 2) return out;
  let L = 0; const cum = [0];
  for (let k = 1; k < P.length; k++) cum.push(L += Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1]));
  const at = s => { for (let k = 1; k < P.length; k++) if (s <= cum[k]) { const l = cum[k] - cum[k - 1] || 1, t = (s - cum[k - 1]) / l; return [P[k - 1][0] + (P[k][0] - P[k - 1][0]) * t, P[k - 1][1] + (P[k][1] - P[k - 1][1]) * t, (P[k][0] - P[k - 1][0]) / l, (P[k][1] - P[k - 1][1]) / l, cum[k - 1], cum[k]]; } return null; };
  const zoneStep = 40, step = 70;
  let i = 0;
  for (let s = 12 + hash(seed, 1) * 20; s < L - 12; i++) {
    const q = at(s);
    if (!q) break;
    const inZ = zoneAt(q[0], q[1]);
    // straight enough here: at least 2.5 m of the same segment on both sides
    const ok = s - q[4] > 2.5 && q[5] - s > 2.5;
    if (inZ ? ok : ok && w.c === 5 && L >= 50 && hash(seed, 10 + i) < .45) out.push([q[0], q[1], q[2], q[3]]);
    s += inZ ? zoneStep : step;
  }
  return out;
}
function humpGeometry(THREE) {
  // local x across the road (unit width, scaled to the road), z along it, y up; profile y = H (1 - (2z / LEN)^2)
  const P = [], U = [], I = [], NZ = 9;
  for (let j = 0; j <= NZ; j++) for (const x of [-.5, .5]) { const z = -LEN / 2 + LEN * j / NZ, f = 2 * z / LEN; P.push(x, H * (1 - f * f), z); U.push(x + .5, j / NZ); }
  for (let j = 0; j < NZ; j++) { const a = j * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
  g.setIndex(I); g.computeVertexNormals();
  return g;
}

export function createSpeedHumps({ THREE }, scene) {
  const G = () => globalThis.__game, per = new Map(), o3 = new THREE.Object3D();
  let Z = [], mesh = null, key = '', dead = 0;
  fetch(new URL('data/school-zones.json', document.baseURI)).then(r => r.json()).then(a => { Z = a || []; per.clear(); key = ''; }, () => {});
  const zoneAt = (x, z) => Z.some(q => Math.abs(q[0] - x) < 400 && Math.abs(q[1] - z) < 400 && inZone(q, x, z));
  // humps of one chunk: [[x, y, z, yaw, width]] or null
  function chunkHumps(tx, tz) {
    if (G().streamer.korea?.north?.owns(tx, tz)) return [];
    const k = tx + ',' + tz;
    if (per.has(k)) return per.get(k);
    const g = G(), st = g.streamer, coll = st.collider;
    if (!st.isChunkLoaded?.(tx, tz)) return null;
    const ways = st.roadsOfChunk(tx, tz) || [], out = [];
    for (const w of ways) {
      const p0 = w.pts?.[0];
      if (!p0) continue;
      for (const [x, z, ux, uz] of humpSpots(w, zoneAt, Math.round(p0[0] * 4) * 7919 + Math.round(p0[1] * 4))) {
        if (x < tx * 500 || x >= tx * 500 + 500 || z < tz * 500 || z >= tz * 500 + 500) continue;
        if (coll.warmAt && coll.warmAt(x, z, .3) === false) return null;
        const hw = (w.w || 4) / 2, nx = -uz, nz = ux;
        // the drawn road must span the hump: road surface at both edges and both ends, no crossing paint, nearly level across
        const ys = [];
        let ok = true;
        for (const [a, b] of [[0, 0], [hw - .3, 0], [-hw + .3, 0], [0, LEN / 2], [0, -LEN / 2], [hw - .3, LEN / 2], [-hw + .3, -LEN / 2]]) {
          const px = x + nx * a + ux * b, pz = z + nz * a + uz * b, y = coll.roadAt(px, pz);
          if (!(y > -1e8) || coll.kindAt(px, pz) !== 1 || coll.sidewalkAt(px, pz, 2) > -1e8) { ok = false; break; }
          ys.push(y);
        }
        if (!ok || Math.max(...ys) - Math.min(...ys) > .45) continue;
        out.push([x, ys[0] + .015, z, Math.atan2(ux, uz), w.w || 4]);
      }
    }
    per.set(k, out);
    return out;
  }
  function rebuild(px, pz) {
    if (!mesh) {
      const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      mat.onBeforeCompile = s => {
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vHu;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvHu = vec2(uv.x * length(instanceMatrix[0].xyz), uv.y * ' + LEN.toFixed(1) + ');');
        // yellow and white bands 0.45 m wide at 45 degrees, slightly worn toward the wheel paths, dark rubber edge lines
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vHu;').replace('#include <color_fragment>', '#include <color_fragment>\nfloat bd = fract((vHu.x + vHu.y) / .9);\nvec3 pc = bd < .5 ? vec3(.86, .66, .06) : vec3(.86, .86, .82);\nfloat wr = .25 * fract(sin(dot(floor(vHu * 6.), vec2(12.9898, 78.233))) * 43758.5453);\ndiffuseColor.rgb = mix(pc, vec3(.2, .2, .21), wr);');
      };
      mat.customProgramCacheKey = () => 'speed-humps';
      mesh = new THREE.InstancedMesh(humpGeometry(THREE), mat, MAX); mesh.name = 'speed-humps'; mesh.frustumCulled = false; mesh.receiveShadow = true;
    }
    let n = 0, cold = false;
    for (let tx = Math.floor((px - R) / 500); tx <= Math.floor((px + R) / 500); tx++) for (let tz = Math.floor((pz - R) / 500); tz <= Math.floor((pz + R) / 500); tz++) {
      const U = chunkHumps(tx, tz);
      if (!U) { cold = true; continue; }
      for (const [x, y, z, yaw, w] of U) {
        if ((x - px) ** 2 + (z - pz) ** 2 > R * R || n >= MAX) continue;
        o3.position.set(x, y, z); o3.rotation.set(0, yaw, 0); o3.scale.set(w, 1, 1); o3.updateMatrix();
        mesh.setMatrixAt(n++, o3.matrix);
      }
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    // drawn only when some of it can be in view: the sphere around this rebuild's humps (same pixels, one draw call less when they are all behind the camera)
    if (n) { mesh.computeBoundingSphere(); mesh.frustumCulled = true; }
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.roadsOfChunk || !sr.collider?.roadAt) return;
    for (const k of per.keys()) { const [a, b] = k.split(',').map(Number); if (!sr.isChunkLoaded?.(a, b)) per.delete(k); }
    const k = Math.round(P.x / 60) + ',' + Math.round(P.z / 60) + ',' + (sr.committedCount >> 3);
    if (k === key) return;
    key = k;
    if (!rebuild(P.x, P.z)) key = '';
  }, 1000);
  return {
    get count() { return mesh ? mesh.count : 0; },
    dispose() { dead = 1; clearInterval(tick); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.(); } },
  };
}
