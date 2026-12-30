// The twin towers and the spire of the red brick church behind Bongcheon-ro, north of Seoul Nat'l Univ. station, which a plain box
//   cannot show. (Gwanak Weverpolis beside the crossing is a model of its own: scripts/lib/gwanak-weverpolis.mjs.)
//   Seen in a photograph, never stored (Wikimedia Commons, 2026-12-23): Seoul National University Station Intersection and Bongcheon-ro
//   Intersection and Gwanak-ro (fitted to the map). Walls: outline of the game's building -5_18/307 (OpenStreetMap contributors, ODbL).
//   Estimates: every size here (read off the photograph, about 4 m for the spire).
//   Drawing: one mesh (+1 draw call within SHOW metres, no shadow pass). Out of the main bundle (loaded by area-streets.js).
export const SHOW = 700, MID = [-2021, 9313];
// church: middle of each tower, half width, top of the brick, top of the spire (0 = none); yaw of its front
export const TOWERS = [[-2018.2, 9315, 2.1, 26.5, 45], [-2024.1, 9310.3, 2, 25.5, 0]], CHURCH_YAW = .7;
const lin = h => [h >> 16, h >> 8 & 255, h & 255].map(v => (v / 255) ** 2.2);
const BRICK = lin(0x7a5040), SLATE = lin(0x4c4a4a);

// ground(x, z) -> height. Returns plain arrays: position, normal, colour
export function parts(ground) {
  const P = [], N = [], C = [];
  const tri = (a, b, c, n, col) => [a, b, c].forEach(p => { P.push(...p); N.push(...n); C.push(...col); });
  const quad = (a, b, c, d, n, col) => { tri(a, b, c, n, col); tri(a, c, d, n, col); };
  // prism or pyramid with a square plan turned by yaw
  const tower = (x, z, r, y0, y1, r1, yaw, col) => {
    const q = (k, rr) => { const a = yaw + Math.PI / 4 + k * Math.PI / 2; return [x + Math.cos(a) * rr * Math.SQRT2, z + Math.sin(a) * rr * Math.SQRT2]; };
    for (let k = 0; k < 4; k++) {
      const [ax, az] = q(k + 1, r), [bx, bz] = q(k, r), [cx, cz] = q(k, r1), [dx, dz] = q(k + 1, r1), m = yaw + Math.PI / 2 * (k + 1), H = y1 - y0, s = Math.hypot(H, r - r1), n = [Math.cos(m) * H / s, (r - r1) / s, Math.sin(m) * H / s];
      if (r1 > .05) quad([ax, y0, az], [bx, y0, bz], [cx, y1, cz], [dx, y1, dz], n, col); else tri([ax, y0, az], [bx, y0, bz], [x, y1, z], n, col);
    }
    if (r1 > .05) { const [a, b, c, d] = [0, 1, 2, 3].map(k => { const [u, v] = q(k, r1); return [u, y1, v]; }); quad(d, c, b, a, [0, 1, 0], col); }
  };
  const cb = ground(-2010, 9300);
  for (const [x, z, r, top, spire] of TOWERS) {
    tower(x, z, r, cb, cb + top - 1.2, r, CHURCH_YAW, BRICK); tower(x, z, r + .25, cb + top - 1.2, cb + top, r + .25, CHURCH_YAW, SLATE);
    if (!spire) { tower(x, z, r, cb + top, cb + top + 2, 0, CHURCH_YAW, SLATE); continue; }
    tower(x, z, r * .82, cb + top, cb + spire, 0, CHURCH_YAW, SLATE);
    for (const k of [0, 1, 2, 3]) { const a = CHURCH_YAW + Math.PI / 4 + k * Math.PI / 2; tower(x + Math.cos(a) * r * 1.15, z + Math.sin(a) * r * 1.15, .4, cb + top, cb + top + 3.6, 0, CHURCH_YAW, SLATE); }
  }
  return { P, N, C, tris: P.length / 9 };
}

export function createSnuNorth({ THREE }, scene) {
  const G = () => globalThis.__game;
  let mesh = null, dead = false, away = 0;
  function build(g) {
    const { P, N, C } = parts(g.heightAt), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N.map(v => Math.round(v * 127))), 3, true));
    geo.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(C.map(v => Math.round(v * 65535))), 3, true));
    geo.computeBoundingSphere();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0, envMapIntensity: .6 });
    mesh = new THREE.Mesh(geo, m); mesh.name = 'snu-north'; mesh.receiveShadow = true; scene.add(mesh);
  }
  const drop = () => { if (!mesh) return; mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh = null; };
  const tick = setInterval(() => {
    const g = G(), p = g?.st?.pos;
    if (dead || !p || !g.heightAt) return;
    const near = Math.hypot(p.x - MID[0], p.z - MID[1]) < SHOW;
    if (!near) { if (mesh) { mesh.visible = false; if (++away > 45) drop(); } return; }
    away = 0;
    // the walls must be there first: towers without their church would stand alone
    if (!mesh) { if (!g.streamer?.isChunkLoaded?.(-5, 18)) return; build(g); }
    mesh.visible = true;
  }, 1000);
  return { get mesh() { return mesh; }, dispose() { dead = true; clearInterval(tick); drop(); } };
}
