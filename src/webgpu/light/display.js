// toneMapped: false means "this is the colour on the screen": lit signs, screens, lamp panels, soft shadows under feet.
// WebGLRenderer skips the camera curve for them. Here the curve runs once over the finished picture, so such a material
// writes the light that the curve turns back into its colour. This is acesFilmicToneMapping of Three, solved backwards.
import { Matrix3, NormalBlending } from 'three/webgpu';
import { Fn, clamp, dot, max, mat3, mix, output, toneMappingExposure, vec3, vec4 } from 'three/tsl';

const back = rows => { const m = new Matrix3().set(...rows).invert(); return mat3(m); };
const fromScreen = back([1.60475, -.53108, -.07367, -.10208, 1.10813, -.00605, -.00327, -.07276, 1.07602]);
const toLight = back([.59719, .35458, .04823, .07600, .90834, .01566, .02840, .13383, .83777]);

// The curve never quite reaches white. Above .82 the light would grow without end and set off the glow around it.
const beforeCurve = Fn(([shown]) => {
  const y = clamp(fromScreen.mul(clamp(shown, 0, .82)), 0, .93).toVar();
  const a = y.mul(.983729).oneMinus(), b = y.mul(.432951).sub(.0245786).toVar(), c = y.mul(.238081).add(.000090537);
  const x = b.add(b.mul(b).add(a.mul(c).mul(4)).sqrt()).div(a.mul(2));
  return max(toLight.mul(x), 0).mul(.6).div(toneMappingExposure);
});

// from is the colour the material had so far, or null for the usual one.
export const displayColour = (from, material) => Fn(builder => {
  const c = vec4(from || output).toVar();
  // Only the world picture gets the curve. A still in a scene of its own is already in screen colours.
  if (!builder.renderer.getMRT()) return c;
  // The old renderer mixes screen colours, this one mixes light. A dark veil needs more cover to look as dark.
  const veil = c.a.clamp().oneMinus().pow(2.5).oneMinus();
  const cover = material.transparent && material.blending === NormalBlending ? mix(veil, c.a, dot(c.rgb, vec3(.2126, .7152, .0722)).clamp().sqrt()) : c.a;
  return vec4(beforeCurve(c.rgb), cover);
})();
