// Rebuild with node scripts/patches/wet-pavement.mjs --write.
import { readFileSync, writeFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { scans } from './surface-scans.mjs';
import { rings } from './rain-rings.mjs';

const path = new URL('../../public/data/streamer-shaders.json', import.meta.url);
const source = readFileSync(path, 'utf8');
const data = JSON.parse(source);
const edit = (part, code) => {
  const pair = data.road.find(([key]) => key === part);
  const mark = '/* rain film */';
  pair[1] = pair[1].split(mark)[0].trimEnd() + '\n' + mark + '\n' + code.trim() + '\n';
};

// Both road projections need explicit gradients inside divergent masks.
// Supply metres per pixel for wear and a roughness footprint for the facade.
const color = data.road.find(([key]) => key === 'color_fragment');
color[1] = color[1].replace('textureGrad(tStreetWear,uv,stDx*flip*.19375,stDy*flip*.19375).rg',
  'roadProjection(tStreetWear,uv,stDx,stDy,flip*.19375)');
edit('common', `
uniform float uRain,uTime;
uniform sampler2D uFrontage;
${scans}
vec2 roadProjection(sampler2D source,vec2 uv,vec2 dx,vec2 dy,vec2 scale){
  return surfaceRead(source,uv,dx*scale,dy*scale).rg;
}
${rings}
// Intersect the reflected ray with the same four street elevations used
// by the tower glazing. Suppress the approximation outside the two avenues.
float wetBlock(vec3 ray,float blur){
  vec3 at=vR01W-vec3(4376.574,26.61,7605.622);
  if(dot(at.xz,at.xz)>250000.||textureSize(uFrontage,0).x<2)return 1.;
  mat2 grid=mat2(.934124,.356949,-.356949,.934124);
  vec2 p=grid*at.xz, d=grid*ray.xz;
  float side=0.;
  vec2 axis=abs(p+28.*d);
  if(axis.y<axis.x){p=p.yx;d=d.yx;side=2.;}
  float dir=sign(d.x);
  float t=(33.-dir*p.x)/max(.04,abs(d.x));
  vec2 hit=vec2(p.y,at.y)+vec2(d.y,ray.y)*t;
  float end=side>0.?304.:430.;
  float k=(1.-S(20.,31.,abs(p.x)))*S(.06,.23,abs(d.x))*(1.-S(end,end+50.,abs(hit.x)));
  k*=S(0.,6.,abs(axis.x-axis.y))*S(2.,11.,t)*(1.-S(120.,151.,hit.y))*S(-2.,1.,hit.y);
  float band=side+step(dir,0.);
  vec2 uv=vec2(.5+hit.x/1024.,(band+clamp((240.-hit.y*1.5)/256.,.04,.96))*.25);
  if(k<.001)return 1.;
  float wall=roadProjection(uFrontage,uv,vec2(1.,0.),vec2(0.,1.),vec2(blur,blur*1.45)/1024.).r;
  return mix(1.,.065+.98*wall*wall,k);
}
// Shop edges contain actual displayed bays and their on/off and tint bits.
// Intersect the nearest one above the road and below the top of the shop.
vec3 wetShop(vec3 ray){
  vec3 tint=vec3(0.);
  float nearest=46.;
  for(int j=0;j<8;j++){
    vec4 a=uShopEdge[2*j];
    if(a.w<=0.)break;
    highp vec4 b=uShopEdge[2*j+1];
    float approach=-dot(ray.xz,b.xy);
    if(approach<.09)continue;
    vec2 rel=vR01W.xz-a.xy;
    float t=dot(rel,b.xy)/approach;
    if(t<=0.||t>=nearest)continue;
    float y=vR01W.y-a.z+t*ray.y;
    float x=dot(rel+ray.xz*t,vec2(-b.y,b.x));
    if(abs(x)>=a.w||y<0.||y>3.9)continue;
    nearest=t;
    highp int code=int(b.w),n=code&15;
    float bay=(x/a.w+1.)*.5*float(n);
    int tone=(code>>(4+2*int(bay)))&3;
    vec3 lamp=tone==1?vec3(1.,.58,.27):tone==2?vec3(1.,.78,.54):vec3(.72,.84,1.);
    float lens=1.-S(.26,.51,abs(fract(bay)-.5));
    float veil=S(.0,.68,y)*(1.-S(2.5,3.9,y))*(1.-S(28.,46.,t));
    tint=tone==0?vec3(0.):lamp*(veil*lens*b.z);
  }
  return tint;
}
`);

edit('color_fragment', `
// The road mask already excludes paint, utility lids and sidewalk paving.
// Bitumen stays smoother between the stones under a rain film.
vec3 roadScan=vec3(0.);
vec2 walkSlope=vec2(0.);
float grainMix=uScans*stRoad*rdAsp*(1.-rdSn)*(1.-S(.023,.12,rdFw));
if(grainMix>.001){
  SurfaceSample aggregate=readScan(vec2(0.),stPos*.25,stDx*.25,stDy*.25);
  float grit=dot(aggregate.tint,vec3(.25,.6,.15))-1.;
  roadScan=vec3(aggregate.slope,aggregate.rough-.35*grit)*grainMix;
  diffuseColor.rgb*=mix(vec3(1.),clamp(aggregate.tint+.78*grit,.53,1.58),grainMix);
}
// Concrete aggregate sits under the existing herringbone and tactile ribs.
float poreMix=uScans*stPaved*(1.-rdSn)*(1.-.8*walkSeal)*(1.-S(.017,.085,rdFw));
if(poreMix>.001){
  SurfaceSample pores=readScan(vec2(1.,0.),stPos,stDx,stDy);
  walkSlope=pores.slope*poreMix;
  diffuseColor.rgb*=mix(vec3(1.),clamp(pores.tint,.56,1.4),.86*poreMix);
}
float rdWater=0.;
vec2 rdRing=vec2(0.);
if(uWet>.001&&rdAsp>.1&&vR01N.y>.8){
  float edge=(mac-.5)*.4+stGrain+roadScan.z;
  float pool=clamp(rdPud*(1.+edge*1.24+stWear*.7),0.,1.);
  rdWater=uWet*rdAsp*(1.-rdSn)*(.14+.86*pool)*(1.-S(.14,.65,rdFw));
  if(uRain>.001&&rdWater>.05&&rdFw<.072){
    rdRing=rainSlope(vR01L.xz,uTime,rdFw*.5)*uRain*(1.-S(.014,.072,rdFw));
  }
  diffuseColor.rgb*=1.-.31*rdWater;
}
`);
edit('normal_fragment_maps', `
if(poreMix>.001){
  vec3 bump=mat3(viewMatrix)*vec3(walkSlope.x,0.,walkSlope.y);
  normal=normalize(normal+(bump-normal*dot(bump,normal))*(1.-.6*uWet));
}
if(rdWater>.05){
  normal=normalize(normal+mat3(viewMatrix)*vec3(rdRing.x,0.,rdRing.y)*(.32*rdWater));
}
`);
// The original two layers of amber street lamps only contribute after dusk.
const em = data.road.find(([key]) => key === 'emissivemap_fragment');
// Skip both light layers during daylight, including their three noise
// fields. Reject low-energy streaks before computing their grain and tint.
if (!em[1].includes('if(uNight>.15){vec2 vd=')) {
  em[1] = em[1]
    .replace('vec2 vd=rdV.xz/rdH', 'vec3 nRef=vec3(0.);if(uNight>.15){vec2 vd=rdV.xz/rdH')
    .replace('vec3 nRef=vec3(0.);if(uNight>.15)for(int ly=', 'for(int ly=')
    .replace('vec3 nRef=vec3(0.);for(int ly=', 'for(int ly=')
    .replace('float sh=mix(.88', 'if(st<.001)continue;float sh=mix(.88')
    .replace('*.09*rdPud;totalEmissiveRadiance', '*.09*rdPud;}totalEmissiveRadiance');
}
assert.ok(em[1].includes('if(uNight>.15){vec2 vd=') && em[1].includes('rdPud;}totalEmissiveRadiance'));
// Reuse the prefiltered sky radiance that MeshStandardMaterial has already
// evaluated at the rippled normal. No second environment read.
edit('lights_fragment_end', `
if(rdWater>.001){
  vec3 v=normalize(cameraPosition-vR01W);
  vec2 ripple=rdRing*.23+stPbr.xy*.078;
  vec3 n=normalize(vR01N+vec3(ripple.x,0.,ripple.y));
  vec3 ray=reflect(-v,n);
  ray.y=max(.035,ray.y);
  float grazing=1.-clamp(dot(n,v),0.,1.);
  float reflectance=.046+.72*grazing*grazing*grazing;
  float blur=mix(6.,1.55,rdPud)+3.*S(.012,.17,rdFw);
  vec3 sky=uSkyTint*.34;
  #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
    sky=radiance/max(.05,envMapIntensity);
  #endif
  float facade=uNight>.93?1.:wetBlock(ray,blur);
  vec3 ref=sky/(1.+sky)*facade*(1.-.86*uNight);
  ref*=.79+.24*stGrain;
  ref+=vec3(.11,.14,.17)*length(rdRing)*(1.-.76*uNight);
  if(uNight>.2&&rdWater>.15&&uShopEdge[0].w>0.){
    float strength=S(.15,.33,rdWater)*(1.-S(22.,44.,distance(cameraPosition,vR01W)));
    if(strength>.001)ref+=wetShop(ray)*(.86*S(.2,.75,uNight)*strength);
  }
  totalEmissiveRadiance+=rdWater*reflectance*ref;
}
`);
const next=JSON.stringify(data);
if(process.argv.includes('--write')) writeFileSync(path,next);
else assert.ok(next===source, 'regenerate wet pavement shader');
