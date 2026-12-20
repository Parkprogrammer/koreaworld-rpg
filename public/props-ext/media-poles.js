// Gangnam-daero media poles (강남대로 미디어폴, hero GLB models/heroes/gangnam-street.glb): the LED screens on the poles were
//   flat blue, orange or purple panels by day and plain glow by night. Real poles run bright full colour content all day.
//   Here each screen plays slow abstract media art (gradients, drifting light, scrolling bands), a new scene every
//   9 to 12 s, different per pole, with the LED dot pitch visible up close. No text, logo or real advert: the content is
//   made up (the city's actual playlist is not public), only its kind (full screen colour moving images, readable in
//   daylight, a little dimmer at night) follows the real poles.
//   The pole lights (the pale cyan parts of the same material) keep the landmark night glow.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js). No extra draw call: it patches the landmark's own material.
const NAME = 'lm-near-gangnam-street', MAT = /^Street_Glow_Emissive/;

const VERT = ['#include <common>', 'varying vec3 vMpW, vMpN;\n#include <common>', '#include <worldpos_vertex>',
  '#include <worldpos_vertex>\nvMpW = (modelMatrix * vec4(transformed, 1.)).xyz; vMpN = normalize(mat3(modelMatrix) * objectNormal);'];
const FRAG_HEAD = `varying vec3 vMpW, vMpN;
uniform float uMpT, uMpN;
float mpH(float n){ return fract(sin(n * 91.37) * 43758.55); }
vec3 mpPal(float i){
  i = mod(i, 6.);
  return i < .5 ? vec3(.10,.42,1.) : i < 1.5 ? vec3(1.,.36,.12) : i < 2.5 ? vec3(.62,.18,1.) :
    i < 3.5 ? vec3(.05,.85,.70) : i < 4.5 ? vec3(1.,.80,.20) : vec3(1.,.22,.48);
}
// one scene of made-up media art at screen point p (metres across, metres up), time t
vec3 mpScene(float s, vec2 p, float t){
  float k = mpH(s), a = mpH(s + 3.1), b = mpH(s + 7.7);
  float i1 = floor(a * 6.);
  vec3 c1 = mpPal(i1), c2 = mpPal(i1 + 1. + floor(b * 5.));
  if (k < .25) return mix(c1, c2, .5 + .5 * sin(p.y * 1.4 + p.x * 2.3 + t * .9));
  if (k < .5) { float d = length(vec2(p.x * 1.4, p.y - 4. - 1.6 * sin(t * .45 + b * 6.))); return mix(c2 * .18, c1, exp(-d * d * .35)); }
  if (k < .75) return mix(c1 * .25, c2, step(.5, fract(p.y * .55 - t * .35 + b)));
  return mix(c2 * .9, c1, smoothstep(1., 6.5, p.y + .6 * sin(p.x * 3. + t * .5)));
}
`;
const FRAG_BODY = `
#ifdef USE_COLOR
if (min(vColor.r, vColor.g) < .7) {
  vec3 mpN = normalize(vec3(vMpN.x, 0., vMpN.z));
  vec2 mpT = vec2(-mpN.z, mpN.x);
  float u = dot(vMpW.xz, mpT), off = dot(vMpW.xz, mpN.xz);
  float seed = floor(off / 3.) * 1.7 + floor(u / 25.) * 3.3;
  vec2 p = vec2(fract(u / 25.) * 25., vMpW.y);
  float len = 9. + 3. * mpH(seed), q = uMpT / len + mpH(seed + 1.), s = floor(q), f = fract(q);
  vec3 col = mix(mpScene(seed * 13. + s - 1., p, uMpT), mpScene(seed * 13. + s, p, uMpT), smoothstep(0., .08, f));
  // soft light moving over every scene, so no frame is a flat panel
  col *= .78 + .3 * sin(p.x * 2.1 + p.y * .8 - uMpT * .7) * sin(p.y * 1.3 + uMpT * .45 + seed);
  vec2 dots = abs(fract(vec2(u, vMpW.y) * 120.) - .5);
  float pitch = 1. - smoothstep(.0, .4, fwidth(u * 120.));
  col *= 1. - .45 * pitch * smoothstep(.25, .45, max(dots.x, dots.y));
  diffuseColor.rgb *= .04;
  totalEmissiveRadiance = col * mix(1.25, .8, uMpN);
}
#endif
`;

export function createMediaPoles(scene) {
  const done = new WeakSet(), T = { value: 0 }, N = { value: 0 };
  function patch(o) {
    for (const m of [].concat(o.material)) {
      if (!m || done.has(m) || !MAT.test(m.name || '')) continue;
      done.add(m);
      const prev = m.onBeforeCompile, key = m.customProgramCacheKey;
      m.onBeforeCompile = (sh, r) => {
        prev?.call(m, sh, r);
        sh.uniforms.uMpT = T; sh.uniforms.uMpN = N;
        sh.vertexShader = sh.vertexShader.replace(VERT[0], VERT[1]).replace(VERT[2], VERT[3]);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', FRAG_HEAD + '#include <common>')
          .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>' + FRAG_BODY);
      };
      m.customProgramCacheKey = () => (key ? key.call(m) : '') + '|media-poles-1';
      m.needsUpdate = true;
      o.onBeforeRender = () => {
        T.value = (performance.now() / 1000) % 3600;
        // the landmark sets the night glow on this material (0 by day, 1 at night)
        N.value = Math.min(1, (m.emissiveIntensity || 0) / (m._em || 1.6));
      };
    }
  }
  // the landmark loads near Gangnam-daero on its own time: look for it every 2 s under the hero landmark group only
  let root = null;
  const iv = setInterval(() => {
    if (!root?.parent) root = scene.getObjectByName('seoul-hero-landmarks') || null;
    root?.getObjectByName(NAME)?.traverse(o => { if (o.isMesh) patch(o); });
  }, 2000);
  return { update() {}, dispose() { clearInterval(iv); } };
}
