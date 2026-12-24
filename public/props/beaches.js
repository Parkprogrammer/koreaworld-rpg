// Beaches of Jeju: clear water over a pale bed, the sand, and the basalt shore beside it.
// Data public/props/beaches-data.js (scripts/bake-beaches.mjs: OSM ODbL beach, coast and rock outlines).
// Two meshes, only near a beach:
//   beach-water: a sheet just above the sea of the terrain, out to REACH m from the sand, where it fades into the open sea. Its colour goes from
//     the wet bed through emerald to deep water by the distance from the coast and from the sand; ripples, breakers and the wash on the
//     sand move in the shader
//   beach-ground: the sand laid on the terrain (GRID m cells of the terrain grid) and SLOPE down under the water, so the water line follows the
//     mapped coast and not the 10 m cells of the terrain, and uneven basalt on the mapped rocks and in a strip along the coast beside the sand
// Depths, colours, the strip of basalt and its shape are estimated. No collider: the terrain below is what one walks on.
// Out-of-bundle module: public/props/small-parks.js creates it near a beach (BEACH_ON) and disposes it farther out (BEACH_OFF)
import { BEACHES } from './beaches-data.js';
import { clipBox, ears, NOISE } from './field-kit.js';
export { BEACHES };
export const GRID = 5, CELL = 24, REACH = 330, SEA_Y = 0.16, ROCK = 3, ROCK_TRIS = 5500;
// Height of the sand by the distance from the coast (positive on the water side)
export const bedAt = c => c > 0 ? 0.32 - 0.02 * c : Math.min(0.32 - 0.03 * c, 0.6);
const SAND = [[0.66, 0.595, 0.485], [0.56, 0.46, 0.345], [0.185, 0.17, 0.16]];
// Water: over the sand, middle, deep
const WATER = [[[0.40, 0.63, 0.54], [0.045, 0.40, 0.41], [0.012, 0.155, 0.225]], [[0.25, 0.34, 0.27], [0.045, 0.23, 0.235], [0.018, 0.105, 0.145]], [[0.10, 0.135, 0.125], [0.03, 0.115, 0.13], [0.014, 0.06, 0.09]]];
const LONG = [105, 50, 26];

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };

// The wash runs up and down the sand: distance of its front from the coast in metres
const WASH = 'float wash(vec2 p, float t) { return 3.2 + 2.4 * sin(t * .62 + tn(p * .035) * 7.) + 1.6 * tn(p * .22 + t * .05); }\n';
const waterShader = U => sh => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = 'attribute vec2 aAt;\nvarying vec4 vAt;\nvarying vec3 vEye;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vEye = cameraPosition - (modelMatrix * vec4(position, 1.)).xyz; vAt = vec4(position.xz, aAt);
  transformed.y += clamp(length(vEye) * .0022, 0., 1.6);`);
  sh.fragmentShader = `varying vec4 vAt;\nvarying vec3 vEye;\nuniform float uT;\nuniform vec3 uShoal, uMid, uDeep, uSky;\nuniform vec2 uLong;\nvec2 bWave;\n` + NOISE + WASH + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 p = vAt.xy; float c = vAt.z, s = vAt.w, far = length(vEye), near = 1. - smoothstep(30., 160., far);
    float front = mix(wash(p, uT), -6., smoothstep(4., 14., s)); if (c < front - .4) discard;
    vec2 q = p * .32 + vec2(uT * .16, uT * .11), e = vec2(.35, 0.);
    float n0 = tn(q); bWave = vec2(tn(q + e) - n0, tn(q + e.yx) - n0) * .55;
    if (near > 0.) { vec2 r = p * 1.7 + vec2(-uT * .5, uT * .42); float m = tn(r); bWave += vec2(tn(r + e) - m, tn(r + e.yx) - m) * .5 * near; }
    float patchy = tn(p * .021 + 3.) * .6 + tn(p * .063) * .4;
    float deep = 1. - exp(-(max(c - 3., 0.) * .55 + max(s - 6., 0.) * .75) / uLong.x * (.65 + .8 * patchy));
    vec3 col = mix(uShoal, uMid, smoothstep(.04, .58, deep)); col = mix(col, uDeep, smoothstep(.5, 1., deep));
    // Weed and rock on the bed
    float weed = smoothstep(.56, .7, tn(p * .03 + 11.) * .62 + tn(p * .11 + 5.) * .38) * smoothstep(18., 60., c);
    col = mix(col, uDeep * .8, weed * .62);
    // Light gathered by the ripples on a pale bed
    vec2 w = p * 1.5 + bWave * 2.4; float net = (1. - abs(tn(w + uT * .3) * 2. - 1.)) * (1. - abs(tn(w * 1.37 - uT * .24 + 9.) * 2. - 1.)); col *= 1. + (net * net - .2) * .42 * near * (1. - deep);
    col *= .93 + .14 * n0;
    float down = clamp(normalize(vEye).y - (bWave.x + bWave.y) * .25, 0., 1.), fr = .02 + .62 * pow(1. - down, 4.);
    col = mix(col, uSky, fr);
    // Breakers walk to the shore, then the wash
    float along = tn(p * .045 + 7.), run = fract((c + uT * 1.25) / 13. + along * .8), lace = tn(p * 1.9 + uT * .25) * .6 + tn(p * 5.3) * .4;
    float crest = smoothstep(.0, .05, run) * (1. - smoothstep(.05, .20, run)) * (1. - smoothstep(12., 34., c)) * smoothstep(.34, .62, along + .18 * lace);
    float edge = 1. - smoothstep(.0, 1.5 + 1.8 * lace, c - front);
    float foam = clamp(max(crest * smoothstep(.32, .6, lace), edge * smoothstep(.18, .55, lace + edge * .25)), 0., 1.);
    col = mix(col, vec3(.86, .9, .9), foam * .85);
    float thin = smoothstep(front - .4, front + 11., c);
    diffuseColor.rgb = col;
    diffuseColor.a = max(mix(.34, 1., thin), foam) * (1. - smoothstep(uLong.y * .25, uLong.y, s + 60. * (patchy - .5))); }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  normal = normalize(normal + (viewMatrix * vec4(-bWave.x, 0., -bWave.y, 0.)).xyz * .5);`);
};
// aAt = distance from the coast, distance from the inland edge, kind: 0 sand, 1 rock
const groundShader = U => sh => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = 'attribute vec3 aAt;\nvarying vec3 vAt;\nvarying vec4 vGo;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vAt = aAt; float bFar = length((modelViewMatrix * vec4(position, 1.)).xyz); vGo = vec4(position, bFar);
  transformed.y += clamp(bFar * .0016, 0., 1.);`);
  sh.fragmentShader = 'varying vec3 vAt;\nvarying vec4 vGo;\nuniform float uT;\nuniform vec3 uSand;\nvec2 bump = vec2(0.);\n' + NOISE + WASH + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 p = vGo.xz; float near = 1. - smoothstep(14., 60., vGo.w), c = vAt.x;
    if (vAt.z > .5) {
      float a = tn(p * .7), b = tn(p * 2.7 + 5.), g = tn(p * 11.);
      float crack = min(abs(tn(p * .9 + 2.) - .5), abs(tn(p * 1.9 + 9.) - .5) * 1.5), pit = th(floor(p * 22.));
      vec3 col = mix(vec3(.022, .021, .021), vec3(.125, .115, .105), a * .4 + b * .4 + g * .2);
      col *= mix(1., smoothstep(.0, .07, crack) * .75 + .25, near) * (1. - .35 * near * step(.8, pit));
      float damp = 1. - smoothstep(.35, 1.1, vGo.y + .35 * b); col = mix(col, vec3(.022, .026, .02), damp * .7);
      diffuseColor.rgb = col * (.7 + .6 * tn(p * 5. + vGo.y * 3.));
      vec2 e = vec2(.4, 0.), r = p * 1.6, k = p * 6.; bump = (vec2(tn(r + e) - tn(r), tn(r + e.yx) - tn(r)) + vec2(tn(k + e) - tn(k), tn(k + e.yx) - tn(k)) * .7) * 2.2; }
    else {
      float broad = tn(p * .06) * .6 + tn(p * .21) * .4;
      if (vAt.y < (1.2 * tn(p * .7) + 1.8 * th(floor(p * 45.))) * step(c, -4.)) discard;
      vec3 col = uSand * (.86 + .24 * broad);
      // Trodden dry sand, wind ripples, single grains
      float tread = tn(p * 2.4) * .6 + tn(p * 5.1 + 3.) * .4, line = sin(dot(p, vec2(2.1, 5.6)) + 3.2 * tn(p * .5));
      float up = smoothstep(4., 12., -c);
      col *= 1. + near * (up * (tread - .5) * .34 + (1. - up) * line * .025 + (th(floor(p * 90.)) - .5) * .12);
      float shell = smoothstep(.62, .8, tn(p * 13.) * .6 + tn(p * 29. + 4.) * .4) * smoothstep(.45, .7, tn(p * .8 + 40.)) * smoothstep(3., 4., -c) * (1. - smoothstep(6., 8., -c));
      col = mix(col, uSand * vec3(.34, .32, .26), shell * .6 * near);
      float wet = smoothstep(-2.4, .6, c + 2.2 * (broad - .5)), film = smoothstep(-1.2, 0., c - wash(p, uT) + 1.5);
      col *= mix(vec3(1.), vec3(.60, .57, .54), wet) * (1. - .12 * film);
      bump = near * vec2(tn(p * 2.4 + vec2(.35, 0.)) - tread, tn(p * 2.4 + vec2(0., .35)) - tread) * .5 * up;
      diffuseColor.rgb = col; } }`).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
  normal = normalize(normal - (viewMatrix * vec4(bump.x, 0., bump.y, 0.)).xyz);`);
};

export function make(L) {
  const { THREE, pip } = L;
  const { min: Mmin, max: Mmax, hypot: Mhypot, floor: Mfloor, abs: Mabs, round: Mround } = Math;
  // Distance to rings; edges along the box are where the map was cut, not a coast
  const edges = (rings, box) => {
    const out = [], cut = (a, b, i) => box && [box[i], box[i + 2]].some(v => Mabs(a - v) < 0.3 && Mabs(b - v) < 0.3);
    for (const R of rings) for (let i = 0, j = R.length - 2; i < R.length; j = i, i += 2) if (!cut(R[j], R[i], 0) && !cut(R[j + 1], R[i + 1], 1)) out.push([R[j], R[j + 1], R[i] - R[j], R[i + 1] - R[j + 1]]);
    return out;
  };
  const dist = (E, x, z) => { let m = Infinity; for (const [a, b, u, v] of E) { const t = Mmax(0, Mmin(1, ((x - a) * u + (z - b) * v) / (u * u + v * v || 1))), p = x - a - t * u, q = z - b - t * v; m = Mmin(m, p * p + q * q); } return Math.sqrt(m); };
  // The same for many places: each BLOCK m square keeps only the edges that can be nearest somewhere in it
  const BLOCK = 48, nearest = E => {
    const memo = new Map();
    return (x, z) => {
      const i = Mfloor(x / BLOCK), j = Mfloor(z / BLOCK), k = i * 1e4 + j; let C = memo.get(k);
      if (!C) { const mx = (i + 0.5) * BLOCK, mz = (j + 0.5) * BLOCK, D = E.map(e => dist([e], mx, mz)), m = D.reduce((a, b) => Mmin(a, b), Infinity) + BLOCK * 1.42; memo.set(k, C = E.filter((_, n) => D[n] <= m)); }
      return dist(C, x, z);
    };
  };
  const fieldOf = ([, , , , , sand, land, , box]) => {
    const toCoast = nearest(edges(land, box)), toSand = nearest(edges(sand)), inSand = (x, z) => sand.some(R => pip(x, z, R));
    return {
      coast: (x, z) => toCoast(x, z) * (land.some(R => pip(x, z, R)) ? -1 : 1),
      sand: (x, z) => inSand(x, z) ? 0 : toSand(x, z), inSand, edge: toSand,
    };
  };
  // The coast as the terrain has it: its 10 m cells can keep dry ground some metres past the mapped line. Moves the distance by that much
  const fitted = (F, H) => {
    const N = 8, memo = new Map(), node = (i, j) => {
      const k = i * 1e5 + j; let v = memo.get(k);
      if (v === undefined) { v = 0; if (Mabs(F.coast(i * N, j * N)) < 30) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = i * N + a * 5, z = j * N + b * 5; if (H(x, z) > SEA_Y + 0.06) v = Mmax(v, Mmin(14, F.coast(x, z))); } memo.set(k, v); }
      return v;
    };
    return { ...F, coast(x, z) {
      const c = F.coast(x, z); if (c < -20 || c > 40) return c;
      const i = Mfloor(x / N), j = Mfloor(z / N), u = x / N - i, v = z / N - j;
      return c - ((node(i, j) * (1 - u) + node(i + 1, j) * u) * (1 - v) + (node(i, j + 1) * (1 - u) + node(i + 1, j + 1) * u) * v) * Mmax(0, Mmin(1, (40 - c) / 14, (c + 20) / 14));
    } };
  };
  // The sheet of water: [x, z, distance from the coast, distance from the sand] * 3 for each triangle. Small cells along the coast
  function* waterSteps(site, F = fieldOf(site)) {
    const [x0, z0, x1, z1] = site[8], out = [], memo = new Map();
    const at = (x, z) => { const k = x * 1e5 + z; let v = memo.get(k); if (!v) memo.set(k, v = [x, z, F.coast(x, z), F.sand(x, z)]); return v; };
    const cell = (x, z, s) => {
      const V = [at(x, z), at(x + s, z), at(x + s, z + s), at(x, z + s)];
      if (V.every(v => v[2] < -2 || v[3] > REACH)) { if (s < CELL || !V.some(v => v[3] < REACH && v[2] > -CELL)) return; }
      if (s === CELL && V.some(v => Mabs(v[2]) < CELL * 1.2 && v[3] < 110)) { for (let k = 0; k < 9; k++) cell(x + k % 3 * CELL / 3, z + Mfloor(k / 3) * CELL / 3, CELL / 3); return; }
      out.push([V[0], V[3], V[1]], [V[1], V[3], V[2]]);
    };
    for (let z = Mfloor(z0 / CELL) * CELL; z < z1; z += CELL) for (let x = Mfloor(x0 / CELL) * CELL; x < x1; x += CELL) { yield; cell(x, z, CELL); }
    return out;
  }
  // Sand and rock: [x, y, z, coast, edge, kind] * 3 for each triangle. H(x, z): terrain. off(x, z): a street or a building
  function* groundSteps(site, H, off = () => false, F = fieldOf(site)) {
    const [, [cx, cz], , , basalt, sand, , rocks, [bx0, bz0, bx1, bz1]] = site, out = [];
    const put = (Q, vert) => {
      const pts = []; for (let k = 0; k < Q.length; k += 2) if (!pts.length || Mhypot(Q[k] - pts.at(-1)[0], Q[k + 1] - pts.at(-1)[1]) > 0.02) pts.push([Q[k], Q[k + 1]]);
      if (pts.length < 3) return;
      const V = pts.map(([x, z]) => vert(x, z));
      for (const [p, q, r] of ears(pts)) {
        const A = V[p], B = V[q], C = V[r], s = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]);
        if (Mabs(s) > 0.03) out.push(s > 0 ? [A, B, C] : [A, C, B]);
      }
    };
    // Steps of the terrain grid are filled up to 0.3 m
    const RING = [[8, 0], [-8, 0], [0, 8], [0, -8], [6, 6], [-6, 6], [6, -6], [-6, -6]];
    // Where the corners of a terrain cell do not lie in one plane, its fold may stand above the height between them
    const T10 = 10, fold = (x, z) => { let m = 0; for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const i = Mfloor((x + cx + a) / T10) * T10 - cx, j = Mfloor((z + cz + b) / T10) * T10 - cz; m = Mmax(m, Mabs(H(i, j) + H(i + T10, j + T10) - H(i + T10, j) - H(i, j + T10)) / 4); } return Mmin(m, 0.6); };
    const sandAt = (x, z) => { const c = F.coast(x, z), h = H(x, z) + fold(x, z) * Mmax(0, Mmin(1, (5 - c) / 6)), m = RING.reduce((t, [a, b]) => t + H(x + a, z + b), h) / 9; return [x, Mmax(h + 0.05, bedAt(c), Mmin(m, h + 0.3) * Mmin(1, Mmax(0, (2 - c) / 4))), z, c, F.edge(x, z), 0]; };
    for (const R of sand) {
      let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
      for (let i = 0; i < R.length; i += 2) { x0 = Mmin(x0, R[i]); x1 = Mmax(x1, R[i]); z0 = Mmin(z0, R[i + 1]); z1 = Mmax(z1, R[i + 1]); }
      // Cell lines of the world, so corners meet the corners of the terrain
      for (let b = Mfloor((z0 + cz) / GRID) * GRID - cz; b < z1; b += GRID) for (let a = Mfloor((x0 + cx) / GRID) * GRID - cx; a < x1; a += GRID) { if ((a / GRID | 0) % 4 === 0) yield; if (off(a + GRID / 2, b + GRID / 2)) continue; const Q = clipBox(R, a, b, a + GRID, b + GRID); if (Q.length) put(Q, sandAt); }
    }
    // Basalt: how much of it stands at a place, 0 none
    const lump = (x, z, w) => { const n = smooth(x / 7, z / 7) * 0.55 + smooth(x / 2.6 + 30, z / 2.6) * 0.45; return Mmax(0, n - (1 - w) * 0.8) * 2.3 * w + (n > (1 - w) * 0.8 ? hash(Mround(x * 3), Mround(z * 3)) * 0.45 * w : 0); };
    const strip = basalt ? (x, z) => { const c = F.coast(x, z), s = F.edge(x, z); return F.inSand(x, z) || s > 260 ? 0 : Mmax(0, 1 - Mabs(c - 2) / 9) * Mmin(1, s / 14); } : () => 0;
    const ringW = (x, z) => { for (const R of rocks) if (pip(x, z, R)) return 1; return 0; };
    const memo = new Map(), rockAt = (x, z) => { const k = Mround(x * 10) * 1e6 + Mround(z * 10); let v = memo.get(k); if (!v) { const w = Mmax(ringW(x, z), strip(x, z)), u = w ? lump(x, z, w) : 0; memo.set(k, v = [x, Mmax(H(x, z), 0) + (u > 0 ? u : -1.6), z, F.coast(x, z), 0, 1, u]); } return v; };
    if (!rocks.length && !basalt) return out;
    // Blocks of 8 cells, so most of the ground is passed over; larger cells where there is much rock
    for (let g = ROCK, base = out.length; ; g *= 1.3) {
      out.length = base; memo.clear();
      const S = g * 8, x0 = bx0 + 40, z0 = bz0 + 40;
      for (let b = z0; b < bz1 - 40; b += S) for (let a = x0; a < bx1 - 40; a += S) {
        yield;
        const mx = a + S / 2, mz = b + S / 2, reach = S * 0.71;
        if (!(basalt && Mabs(F.coast(mx, mz)) < reach + 12) && !rocks.some(R => pip(mx, mz, R) || dist(edges([R]), mx, mz) < reach)) continue;
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
          const x = a + i * g, z = b + j * g, V = [rockAt(x, z), rockAt(x + g, z), rockAt(x + g, z + g), rockAt(x, z + g)];
          if (V.filter(v => v[6] > 0).length < 2 || off(x + g / 2, z + g / 2)) continue;
          out.push([V[0], V[3], V[1]].map(v => v.slice(0, 6)), [V[1], V[3], V[2]].map(v => v.slice(0, 6)));
        }
      }
      if (out.length - base <= ROCK_TRIS) break;
    }
    return out;
  }
  const siteNear = (p, reach) => { let best = null, m = reach; if (p) for (const b of BEACHES) { const d = Mhypot(p.x - b[1][0], p.z - b[1][1]); if (d < m) { m = d; best = b; } } return best; };

  function create(o, site) {
    const { scene, streamer, coll } = o, [id, [cx, cz], sandTone, waterTone, , , , , box] = site, H = (x, z) => o.heightAt(x + cx, z + cz), F = fieldOf(site);
    const vec = a => ({ value: new THREE.Vector3(...a) }), uT = { value: 0 }, W = WATER[waterTone];
    const waterMat = new THREE.MeshLambertMaterial({ transparent: true, depthWrite: false }), groundMat = new THREE.MeshLambertMaterial();
    waterMat.onBeforeCompile = waterShader({ uT, uShoal: vec(W[0]), uMid: vec(W[1]), uDeep: vec(W[2]), uSky: vec([0.30, 0.44, 0.60]), uLong: { value: { x: LONG[waterTone], y: REACH } } }); waterMat.customProgramCacheKey = () => 'beach-water';
    groundMat.onBeforeCompile = groundShader({ uT, uSand: vec(SAND[sandTone]) }); groundMat.customProgramCacheKey = () => 'beach-ground';
    const water = new THREE.InstancedMesh(new THREE.BufferGeometry(), waterMat, 1), ground = new THREE.InstancedMesh(new THREE.BufferGeometry(), groundMat, 1);
    water.name = 'beach-water'; ground.name = 'beach-ground';
    for (const m of [water, ground]) { m.setMatrixAt(0, new THREE.Matrix4()); m.position.set(cx, 0, cz); m.updateMatrixWorld(); m.visible = false; m.receiveShadow = true; scene.add(m); }
    water.renderOrder = 1;
    const chunks = []; for (let z = Mfloor((box[1] + cz) / 500); z <= Mfloor((box[3] + cz) / 500); z++) for (let x = Mfloor((box[0] + cx) / 500); x <= Mfloor((box[2] + cx) / 500); x++) chunks.push([x, z]);
    // Streets and buildings the ground sheet leaves free, by 25 m squares
    let taken = new Map();
    const takenUp = () => {
      taken = new Map();
      const add = (x0, z0, x1, z1, v) => { for (let i = Mfloor(x0 / 25); i <= Mfloor(x1 / 25); i++) for (let j = Mfloor(z0 / 25); j <= Mfloor(z1 / 25); j++) { const k = i + ',' + j; if (!taken.has(k)) taken.set(k, []); taken.get(k).push(v); } };
      for (const [i, j] of chunks) for (const w of streamer.roadsOfChunk?.(i, j) || []) {
        if (w.c > 5) continue;
        const d = w.w / 2 + 3;
        for (let k = 0; k + 1 < w.pts.length; k++) { const [a, b] = w.pts[k], [c, e] = w.pts[k + 1]; add(Mmin(a, c) - d, Mmin(b, e) - d, Mmax(a, c) + d, Mmax(b, e) + d, [[[a, b, c - a, e - b]], d]); }
      }
    };
    const off = (x, z) => (taken.get(Mfloor((x + cx) / 25) + ',' + Mfloor((z + cz) / 25)) || []).some(([E, d]) => dist(E, x + cx, z + cz) < d);
    const state = () => {
      let s = '';
      for (const R of site[5]) for (let i = 0; i < R.length; i += 6) { if (!streamer.hasTerrainAt(R[i] + cx, R[i + 1] + cz)) return null; s += Mround(H(R[i], R[i + 1]) * 5) + ','; }
      for (const [i, j] of chunks) s += (streamer.roadsOfChunk?.(i, j)?.length || 0) + ';';
      return s;
    };
    const load = (mesh, T, size) => {
      const n = T.length, pos = new Float32Array(n * 9), at = new Float32Array(n * 3 * size); let k = 0;
      for (const t of T) for (const v of t) { if (size === 2) { pos.set([v[0], SEA_Y, v[1]], k * 3); at.set([v[2], v[3]], k * 2); } else { pos.set(v.slice(0, 3), k * 3); at.set(v.slice(3, 6), k * 3); } k++; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aAt', new THREE.BufferAttribute(at, size)); g.computeVertexNormals();
      mesh.geometry.dispose(); mesh.geometry = g; mesh.visible = n > 0; if (n) mesh.computeBoundingSphere();
    };
    // The sheets are made over several frames
    let was = null, check = Infinity, job = null, then = null;
    const start = (steps, done) => { job = steps; then = done; };
    return {
      id, water, ground, get busy() { return was === null || !!job; },
      update(dt, p) {
        if (!p) return;
        uT.value = (uT.value + dt) % 3600; check += dt;
        if (job) { const end = performance.now() + 2; let r; do r = job.next(); while (!r.done && performance.now() < end); if (r.done) { job = null; const f = then; f(r.value); } return; }
        if (check < 1.5) return;
        check = 0; const s = state();
        if (s === was) return;
        if (s === null) { was = null; ground.visible = water.visible = false; return; }
        takenUp();
        const G = fitted(F, H);
        start(waterSteps(site, G), T => start(groundSteps(site, H, off, G), S => { was = s; load(water, T, 2); load(ground, S, 3); }));
      },
      dispose() { job = null; for (const m of [water, ground]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } },
    };
  }
  return { siteNear, fieldOf, fitted, waterSteps, groundSteps, create };
}
