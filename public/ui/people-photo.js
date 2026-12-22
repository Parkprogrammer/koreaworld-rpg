// Still pictures of the realistic people: citizen portraits, the ID photo and the wardrobe's thumbnails. One light and one
// lens for all of them, so a person looks the same on every screen.
import { readTarget } from './read-target.js';

const LIGHTS = [[-1.5, 1.7, 2.6, 0xfff1e2, 1.6], [2.6, .8, 1.6, 0xe6efff, .5], [2.2, 2.4, -2.8, 0xfff0dc, .6], [-2.6, 1.6, -2.4, 0xdce8ff, .5]];          // key, fill, two from behind for the hair
// view: how many metres of an ordinary grown-up the picture is high, and where the eyes sit in it (0 bottom, 1 top)
export const VIEWS = { eyes: { high: .074, at: .5, look: 0 }, face: { high: .36, at: .565, yaw: .2 }, id: { high: .43, at: .6 }, half: { high: .96, at: .835, yaw: .3 }, full: { high: 1.92, at: .885, yaw: .24 } };

export function lightRoom(T, scene, k = 1) {
  scene.add(new T.HemisphereLight(0xf7f8ff, 0xb9aea6, 1.75 * k));
  for (const [x, y, z, colour, strength] of LIGHTS) { const l = new T.DirectionalLight(colour, strength * k); l.position.set(x, y, z); scene.add(l); }
}

// The highest point of hair and hat, metres above the eyes. A sample of the points is enough to frame a picture.
function crown(T, person, eyes) {
  const v = new T.Vector3(); let top = eyes.y + .1;
  person.group.traverse(o => { if (!o.isSkinnedMesh || !/^(hair|props|worn)/.test(o.name)) return; const n = o.geometry.attributes.position.count; for (let i = 0; i < n; i += Math.max(1, n >> 9)) { o.getVertexPosition(i, v).applyMatrix4(o.matrixWorld); if (v.y > top) top = v.y; } });
  return top - eyes.y;
}

// actor: what stage.solo() or makeDouble(raw, { alone: true }) gives. It must not be in the game's scene.
export function photograph(T, renderer, actor, canvas, { view = 'half', background = null, yaw = VIEWS[view].yaw || 0 } = {}) {
  const V = VIEWS[view], width = canvas.width, height = canvas.height, ctx = canvas.getContext('2d'); if (!ctx || !width || !height) return null;
  const scene = new T.Scene(), obj = actor.obj, was = { parent: obj.parent, yaw: obj.rotation.y, at: obj.position.clone(), seen: obj.visible }, image = ctx.createImageData(width, height);
  const old = renderer.getRenderTarget(), clear = renderer.getClearColor(new T.Color()), alpha = renderer.getClearAlpha(), auto = renderer.autoClear;
  // four samples a pixel each way: strands of hair are thinner than a pixel
  const k = width * height > 3e5 ? 2 : 3, W = width * k, H = height * k, target = new T.WebGLRenderTarget(W, H, { colorSpace: T.SRGBColorSpace });
  try {
    lightRoom(T, scene); if (background != null) scene.background = new T.Color(background); scene.add(obj); obj.visible = true; obj.position.set(0, 0, 0); obj.rotation.y = yaw; obj.updateMatrixWorld(true);
    const eyes = new T.Box3().setFromObject(actor.person.group.getObjectByName('eyes'), true).getCenter(new T.Vector3()), size = Math.max(.62, (actor.look.height || 1.65) / 1.68);
    const small = view === 'full' || view === 'half' ? size : .5 + .5 * size, over = view === 'eyes' ? 0 : crown(T, actor.person, eyes), high = Math.max(V.high * small, (over + .02) / (1 - V.at));
    const cam = new T.PerspectiveCamera(view === 'full' ? 14 : 17, width / height, .05, 40), away = high / 2 / Math.tan(cam.fov * Math.PI / 360), y = eyes.y + (.5 - V.at) * high;
    cam.position.set(view === 'full' ? 0 : eyes.x, y + (view === 'full' ? .12 : .02), away + (view === 'full' ? 0 : eyes.z)); cam.lookAt(cam.position.x, y, 0);
    renderer.autoClear = true; renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, cam);
    const px = readTarget(renderer, target, W, H, new Uint8Array(W * H * 4)), out = image.data;
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
      let r = 0, g = 0, b = 0, a = 0; for (let v = 0; v < k; v++) for (let u = 0; u < k; u++) { const o = ((H - 1 - j * k - v) * W + i * k + u) * 4, q = px[o + 3]; r += px[o] * q; g += px[o + 1] * q; b += px[o + 2] * q; a += q; }
      const o = (j * width + i) * 4; if (a) { out[o] = r / a; out[o + 1] = g / a; out[o + 2] = b / a; out[o + 3] = a / (k * k); }
    }
    ctx.putImageData(image, 0, 0); return image;
  } finally {
    renderer.setRenderTarget(old); renderer.setClearColor(clear, alpha); renderer.autoClear = auto; target.dispose();
    obj.position.copy(was.at); obj.rotation.y = was.yaw; obj.visible = was.seen; if (was.parent) { was.parent.add(obj); obj.updateWorldMatrix(true, true); } else obj.removeFromParent();
  }
}
