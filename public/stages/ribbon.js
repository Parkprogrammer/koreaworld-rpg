// Streamers of the whirling hats and the ropes of the tightrope: narrow bands whose points are worked out anew in each frame. The second draw call of a yard.
//   A streamer trails behind the bead on the hat: a point s metres along it is where the bead pointed s / SPEED seconds ago.
//   ESTIMATED: lengths (1.6 m on a common hat, 9 m for the "twelve spans"), widths, SPEED and how the band waves.
const { PI, sin, cos, max, min, hypot } = Math, TAU = 2 * PI;
export const LONG = 9, SHORT = 1.6;
const SEGMENTS = 22, LONG_SEGMENTS = 64;

/** Angle of the bead round the hat after k main beats. round: always one way, once a beat; both: to one side, then to the other; long: once in two beats */
export function spin(kind, k) {
  if (kind === 'both') return PI * 1.15 * sin(k * PI / 2 + .6) * 1.25;
  return kind === 'long' ? k * PI : k * TAU;
}
/** A point of the band s metres from the hat, relative to the bead; b: main beats in a second. Writes x, y, z into out */
export function trail(kind, k, s, length, b, out) {
  const long = kind === 'long', u = s / length;
  const lag = long ? u * 1.45 : u * .78, a = spin(kind, k - lag), r = long ? .25 + 2.5 * min(1, u * 2.2) * (1 - .25 * u) : .06 + s * .52 * (1 - .22 * u);
  // the plane in which it goes round tips to and fro, so that the long one sweeps from the ground up over the head
  const tip = long ? .5 * sin(k * PI / 4) : .1;
  out[0] = sin(a) * r;
  out[2] = cos(a) * r;
  out[1] = (long ? .25 - .55 * u : .1 * sin(u * 5 - k * TAU * .5)) * min(1, u * 5) + sin(a + k * .4) * r * tip + .03 * b * sin(u * 14 - k * 9) * u;
  return out;
}

/** bands: how many streamers there may be; rope: also two spans and two stays of the tightrope */
export function createRibbons(THREE, bands, long, rope) {
  const parts = [];
  let n = 0;
  const part = (segments, colour, width) => { parts.push({ first: n, segments, width }); const p = parts.at(-1); p.colour = colour; n += (segments + 1) * 2; return p; };
  const streamers = Array.from({ length: bands }, (_, i) => part(long && !i ? LONG_SEGMENTS : SEGMENTS, 0xf6f3ea, long && !i ? .05 : .035));
  // a rope is two bands that cross
  const spans = rope ? [0, 1, 2, 3].map(i => part(1, i < 2 ? 0xcdb27a : 0xbfa56e, .034)).concat([0, 1, 2, 3].map(i => part(1, i < 2 ? 0xcdb27a : 0xbfa56e, .034))) : [];
  const P = new Float32Array(n * 3), N = new Int8Array(n * 3), C = new Uint8Array(n * 3), I = [], c = new THREE.Color();
  for (const p of parts) {
    c.setHex(p.colour);
    for (let i = 0; i <= p.segments; i++) for (let j = 0; j < 2; j++) { const v = (p.first + i * 2 + j) * 3; C[v] = c.r * 255; C[v + 1] = c.g * 255; C[v + 2] = c.b * 255; N[v + 1] = 127; }
    for (let i = 0; i < p.segments; i++) { const a = p.first + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry(), place = new THREE.BufferAttribute(P, 3);
  place.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('position', place);
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 3, true));
  geo.setIndex(I);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 16);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .8, emissive: 0x7d786c }));
  // thin paper lets the light through: the side away from the sun is not dark
  mesh.name = 'stage-ribbons';
  mesh.raycast = () => {};
  const at = [0, 0, 0], next = [0, 0, 0];
  const put = (v, x, y, z) => { P[v * 3] = x; P[v * 3 + 1] = y; P[v * 3 + 2] = z; };
  const fold = (p, x, y, z) => { for (let i = 0; i < (p.segments + 1) * 2; i++) put(p.first + i, x, y, z); };
  function straight(i, ax, ay, az, bx, by, bz) {
    const w = spans[i].width / 2, dx = bx - ax, dz = bz - az, l = max(.001, hypot(dx, dz));
    let v = spans[i].first;
    put(v, ax, ay + w, az); put(v + 1, ax, ay - w, az); put(v + 2, bx, by + w, bz); put(v + 3, bx, by - w, bz);
    v = spans[i + 4].first;
    const sx = -dz / l * w, sz = dx / l * w;
    put(v, ax + sx, ay, az + sz); put(v + 1, ax - sx, ay, az - sz); put(v + 2, bx + sx, by, bz + sz); put(v + 3, bx - sx, by, bz - sz);
  }
  return {
    mesh, streamers: streamers.length, straight,
    /** streamer i from the bead at (x, y, z), seconds a main beat takes: 1 / b. floor: height of the ground */
    streamer(i, x, y, z, kind, k, b, floor) {
      const p = streamers[i], length = kind === 'long' ? LONG : SHORT;
      trail(kind, k, 0, length, b, at);
      for (let q = 0; q <= p.segments; q++) {
        const s = q / p.segments * length;
        trail(kind, k, s + length / p.segments, length, b, next);
        // the band lies across the way it runs, half upright
        const dx = next[0] - at[0], dz = next[2] - at[2], l = max(.001, hypot(dx, dz)), w = p.width / 2, v = p.first + q * 2, h = max(floor + .03, y + at[1]);
        put(v, x + at[0] - dz / l * w * .6, h + w * .8, z + at[2] + dx / l * w * .6);
        put(v + 1, x + at[0] + dz / l * w * .6, h - w * .8, z + at[2] - dx / l * w * .6);
        at[0] = next[0]; at[1] = next[1]; at[2] = next[2];
      }
    },
    hide(i) { fold(streamers[i], 0, -5, 0); },
    /** night: 0 to 1 */
    dim(night) { mesh.material.emissiveIntensity = 1 - .85 * night; },
    flush() { place.needsUpdate = true; },
  };
}
