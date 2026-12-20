// The main view is already tone mapped. Select bright display pixels with
// a soft knee, then spread their light in linear space at three scales.
// Only used by the final world composite. HUD text never enters the filter.
const filter = `
varying vec2 vUv;
uniform sampler2D source;
uniform bool extract;
vec3 lightAt(vec2 uv) {
  vec3 c=texture2D(source,uv).rgb;
  if(!extract)return c;
  float peak=max(c.r,max(c.g,c.b));
  return c*c*smoothstep(.65,1.,peak);
}
void main(){
  vec2 texel=1./vec2(textureSize(source,0));
  vec2 d=texel*(extract?1.:1.55);
  vec3 c=lightAt(vUv)*4.;
  c+=2.*(lightAt(vUv+vec2(d.x,0.))+lightAt(vUv-vec2(d.x,0.))
        +lightAt(vUv+vec2(0.,d.y))+lightAt(vUv-vec2(0.,d.y)));
  c+=lightAt(vUv+d)+lightAt(vUv-d)+lightAt(vUv+vec2(d.x,-d.y))+lightAt(vUv+vec2(-d.x,d.y));
  gl_FragColor=vec4(c/16.,1.);
}`;

export function createGlow(T, vertexShader) {
  const levels = [4,8,16].map(() => new T.WebGLRenderTarget(1,1,{ depthBuffer:false }));
  const uniforms = { source:{ value:null }, extract:{ value:false } };
  const material = new T.ShaderMaterial({
    uniforms, vertexShader, fragmentShader:filter, depthTest:false, depthWrite:false, toneMapped:false,
  });
  return {
    textures: levels.map(rt => rt.texture),
    draw(renderer, quad, camera, scene) {
      quad.material = material;
      let previous = scene;
      for (const target of levels) {
        const first = previous === scene;
        const divisor = first ? 4 : 2;
        target.setSize(Math.ceil(previous.width/divisor), Math.ceil(previous.height/divisor));
        uniforms.source.value = previous.texture;
        uniforms.extract.value = first;
        material.uniformsNeedUpdate = true;
        renderer.setRenderTarget(target);
        renderer.render(quad,camera);
        previous = target;
      }
    },
    dispose() {
      material.dispose();
      for (const target of levels) target.dispose();
    },
  };
}
