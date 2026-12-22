// Skin, cloth, hair and eyes for realistic people, on top of the standard material so they share the game's light,
// shadows and fog. Every kind compiles once; a person only brings colours and textures.

// Height and slope of a small repeating tile (pores, twill, knit), faded out with distance.
const DETAIL = `vec3 fine = texture2D(uDet, vMapUv * uTile).xyz * 2. - 1.; float fineK = clamp(1.6 - length(vViewPosition) * .28, 0., 1.);`;
const BUMP = k => `{
  vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv);
  vec3 p1 = cross(dy, normal), p2 = cross(normal, dx), tt = p1 * ux.x + p2 * uy.x, bb = p1 * ux.y + p2 * uy.y;
  normal = normalize(normal + (tt * fine.x + bb * fine.y) * inversesqrt(max(max(dot(tt, tt), dot(bb, bb)), 1e-20)) * ${k} * fineK);
}`;
// Draws a surface as if it were a little nearer (metres), so layers that touch never cut into each other.
const NEARER = k => `#include <project_vertex>\n{ vec4 nearer = projectionMatrix * vec4(mvPosition.xyz * (1. - min(.4, ${k} / max(.05, length(mvPosition.xyz)))), 1.); gl_Position.z = nearer.z / nearer.w * gl_Position.w; }`;
const swap = (s, pairs) => { for (const [a, b] of pairs) s = s.replace(a, b); return s; };

export function createMaterials(THREE) {
  const std = (name, o, uniforms, build) => {
    const m = new THREE.MeshStandardMaterial(o); m.name = name; m.userData.u = uniforms; m.customProgramCacheKey = () => 'people-' + name;
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, uniforms); build(sh); };
    return m;
  };
  const vec = c => ({ value: new THREE.Vector3(c[0], c[1], c[2]) });

  // Vertex colour: r scalp under the hair, g blood under the skin, b how open the spot is to the sky.
  // Light bleeds around the terminator and turns red there, wider on the nose and ears than a plain surface would show.
  const skin = ({ map, fine, tile, hair, tone = [1, 1, 1] }) => std('skin', { map, roughness: .5, vertexColors: true }, { uHair: vec(hair), uTone: vec(tone), uDet: { value: fine }, uTile: { value: tile } }, sh => {
    sh.fragmentShader = 'uniform vec3 uHair, uTone; uniform sampler2D uDet; uniform float uTile; float scalp = 0., open = 1.; vec3 smoothN;\n' + swap(sh.fragmentShader, [
      ['#include <color_fragment>', `${DETAIL}
        scalp = smoothstep(.15, .75, vColor.r); open = vColor.b; float red = clamp((diffuseColor.r - diffuseColor.g) / max(diffuseColor.r, .01), 0., 1.);
        diffuseColor.rgb *= uTone * (1. + fine.z * .07 * fineK) * mix(vec3(1.), vec3(1.02, .76, .72), vColor.g) * mix(vec3(.80, .62, .55), vec3(1.), smoothstep(.15, .8, open));
        diffuseColor.rgb = mix(diffuseColor.rgb, uHair * (1.1 + .5 * fine.z), scalp * .97);`],
      ['#include <roughnessmap_fragment>', `float roughnessFactor = mix(roughness + .10 * fine.z * fineK, .34, smoothstep(.42, .60, red) * .8); roughnessFactor = mix(roughnessFactor, .95, scalp);`],
      ['#include <normal_fragment_maps>', BUMP('.34')],
      ['#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        void RE_Skin(const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 C, const in PhysicalMaterial m, inout ReflectedLight r) {
          RE_Direct_Physical(L, P, N, V, C, m, r);
          float d = dot(smoothN, L.direction), lit = clamp(dot(N, L.direction), 0., 1.); vec3 w = vec3(.30, .14, .075), s = clamp((d + w) / (1. + w), 0., 1.); s *= mix(vec3(1.), s, .25);
          r.directDiffuse += (1. - scalp) * max(s - lit, vec3(-.06)) * L.color * BRDF_Lambert(m.diffuseColor);
        }`],
      ['#include <lights_fragment_begin>', `smoothN = normalize(vNormal);
        #undef RE_Direct
        #define RE_Direct RE_Skin
        #include <lights_fragment_begin>`],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 a = pow(vec3(clamp(open * 1.12, 0., 1.)), vec3(.85, 1.15, 1.25)); reflectedLight.indirectDiffuse *= a; reflectedLight.indirectSpecular *= open * open; reflectedLight.directSpecular *= mix(.4, 1., open); }`]]);
  });

  // Vertex colour: light lost in the folds. Fibres catch light at the rim (fuzz).
  const cloth = ({ map, normalMap, fine, tile, amount = 1, fuzz = 0, rough = .9, tint = [1, 1, 1], lift = 0 }) => std('cloth', { map, normalMap, roughness: rough, vertexColors: true, side: THREE.DoubleSide }, { uDet: { value: fine }, uTile: { value: tile }, uAmt: { value: amount }, uFuzz: { value: fuzz }, uLift: { value: lift }, uTint: vec(tint) }, sh => {
    sh.vertexShader = 'uniform float uLift;\n' + sh.vertexShader.replace('#include <project_vertex>', NEARER('uLift'));
    sh.fragmentShader = 'uniform sampler2D uDet; uniform float uTile, uAmt, uFuzz; uniform vec3 uTint;\n' + swap(sh.fragmentShader, [
      ['#include <color_fragment>', `#include <color_fragment>\n${DETAIL} diffuseColor.rgb *= uTint * (1. + fine.z * .22 * uAmt * fineK);`],
      ['#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${BUMP('.7 * uAmt')}`],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float rim = pow(1. - clamp(dot(normal, normalize(vViewPosition)), 0., 1.), 2.5); reflectedLight.indirectDiffuse *= 1. + rim * uFuzz * 1.6; reflectedLight.directDiffuse *= 1. + rim * uFuzz * .9; }`]]);
  });

  // Two highlights along the strand, one pale at the surface and one coloured from inside, and light through thin hair.
  const hair = ({ map, colour, soft = false }) => std(soft ? 'hair-soft' : 'hair', { map, roughness: .62, envMapIntensity: .3, side: THREE.DoubleSide, vertexColors: true, ...(soft ? { transparent: true, depthWrite: false, alphaTest: .02 } : { alphaTest: .5, alphaToCoverage: true }) }, { uHair: vec(colour) }, sh => {
    sh.vertexShader = swap(sh.vertexShader, [['#include <common>', '#include <common>\nattribute vec3 strand; varying vec3 vStrand;'],
      ['#include <skinnormal_vertex>', '#include <skinnormal_vertex>\nvec3 along = strand;\n#ifdef USE_SKINNING\nalong = vec4(skinMatrix * vec4(along, 0.)).xyz;\n#endif\nvStrand = normalize(normalMatrix * along);'],
      // hair that lies on a collar or shoulder is drawn as if a little nearer, so thick cloth never cuts it into pieces
      ['#include <project_vertex>', NEARER('.035 * color.b')]]);
    sh.fragmentShader = 'float tone = .5, deep = 1.; uniform vec3 uHair; varying vec3 vStrand;\n' + swap(sh.fragmentShader, [
      ['#include <map_fragment>', `vec4 st = texture2D(map, vMapUv); tone = st.r; float root = vColor.r; deep = vColor.g; diffuseColor.a = st.a * smoothstep(0., .05, root); diffuseColor.rgb = uHair * (.45 + 1.1 * tone) * mix(.35, 1., deep) * (.68 + .5 * pow(root, .8));`],
      ['#include <color_fragment>', ''],
      ['#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;'],
      ['#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
        float glint(vec3 t, vec3 h, float e) { float c = dot(t, h); return pow(max(0., 1. - c * c), e * .5); }
        void RE_Hair(const in IncidentLight L, const in vec3 P, const in vec3 N, const in vec3 V, const in vec3 C, const in PhysicalMaterial m, inout ReflectedLight r) {
          float d = dot(N, L.direction), wd = clamp((d + .3) / 1.3, 0., 1.); r.directDiffuse += wd * L.color * BRDF_Lambert(m.diffuseColor);
          vec3 H = normalize(L.direction + V); float shift = (tone - .6) * .5, back = pow(clamp(dot(-L.direction, V), 0., 1.), 6.) * clamp(.6 - abs(d), 0., 1.);
          r.directSpecular += wd * L.color * (vec3(.085, .078, .072) * glint(normalize(vStrand + N * (.08 + shift)), H, 120.) + uHair * 3. * glint(normalize(vStrand - N * (.13 - shift)), H, 26.)) * deep * (.4 + tone) + L.color * uHair * back * 2.;
        }`],
      ['#include <lights_fragment_begin>', `
        #undef RE_Direct
        #define RE_Direct RE_Hair
        #include <lights_fragment_begin>`],
      ['#include <lights_fragment_end>', `#include <lights_fragment_end>
        { float o = mix(.55, 1., vColor.r) * mix(.5, 1., deep); reflectedLight.indirectDiffuse *= o; reflectedLight.indirectSpecular *= o * .5; }`]]);
  });

  const eyes = ({ map }) => { const m = new THREE.MeshStandardMaterial({ map, roughness: .06, color: 0xd8d4d0, vertexColors: true }); m.name = 'eyes'; return m; };
  const lash = ({ map, colour, opacity = .85 }) => { const m = new THREE.MeshStandardMaterial({ map, roughness: 1, envMapIntensity: .3, transparent: true, depthWrite: false, opacity }); m.color.setRGB(...colour); m.name = 'lash'; return m; };
  return { skin, cloth, hair, eyes, lash };
}
