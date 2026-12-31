// Joint-local coordinates keep the pattern on the hide during motion. In the
// static mesh the same varying carries metres in the park's reference frame.
const grain = `
varying vec4 vPark;
float speck(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
  q+=dot(q,q.yzx+19.19);
  return fract((q.x+q.y)*q.z);
}
float grain(vec2 p){
  vec2 i=floor(p), f=fract(p);
  f=f*f*(3.-2.*f);
  return mix(mix(speck(i),speck(i+vec2(1.,0.)),f.x),mix(speck(i+vec2(0.,1.)),speck(i+1.),f.x),f.y);
}
vec3 soil(vec3 colour,vec2 p){
    float fine=1.-smoothstep(.012,.1,length(fwidth(p)));
    float n=grain(p*1.32),grit=grain(p*11.);
    float patchiness=grain(p*.52)+.39*n+.18*grit;
    colour*=.5+.4*n+.26*grit+fine*.35*(grain(p*63.)-.5);
    colour=mix(colour,vec3(.17,.225,.072),.76*smoothstep(.87,1.22,patchiness));
    return colour;
}
`;
const hide = `
vec2 p=vPark.xy+vPark.z*vec2(.73,.44);
float detail=1.-smoothstep(.008,.04,length(fwidth(p)));
float n=grain(p*14.);
float fleck=grain(p*83.+n);
if(vPark.w>9.){
  diffuseColor.rgb=soil(diffuseColor.rgb,vPark.xz+vPark.y*vec2(.31,.81))*mix(.24,1.,smoothstep(11.,20.,vPark.w));
}else if(vPark.w>2.5){
  float crease=abs(sin(vPark.y*66.+grain(p*5.)*7.+.6*fleck));
  diffuseColor.rgb*=.83+.32*n+detail*(.32*(fleck-.5)-.32*(1.-smoothstep(0.,.46,crease)));
} else if(vPark.w>1.5){
  diffuseColor.rgb*=1.-.78*smoothstep(.58,.7,grain(vPark.xz*12.+vPark.y*2.))*smoothstep(.04,.14,vPark.y);
} else if(vPark.w>.5){
  diffuseColor.rgb*=.88+.24*n+.48*detail*(grain(p*vec2(145.,42.))-.5);
}
`;
const land = `
vec2 p=vPark.xz+vPark.y*vec2(.31,.81);
float fine=1.-smoothstep(.012,.1,length(fwidth(p)));
if(vPark.w>2.5){
  vec2 leaf=vPark.xy+vec2(.72,.49)*vPark.z;
  float mass=grain(leaf*2.);
  float leaves=grain(leaf*13.+mass*2.);
  float light=grain(leaf*29.+leaves);
  if(mass*.35+leaves*.4+light*.25<.435)discard;
  diffuseColor.rgb*=.26+1.28*leaves*leaves+.98*light*light;
}else if(vPark.w>.5){
  float n=grain(p*1.32), grit=grain(p*11.);
  if(vPark.w>1.5){
    float crest=grain(p*vec2(6.,9.)+n+uParkTime*.43);
    diffuseColor.rgb*=.39+.51*n+.35*crest;
    diffuseColor.rgb+=vec3(.14,.21,.22)*smoothstep(.72,.86,crest)*fine;
  }else{
    diffuseColor.rgb=soil(diffuseColor.rgb,p);
  }
}else if(vMapUv.y<.01){
  diffuseColor.rgb*=.78+.32*grain(p*4.)+.27*fine*(grain(p*47.)-.5);
}
`;

// The fourth colour byte stores a surface identifier, never transparency.
export function finish(material, animal, time) {
  material.customProgramCacheKey = () => (animal ? 'neungdong-hide' : 'neungdong-soil');
  material.onBeforeCompile = (s) => {
    if (!animal) s.uniforms.uParkTime = time;
    s.vertexShader =
      'varying vec4 vPark;\n' +
      s.vertexShader.replace(
        '#include <color_vertex>',
        `
      #include <color_vertex>
      vPark=vec4(position${animal ? '' : '-vec3(9200.,0.,2000.)'},color.a*255.);
      vColor.a=1.;
    `,
      );
    if (animal)
      s.vertexShader = s.vertexShader.replace(
        '#include <skinning_vertex>',
        `
      #include <skinning_vertex>
      if(vPark.w>9.)vPark.xyz=transformed-vec3(9200.,0.,2000.);
    `,
      );
    s.fragmentShader =
      grain +
      (animal ? '' : 'uniform float uParkTime;\n') +
      s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (animal ? hide : land));
  };
}
