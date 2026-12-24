// The glass door of a shop front swings when somebody goes through it (shopkeeper.js).
// The door is an instance that is drawn anyway (props/shop-fronts.js); only its matrix turns about the hinge, so nothing is stored. The
// pane is the exception: a shut door shows the glass that the wall shader paints, so while it stands open it carries a pane of its own.
// It opens outward, as doors on a way out do. How fast a closer pulls it to is an estimate.
import { touch } from '../app-ext/prop-levels.js';
const { sin, cos, hypot, abs, min, max } = Math;
export const HINGE = .43, HANDLE = -.3435, FRAMED = 'shop-fronts', FRAMELESS = 'shop-fronts-11', WIDE = 1.45;          // m along the door from its middle (props/shop-alley-shapes.js), the two meshes, how far it opens

export function createShopDoor({ THREE, G = () => globalThis.__game || {} }) {
  let d = null, pane = null;
  const mesh = name => G().scene?.children.find(o => o.name === name);
  const same = (e, k, m) => abs(e[k + 12] - m[12]) < 1e-3 && abs(e[k + 14] - m[14]) < 1e-3;
  // the door nearest to a place on a wall that faces (nx, nz), or null
  function find(x, z, nx, nz, r = .8) {
    let best = null, bd = r; for (const name of [FRAMED, FRAMELESS]) {
      const m = mesh(name), e = m?.instanceMatrix?.array; if (!e) continue; const flip = name === FRAMED ? -1 : 1;          // the first mesh also holds shutter boxes; a door is the mirrored one
      for (let i = 0; i < m.count; i++) { const k = i * 16, w = hypot(e[k + 12] - x, e[k + 14] - z); if (w >= bd) continue; const rx = e[k], rz = e[k + 2], ox = e[k + 8] * flip, oz = e[k + 10] * flip; if (rx * oz - rz * ox < .5 || ox * nx + oz * nz < .9) continue; bd = w; best = { m, i, flip, rx, rz, nx: ox, nz: oz, base: e.slice(k, k + 16), last: null, t: 0, v: 0, tall: e[k + 5], bare: name === FRAMELESS }; }
    }
    return best;
  }
  function write(t) {
    let e = d.m.instanceMatrix.array, k = d.i * 16; if (d.i >= d.m.count || !same(e, k, d.last || d.base) && !same(e, k, d.base)) { let j = 0; while (j < d.m.count && !same(e, j * 16, d.base)) j++; if (j >= d.m.count) return false; d.i = j; k = j * 16; }          // the street was laid out anew
    const { base: b, rx, rz, nx, nz } = d, c = cos(t), s = sin(t), X = rx * c - nx * s, Z = rz * c - nz * s, U = nx * c + rx * s, W = nz * c + rz * s, M = d.last ||= new Float32Array(16); M.set(b);
    M[0] = X; M[2] = Z; M[8] = U * d.flip; M[10] = W * d.flip; M[12] = b[12] + (rx - X) * HINGE + (nx - U) * .03; M[14] = b[14] + (rz - Z) * HINGE + (nz - W) * .03; d.X = X; d.Z = Z; d.U = U; d.W = W; if (!t) M.set(b);
    e.set(M, k); touch(d.m.instanceMatrix, d.i); return true;
  }
  function glass(t) {
    if (t < .02) { if (pane) pane.visible = false; return; }
    if (!pane) { pane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0x9db4b6, transparent: true, opacity: .15, side: 2, depthWrite: false })); pane.name = 'shop-door-pane'; pane.raycast = () => {}; G().scene.add(pane); }
    const w = d.bare ? .87 : .8, h = (d.bare ? 1.865 : 1.8) * d.tall, M = d.last; pane.visible = true; pane.matrixAutoUpdate = false; pane.matrix.set(d.X * w, 0, d.U, M[12] + d.U * .025, 0, h, 0, M[13] + (d.bare ? 1.08 : 1.1) * d.tall, d.Z * w, 0, d.W, M[14] + d.W * .025, 0, 0, 0, 1); pane.matrixWorldNeedsUpdate = true;
  }
  function shut() { if (d) { if (d.t) write(0); d = null; } if (pane) { pane.removeFromParent(); pane.geometry.dispose(); pane.material.dispose(); pane = null; } }
  return {
    find, shut, get known() { return mesh(FRAMED)?.count > 0; }, get open() { return d ? d.t : 0; },
    take(x, z, nx, nz) { shut(); d = find(x, z, nx, nz); if (d) write(0); return !!d; },
    // Turned by somebody's hand towards `to`, or left to its closer (to = 0), which slows down near the frame
    swing(to, dt) {
      if (!d) return 0; const by = to > d.t ? min(to - d.t, 2.6 * dt) : -min(d.t - to, (.25 + 1.1 * min(1, d.t)) * dt); if (abs(by) > 1e-5) { d.t = max(0, d.t + by); if (d.t < 2e-3 && !to) { d.t = 0; globalThis.__koopSfx?.cue?.('hit_prop', .06, d.base[12], d.base[14], { rate: .7 }); } if (!write(d.t)) { d = null; if (pane) pane.visible = false; return 0; } glass(d.t); } return d.t;
    },
    // Its handle: outside, or the same bar from the inside. It is a long bar, taken at the height that suits whoever stands at height y
    handle(out, y) { if (!d) return null; const M = d.last, o = out ? .092 : -.02; return { x: M[12] + d.X * HANDLE + d.U * o, y: M[13] + d.tall * 1.08 + max(-.28 * d.tall, min((d.bare ? .48 : .3) * d.tall, (y ?? M[13]) - M[13])), z: M[14] + d.Z * HANDLE + d.W * o }; },
    // Somebody at (x, z) stands where the leaf would come: it waits for them
    inWay(x, z, r = 1.2) { if (!d) return false; const b = d.base, off = (x - b[12]) * d.nx + (z - b[14]) * d.nz; return off > -.3 && hypot(b[12] + d.rx * HINGE - x, b[14] + d.rz * HINGE - z) < r; },
    // A place before the door: `along` metres from its middle towards the handle, `off` metres from the wall
    at(along, off) { const b = d.base; return { x: b[12] - d.rx * along + d.nx * off, z: b[14] - d.rz * along + d.nz * off }; },
  };
}
