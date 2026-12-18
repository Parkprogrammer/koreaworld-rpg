// Iron covers in the road surface that every Seoul street view shows: storm drain grates (빗물받이) in the gutter along the kerb and
//   round manhole covers (맨홀) on the carriageway, plus square utility vault covers. Before this the asphalt was spotless.
//   Where: grates at both road edges of class 1 to 5 ways about every 25 m (the usual design spacing is 20 to 30 m), the long side along
//   the kerb; manholes about every 45 m along each way at a random lane position, a square cover at one in four of those spots.
//   Every spot must be drawn road on all corners (collider kindAt 1), off crossing and stop bar paint, and nearly level.
//   Positions and spacing are estimates (the city's sewer and utility maps are not public in a usable form).
//   Drawing: one instanced flat mesh (+1 draw call within 220 m, 140 m on the low tier); the pattern (bars, rings, studs, rust) is drawn
//   in the shader from the cover kind in the instance y scale. Out of the main bundle (public/props-ext, loaded by sign-extras.js).
const R = 220, RLOW = 140, MAX = 3000, GRATE = 25, HOLE = 45;
const forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// cover kinds: [length along the road, width across, name]
export const KIND = [[.66, .66, 'manhole'], [.9, .42, 'grate'], [.75, .75, 'vault']];

// candidate covers of one way: [x, z, yaw, kind] (yaw turns local x onto the road direction), before the surface checks
export function coverSpots(w, seed) {
  const out = [], P = w.pts;
  if (!P || P.length < 2 || w.bridge || w.ys || !(w.c >= 1 && w.c <= 5)) return out;
  const hw = (w.w || 4) / 2;
  let s0 = 0;
  for (let i = 0; i + 1 < P.length; i++) {
    const ax = P[i][0], az = P[i][1], dx = P[i + 1][0] - ax, dz = P[i + 1][1] - az, L = Math.hypot(dx, dz);
    if (L < 1e-3) continue;
    const ux = dx / L, uz = dz / L, nx = -uz, nz = ux, yaw = Math.atan2(-uz, ux);
    // grates on both edges at fixed spacing along the whole way (phase from the way seed), never within 6 m of a segment end
    const ph = hash(seed, 61) * GRATE;
    for (let s = Math.ceil((s0 - ph) / GRATE) * GRATE + ph; s < s0 + L; s += GRATE) {
      const t = s - s0;
      if (t < 6 || t > L - 6) continue;
      for (const sd of [-1, 1]) {
        if (hash(seed + Math.round(s), 62 + sd) < .12) continue; // some are missing or under parked cars
        const o = (hw - .34) * sd;
        out.push([ax + ux * t + nx * o, az + uz * t + nz * o, yaw, 1]);
      }
    }
    const ph2 = hash(seed, 63) * HOLE;
    for (let s = Math.ceil((s0 - ph2) / HOLE) * HOLE + ph2; s < s0 + L; s += HOLE) {
      const t = s - s0 + (hash(seed + Math.round(s), 64) - .5) * 10;
      if (t < 5 || t > L - 5 || hw < 1.6) continue;
      const o = (hash(seed + Math.round(s), 65) * 2 - 1) * (hw - 1.1);
      out.push([ax + ux * t + nx * o, az + uz * t + nz * o, yaw, hash(seed + Math.round(s), 66) < .25 ? 2 : 0]);
    }
    s0 += L;
  }
  return out;
}

export function createRoadCovers({ THREE }, scene) {
  const G = () => globalThis.__game, per = new Map(), o3 = new THREE.Object3D();
  let mesh = null, key = '', dead = 0;
  function chunkCovers(tx, tz) {
    const k = tx + ',' + tz;
    if (per.has(k)) return per.get(k);
    const g = G(), st = g.streamer, coll = st.collider;
    if (!st.isChunkLoaded?.(tx, tz)) return null;
    const out = [];
    for (const w of st.roadsOfChunk(tx, tz) || []) {
      const p0 = w.pts?.[0];
      if (!p0) continue;
      for (const [x, z, yaw, kind] of coverSpots(w, Math.round(p0[0] * 4) * 7919 + Math.round(p0[1] * 4))) {
        if (x < tx * 500 || x >= tx * 500 + 500 || z < tz * 500 || z >= tz * 500 + 500) continue;
        if (coll.warmAt && coll.warmAt(x, z, .3) === false) return null;
        const [l, b] = KIND[kind], ca = Math.cos(yaw), sa = Math.sin(yaw), ys = [];
        let ok = true;
        // corners plus 0.25 m (2 cm across a grate, which lies against the kerb): road surface everywhere, no paint (zebra, stop bar), level within 8 cm
        for (const [u, v] of [[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
          const lx = u * (l / 2 + .25), lz = v * (b / 2 + (kind === 1 ? .02 : .25)), px = x + lx * ca + lz * sa, pz = z - lx * sa + lz * ca;
          const y = coll.roadAt(px, pz);
          if (!(y > -1e8) || coll.kindAt(px, pz) !== 1 || coll.sidewalkAt(px, pz, 2) > -1e8) { ok = false; break; }
          ys.push(y);
        }
        if (!ok || Math.max(...ys) - Math.min(...ys) > .08) continue;
        out.push([x, ys[0] + .018, z, yaw, kind]);
      }
    }
    per.set(k, out);
    return out;
  }
  function make() {
    const geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });
    mat.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;\nvarying float vK;\nvarying vec2 vS;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvQ = uv;\nvK = floor(length(instanceMatrix[1].xyz) - .5);\nvS = vec2(length(instanceMatrix[0].xyz), length(instanceMatrix[2].xyz));');
      // q: metres from the centre; iron base with a lighter worn top, darker gaps, a little rust toward the rim
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;\nvarying float vK;\nvarying vec2 vS;\nfloat h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }')
        .replace('#include <color_fragment>', `#include <color_fragment>
vec2 q = (vQ - .5) * vS;
vec3 iron = vec3(.17, .165, .16), top = vec3(.33, .31, .29), gap = vec3(.03, .03, .03), rust = vec3(.32, .19, .1);
vec3 c = iron;
float n = h2(floor(q * 40.));
if (vK < .5) {
  float r = length(q);
  if (r > .33) discard;
  float rim = smoothstep(.29, .3, r);
  // raised studs in a square grid inside two rings
  vec2 g = abs(fract(q * 16.) - .5);
  float stud = step(max(g.x, g.y), .28) * (1. - step(.24, r)) * step(.04, abs(r - .14));
  c = mix(iron, top, stud * .8 + rim * .5);
  c = mix(c, rust, smoothstep(.22, .33, r) * .35 * n);
} else if (vK < 1.5) {
  // grate: frame and bars across the gutter with dark slots between
  vec2 a = abs(q) / (vS * .5);
  float frame = step(.84, max(a.x, a.y));
  float bar = step(.5, fract(q.x * 14.));
  c = frame > .5 ? mix(iron, top, .4) : mix(gap, top * .85, bar);
  c = mix(c, rust, .25 * n * (1. - bar));
} else {
  vec2 a = abs(q) / (vS * .5);
  float frame = step(.9, max(a.x, a.y));
  vec2 g = abs(fract(q * 9.) - .5);
  float chk = step(.5, fract(floor(q.x * 9.) * .5 + floor(q.y * 9.) * .5 + .25));
  c = frame > .5 ? top * .9 : mix(iron, top, .3 + .35 * chk * step(max(g.x, g.y), .38));
}
c *= .9 + .2 * n;
diffuseColor.rgb = c;`);
    };
    mat.customProgramCacheKey = () => 'road-covers';
    mesh = new THREE.InstancedMesh(geo, mat, MAX); mesh.name = 'road-covers'; mesh.frustumCulled = false; mesh.receiveShadow = true;
  }
  function rebuild(px, pz) {
    const g = G();
    if (!mesh) make();
    const RR = forceLow || g.mobile?.lowSpecActive ? RLOW : R;
    let n = 0, cold = false;
    for (let tx = Math.floor((px - RR) / 500); tx <= Math.floor((px + RR) / 500); tx++) for (let tz = Math.floor((pz - RR) / 500); tz <= Math.floor((pz + RR) / 500); tz++) {
      const U = chunkCovers(tx, tz);
      if (!U) { cold = true; continue; }
      for (const [x, y, z, yaw, k] of U) {
        if ((x - px) ** 2 + (z - pz) ** 2 > RR * RR || n >= MAX) continue;
        o3.position.set(x, y, z); o3.rotation.set(0, yaw, 0); o3.scale.set(KIND[k][0], 1 + k, KIND[k][1]); o3.updateMatrix();
        mesh.setMatrixAt(n++, o3.matrix);
      }
    }
    mesh.count = n; mesh.instanceMatrix.needsUpdate = true;
    if (n && !mesh.parent) scene.add(mesh); else if (!n && mesh.parent) mesh.removeFromParent();
    scene.userData.roadCovers = { n };
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.roadsOfChunk || !sr.collider?.roadAt) return;
    for (const k of per.keys()) { const [a, b] = k.split(',').map(Number); if (!sr.isChunkLoaded?.(a, b)) per.delete(k); }
    const k = Math.round(P.x / 50) + ',' + Math.round(P.z / 50) + ',' + (sr.committedCount >> 3);
    if (k === key) return;
    key = k;
    if (!rebuild(P.x, P.z)) key = '';
  }, 1000);
  return {
    get count() { return mesh ? mesh.count : 0; },
    dispose() { dead = 1; clearInterval(tick); if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose?.(); } },
  };
}
