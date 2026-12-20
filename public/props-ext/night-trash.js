// Night rubbish at shop fronts (종량제 봉투 내놓기): in Seoul, shops and houses put their volume-rate rubbish bags, clear recycling
//   bags, tied cardboard and restaurant food waste bins out on the pavement in the evening, and the district crews collect them
//   overnight, street by street. A late walk past closed shops looks like that; by morning the pavement is clear again.
//   Who: the real shops of the chunk (streamer.shopsAt, the same POIs as the shop signs). Food places (category 0) put out bags and
//   often a food waste bin, shops (1) bags and cardboard, other trades sometimes one bag. Which shop puts rubbish out on a given night,
//   the pile and its times are estimates (hash per shop and day): out between 20:00 and 23:30 (food places later, after closing),
//   collected between 00:30 and 05:30. Most districts ask for rubbish out after sunset and collect overnight; the exact hours vary by
//   district and are not modelled. Bag colours are plain (no district print or logo).
//   Where: the pavement point nearest the shop (collider sidewalk, outside buildings), piles at least 1.6 m apart.
//   Drawing: 3 instanced meshes (bags, cardboard, food bins), only within 230 m and only while some pile is out (+0 draw calls by day).
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js), it follows the player and the game clock by itself.
const R = 230, MAX = { bag: 900, box: 260, bin: 260 };

// deterministic 0..1
export const hash = (a, b) => { let h = (Math.imul(a | 0, 374761393) + Math.imul(b | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// [out hour, collected hour] for a shop on a night, or null when it puts nothing out
export function pileTimes(cat, seed, day) {
  const p = cat === 0 ? .7 : cat === 1 ? .55 : .2;
  if (hash(seed, day * 7 + 1) >= p) return null;
  const out = cat === 0 ? 21.5 + 2 * hash(seed, day * 7 + 2) : 20 + 2.5 * hash(seed, day * 7 + 2);
  return [out, .5 + 5 * hash(seed, day * 7 + 3)];
}
// is the pile on the pavement at hour h (0..24)? A night runs from noon to noon: the "day" of 01:00 is the evening before.
export const nightOf = (dayNo, h) => h < 12 ? dayNo - 1 : dayNo;
export const isOut = (t, h) => !!t && (h >= 12 ? h >= t[0] : h < t[1]);

// what one pile holds: bags [[dx, dz, scale, clear?]], cardboard, food bin
export function pileOf(cat, seed) {
  const r = k => hash(seed, 97 + k), bags = [], n = cat === 0 ? 1 + Math.floor(r(1) * 3) : cat === 1 ? 1 + Math.floor(r(1) * 2) : 1;
  for (let i = 0; i < n; i++) bags.push([(i - (n - 1) / 2) * .5 + (r(2 + i) - .5) * .15, (r(6 + i) - .5) * .25, .75 + .45 * r(10 + i), r(14 + i) < .25]);
  return { bags, box: cat === 1 && r(20) < .6, bin: cat === 0 && r(21) < .55 };
}

function merge(THREE, parts) {
  const P = [], I = [];
  for (const g of parts) {
    const p = g.attributes.position.array, o = P.length / 3;
    for (let i = 0; i < p.length; i++) P.push(p[i]);
    const idx = g.index ? g.index.array : [...Array(p.length / 3).keys()];
    for (let i = 0; i < idx.length; i++) I.push(idx[i] + o);
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setIndex(I);
  g.computeVertexNormals();
  return g;
}
// a full bag: a soft lump, flat where it sits, gathered into a tied neck. Local y = 0 on the ground, about 0.45 m wide.
function bagGeometry(THREE) {
  const body = new THREE.SphereGeometry(.24, 14, 10), p = body.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const lump = 1 + .1 * Math.sin(x * 23 + z * 7) * Math.cos(y * 19 - z * 11) + .06 * Math.sin(z * 31 + y * 5);
    x *= lump * 1.05; z *= lump * .9; y = y < -.12 ? -.12 - (y + .12) * .25 : y;
    const top = Math.max(0, y - .12) / .12;
    x *= 1 - .55 * top; z *= 1 - .55 * top;
    p.setXYZ(i, x, y + .15, z);
  }
  const knot = new THREE.SphereGeometry(.045, 8, 6);
  knot.translate(0, .41, 0);
  const ear = new THREE.SphereGeometry(.035, 6, 4);
  ear.scale(1.6, .7, .8); ear.translate(.05, .44, 0);
  return merge(THREE, [body, knot, ear]);
}
// flattened boxes tied in a stack
function boxGeometry(THREE) {
  const parts = [];
  for (let i = 0; i < 4; i++) { const b = new THREE.BoxGeometry(.72 - i * .03, .05, .52 - i * .02); b.rotateY((i % 2 ? 1 : -1) * .05 * i); b.translate(0, .025 + i * .05, 0); parts.push(b); }
  const strap = new THREE.BoxGeometry(.02, .215, .54); strap.translate(.15, .105, 0); parts.push(strap);
  const strap2 = new THREE.BoxGeometry(.02, .215, .54); strap2.translate(-.15, .105, 0); parts.push(strap2);
  return merge(THREE, parts);
}
// a lidded food waste bin, about 45 cm tall
function binGeometry(THREE) {
  const body = new THREE.CylinderGeometry(.19, .16, .4, 14); body.translate(0, .2, 0);
  const lid = new THREE.CylinderGeometry(.205, .205, .05, 14); lid.translate(0, .425, 0);
  const grip = new THREE.BoxGeometry(.16, .03, .05); grip.translate(0, .46, -.08);
  return merge(THREE, [body, lid, grip]);
}

export function createNightTrash({ THREE }, scene) {
  const G = () => globalThis.__game, shops = new Map(), meshes = {}, o3 = new THREE.Object3D(), col = new THREE.Color();
  let key = '', dead = 0, built = false;
  const mk = (name, geo, rough) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ roughness: rough, metalness: 0 }), MAX[name]);
    m.name = 'night-trash-' + name; m.count = 0; m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true;
    return m;
  };
  const ensure = () => {
    if (built) return;
    built = true;
    meshes.bag = mk('bag', bagGeometry(THREE), .42);
    meshes.box = mk('box', boxGeometry(THREE), .9);
    meshes.bin = mk('bin', binGeometry(THREE), .55);
  };
  const hourNow = () => { const g = G(), o = +g?.hour; if (o >= 0) return o % 24; const c = g?.clockH?.(); return Number.isFinite(c) ? c : 12; };
  const dayNo = () => Math.floor((Date.now() + 9 * 36e5) / 864e5);
  // shop list of a chunk, fetched once
  const chunkShops = (tx, tz) => {
    const k = tx + ',' + tz;
    if (!shops.has(k)) { shops.set(k, null); Promise.resolve(G()?.streamer?.shopsAt?.(tx, tz)).then(a => { shops.set(k, a || []); key = ''; }, () => shops.set(k, [])); }
    return shops.get(k);
  };
  // pavement spot for a shop point: nearest collider pavement outside buildings, within 14 m
  const spot = (coll, x, z) => {
    for (const r of [0, 1.5, 3, 4.5, 6, 8, 10, 12, 14]) for (let a = 0, n = r ? Math.ceil(r * 2.2) : 1; a < n; a++) {
      const px = x + Math.cos(a / n * 6.2832) * r, pz = z + Math.sin(a / n * 6.2832) * r, y = coll.sidewalkAt(px, pz);
      if (!(y > -1e8) || coll.kindAt?.(px, pz) !== 2 || coll.push?.({ x: px, z: pz }, .45, y)) continue;
      return [px, y, pz];
    }
    return null;
  };
  function rebuild(px, pz, h) {
    const g = G(), coll = g?.streamer?.collider;
    if (!coll?.sidewalkAt) return false;
    const day = nightOf(dayNo(), h), piles = [], n = { bag: 0, box: 0, bin: 0 };
    let cold = false;
    const tx0 = Math.floor((px - R) / 500), tx1 = Math.floor((px + R) / 500), tz0 = Math.floor((pz - R) / 500), tz1 = Math.floor((pz + R) / 500);
    for (let tx = tx0; tx <= tx1; tx++) for (let tz = tz0; tz <= tz1; tz++) {
      for (const s of chunkShops(tx, tz) || []) {
        const [x, z, , cat] = s;
        if ((x - px) ** 2 + (z - pz) ** 2 > R * R || cat > 5) continue;
        const seed = Math.round(x * 10) * 7919 + Math.round(z * 10);
        if (!isOut(pileTimes(cat, seed, day), h)) continue;
        // the collider builds its road cells on demand: warm them a little per tick, try the rest next tick
        if (coll.warmAt && coll.warmAt(x, z, .3) === false) { cold = true; continue; }
        const at = spot(coll, x, z);
        if (!at || piles.some(q => (q[0] - at[0]) ** 2 + (q[2] - at[2]) ** 2 < 2.56)) continue;
        piles.push(at);
        const { bags, box, bin } = pileOf(cat, seed), yaw = hash(seed, 5) * 6.2832, c = Math.cos(yaw), si = Math.sin(yaw);
        const put = (name, dx, dz, sc, sy, rot, rgb) => {
          const m = meshes[name];
          if (n[name] >= MAX[name]) return;
          const x2 = at[0] + dx * c - dz * si, z2 = at[2] + dx * si + dz * c, y = coll.sidewalkAt(x2, z2);
          o3.position.set(x2, (y > -1e8 ? y : at[1]) - .01, z2); o3.rotation.set(0, yaw + rot, 0); o3.scale.set(sc, sc * sy, sc); o3.updateMatrix();
          m.setMatrixAt(n[name], o3.matrix); m.setColorAt(n[name], col.setRGB(...rgb)); n[name]++;
        };
        bags.forEach(([dx, dz, sc, clear], i) => {
          const t = hash(seed, 40 + i);
          // volume-rate bags: off-white to pale tint; recycling: clear, blue-grey from what is inside
          const rgb = clear ? [.5 + .1 * t, .56 + .1 * t, .62 + .08 * t] : [.82 + .1 * t, .8 + .1 * t, .74 + .12 * (1 - t)];
          put('bag', dx, dz, sc, .85 + .3 * hash(seed, 50 + i), t * 6, rgb);
        });
        if (box) put('box', 0, -.55, 1, 1, .2 * hash(seed, 61), [.48, .36, .23]);
        if (bin) put('bin', .55, -.2, 1, 1, hash(seed, 62) * 6, hash(seed, 63) < .5 ? [.85, .62, .12] : [.28, .45, .32]);
      }
    }
    for (const [name, m] of Object.entries(meshes)) {
      m.count = n[name];
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      if (m.count && !m.parent) scene.add(m); else if (!m.count && m.parent) m.removeFromParent();
    }
    return !cold;
  }
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos;
    if (!P) return;
    const h = hourNow();
    // by day nothing is out: skip all work (the first evening tick builds the meshes)
    if (h >= 6 && h < 19.9) { if (key !== 'day') { key = 'day'; for (const m of Object.values(meshes)) m.removeFromParent(); } return; }
    const k = Math.round(P.x / 60) + ',' + Math.round(P.z / 60) + ',' + Math.round(h * 10) + ',' + (g.streamer?.committedCount >> 3);
    if (k === key) return;
    key = k;
    ensure();
    if (!rebuild(P.x, P.z, h)) key = '';
  }, 1000);
  return {
    update() {},
    dispose() {
      dead = 1; clearInterval(tick);
      for (const m of Object.values(meshes)) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
    },
  };
}
