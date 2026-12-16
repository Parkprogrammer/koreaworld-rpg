// Three Sky의 노이즈를 네 번만 쓴다. 낮에는 큰 구름이 작은 구름의 위치를 밀고,
// 해를 보는 쪽 가장자리가 더 밝아진다. 지평선 쪽은 옅게 해 산 윤곽을 남긴다.
// 밤(태양 고도 -8도, 직사광 0)은 원래 간격과 바탕빛을 쓰며 별도 구역 노이즈만 생략한다.
const CLOUDS = /* glsl */ `
  float lit = step(0., vSunDirection.y);
  float h = direction.y, freq = 2. + lit * 1.28, warp = .27 + lit * .21;
  vec2 p = (direction.xz / ((h + .115) * elevation) * cloudScale * vec2(4.2,5.7)
    + time * cloudSpeed) * 1000. + vec2(3.43, 8.18);
  float field = 0., weight = 1., base = 0.;
  for (int i = 0; i < 4; i++) {
    float layer = noise(p);
    if (i == 0) base = layer;
    field += layer * weight;
    weight *= .54;
    p = mat2(.8,.6,-.6,.8) * p * freq + (evolve + layer * warp);
  }
  float depth = .45 * field + cloudCoverage - .445;
  float fade = smoothstep(.026, .19, h);
  float opacity = smoothstep(-.037, .086, depth * cloudDensity * 2.5) * fade;
  if (lit > 0.) {
    float day = smoothstep(.15, .395, vSunDirection.y), forwardLobe = max(cosTheta, 0.);
    float dusk = smoothstep(.0,.105,h) * (1. - day) * (1. - uOvc);
    float low = 1. - smoothstep(.02, .48, h);
    texColor *= 1. - dusk * vec3(.12,.31,.235);
    texColor += dusk * mix(vec3(.063,.047,.096), vec3(.508,.21,.166), low * low)
      * (.68 + .5 * forwardLobe);
    float rim = 1. - smoothstep(0., .138, depth);
    float light = smoothstep(-.55, .94, .41 - 1.3 * depth - .4 * base);
    vec3 tint = mix(vec3(1.84, .63, .23), vec3(1., .98, .945), day) * (.72 + .28 * Fex);
    vec3 ambient = mix(vec3(.105,.113,.207), vec3(.33,.425,.55), day);
    float veil = max(0., 2. * uOvc - 1.);
    float glow = (.11 + .0063 * vSunE) * (.61 + forwardLobe * .6)
      * (light + rim * (.23 + .76 * forwardLobe)) + day * vSunE * (.0012 + .0078 * veil);
    opacity *= 1. - (1. - veil) * smoothstep(.94, .999, forwardLobe);
    texColor = mix(texColor, ambient + tint * glow, opacity * (.88 - .22 * uOvc));
  } else {
    float amount = smoothstep(-.13,.08, depth) * fade;
    texColor *= 1. - .82 * amount;
    texColor += uCitySkyglow * amount * mix(vec3(.064,.064,.092),vec3(.119,.083,.068),uOvc);
  }`;

// Used by the source build and the offline Three shader pack. Leave the
// tone-mapping hook for the active weather, skyglow and sunset code.
export function cloudSky(fragment) {
  const layer = /float\s+cloudNoise\s*=[\s\S]*?(?=}\s*gl_FragColor)/;
  if (!layer.test(fragment)) throw new Error('Three Sky cloud layer changed');
  return 'uniform float uCitySkyglow,uHa,uOvc;\n' + fragment
    .replace(layer, CLOUDS)
    .replace(/float\s+fbm\s*\([^)]*\)\s*\{[\s\S]*?(?=const\s+float\s+pi\s*=)/, '');
}
