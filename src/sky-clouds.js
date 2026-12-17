// Three Sky의 산란식에서 x^1.5 = x * sqrt(x)를 쓰고 두 항의 공통 인자를 공유한다.
// t는 태양 고도로 정해지며 밤에는 기존 pow 뒤의 clamp와 같이 1이다.
const SCATTERING = /* glsl */ `
  vec3 source = vSunE * ((betaRTheta + betaMTheta) / (vBetaR + vBetaM));
  vec3 air = source * (1. - Fex);
  float t = clamp(1. - vSunDirection.y, 0., 1.);
  vec3 Lin = air * sqrt(air) * mix(vec3(1.), sqrt(source * Fex), t*t*t*t*t);`;

// 하늘과 환경 반사가 같은 빛을 쓴다. 태양 원반은 그대로 두고 맑은 날의
// 산란광만 조절한다. 지평선에서는 원래 안개색으로 부드럽게 돌아간다.
const CLOUDS = /* glsl */ `
  float h = direction.y, lit = step(0., vSunDirection.y);
  float forwardLobe = max(cosTheta, 0.);
  float sunward = forwardLobe * forwardLobe;
  float day = smoothstep(.14, .41, vSunDirection.y);
  if (lit > 0.) {
    float clearSky = (1. - uOvc) * smoothstep(0., .105, h);
    float low = 1. - smoothstep(.03, .62, h);
    vec3 scatter = texColor - sundiscColor;
    vec3 blue = scatter * mix(vec3(.79,.46,.63), vec3(.44,.7,1.), day) / (1. + .235 * scatter);
    vec3 dusk = mix(vec3(.024,.031,.139), vec3(.66,.15,.079), low * low)
      + vec3(1.65,.574,.061) * low * low * sunward * sunward;
    float halo = .018 / (1.003 - forwardLobe);
    vec3 sky = blue + dusk * (1. - day) + halo * mix(vec3(1.,.45,.105), vec3(1.), day);
    texColor = mix(scatter, sky, clearSky) + sundiscColor;
  }
  if (h > .026) {
    float freq = 2. + lit * 1.11, warp = .27 + lit * .16;
    vec2 p = (direction.xz / ((h + .115) * elevation) * cloudScale * vec2(4.2,5.7)
      + time * cloudSpeed) * 1000. + vec2(3.43, 8.18);
    float field = 0., weight = 1., base = 0.;
    for (int i = 0; i < 4; i++) {
      // 지평선에서 잔무늬의 비중을 먼저 0으로 낮춘 뒤 해당 노이즈 계산을 생략한다.
      if (i >= 2) {
        float cutoff = i == 2 ? .075 : .19;
        if (h <= cutoff) break;
        weight *= smoothstep(cutoff, cutoff * 1.6, h);
      }
      float layer = noise(p);
      if (i == 0) base = layer;
      field += layer * weight;
      weight *= .54;
      p = mat2(.8,.6,-.6,.8) * p * freq + (evolve + layer * warp);
    }
    float depth = .45 * field + cloudCoverage - .445;
    float fade = smoothstep(.026, .185, h);
    if (lit > 0.) {
      float opacity = smoothstep(-.063, .081, depth * cloudDensity * 2.5) * fade;
      float rim = 1. - smoothstep(.015, .155, depth);
      float light = smoothstep(-.49, .72, .295 - 1.35 * depth - .55 * base);
      vec3 tint = mix(vec3(2.12,.68,.215), vec3(1.05,1.,.96), day) * (.72 + .28 * Fex);
      vec3 ambient = mix(vec3(.139,.119,.258), vec3(.237,.368,.59), day);
      float veil = max(0., 2. * uOvc - 1.);
      float glow = (.12 + .007 * vSunE) * (.62 + forwardLobe * .72)
        * (light + rim * (.19 + .9 * sunward)) + day * vSunE * (.00067 + .0078 * veil);
      // 역광에서도 두꺼운 구름은 남기고 얇은 가장자리로 빛이 스며들게 한다.
      opacity *= 1. - (1. - veil) * smoothstep(.974, 1., forwardLobe) * (.28 + .56 * rim);
      texColor = mix(texColor, ambient + tint * glow, opacity * (.94 - .28 * uOvc));
    } else {
      float amount = smoothstep(-.13,.08, depth) * fade;
      texColor *= 1. - .82 * amount;
      texColor += uCitySkyglow * amount * mix(vec3(.052,.069,.135),vec3(.119,.083,.068),uOvc);
    }
  }`;

// Used by the source build and the offline Three shader pack. Leave the
// tone-mapping hook for the active weather, skyglow and sunset code.
export function cloudSky(fragment) {
  const layer = /float\s+cloudNoise\s*=[\s\S]*?(?=}\s*gl_FragColor)/;
  if (!layer.test(fragment)) throw new Error('Three Sky cloud layer changed');
  return 'uniform float uCitySkyglow,uHa,uOvc;\n' + fragment
    .replace(layer, CLOUDS)
    // Three is also patched after GLSL minification, with optional whitespace.
    .replace(/vec3\s+Lin\s*=\s*pow\([^;]+;\s*Lin\s*\*=\s*mix\([^;]+;/, SCATTERING)
    .replace(/cos\(\s*zenithAngle\s*\)/, 'max(0., direction.y)')
    .replace(/pow\(\s*(cosTheta|g)\s*,\s*2\.0\s*\)/g, '$1 * $1')
    .replace(/float\s+inverse\s*=\s*1\.0\s*\/\s*pow\(([^,;]+),\s*1\.5\s*\);/,
      'float d = $1; float inverse = inversesqrt(d) / d;')
    .replace(/float\s+fbm\s*\([^)]*\)\s*\{[\s\S]*?(?=const\s+float\s+pi\s*=)/, '');
}
