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

// Apply before prewarming so the first visible frame uses the right program.
// GLBs can contain painted masonry and luminous signs alongside the glass.
const facade = shader => softenHighlights(shader, 'wall');
export function prepareLandmarkMaterial(m, glass = /glass|glazing|curtainwall/i.test(m.name)) {
  if (!m.isMeshStandardMaterial) return;
  if (glass) {
    m.roughness = Math.max(.18, m.roughness);
    m.metalness = Math.min(.04, m.metalness);
  }
  if (glass || m.roughness <= .5 || m.metalness >= .4) m.onBeforeCompile = facade;
}
