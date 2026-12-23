// Surface of the large cruise ship: the shared boat paint (./boat-geometry.js boatMaterial) with patterns made in the shader, so a ship of 347 m
// needs no textures: planks on the open decks, stone tiles or carpet on the floors inside, ceiling panels, and light that falls from above.
// The patterns are drawn in ship axes and fade out before they get finer than a pixel. One more shader than the other boats, used only near this ship.
import { boatMaterial } from './boat-geometry.js';
import { Y } from './cruise-plan.js';

export function cruiseMaterial(THREE) {
  const mat = boatMaterial(THREE), base = mat.onBeforeCompile;
  mat.onBeforeCompile = s => {
    base(s);
    const floors = [0, ...Object.values(Y)].map(y => `if (position.y > ${y.toFixed(2)} - 0.03) f = ${y.toFixed(2)};`).join(' ');
    s.vertexShader = 'varying vec3 vShip;\nvarying vec3 vFace;\nvarying float vDeck;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nvShip = position; vFace = normal; { float f = -99.0; ${floors} vDeck = f; }`);
    s.fragmentShader = `varying vec3 vShip;
varying vec3 vFace;
varying float vDeck;
float seam(float v, float w) { float f = fwidth(v), d = abs(fract(v) - 0.5) * 2.0; return (1.0 - smoothstep(w, w + 2.0 * f, 1.0 - d)) * (1.0 - smoothstep(0.12, 0.45, f)); }
` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
{ float h = vShip.y - vDeck, k = 1.0; vec2 p = vShip.xz;
  if (vSurf.y < 0.0 && vSurf.y > -0.9) {
    bool ground = vFace.y > 0.7 && h < 0.04;
    if (ground && vSurf.x < 0.6) {
      float a = floor(p.x / 0.9) + 3.0 * floor(p.y / 0.9), fine = 1.0 - smoothstep(0.1, 0.5, fwidth(p.x) + fwidth(p.y));
      k = 1.0 + fine * (0.05 * sin(a * 2.4) + 0.05 * sin(p.x * 5.0 + 2.6 * sin(p.y * 3.1 + a))); k *= 1.0 - 0.32 * max(seam(p.x / 0.9, 0.012), seam(p.y / 0.9, 0.012));
    } else if (ground) {
      vec2 q = abs(fract(p / 0.8) - 0.5); float d = q.x + q.y, f = fwidth(p.x) + fwidth(p.y); k = 0.94 + 0.2 * (smoothstep(0.30, 0.34, d) - smoothstep(0.42, 0.46, d)) * (1.0 - smoothstep(0.15, 0.6, f));
      k *= 1.0 + 0.1 * (fract(sin(dot(floor(p * 90.0), vec2(12.9, 78.2))) * 43758.5) - 0.5) * (1.0 - smoothstep(0.004, 0.02, f));
    } else if (vFace.y < -0.7) k = 1.0 - 0.16 * max(seam(p.x / 1.2, 0.012), seam(p.y / 1.2, 0.012));
    else if (abs(vFace.y) < 0.3) k = 0.74 + 0.3 * smoothstep(0.0, 1.3, h) - 0.1 * smoothstep(1.9, 2.8, h);
    k *= vFace.y > 0.7 ? (h < 0.04 ? 0.94 : 1.12) : vFace.y < -0.7 ? 0.9 : 0.86 + 0.2 * abs(vFace.x) + 0.08 * vFace.z;
  } else if (vSurf.y >= 0.0 && vSurf.x > 0.85 && vSurf.x < 0.9 && vFace.y > 0.7 && vColor.r > vColor.b * 1.6) {
    float row = floor(p.x / 0.14), end = p.y / 2.4 + 0.37 * row; k = 1.0 + 0.09 * sin(row * 5.1 + floor(end) * 2.3) * (1.0 - smoothstep(0.05, 0.2, fwidth(p.x))); k *= 1.0 - 0.45 * max(seam(p.x / 0.14, 0.045), seam(end, 0.003));
  }
  diffuseColor.rgb *= k; }`).replace('if (vSurf.y < 0.0) { reflectedLight.directDiffuse *= 0.0;', 'if (vSurf.y > 0.5 && diffuseColor.b > diffuseColor.r + 0.2) totalEmissiveRadiance = diffuseColor.rgb * boatLit * 0.8; // lit water keeps its colour\nif (vSurf.y < 0.0) { reflectedLight.indirectDiffuse *= 0.4; totalEmissiveRadiance *= vSurf.y > -0.9 ? 1.45 : 1.15; reflectedLight.directDiffuse *= 0.0;');
  };
  mat.customProgramCacheKey = () => 'cruise-surf';
  return mat;
}
