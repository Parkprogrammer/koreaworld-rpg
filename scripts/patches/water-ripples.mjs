// Shared surface slope for the Han and tile water. Distances are metres.
// The three travelling bands use approximate deep-water dispersion. Fade
// each projected wavelength independently before it aliases near the horizon.
const swell = `  // Longer wind waves survive beyond the capillary band. Use the
  // projected wavelength on both axes to suppress distant moire.
  vec2 phaseLong=vec2(dot(q,vec2(-1.24,2.13)),dot(q,vec2(.74,3.7)))
                -vec2(4.92,6.08)*t+drift.yx*1.4;
  vec2 width=foot.x*vec2(1.24,.74)+foot.y*vec2(2.13,3.7);
  vec2 swell=cos(phaseLong)*(1.-smoothstep(vec2(.62),vec2(2.8),width));
  tilt+=mat2(-.041,.070,.012,.062)*swell;
`;

function rippleShader(river){
  // Shorter river waves travel at their own dispersion rate. Scale the
  // pixel footprint with the coordinates so the horizon stays filtered.
  const k=1.25;
  const scale=river ? `  p*=${k}; foot*=${k}; t*=${Math.sqrt(k).toFixed(6)};\n` : '';
  return `
vec2 windRipples(vec2 p,float t,vec2 foot,vec2 drift){
${scale}  vec3 kx=vec3(4.7,-4.9,15.1), kz=vec3(7.2,16.8,19.);
  vec3 pixel=abs(kx)*foot.x+kz*foot.y;
  vec3 resolved=1.-smoothstep(vec3(.75),vec3(3.),pixel);
  // Offset neighbouring packets with slowly advected, non-periodic
  // gradients. Fixed crossing wave trains otherwise form a diamond grid.
  vec2 q=p+drift;
  vec3 phase=kx*q.x+kz*q.y-vec3(9.18,13.1,15.41)*t;
  vec3 ridge=cos(phase)*resolved*vec3(.018,.009,.007);
  vec2 tilt=vec2(dot(kx,ridge),dot(kz,ridge));
${river ? '' : swell}  if(resolved.z>.001){
    // Short crosswind wavelets. Bend their fronts over the crests instead
    // of adding an independent grain that looks fixed to the screen.
    vec3 ax=vec3(-31.,17.,67.), az=vec3(26.,58.,45.);
    vec3 band=1.-smoothstep(vec3(.72),vec3(3.),abs(ax)*foot.x+az*foot.y);
    vec2 crest=q+tilt*.091+drift.yx*.61;
    vec3 fine=cos(ax*crest.x+az*crest.y-vec3(19.94,24.35,28.12)*t);
    vec3 slope=fine*band*vec3(.0047,.0032,.0019);
    tilt+=vec2(dot(ax,slope),dot(az,slope))*resolved.z;
  }
  return tilt;
}
// Peak-normalised GGX distribution. Broaden unresolved glints while
// reducing peak radiance. Sky and direct light use the same surface normal.
float waterGlint(float nh,float pixel){
  float a2=.0016+.009*smoothstep(.004,.14,pixel);
  float lobe=a2/(1.-nh*nh*(1.-a2));
  return lobe*lobe*(.0016/a2);
}
`;
}

export const ripples=rippleShader(false);
export const riverRipples=rippleShader(true);

// Leave the bridge insert and winter ice injection in their own stages.
export function lakeRipples(source){
  const patch=(left,right,part)=>{
    const i=source.indexOf(left), j=source.indexOf(right,i+left.length);
    if(i<0||j<0)throw new Error('Lake shader boundary missing at '+left);
    source=source.slice(0,i+left.length)+part+source.slice(j);
  };
  patch('varying vec3 vW;','vec3 lwN(',ripples);
  patch('vec2 g=w.yz*de','if(vMoj>0.)',`*.51;
vec2 pixel=fwidth(vW.xz);
float footprint=max(pixel.x,pixel.y);
if(footprint<.55){
  vec3 chop=lwN(vW.xz*2.72+vec2(t*1.1,-t*.8));
  vec2 drift=vec2(h,spk)*.21+vec2(chop.x-.5,chop.y*.25)*.115;
  g+=(windRipples(vW.xz,t,pixel,drift)*.85+chop.yz*.24)*(1.-smoothstep(.075,.55,footprint));
}
vec3 N=normalize(vec3(g.x*.44,1.,g.y*.44));
vec3 V=normalize(cameraPosition-vW),L=normalize(uSunDir),H=normalize(L+V);
float fr=.0204+.9796*pow(1.-clamp(dot(N,V),0.,1.),5.);
vec3 body=mix(uHC[0],uHC[1],clamp(.51+.23*h,0.,1.));
vec3 sky=mix(uHC[2],uSkyTint,.32*(1.-uNight));
vec3 col=mix(body,sky,.052+.78*fr);
float nh=clamp(dot(N,H),0.,1.);
float sunVis=smoothstep(-.05,.12,L.y)*(1.-uNight*.72)+uNight*.22;
float glint=waterGlint(nh,footprint);
col+=mix(uSunCol,vec3(.55,.72,1.),uNight)*sunVis*(glint*3.8+pow(nh,108.)*.42+pow(nh,12.)*.095*fr);
`);
  return source.replace(/(col=mix\(col,pow\(uFogCol,vec3\(\.4545\)\),fg\);)(gl_FragColor=)/,
    `$1
#ifndef TONE_MAPPING
col=max(col,vec3(0.));
col=col*col*(.92+.59*min(col,vec3(1.)));
#endif
$2`);
}
