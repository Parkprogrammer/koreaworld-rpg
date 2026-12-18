// Lived-in alley details that every Seoul villa street has and the game lacked:
//   1. City gas risers (도시가스 배관) on low-rise housing. Gas pipes above ground run on the outside wall and are painted yellow by rule;
//      a villa or multi-family house has a riser by a corner of the wall that faces the alley, a small row of gas meters at 1.6 to 2.0 m
//      (the legal meter height band) fed from a header pipe, and a short branch into the wall at each upper floor.
//   1b. Rain downpipes by a wall end and air conditioner outdoor units on brackets at upper floors of the same walls (wallKit).
//   2. Traffic convex mirrors (도로반사경) at blind alley mouths: a round mirror with an orange rim on a 2.6 m post at the corner where an
//      alley meets another neighbourhood street, turned toward the driver coming out of the alley.
//   Where: buildings 5.5 to 17.5 m from ground to roof with a 50 to 600 m2 footprint whose wall faces an alley or local street (class 4
//   to 6) and not a main road; mirrors at ends of class 4 and 5 ways that meet a class 3 to 5 street at more than 50 degrees.
//   Positions, shares (about 70 % of such houses, half of such mouths), meter counts and sizes are estimates: no public data lists them.
//   Drawing: the shared street box pool (box-pool.js) and one mirror mesh (+1 draw call of its own within 200 m). Mirror posts are
//   solid (rotated boxes in the collider extra list); pipes and meters sit on the wall and are not. Out of the main bundle (public/props-ext, loaded by sign-extras.js).
const R = 160, RM = 200, MAXB = 9000, MAXM = 160, forceLow = new URLSearchParams(globalThis.location?.search).get('lowspec') === '1';
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
export const isBldg = b => !b.tank && !b.ledge && b.bx === undefined && b.pts?.length >= 6;
export const pip = (x, z, P) => { let c = false; for (let i = 0, n = P.length / 2, j = n - 1; i < n; j = i++) { const xi = P[i * 2], zi = P[i * 2 + 1], xj = P[j * 2], zj = P[j * 2 + 1]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(ax + dx * t - x, az + dz * t - z); };

// road segments of the 3 x 3 chunks around (tx, tz) in a 10 m grid: [ax, az, bx, bz, c, w]
export function segGrid(waysOf, tx, tz) {
  const G = new Map(), put = (k, s) => (G.get(k) || G.set(k, []).get(k)).push(s);
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const w of waysOf(tx + a, tz + b) || []) {
    if (w.bridge || w.ys || !(w.c <= 6)) continue;
    const P = w.pts;
    for (let i = 0; i + 1 < P.length; i++) {
      const s = [P[i][0], P[i][1], P[i + 1][0], P[i + 1][1], w.c, w.w || 4], r = s[5] / 2 + 2;
      for (let x = Math.floor((Math.min(s[0], s[2]) - r) / 10); x <= Math.floor((Math.max(s[0], s[2]) + r) / 10); x++)
        for (let z = Math.floor((Math.min(s[1], s[3]) - r) / 10); z <= Math.floor((Math.max(s[1], s[3]) + r) / 10); z++) put(x * 4099 + z, s);
    }
  }
  // the nearest road class whose surface (plus pad) covers (x, z), 9 if none
  return (x, z, pad) => { let c = 9; for (const s of G.get(Math.floor(x / 10) * 4099 + Math.floor(z / 10)) || []) if (s[4] < c && segD(x, z, s[0], s[1], s[2], s[3]) < s[5] / 2 + pad) c = s[4]; return c; };
}

// one building's gas riser as boxes [cx, cy, cz, sx, sy, sz, colour, ux, uz] (y from the ground), or null
//   P: footprint, g: ground at the centre, top: roof, cls(x, z, pad): road class there, inOther(x, z): point inside another building
export function riser(P, g, top, cls, inOther, seed) {
  const n = P.length >> 1;
  let s = 0, cx = 0, cz = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; cx += P[i * 2]; cz += P[i * 2 + 1]; }
  const area = Math.abs(s) / 2, h = top - g;
  if (area < 50 || area > 600 || h < 5.5 || h > 17.5 || hash(seed, 3) >= .7) return null;
  const sg = s < 0 ? -1 : 1, i0 = Math.floor(hash(seed, 5) * n);
  for (let q = 0; q < n; q++) {
    const i = (i0 + q) % n, j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = Math.hypot(dx, dz);
    if (L < 5) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, mx = xi + dx / 2, mz = zi + dz / 2;
    // the wall must face an alley or local street within 6 m and no main road (shop frontage there)
    let c = 9;
    for (const e of [1.5, 3, 4.5, 6]) c = Math.min(c, cls(mx + nx * e, mz + nz * e, .6));
    if (c < 4 || c > 6) continue;
    // riser 0.22 m in from one end of the wall; the meter row runs toward the middle
    const fromEnd = hash(seed, 7) < .5, t = fromEnd ? L - .22 : .22, dir = fromEnd ? -1 : 1, rx = xi + ux * t, rz = zi + uz * t;
    if (inOther(rx + nx * .3, rz + nz * .3) || inOther(rx + ux * dir * 1.6 + nx * .3, rz + uz * dir * 1.6 + nz * .3)) continue;
    const fl = Math.max(1, Math.round((h - .9) / 3.1)), fh = (h - .9) / fl, B = [];
    const at = (a, y, o, sx, sy, sz, col) => B.push([rx + ux * dir * a + nx * o, y, rz + uz * dir * a + nz * o, sx, sy, sz, col, ux, uz]);
    const H = Math.max(2.4, (fl - 1) * fh + 2.25);
    at(0, H / 2, .06, .055, H, .055, 0);                 // riser
    at(0, .05, .14, .055, .055, .2, 0);                   // service elbow out of the ground
    at(0, .95, .11, .11, .09, .1, 2);                     // ball valve with a red lever
    // meters in a 2 x 2 grid inside the 0.85 m between the wall end and the first window bay (bays are about 3.3 m, windows centred),
    //   rows centred at 1.65 and 1.98 m; a header at 2.32 m feeds each meter through a drop pipe
    const m = Math.min(4, Math.max(1, fl - (hash(seed, 9) < .4 ? 1 : 0)));
    at(.26, 2.32, .06, .52, .045, .045, 0);              // header to the meters
    for (let k = 0; k < m; k++) {
      const a = k & 1 ? .47 : .2, y = k < 2 ? 1.98 : 1.65;
      if (k < 2) at(a - .07, 2.23, .1, .028, .14, .028, 0); // inlet from the header
      else at(a - .155, 1.96, .07, .028, .72, .028, 0);    // drop beside the upper meter
      at(a + .07, y + .17, .1, .028, .06, .028, 0);        // outlet stub
      at(a, y, .11, .26, .28, .16, 1);                      // meter body (grey steel case)
      at(a, y - .02, .195, .2, .2, .012, 4);               // lighter front plate
      at(a, y + .03, .203, .12, .055, .01, 3);             // dial window
      at(a, y + .03, .209, .08, .022, .004, 5);            // counter digits strip
    }
    // a branch into the wall at each upper floor, just under the slab of the floor above
    for (let f = 1; f < fl; f++) { const y = f * fh + 2.25; at(.35, y, .06, .7, .045, .045, 0); at(.68, y, .03, .045, .045, .06, 0); }
    return B;
  }
  return null;
}

// rain downpipe and air conditioner outdoor units on the same kind of wall (villa or small house facing an alley): one downpipe by a
//   wall end (85 %), and on each upper floor a 40 % chance of an outdoor unit hung on a steel bracket at floor level (below the windows)
//   with its refrigerant pipe into the wall. Boxes as riser(): [x, y above ground, z, sx, sy, sz, colour, ux, uz]; avoid: [[x, z]] riser spots
export function wallKit(P, top, g, cls, inOther, seed, avoid = []) {
  const n = P.length >> 1;
  let s = 0;
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; s += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
  const area = Math.abs(s) / 2, h = top - g;
  if (area < 40 || area > 900 || h < 5.5 || h > 20) return null;
  const sg = s < 0 ? -1 : 1, i0 = Math.floor(hash(seed, 25) * n), B = [];
  for (let q = 0; q < n; q++) {
    const i = (i0 + q) % n, j = (i + 1) % n, xi = P[i * 2], zi = P[i * 2 + 1], dx = P[j * 2] - xi, dz = P[j * 2 + 1] - zi, L = Math.hypot(dx, dz);
    if (L < 4) continue;
    const ux = dx / L, uz = dz / L, nx = sg * uz, nz = -sg * ux, mx = xi + dx / 2, mz = zi + dz / 2;
    let c = 9;
    for (const e of [1.5, 3, 4.5, 6]) c = Math.min(c, cls(mx + nx * e, mz + nz * e, .6));
    if (c < 4 || c > 6) continue;
    const at = (t, y, o, sx, sy, sz, col) => B.push([xi + ux * t + nx * o, y, zi + uz * t + nz * o, sx, sy, sz, col, ux, uz]);
    const near = t => avoid.some(([x, z]) => Math.hypot(xi + ux * t - x, zi + uz * t - z) < 1.1);
    // downpipe: the wall end without the gas riser and with no neighbour against it
    if (hash(seed, 21) < .85) {
      for (const t of hash(seed, 22) < .5 ? [.14, L - .14] : [L - .14, .14]) {
        if (near(t) || inOther(xi + ux * t + nx * .3, zi + uz * t + nz * .3)) continue;
        at(t, (h - .25) / 2 + .12, .07, .09, h - .5, .09, 4);    // pipe
        at(t, h - .25, .12, .16, .16, .2, 4);                    // outlet box under the parapet
        at(t, .12, .16, .09, .09, .22, 4);                       // shoe turning out at the foot
        for (let y = 1.5; y < h - .6; y += 2.2) at(t, y, .03, .14, .03, .06, 1); // clamps
        avoid.push([xi + ux * t, zi + uz * t]);
        break;
      }
    }
    const fl = Math.max(1, Math.round((h - .9) / 3.1)), fh = (h - .9) / fl;
    for (let f = 1; f < fl; f++) {
      if (hash(seed, 30 + f) >= .4) continue;
      const t = L * (.25 + .5 * hash(seed, 40 + f));
      if (t < .7 || t > L - .7 || near(t) || inOther(xi + ux * t + nx * .5, zi + uz * t + nz * .5)) continue;
      const y = f * fh + .1;
      at(t, y + .3, .34, .78, .55, .28, 5);                      // casing
      at(t + .1, y + .3, .485, .42, .42, .012, 3);               // fan grille
      for (const a of [-.3, .3]) { at(t + a, y - .02, .25, .04, .04, .5, 1); at(t + a, y + .12, .02, .04, .3, .04, 1); } // bracket arms and wall plates
      at(t - .44, y + .45, .2, .04, .04, .3, 4);                 // pipes out of the side back to the wall
      at(t - .62, y + .45, .05, .36, .05, .05, 4);               // along the wall into the sleeve
      avoid.push([xi + ux * t, zi + uz * t]);
    }
    break;
  }
  return B.length ? B : null;
}

// a mirror spot at one end of an alley way: [x, z, yaw] or null. end/prev: the last two points (end is at the junction)
export function mirrorSpot(end, prev, w, cls, crossAt, free, seed) {
  const dx = end[0] - prev[0], dz = end[1] - prev[1], L = Math.hypot(dx, dz);
  if (L < 3 || hash(seed, 21) >= .5) return null;
  const ux = dx / L, uz = dz / L, X = crossAt(end[0] + ux * 1.5, end[1] + uz * 1.5, ux, uz);
  if (!X) return null;
  const back = X.w / 2 + .7, side = w / 2 + .35;
  for (const sd of hash(seed, 22) < .5 ? [1, -1] : [-1, 1]) {
    const x = end[0] - ux * back - uz * side * sd, z = end[1] - uz * back + ux * side * sd;
    if (cls(x, z, .15) < 9 || !free(x, z)) continue;
    // face back up the alley, turned 25 degrees toward the street the driver is about to enter
    return [x, z, Math.atan2(-ux, -uz) + sd * .44];
  }
  return null;
}

const merge = (THREE, parts) => {
  const P = [], C = [], I = [];
  for (const [g, rgb] of parts) {
    const g2 = g.index ? g.toNonIndexed() : g, p = g2.attributes.position.array, o = P.length / 3;
    for (let i = 0; i < p.length; i++) P.push(p[i]);
    for (let i = 0; i < p.length / 3; i++) C.push(...rgb), I.push(o + i);
    if (g2 !== g) g2.dispose();
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setIndex(I); g.computeVertexNormals();
  return g;
};
// convex mirror: local +z = the way the mirror faces, y up from the ground
function mirrorGeometry(THREE) {
  const parts = [], add = (g, rgb) => parts.push([g, rgb]);
  const post = new THREE.CylinderGeometry(.038, .042, 2.62, 6); post.translate(0, 1.31, 0); add(post, [.62, .63, .62]);
  for (const y of [.35, .75, 1.15]) { const b = new THREE.CylinderGeometry(.044, .044, .2, 6); b.translate(0, y, 0); add(b, [.95, .38, .05]); }
  const arm = new THREE.BoxGeometry(.05, .05, .2); arm.translate(0, 2.3, .08); add(arm, [.5, .5, .5]);
  const back = new THREE.CylinderGeometry(.4, .37, .09, 14); back.rotateX(Math.PI / 2); back.translate(0, 2.3, .2); add(back, [.95, .4, .06]);
  const face = new THREE.SphereGeometry(.62, 14, 3, 0, Math.PI * 2, 0, .62); face.rotateX(Math.PI / 2); face.translate(0, 2.3, -.27); add(face, [.78, .84, .9]);
  const hood = new THREE.CylinderGeometry(.43, .43, .1, 7, 1, true, -Math.PI / 2, Math.PI); hood.rotateX(Math.PI / 2); hood.rotateZ(Math.PI / 2); hood.translate(0, 2.3, .29); add(hood, [.95, .4, .06]);
  return merge(THREE, parts);
}

import { boxPool } from './box-pool.js';
export function createAlleyLife({ THREE }, scene) {
  const G = () => globalThis.__game, perR = new Map(), perM = new Map(), o3 = new THREE.Object3D(), col = new THREE.Color(), m4 = new THREE.Matrix4();
  const X = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3();
  const COL = [[.93, .76, .1], [.6, .62, .6], [.75, .12, .08], [.12, .13, .14], [.78, .79, .76], [.92, .92, .9]];
  let pipes = null, mirrors = null, key = '', dead = 0, colls = [], job = null, raf = 0;
  const PM = new Float32Array(MAXB * 16), PC = new Float32Array(MAXB * 3);
  const chunkKey = (tx, tz) => tx + ',' + tz;
  // per chunk: risers (box lists) and mirror spots, computed once in small steps (a dense chunk holds 1,500 buildings)
  function* compute(tx, tz) {
    const g = G(), st = g.streamer, coll = st.collider, H = g.heightAt;
    const cls = segGrid((a, b) => st.roadsOfChunk(a, b), tx, tz);
    const own = coll.byChunk.get(chunkKey(tx, tz)) || [], near = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const q of coll.byChunk.get(chunkKey(tx + a, tz + b)) || []) if (isBldg(q)) near.push(q);
    const BG = new Map();
    for (const q of near) for (let x = Math.floor(q.x0 / 20); x <= Math.floor(q.x1 / 20); x++) for (let z = Math.floor(q.z0 / 20); z <= Math.floor(q.z1 / 20); z++) (BG.get(x * 4099 + z) || BG.set(x * 4099 + z, []).get(x * 4099 + z)).push(q);
    const inB = (x, z, self) => (BG.get(Math.floor(x / 20) * 4099 + Math.floor(z / 20)) || []).some(q => q !== self && x > q.x0 && x < q.x1 && z > q.z0 && z < q.z1 && pip(x, z, q.pts));
    const R0 = [];
    let t0 = performance.now();
    for (const b of own) {
      if (performance.now() - t0 > 3) { yield; t0 = performance.now(); }
      if (!isBldg(b)) continue;
      const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, gy = H(cx, cz);
      if (!(gy > -1e4)) continue;
      const sd = Math.round(cx * 4) * 7919 + Math.round(cz * 4), B = riser(b.pts, gy, b.top, cls, (x, z) => inB(x, z, b), sd);
      if (B) { const y0 = Math.min(H(B[0][0], B[0][2]), gy); for (const q of B) q[1] += y0; R0.push([cx, cz, B]); }
      const K = wallKit(b.pts, b.top, gy, cls, (x, z) => inB(x, z, b), sd, B ? [[B[0][0], B[0][2]]] : []);
      if (K) { const y0 = Math.min(H(K[0][0], K[0][2]), gy); for (const q of K) q[1] += y0; R0.push([cx, cz, K]); }
    }
    yield;
    // alley mouths: ends of class 4 and 5 ways that meet another street (class 3 to 5) at a real angle
    const M0 = [], ways = [];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const w of st.roadsOfChunk(tx + a, tz + b) || []) if (!w.bridge && !w.ys && w.c <= 5) ways.push(w);
    const crossAt = (x, z, ux, uz) => { for (const w of ways) { if (w.c < 3) continue; const P = w.pts; for (let i = 0; i + 1 < P.length; i++) { const ax = P[i][0], az = P[i][1], bx = P[i + 1][0], bz = P[i + 1][1], l = Math.hypot(bx - ax, bz - az) || 1; if (Math.abs(((bx - ax) * ux + (bz - az) * uz) / l) < .64 && segD(x, z, ax, az, bx, bz) < (w.w || 4) / 2 + .5) return w; } } return null; };
    const free = (x, z) => !inB(x, z, null) && !coll.hits?.({ x, z }, .3);
    for (const w of st.roadsOfChunk(tx, tz) || []) {
      if (w.bridge || w.ys || !(w.c === 4 || w.c === 5) || w.pts.length < 2) continue;
      const P = w.pts, n = P.length;
      for (const [e, p] of [[P[0], P[1]], [P[n - 1], P[n - 2]]]) {
        if (e[0] < tx * 500 || e[0] >= tx * 500 + 500 || e[1] < tz * 500 || e[1] >= tz * 500 + 500) continue;
        const s = mirrorSpot(e, p, w.w || 4, cls, crossAt, free, Math.round(e[0] * 4) * 7919 + Math.round(e[1] * 4));
        if (s && !M0.some(q => (q[0] - s[0]) ** 2 + (q[1] - s[1]) ** 2 < 36)) M0.push(s);
      }
    }
    perR.set(chunkKey(tx, tz), R0); perM.set(chunkKey(tx, tz), M0);
  }
  function draw(px, pz) {
    const g = G(), coll = g.streamer.collider, ex = coll.extra, H = g.heightAt;
    for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    colls = [];
    if (!pipes) {
      pipes = boxPool(THREE, scene);
      mirrors = new THREE.InstancedMesh(mirrorGeometry(THREE), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .2 }), MAXM); mirrors.name = 'alley-mirrors'; mirrors.frustumCulled = false;
    }
    // street trees, lamps and bus shelters follow the player: a mirror post never stands in one
    const avoid = [];
    for (const t of g.streamer.boulevardTrees || []) avoid.push([t.x, t.z, 1.1]);
    for (const l of g.streetlights?.lamps || []) avoid.push([l.x, l.z, .6]);
    for (const s of g.busStops?.stops || []) avoid.push([s.x, s.z, 4]);
    // phones on the low tier draw the wall pieces only within 100 m (they are small; about 12 triangles each)
    const RR = forceLow || g.mobile?.lowSpecActive ? 100 : R;
    let n = 0, m = 0;
    for (let tx = Math.floor((px - RM) / 500); tx <= Math.floor((px + RM) / 500); tx++) for (let tz = Math.floor((pz - RM) / 500); tz <= Math.floor((pz + RM) / 500); tz++) {
      for (const [cx, cz, B] of perR.get(chunkKey(tx, tz)) || []) {
        if ((cx - px) ** 2 + (cz - pz) ** 2 > RR * RR || n + B.length > MAXB) continue;
        for (const [x, y, z, sx, sy, sz, c, ux, uz] of B) {
          // local x along the wall, z out of it (basis kept right handed so faces stay outward)
          Z.set(-uz, 0, ux); X.crossVectors(Y, Z);
          m4.makeBasis(X, Y, Z).scale(o3.scale.set(sx, sy, sz)).setPosition(x, y, z);
          m4.toArray(PM, n * 16); PC.set(COL[c], n * 3); n++;
        }
      }
      for (const [x, z, yaw] of perM.get(chunkKey(tx, tz)) || []) {
        if ((x - px) ** 2 + (z - pz) ** 2 > RM * RM || m >= MAXM || avoid.some(([ax, az, r]) => (ax - x) ** 2 + (az - z) ** 2 < r * r)) continue;
        const y = H(x, z);
        o3.position.set(x, y - .03, z); o3.rotation.set(0, yaw, 0); o3.scale.set(1, 1, 1); o3.updateMatrix();
        mirrors.setMatrixAt(m++, o3.matrix);
        const h = .1, pts = new Float32Array([x - h, z - h, x + h, z - h, x + h, z + h, x - h, z + h]);
        colls.push({ pts, x0: x - h, z0: z - h, x1: x + h, z1: z + h, top: y + 2.7, amirror: 1 });
      }
    }
    if (colls.length) ex.push(...colls);
    pipes.set('alley-life', PM, PC, n);
    for (const [mesh, c] of [[mirrors, m]]) {
      mesh.count = c; mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      // drawn only when some of it can be in view: the sphere around this rebuild's instances (same pixels, one draw call less when it is all behind the camera)
      if (c) { mesh.computeBoundingSphere(); mesh.frustumCulled = true; }
      if (c && !mesh.parent) scene.add(mesh); else if (!c && mesh.parent) mesh.removeFromParent();
    }
  }
  // work through the chunks in range a few ms per frame, then draw
  function pump() {
    raf = 0;
    if (dead || !job) return;
    const t0 = performance.now();
    while (performance.now() - t0 < 4) { const r = job.it.next(); if (r.done) { job = null; break; } }
    if (job) raf = requestAnimationFrame(pump);
  }
  function* plan(px, pz) {
    const st = G().streamer;
    for (let tx = Math.floor((px - RM) / 500); tx <= Math.floor((px + RM) / 500); tx++) for (let tz = Math.floor((pz - RM) / 500); tz <= Math.floor((pz + RM) / 500); tz++) {
      const k = chunkKey(tx, tz);
      if (perR.has(k) || !st.isChunkLoaded?.(tx, tz)) continue;
      if (!st.collider.byChunk.get(k)) continue;
      yield* compute(tx, tz);
    }
    draw(px, pz);
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos, st = g?.streamer;
    if (!P || !st?.roadsOfChunk || !st.collider?.byChunk || !g.heightAt) return;
    // forget chunks that were unloaded (their collider list is gone), so a rebuilt chunk is computed again
    for (const k of perR.keys()) { const [a, b] = k.split(',').map(Number); if (!st.isChunkLoaded?.(a, b)) { perR.delete(k); perM.delete(k); } }
    const k = Math.round(P.x / 40) + ',' + Math.round(P.z / 40) + ',' + (st.committedCount >> 3);
    if (k === key || job) return;
    key = k;
    job = { it: plan(P.x, P.z) };
    if (!raf) raf = requestAnimationFrame(pump);
  }, 1000);
  return {
    get count() { return [pipes?.count || 0, mirrors?.count || 0]; }, // pipes: the shared box pool total
    dispose() {
      dead = 1; clearInterval(tick); cancelAnimationFrame(raf);
      const ex = G()?.streamer?.collider?.extra;
      if (ex) for (const c of colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
      if (pipes) { pipes.clear('alley-life'); pipes.release(); }
      for (const m of [mirrors]) if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
    },
  };
}
