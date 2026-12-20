// Adapted from N8AO 2.1.2 (CC0-1.0), https://github.com/N8python/n8ao
// EffectShader.computeNormal, hemisphere probes and N8AOPass.generateHemisphereSamples.
// Perspective WebGL2 only. One city draw, half-resolution AO, joint bilateral resolve.
const count = 16;
const vertexShader = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position.xy, 0., 1.);
}`;
const depth = `
varying vec2 vUv;
uniform highp sampler2D sceneDepth;
uniform vec2 clipPlanes;
const float rangeEnd = 55.;
float linearDepth(float d) {
  return clipPlanes.x * clipPlanes.y / mix(clipPlanes.y, clipPlanes.x, d);
}`;
const occlusion = depth + `
#ifdef COLOR_BOUNCE
uniform sampler2D image;
#endif
uniform vec2 projection;
uniform vec3 probes[${count}];

vec3 positionAt(vec2 uv, float d) {
  return vec3((2. * uv - 1.) / projection, -1.) * linearDepth(d);
}
float raw(vec2 uv) { return textureLod(sceneDepth, uv, 0.).x; }

// Pick the side whose depth extrapolates back to the centre, across silhouettes.
vec3 slope(vec2 uv, vec2 stepUV, vec3 p, float d) {
  float l = raw(uv - stepUV), r = raw(uv + stepUV);
  float dl = abs(2. * l - raw(uv - 2. * stepUV) - d);
  float dr = abs(2. * r - raw(uv + 2. * stepUV) - d);
  return dl < dr ? p - positionAt(uv - stepUV, l) : positionAt(uv + stepUV, r) - p;
}
void main() {
  vec2 size = vec2(textureSize(sceneDepth, 0));
  vec2 uv = (floor(vUv * size) + .5) / size;
  float d = raw(uv);
  vec3 p = positionAt(uv, d);
  if (-p.z >= rangeEnd) {
#ifdef COLOR_BOUNCE
    gl_FragColor = vec4(0., 0., 0., rangeEnd);
#else
    gl_FragColor = vec4(0., 1., 0., 1.);
#endif
    return;
  }
  vec3 n = normalize(cross(slope(uv, vec2(1./size.x,0.), p, d),
                           slope(uv, vec2(0.,1./size.y), p, d)));
  vec3 t = normalize(cross(abs(n.y) > .99 ? vec3(1,0,0) : vec3(0,1,0), n));
  vec3 b = cross(n, t);
  // Stable interleaved gradient noise avoids temporal history on camera cuts.
  float noise = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  float angle = noise * 6.283185;
  vec3 axis = t * cos(angle) + b * sin(angle);
  mat3 basis = mat3(axis, cross(n, axis), n);
  float bias = .009 - p.z * .0018;
  float ao = 0.;
  vec3 bounce = vec3(0.);
  for (int i = 0; i < ${count}; ++i) {
    float radius = .78 * fract(noise * 7.3 + float(i) / ${count}.);
    vec3 q = p + basis * probes[i] * radius;
    vec2 at = .5 - .5 * projection * q.xy / q.z;
    if (-q.z < clipPlanes.x || any(greaterThan(abs(at - .5), vec2(.5)))) continue;
    float z = linearDepth(raw(at));
    float hit = step(z + bias, -q.z) * (1. - smoothstep(.22, .96, abs(z + p.z)));
    ao += hit;
#ifdef COLOR_BOUNCE
    // The same depth probes that block sky light can return diffuse light.
    // Ignore silhouettes on the far side of a gap and restrict to the
    // receiver hemisphere. Squared display RGB approximates linear light.
    if (hit > 0.) {
      vec3 delta = vec3((2.*at-1.)/projection,-1.)*z - p;
      float d2 = dot(delta,delta);
      float facing = max(dot(n,delta)-bias,0.) * inversesqrt(d2+.0004);
      vec3 c = textureLod(image,at,0.).rgb;
      bounce += c*c * (hit*facing*(1.-smoothstep(.06,.72,d2)));
    }
#endif
  }
#ifdef COLOR_BOUNCE
  // RGB obscurance, alpha in metres. A white neighbour returns only
  // part of the blocked light. This is a local screen-space estimate.
  gl_FragColor = vec4((vec3(ao)-.74*bounce) * ((1.-smoothstep(27.,rangeEnd,-p.z)) / ${count}.), -p.z);
#else
  // Store linear depth in two UNORM8 channels for edge-aware upsampling.
  float scaled = -p.z * (255. / rangeEnd);
  gl_FragColor = vec4(ao / ${count}. * (1. - smoothstep(27., rangeEnd, -p.z)),
                      floor(scaled) / 255., fract(scaled), 1.);
#endif
}`;
const composite = depth + `
uniform sampler2D image, obscurance;
void main() {
  vec4 color = texture2D(image, vUv);
  float z = linearDepth(texture2D(sceneDepth, vUv).x);
  if (z < rangeEnd) {
    vec2 size = vec2(textureSize(obscurance, 0));
    vec2 at = vUv * size;
    vec3 sum = vec3(0.);
    float weights = .001;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 cell = floor(at) + vec2(x,y) + .5;
      vec4 tap = textureLod(obscurance, cell / size, 0.);
#ifdef COLOR_BOUNCE
      float depthAtTap = tap.a;
#else
      float depthAtTap = dot(tap.gb, vec2(1., 1./255.)) * rangeEnd;
      tap.rgb = tap.rrr;
#endif
      float dz = (depthAtTap - z) / (.035 + .013 * z);
      vec2 delta = cell - at;
      float weight = exp2(-.8 * dot(delta,delta) - dz * dz);
      sum += weight * tap.rgb;
      weights += weight;
    }
    color.rgb *= 1. - .67 * sum / weights;
  }
  gl_FragColor = color;
}`;

export function createStreetAO(T, renderer, camera) {
  const scene = new T.WebGLRenderTarget(1, 1, {
    depthTexture: new T.DepthTexture(1, 1), samples: 4,
    colorSpace: renderer.outputColorSpace, internalFormat: 'RGBA8',
  });
  // Three r187 selects the display shader path for XR targets. Keep per-material
  // ACES and sRGB (including unlit signs), storing the display bytes as RGBA8.
  scene.isXRRenderTarget = true;
  const bounce = !!renderer.extensions?.has('EXT_color_buffer_float');
  const half = new T.WebGLRenderTarget(1, 1, {
    ...(bounce && { type: T.HalfFloatType }),
    depthBuffer: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter,
  });
  const probes = Array.from({ length: count }, (_, k) => {
    const a = 2.399963 * k, r = Math.sqrt((k + .5) / count);
    return new T.Vector3(r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - r * r));
  });
  const clip = new T.Vector2(), projection = new T.Vector2();
  function pass(fragmentShader, uniforms) {
    return new T.ShaderMaterial({
      defines: bounce ? { COLOR_BOUNCE: 1 } : {},
      vertexShader, fragmentShader, depthWrite: false, depthTest: false, toneMapped: false,
      uniforms: { sceneDepth: { value: scene.depthTexture }, clipPlanes: { value: clip }, ...uniforms },
    });
  }
  const ao = pass(occlusion, { image: { value: scene.texture }, projection: { value: projection }, probes: { value: probes } });
  const resolve = pass(composite, { image: { value: scene.texture }, obscurance: { value: half.texture } });
  const quad = new T.Mesh(new T.PlaneGeometry(2, 2), ao);
  quad.frustumCulled = false;
  const ortho = new T.OrthographicCamera();
  // Check allocations on resize only. Low-memory devices can reject MSAA
  // attachments even if the same size worked for the default framebuffer.
  function complete() {
    const gl = renderer.getContext();
    return gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
  }
  return {
    render(draw) {
      const { width, height } = renderer.domElement;
      const resized = scene.width !== width || scene.height !== height;
      scene.setSize(width, height);
      half.setSize(Math.ceil(width / 2), Math.ceil(height / 2));
      const reset = renderer.info.autoReset;
      try {
        if (resized) {
          renderer.setRenderTarget(half);
          if (!complete()) return false;
        }
        renderer.setRenderTarget(scene);
        if (resized && !complete()) return false;
        draw();
        clip.set(camera.near, camera.far);
        const m = camera.projectionMatrix.elements;
        projection.set(m[0], m[5]);
        renderer.info.autoReset = false;
        renderer.setRenderTarget(half);
        quad.material = ao;
        renderer.render(quad, ortho);
        renderer.setRenderTarget(null);
        quad.material = resolve;
        renderer.render(quad, ortho);
        return true;
      } finally {
        renderer.info.autoReset = reset;
        if (renderer.getRenderTarget()) renderer.setRenderTarget(null);
      }
    },
    dispose() {
      scene.dispose(); half.dispose();
      quad.geometry.dispose(); ao.dispose(); resolve.dispose();
    },
  };
}
