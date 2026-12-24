// What somebody in the street who is no citizen of the list says (drivers after a crash, shopkeepers): one line of text over the head.
// bubble(o, at): o.say is the line, at { x, y, z } the place in the world, null takes it away.
const { abs } = Math;
export function createBubble(G = () => globalThis.__game || {}) {
  const D = globalThis.document;
  return function bubble(o, at) {
    if (!at) { if (o.el) { o.el.remove(); o.el = null; } return; }
    const cam = G().camera; if (!D?.body || !cam) return;
    const v = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements, X = v[0] * at.x + v[4] * at.y + v[8] * at.z + v[12], Y = v[1] * at.x + v[5] * at.y + v[9] * at.z + v[13], Z = v[2] * at.x + v[6] * at.y + v[10] * at.z + v[14];
    if (!o.el) {
      o.el = D.createElement('div'); o.el.className = 'street-say';
      o.el.style.cssText = 'position:fixed;left:0;z-index:45;pointer-events:none;padding:5px 10px;border-radius:12px;background:#fff;color:#111;font:600 14px/1.3 system-ui,sans-serif;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.35)';
      D.body.append(o.el);
    }
    if (o.elT !== o.say) { o.elT = o.say; o.el.textContent = o.say; } // public/i18n translates it in place
    const x = p[0] * X / -Z, y = p[5] * Y / -Z, on = Z < -.5 && abs(x) < 1.1 && abs(y) < 1.2;
    o.el.style.display = on ? 'block' : 'none'; if (!on) return;
    o.el.style.transform = `translate(clamp(6px, calc(${((x + 1) * 50).toFixed(2)}vw - 50%), calc(100vw - 100% - 6px)), -100%)`;
    o.el.style.top = `clamp(min(150px, 40vh), ${((1 - y) * 50).toFixed(2)}%, max(48vh, 100vh - 208px))`;
  }
}
