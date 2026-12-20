import { seoulHour } from './session-time.js';

// Roll off only specular energy in linear space. One gain preserves hue and
// leaves diffuse paint, night signs and light through windows untouched.
export function softenHighlights(shader, surface) {
  // Retain a small, brighter sun glint on vertical glazing.
  const shoulder = surface === 'wall' || surface === 'px' ? '1.9' : '1.';
  const end = '#include <lights_fragment_end>';
  shader.fragmentShader = shader.fragmentShader.replace(end, end + `
{
  vec3 glint = reflectedLight.directSpecular + reflectedLight.indirectSpecular;
  float excess = max(0., max(glint.r, max(glint.g, glint.b)) - .16);
  float gain = (.16 + excess / (1. + excess / ${shoulder})) / (.16 + excess);
  reflectedLight.directSpecular *= gain;
  reflectedLight.indirectSpecular *= gain;
}`);
}

// Youngpoong's two existing batches share a compact UV layout. Pane UVs
// occupy 0..128/255, atrium 156..184/255, metal 192/255 and granite 1.
// Filter the dark reveal and head shadow down to the pane's pixel size.
function punchedWindows(shader) {
  softenHighlights(shader, 'stone');
  const hook = '#include <emissivemap_fragment>';
  shader.fragmentShader = shader.fragmentShader.replace(hook, hook + /* glsl */ `
  vec2 pane = vUv * vec2(255./128.,1.);
  vec2 fw = max(fwidth(pane),vec2(.002));
  if (vUv.x < .6) {
    vec2 edge = .5-abs(pane-.5);
    vec2 coverage = smoothstep(vec2(.053)-fw*.5,vec2(.053)+fw*.5,edge);
    float frame = mix(coverage.x*coverage.y,.80,smoothstep(.26,.85,max(fw.x,fw.y)));
    float recess = frame*(1.-.47*smoothstep(.74,.96,pane.y));
    diffuseColor.rgb *= .19+.81*recess;
    totalEmissiveRadiance *= recess;
    roughnessFactor = mix(.51,.27,frame);
    metalnessFactor = .02;
  } else if (vUv.x < .74) {
    // The blue curtain wall uses vertical metres, independent of the sloping cap.
    vec2 grid=vec2((vUv.x*255.-156.)*(5./28.),vUv.y*(255./36.));
    vec2 px=max(fwidth(grid),vec2(.001));
    vec2 bar=clamp((vec2(.035,.023)+.5*px-abs(fract(grid+.5)-.5))/px,0.,1.)
             *min(vec2(.07,.046)/px,vec2(1.));
    float mullion=max(bar.x,bar.y);
    diffuseColor.rgb*=1.-.83*mullion;
    roughnessFactor=mix(.245,.49,mullion);
    metalnessFactor=mix(.025,.47,mullion);
  } else if (vUv.x < .9) {
    roughnessFactor = .45;
    metalnessFactor = .58;
  } else {
    // Estimated street bounce on the stone, in linear colour.
    totalEmissiveRadiance += diffuseColor.rgb*.026;
  }`);
}

// Estimated sky return of coated panes. Keep the baked city reflection in
// diffuseColor, so mullions and unlit bays remain dark. This uses the same
// changing sky light as the street, with no extra probe or texture lookup.
function coatedGlazing(shader) {
  softenHighlights(shader, 'wall');
  const end = '#include <lights_fragment_end>';
  shader.fragmentShader = shader.fragmentShader.replace(end, end + /* glsl */ `
#if NUM_HEMI_LIGHTS > 0
  reflectedLight.indirectDiffuse += diffuseColor.rgb * hemisphereLights[0].skyColor * .72;
#endif
`);
}

// The film picks up a warmer tint at grazing angles. A slow colour sweep
// uses the existing night mask. Compute its phase in metres per vertex.
function pearlGlazing(shader, time) {
  coatedGlazing(shader);
  shader.uniforms.uScreenTime = time;
  const common = '#include <common>';
  shader.vertexShader = shader.vertexShader
    .replace(common, /* glsl */ `#include <common>
uniform float uScreenTime;
varying float vSweep;`)
    .replace('#include <begin_vertex>', /* glsl */ `#include <begin_vertex>
  vec3 facadePoint = (modelMatrix * vec4(transformed, 1.)).xyz;
  vSweep = .5 + .5 * sin(dot(facadePoint, vec3(.094, -.092, -.062)) - uScreenTime * .18);`);
  shader.fragmentShader = shader.fragmentShader
    .replace(common, /* glsl */ `#include <common>
varying float vSweep;`)
    .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
  float edge = 1. - abs(dot(normal, normalize(vViewPosition)));
  diffuseColor.rgb *= mix(vec3(.92, 1., 1.), vec3(1.19, .9, .96), edge);
  totalEmissiveRadiance = mix(totalEmissiveRadiance, totalEmissiveRadiance.brg, vSweep);`);
}

// Two original illustrations share the curtain-wall atlas. Keep them
// readable in sunlight. Offset the fade on the tall and curved displays.
function stationScreens(shader, time) {
  shader.uniforms.uScreenTime = time;
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', /* glsl */ `#include <common>
uniform float uScreenTime;`)
    .replace('#include <emissivemap_fragment>', /* glsl */ `
#ifdef USE_EMISSIVEMAP
  vec3 nextFrame = texture2D(emissiveMap, vEmissiveMapUv).rgb;
  float phase = step(.75, vEmissiveMapUv.y) * 2.4 + 1.3;
  float blendFrame = smoothstep(-.16, .16, sin(uScreenTime * .25 + phase));
  totalEmissiveRadiance = mix(diffuseColor.rgb, nextFrame, blendFrame) * .94;
  diffuseColor.rgb *= .1;
#endif
`);
}

// Read the same civil time as the phone, including a session time change.
// Only the south-facing dial needs this uniform. The locator is in atlas
// pixels, after gltfpack's texture transform. Positive V points down.
function stationDial(shader) {
  shader.uniforms.uClockHour = {
    get value() {
      const game = globalThis.__game;
      const h = game?.hour ?? game?.clockH?.();
      return Number.isFinite(h) ? h : seoulHour();
    },
  };
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', /* glsl */ `#include <common>
uniform float uClockHour;
float handDistance(vec2 p, float turns, float radius) {
  float angle = 6.2831853 * turns;
  vec2 d = vec2(sin(angle), -cos(angle));
  return length(p - d * clamp(dot(p, d), -3., radius));
}`)
    .replace('#include <emissivemap_fragment>', /* glsl */ `#include <emissivemap_fragment>
#ifdef USE_MAP
  vec2 dial = vMapUv * 1024. - vec2(688., 976.);
  float tick = min(handDistance(dial, fract(uClockHour), 34.) - 1.5,
                   handDistance(dial, uClockHour / 12., 23.) - 2.35);
  float edge = max(fwidth(tick) * .5, .5);
  float coverage = 1. - smoothstep(-edge, edge, min(tick, length(dial) - 3.75));
  coverage *= 1. - smoothstep(37., 43., length(dial));
  diffuseColor.rgb *= 1. - .96 * coverage;
  totalEmissiveRadiance *= 1. - coverage;
#endif
`);
}

// Coplanar road and landmark paving must use the same depth bias.
// Leave vertical masonry and the overhead vault in geometric depth.
export const roadDepth = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 };

// Apply before prewarming so the first visible frame uses the right program.
// GLBs can contain painted masonry and luminous signs alongside the glass.
export const facade = shader => softenHighlights(shader, 'wall');
export function prepareLandmarkMaterial(m, glass = /glass|glazing|curtainwall/i.test(m.name), time) {
  if (!m.isMeshStandardMaterial) return;
  if (m.userData?.roadSurface === true) Object.assign(m, roadDepth);
  if (m.name === 'JonggakStone' || m.name === 'JonggakLit') {
    m.defines.USE_UV = '';
    m.onBeforeCompile = punchedWindows;
    return;
  }
  if (glass) {
    m.roughness = Math.max(.18, m.roughness);
    m.metalness = Math.min(.04, m.metalness);
  }
  if (m.name === 'Station dial') {
    m.onBeforeCompile = stationDial;
    return;
  }
  if (m.name === 'Station screens') {
    m.onBeforeCompile = shader => stationScreens(shader, time || { value: 0 });
    return;
  }
  if (m.name === 'Pearl glazing') {
    m.onBeforeCompile = shader => pearlGlazing(shader, time || { value: 0 });
    return;
  }
  if (m.name === 'Sky glazing') {
    m.onBeforeCompile = coatedGlazing;
    return;
  }
  if (glass || m.roughness <= .5 || m.metalness >= .4) m.onBeforeCompile = facade;
}
