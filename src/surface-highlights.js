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
// occupy 0..128/255, with constant U for metal trim and honed stone.
// Filter the dark reveal and head shadow down to the pane's pixel size.
function punchedWindows(shader) {
  softenHighlights(shader, 'stone');
  const hook = '#include <emissivemap_fragment>';
  shader.fragmentShader = shader.fragmentShader.replace(hook, hook + `
  vec2 pane = vUv * vec2(255./128.,1.);
  vec2 fw = max(fwidth(pane),vec2(.002));
  if (vUv.x < .6) {
    vec2 edge = .5-abs(pane-.5);
    vec2 coverage = smoothstep(vec2(.053)-fw*.5,vec2(.053)+fw*.5,edge);
    float frame = mix(coverage.x*coverage.y,.80,smoothstep(.26,.85,max(fw.x,fw.y)));
    float recess = frame*(1.-.47*smoothstep(.74,.96,pane.y));
    diffuseColor.rgb *= .19+.81*recess;
    totalEmissiveRadiance *= recess;
    roughnessFactor = mix(.51,.33,frame);
    metalnessFactor = .02;
  } else if (vUv.x < .9) {
    roughnessFactor = .45;
    metalnessFactor = .58;
  } else {
    // Estimated street bounce on the stone, in linear colour.
    totalEmissiveRadiance += diffuseColor.rgb*.026;
  }`);
}

// Apply before prewarming so the first visible frame uses the right program.
// GLBs can contain painted masonry and luminous signs alongside the glass.
const facade = shader => softenHighlights(shader, 'wall');
export function prepareLandmarkMaterial(m, glass = /glass|glazing|curtainwall/i.test(m.name)) {
  if (!m.isMeshStandardMaterial) return;
  if (m.name === 'JonggakStone' || m.name === 'JonggakLit') {
    m.defines.USE_UV = '';
    m.onBeforeCompile = punchedWindows;
    return;
  }
  if (glass) {
    m.roughness = Math.max(.18, m.roughness);
    m.metalness = Math.min(.04, m.metalness);
  }
  if (glass || m.roughness <= .5 || m.metalness >= .4) m.onBeforeCompile = facade;
}
