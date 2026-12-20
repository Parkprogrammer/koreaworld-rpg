// Offline shader bake. One shared river and one shared light batch.
// Run node scripts/patches/han-water.mjs --write after moving a tower.
// The two railway colours follow the Dangsan Railway Bridge night view.
// Source and visual limits are documented in docs/ASSETS.md.
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {riverRipples,lakeRipples} from './water-ripples.mjs';
import {rings} from './rain-rings.mjs';
import {bends} from '../../src/han-geo.js';
import {halls} from '../../src/landmarks/sebit-site.js';

const beamVertex=`
attribute vec3 axis;
varying vec3 vColour;
varying vec3 vTube;
void main(){
  vec3 q=(modelViewMatrix*vec4(position,1.)).xyz;
  float d=max(length(q),.01);
  vec3 line=mat3(modelViewMatrix)*axis, side=cross(q,line);
  float radius=.5*abs(uv.x), spread=min(5.,.15+d*.0019)+1.55*radius;
  q+=side*inversesqrt(max(dot(side,side),1.e-8))*sign(uv.x)*spread;
  vTube=vec3(sign(uv.x),radius/spread,uv.y);
  vColour=color*(1.-smoothstep(1450.,4900.,d));
  gl_Position=projectionMatrix*vec4(q,1.);
}`;
const beamFragment=`
uniform vec3 uF;
varying vec3 vTube,vColour;
void main(){
  float x=abs(vTube.x), r=vTube.y;
  float aa=max(.01,min(.68,fwidth(x)*.55));
  float core=(1.-smoothstep(max(0.,r-aa),r+aa,x))*min(1.,r/max(.01,aa)+.36);
  float halo=max(0.,1.-x);
  vec3 c=mix(vColour,vColour*vColour,.55);
  gl_FragColor=vec4(uF.z*(c*(.54*halo*halo+.86*core)+vColour*.28*core),1.);
}`;
const vertex=`
#include <fog_pars_vertex>
uniform vec4 uA[NB],uB[NB];
varying vec3 vW;
varying float vU,vIndex;
void main(){
  vU=uv.x;
  vec4 w=modelMatrix*vec4(position,1.);
  vW=w.xyz;
  // Ordered west to east. Reduce 24 spans to three local candidates
  // in each fragment using the 102 original river vertices as anchors.
  float best=1.e8;
  vIndex=0.;
  for(int i=0;i<NB;i++){
    float d=abs(vW.x-uA[i].x-uA[i].z*(uB[i].x+uB[i].y)*.5);
    if(d<best){best=d;vIndex=float(i);}
  }
  vec4 mvPosition=viewMatrix*w;
  gl_Position=projectionMatrix*mvPosition;
  #include <fog_vertex>
}`;
// Bake the same four lattice corners on the rendering GPU. Keep interpolation
// and analytic derivatives live so time, wind and footprint filtering agree.
const corners=`
vec4 corners(vec2 i){
  vec4 j=mod(vec4(i,i+1.),289.);
  return fract(sin(j.xzxz*127.1+j.yyww*311.7)*43758.5);
}`;
const lattice=corners+`
void main(){gl_FragColor=corners(floor(gl_FragCoord.xy));}`;
const common=`
#define S smoothstep
#define C(x) clamp(x,0.,1.)
#include <fog_pars_fragment>
uniform vec3 uF,uL,uC[4],uP[NB];
uniform samplerCube uRiverSky;
uniform vec3 uRiverLight;
${rings}
${riverRipples}
uniform vec4 uA[NB],uB[NB];
varying vec3 vW;
varying float vU,vIndex;
#ifdef RIVER_LATTICE
uniform highp sampler2D uLattice;
#else
${corners}
#endif
vec3 vn(vec2 p){
  vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f);
  #ifdef RIVER_LATTICE
  vec4 h=texelFetch(uLattice,ivec2(mod(i,289.)),0);
  #else
  vec4 h=corners(i);
  #endif
  float a=h.y-h.x,b=h.z-h.x,k=h.w-h.z-a;
  return vec3(h.x+a*u.x+(b+k*u.x)*u.y,6.*f*(1.-f)*vec2(a+k*u.y,b+k*u.x));
}
// Project a vertical silhouette onto a horizontal reflector. Distances
// are in the local metre frame of the tower and the water fragment.
void skyline(inout vec3 col,vec4 b,vec3 tint,vec2 view,float slope,vec2 wave,float glass){
  vec2 ray=b.xy-vW.xz;
  float along=dot(ray,view);
  if(along<5.||along>3800.)return;
  float y=slope*along;
  if(y>1.32*b.w)return;
  float jitter=2.2+min(42.,.056*along);
  // A facet tilted across the sightline moves the image sideways.
  // The longitudinal tilt breaks the column into bands of sky and glass.
  vec2 side=vec2(view.y,-view.x);
  float split=dot(wave,side);
  float edge=abs(dot(ray,side)+split*jitter*1.6);
  float mask=1.-S(b.z*.67,b.z+jitter,edge);
  if(mask<=0.)return;
  float head=(y+dot(view,wave)*jitter*2.4)/b.w;
  mask*=S(-.03,.09,head)*(1.-S(.88,1.18,head))*(1.-S(1800.,3800.,along));
  float face=.5+.5*split;
  vec3 day=mix(vec3(.085,.14,.19),tint,.23+.13*head);
  mask*=mix(.34,1.,S(.02,.88,face));
  float glow=S(.12,.85,wave.y+.43);
  vec3 night=tint*(.035+glow*glow*(.24+.24*S(.7,1.,head)));
  col=mix(col,mix(day,night,S(.16,.99,uF.z)),mask*glass);
}
// Approximate the three illuminated curved facades. Intersect the reflected
// ray with each ellipse in its own axes, then break up the bands with ripples.
vec3 sevit(vec2 p,vec2 view,float slope,vec2 wave,vec2 axis,vec2 radii,float height){
  mat2 basis=mat2(axis,vec2(-axis.y,axis.x));
  vec2 q=(p+wave*3.5)*basis/radii, v=view*basis/radii;
  float a=dot(v,v), b=dot(q,v), det=b*b-a*(dot(q,q)-1.);
  if(det<=0.||b>=0.)return vec3(0.);
  float t=(-b-sqrt(det))/a;
  float y=t*slope+wave.y*min(12.,3.+t*.08);
  float mask=S(-.5,4.,y)*(1.-S(height*.73,height*1.3,y))*S(0.,.24,det/a);
  vec2 hit=q+t*v;
  float h=4.03+1.15*sin(4.*hit.x+hit.y+.16*y)+.68*cos(hit.y*5.-y*.4);
  vec3 hue=.5+.5*cos(vec3(h)-vec3(0.,2.094,4.189));
  hue=mix(vec3(.74,.46,.21),hue*hue,S(3.,7.,y));
  float glint=S(-.15,.64,wave.x+.4*wave.y);
  return hue*mask*(.055+.52*glint*glint);
}
void main(){
  float t=uF.x,dm=length(cameraPosition-vW),a=.52;
  vec2 foot=fwidth(vW.xz);
  float pixel=max(foot.x,foot.y);
  vec2 q=vW.xz*.13;
  vec3 w=vec3(.5*.52*(1.+.6+.36+.216),0.,0.);
  mat2 R=mat2(.8,-.6,.6,.8),M=mat2(1.);
  // One lattice cell projects to less than one pixel near the horizon.
  // Converge to its mean height, removing the unresolved slope without
  // changing the waterline. Later octaves have even smaller cells.
  // At grazing angles the footprint is long and narrow. Its area keeps
  // cross-view variations that the longest axis alone would erase.
  vec2 dx=dFdx(vW.xz),dy=dFdy(vW.xz);
  float cellWidth=sqrt(abs(dx.x*dy.y-dx.y*dy.x));
  float footprint=.13*cellWidth;
  for(int i=0;i<4;i++){
    if(footprint>=1.)break;
    vec3 n=vn(q+vec2(t*(i==1?-.34:.38),t*(i==2?-.28:.24)));
    n=(n-vec3(.5,0.,0.))*(1.-S(.25,1.,footprint));
    w+=vec3(n.x*a,(n.yz*M)*a);
    footprint*=2.1;
    q=R*q*2.1+17.3;M=R*M*2.1;a*=.6;
  }
  float h=w.x*2.-.93,spk=.5;
  if(cellWidth<1.82)spk=mix(vn(vW.xz*.55+vec2(t*.9,-t*.65)).x,.5,S(.45,1.82,cellWidth));
  float de=exp(-dm*.0017),ea=S(.004,.18,min(vU,1.-vU)+(h-.07)*.032),wb=1.-ea;
  // Keep the broad motion, but reduce its slope to 40% of the old
  // value. Reuse the moving noise to bend and vary short wave packets
  // independently of the camera, without an extra noise lookup.
  vec2 g=w.yz*de*.264;
  if(pixel<.65){
    vec2 drift=vec2(h,spk-.5)*.46+w.yz*.044;
    float packet=.91+.42*(spk-.5)+.22*h;
    g+=windRipples(vW.xz,t,foot,drift)*packet;
  }
  float close=1.-S(.012,.10,pixel);
  if(close>.001){
    vec2 chop=vn(R*vW.xz*11.+vec2(-t*2.2,t*.87)).yz*R;
    g+=chop*(.29*close);
    if(uRiverLight.y>.001)g+=rainSlope(vW.xz,t,min(foot.x,foot.y))*close*uRiverLight.y*1.6;
  }
  vec3 N=normalize(vec3(g.x*.16,1.,g.y*.16));
  vec3 V=normalize(cameraPosition-vW),H=normalize(normalize(uL)+V);
  // Air to water, n = 1.333. Keep crest backs dark at grazing angles.
  float fr=.0204+.9796*pow(1.-C(dot(N,V)),5.);
  float nh=C(dot(N,H));
  vec3 col=mix(mix(uC[0],uC[1],C(.5+.3*h)),uC[2],min(fr*(.74+uF.z*.12),.84))*mix(1.,.94,wb);
  if(uRiverLight.x>.5){
    // Sample the shared filtered sky. Keep rays that dip below the
    // horizon out of the probe's artificial ground hemisphere.
    vec3 ray=reflect(-V,N);
    ray.y=max(.055,ray.y);
    vec3 sky=textureLod(uRiverSky,ray,.62+.75*(1.-de)+.53*uRiverLight.z).rgb;
    sky=sky/(1.+.78*sky);
    float day=1.-S(.58,.98,uF.z);
    sky=mix(sky,vec3(.445,.481,.515),day*uRiverLight.z*.79);
    // Approximate shallow sediment through a refracted ray near the bank.
    // The strip has no measured bed depth or underwater scene texture.
    vec3 body=mix(uC[0],uC[1],C(.47+.36*h));
    float bank=1.-S(.035,.19,min(vU,1.-vU));
    if(bank>.001){
      vec3 under=refract(-V,N,.75);
      float depth=.5+2.*(1.-bank);
      vec2 bed=vW.xz+under.xz*(depth/max(.2,-under.y));
      float silt=vn(bed*.64).x;
      // Attenuate the reflected bed colour over the return path.
      vec3 transmission=exp(-vec3(.89,.59,.72)*depth/max(.28,-under.y));
      float sand=vn(bed*2.24+vec2(silt)).x;
      vec3 bottom=vec3(.24,.205,.128)*(.42+.71*silt+.36*sand);
      body=mix(body,bottom,bank*transmission*(1.-uF.z));
    }
    float mirror=(.115+.83*fr)*S(-.12,.13,V.y);
    vec3 water=mix(body*(1.-.24*uRiverLight.z),sky,mirror);
    col=mix(col,water,.34+.52*day);
  }
  vec2 camera=cameraPosition.xz-vW.xz;
  float dl=max(.05,length(camera)), eye=cameraPosition.y-vW.y;
  vec2 view=-camera/dl;
  float slope=max(.00001,eye/dl);
  float aa=max(.02,min(5.,fwidth(dm)));
  float glass=(1.-S(.45,1.15,slope))*S(.02,1.3,eye)*(.68-.32*S(400.,1900.,dl))*ea;
  vec2 wave=clamp(N.xz*3.35+vec2(h*.31+(spk-.5)*.25,h*.16+(spk-.5)*.56),vec2(-1.),vec2(1.));
`;

// Metres in Hangang Bridge coordinates. The silhouette covers the main
// landmass from the terrain tiles, not individual trees or structures.
export const island = {centre:468, lateral:-17, skew:.07, a:106, b:373};
export const range = {bright:960, standard:580};
// Estimated formwork sizes. Project along each face to keep grain in
// metres on tapered columns without stretching the roadway atlas.
const concrete = [`
varying vec3 vCast;
uniform float riverLevel;
uniform vec3 riverClock;
float castHash(vec2 x){
  vec3 p=fract(x.xyx*vec3(.1031,.11369,.13787));
  p+=dot(p,p.yzx+19.19);
  return fract((p.x+p.y)*p.z);
}
float castNoise(vec2 p){
  vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(castHash(i),castHash(i+vec2(1,0)),f.x),
             mix(castHash(i+vec2(0,1)),castHash(i+vec2(1)),f.x),f.y);
}
`,`
vec2 castSize=fwidth(vCast.xy);
if(vCast.z>1.5){
  // Horizontal caps need two plan coordinates. A wall projection collapses
  // on an upward normal and used to leave a glowing white rectangle.
  vec2 top=vCast.xy;
  float fade=1.-smoothstep(.035,.21,max(castSize.x,castSize.y));
  float grain=castNoise(top*6.)-.5, wear=castNoise(top*.86)-.5;
  float grit=castHash(floor(top*107.))-.5;
  vec2 line=abs(fract(top/1.8+.5)-.5)*1.8;
  float seam=1.-smoothstep(.004,.017+max(castSize.x,castSize.y),min(line.x,line.y));
  diffuseColor.rgb*=vec3(.36,.35,.32)*(.97+fade*(.26*grain+.38*wear-.1*seam+.19*grit));
}else if(vCast.z>.5){
  vec2 m=vCast.xy-vec2(0.,riverLevel);
  float px=max(.001,max(castSize.x,castSize.y));
  float close=1.-smoothstep(.07,.32,px);
  vec2 cell=m/vec2(1.8,1.14);
  float stain=castNoise(m*vec2(4.7,.53)), runoff=castNoise(m*vec2(12.,.63));
  float mottling=castNoise(m*2.3)*.17+.14*stain+.09*runoff;
  vec2 seam=abs(fract(cell+.5)-.5)*vec2(1.8,1.14);
  float joint=1.-smoothstep(.002,.009+px,min(seam.x,seam.y));
  float hole=length((fract(cell*vec2(2.,2.))-.5)*vec2(.90,.57));
  float ties=(1.-smoothstep(.012,.023+px,hole))*(1.-smoothstep(.02,.06,px));
  float grit=(castHash(floor(m*144.))-.5)*(1.-smoothstep(.004,.022,px));
  float waterline=m.y;
  if(close>0. && m.y<1.2){
    // Run-up on the exposed face. The actual river level and the deck
    // geometry stay fixed. Slightly lag the darker retreating water mark.
    float t=riverClock.x;
    float surge=.5+.5*sin(2.6*m.x-2.9*t+2.4*stain);
    float crossWave=.5+.5*sin(5.4*m.x+4.5*t+runoff);
    waterline-=close*(.018+.063*surge+.049*crossWave+.032*(runoff-.5));
  }
  float wet=1.-smoothstep(.045,.46,waterline-.18*stain-.15*runoff);
  float tide=1.-smoothstep(.02,.08,abs(m.y-.41-.094*stain));
  vec3 tone=vec3(.79,.78,.73)*(.58+close*(mottling-.20+.16*grit
       +.08*(castHash(floor(cell))-.5)-.105*joint-.23*ties));
  float moss=smoothstep(.39,.86,runoff*.38+stain*.62)*wet;
  diffuseColor.rgb*=tone*mix(vec3(1.),vec3(.37,.44,.36),wet)*(1.-tide*.24-.29*moss);
  if(close>.0 && m.y<.35){
    float froth=castNoise(m*vec2(34.,54.)-vec2(riverClock.x*1.7,0.));
    float swash=waterline+.046*(froth-.5);
    float rim=1.-smoothstep(.0,.029+px,abs(swash));
    vec3 film=vec3(.006,.013,.016)*(.38+1.37*froth);
    float crest=smoothstep(.39,.79,.73*froth+.27*runoff);
    diffuseColor.rgb=mix(diffuseColor.rgb,film,close*(1.-smoothstep(-.038,.028+px,swash)));
    diffuseColor.rgb+=vec3(.049,.070,.071)*close*rim*crest;
  }
}
`];
const bridge=`
  // Cast the planar reflected view onto the near edge of each deck. The
  // signed longitudinal coordinate follows the view as the observer moves.
  int first=min(max(0,int(vIndex+.5)-1),NB-3);
  vec3 shine=vec3(0.);
SEVIT
  float shade=0., wake=0., pierLight=0.;
  for(int j=0;j<3;j++){
    int i=first+j;
    vec2 o=uA[i].xy,u=uA[i].zw,n=vec2(-u.y,u.x);
    vec4 b=uB[i];
    vec2 rel=vW.xz-o;
    float side=dot(rel,n), hw=abs(b.z), dist=abs(side)-hw;
    // The lit rail piers and the fountain bridge have a longer sheen.
    // Restrict it to these spans. The same three candidates still cover
    // every reflecting triangle in the confluence and on the far bank.
    bool beacon=b.z<0.||b.w<0.;
    float reach=beacon?${range.bright}.:${range.standard}.;
    if(dist>reach)continue;
    float station=dot(rel,u);
    #ifndef TONE_MAPPING
    // Match the regular pier runs in buildHanRiverSystem. The uniform
    // array omits some rail bridges, so identify exceptions by origin.
    if(dist<57.&&pixel<.32&&b.z>0.&&!(SKIP_PIERS)){
      bool west=WEST_PIERS;
      float spacing=WIDE_PIERS?120.:88.;
      float start=west?-26.:b.x+24., end=west?1100.:b.y-16.;
      float centre=start+spacing*floor((station-start)/spacing+.5);
      float across=abs(station-centre);
      if(centre>=start&&centre<end&&across<13.){
        float lateral=side;
        PIER_OFFSETS
        // Intersect the reflected ray with the footing and the closest
        // shaft in deck coordinates. The same normal moves both the
        // outline and the sky; a view parallel to a face stays finite.
        vec3 ray=reflect(-V,N);
        vec2 pos=vec2(station-centre,lateral);
        vec2 dir=vec2(dot(ray.xz,u),dot(ray.xz,n));
        vec2 inv=mix(vec2(-1.),vec2(1.),step(vec2(0.),dir))/max(abs(dir),vec2(.0001));
        vec2 halfBase=vec2(2.30,.604*hw);
        vec2 mid=-pos*inv, extent=halfBase*abs(inv);
        vec2 entry=mid-extent, exitAt=mid+extent;
        float startHit=max(entry.x,entry.y);
        float endHit=min(exitAt.x,exitAt.y);
        float height=ray.y*startHit;
        float baseHit=step(max(.0,startHit),endHit)*step(.0,height)*(1.-S(1.64,1.86,height));
        bool twin=hw>=13.;
        float axis=twin?sign(lateral)*hw*.432:0.;
        mid.y+=axis*inv.y;
        extent=vec2(1.8,twin?1.42:hw*.41)*abs(inv);
        entry=mid-extent;
        exitAt=mid+extent;
        float shaft=max(entry.x,entry.y);
        float yHit=shaft*ray.y;
        float shaftHit=step(.0,shaft)*step(shaft,min(exitAt.x,exitAt.y))*S(1.68,1.92,yHit)
                       *(1.-S(.52*abs(b.w),.86*abs(b.w),yHit))*(1.-S(9.,24.,shaft));
        float clear=(1.-S(7.,13.,across))*(1.-S(.08,.29,pixel))*S(.01,.13,ray.y);
        float image=max(baseHit*mix(.43,.83,S(.05,.59,height)),shaftHit);
        pierLight=max(pierLight,image*clear*(.26+.32*fr));
        float downstream=-sign(n.x)*lateral;
        vec2 delta=vec2(across-2.3,abs(lateral)-.604*hw);
        float edge=length(max(delta,0.))+min(max(delta.x,delta.y),0.);
        float tail=max(0.,downstream-.6*hw);
        float feather=vn(vec2(station,downstream-t*.84)*2.1+w.yz*.08).x;
        // Foam gathers on the upstream edge and breaks into streaks downstream.
        float nose=1.-S(-.61*hw,-.40*hw,downstream);
        float front=edge+.18*h+.16*(feather-.5);
        float bow=exp(-3.6*abs(front))*(.32+.68*nose);
        // Swash stays attached to the footing while the outer crests move.
        // Use the same filtered wind field as the rest of the river.
        float lace=1.-S(.025,.16+pixel,abs(front-.12-.08*wave.x));
        float stipple=S(.16,.8,feather+.25*spk+.21*wave.y);
        float flank=across-2.3-.24*tail+.38*h;
        float trail=exp(-abs(flank)/( .35+.06*tail))*S(.1,1.,tail)*(1.-S(3.,22.,tail));
        float ripple=.5+.5*cos(8.*edge-3.4*t+h*2.);
        float fringe=ripple*exp(-.73*abs(edge))*(1.-S(.09,.29,pixel));
        float bubbles=pixel<.13 ? vn(vW.xz*13.+vec2(t,-t*.71)).x : .5;
        float foam=(.21+.79*stipple)*bow+(.76*trail+.29*fringe+.69*lace)*stipple;
        foam*=1.+1.31*(bubbles-.5)*(1.-S(.03,.13,pixel));
        wake=max(wake,foam*(1.-S(.14,.32,pixel)));
      }
    }
    #endif
    if(dist<25.&&station>b.x&&station<b.y)
      shade=max(shade,1.-S(-5.,18.,dist));
    float signEye=sign(dot(cameraPosition.xz-o,n)), facing=-signEye*dot(n,view);
    if(facing<=.035||side*signEye<hw-6.||eye<=.01)continue;
    float along=max(0.,dist)/facing;
    if(along>reach)continue;
    float span=station+dot(view,u)*along;
    if(span<b.x-16.||span>b.y+16.)continue;
    float ends=S(-16.,12.,min(span-b.x,b.y-span));
    // Hangang Bridge crosses Nodeul Island. Fade any reflected path
    // that crosses the island, including rays to the opposite channel.
    // Work in deck station / lateral metres relative to the packed bridge.
    if(abs(o.x-NODEUL_X)<1.){
      vec2 centre=vec2(${island.centre}.,${island.lateral}.);
      vec2 axes=vec2(${island.a}.,${island.b}.);
      vec2 a=(vec2(station-${island.skew}*side,side)-centre)/axes;
      vec2 leg=vec2(span-station,signEye*hw-side);
      vec2 ray=vec2(leg.x-${island.skew}*leg.y,leg.y)/axes;
      float t=C(-dot(a,ray)/max(dot(ray,ray),.0001));
      ends*=S(.87,1.03,length(a+ray*t));
    }
    // Cached builds supplied a flag in w instead of deck height.
    // Use their nominal 17.6 m deck and the same water level.
    bool legacy=abs(b.w)<1.1;
    float level=legacy?14.05:abs(b.w),y=along*slope;
    float spread=1.9+min(.071*along,beacon?45.:26.)+.48*aa;
    float tip=(y-level)/spread;
    float line=1./(1.+tip*tip);
    float smear=(1.-S(.42*reach,reach,along))*(1.-S(44.,beacon?210.:98.,y))*ends;
    float flutter=C(.42+wave.y*.84+wave.x*.46);
    if(uF.z==0.){
      shade=max(shade,(.05+.38*line)*smear);
      continue;
    }
    bool rail=b.z<0.;
    vec3 hue=rail?vec3(.079,.64,1.):uP[i];
    if(b.w<0.||(legacy&&b.w>0.))hue=C(abs(mod((span-b.x)/(b.y-b.x)*5.1+vec3(0.,4.,2.),6.)-3.)-1.);
    float width=rail?40.:52.;
    // Separate the projected lamps with the local surface slope. Keep
    // the anchor fixed at the waterline and blur the more distant tails.
    float dx=span-b.x+(wave.x+.45*wave.y+.34*(spk-.5))*min(rail?16.:22.,2.4+.092*along);
    float bulb=abs(fract((dx-(rail?0.:18.))/width+.5)-.5)*width;
    float fleck=1.-S(0.,2.4+aa,bulb);
    float projection=mix(.24,1.,line)*(.47+.53*line);
    // The illuminated pier reaches the water. Its reflection begins
    // at the foot and ends below a fan of blue along the girder.
    float beam=rail?.84:.58;
    vec3 direct=hue*projection*(.1+beam*flutter*flutter);
    float phase=(y-(rail?.52*level:level+8.))/max(4.,spread*1.4);
    vec3 lamps=mix(vec3(.94,.79,.55),vec3(1.,.39,.053),float(rail));
    float lamp=1./(1.+phase*phase);
    if(rail){
      lamp=.62*lamp+.38*(1.-S(.55*level,1.4*level+spread,y));
      direct+=hue*(.07+.17*flutter)*line*line;
      fleck=1.-S(.45,4.+aa,bulb);
    }
    if(beacon){
      // Along the reflected ray, rough facets produce a tail toward the
      // viewer. Separate the warm pier lights from the cooler edge ribbon.
      float tilt=abs(y-level)/(8.+along*.16);
      float fade=1./(1.+tilt*tilt);
      float grain=S(.24,.86,flutter);
      float fan=1.-S(1.2,6.7+aa,bulb);
      direct+=fade*hue*(.044+grain*(.135+.41*fan));
      if(rail){
        direct*=1.-.86*fan;
        lamps=vec3(1.,.435,.063);
        lamp+=fade*(.18+.57*grain);
        fleck=mix(fleck,fan,.55);
      }
    }
    float breakup=mix(1.,.26+1.05*S(.21,.81,spk+.48*h),S(3.,49.,along));
    shine+=smear*(direct+lamps*fleck*(.17+.89*flutter)*lamp*breakup);
  }
  col*=1.-.39*shade;
  col=mix(col,vec3(.39,.41,.42)*(1.-.82*uF.z),pierLight);
  col=mix(col,vec3(.55,.63,.64)*(1.-.76*uF.z),min(.52,wake*.52));
  // Smooth saturated specular peaks to keep some colour at bright centres.
  col+=shine*uF.z*(.84+.16*de)/(1.+.31*shine);
  float glint=waterGlint(nh,pixel);
  float radiance=4.8*glint+pow(nh,94.)*.43+pow(nh,11.)*.105*(.35+.65*fr);
  // The river palette and panorama are display-referred. Decode the
  // body before adding the sun so strong glints retain their headroom.
  #ifndef TONE_MAPPING
  col=max(col,vec3(0.));
  col=col*col*(.92+.59*min(col,vec3(1.)));
  radiance*=1.65;
  #endif
  col+=uC[3]*uF.y*(1.-.97*uRiverLight.z)*radiance*(1.-wb*.5)*(1.-.73*shade);
  gl_FragColor=vec4(col,.96*ea);
  #include <fog_fragment>
}`;

// Project the mapped major office masses only, not annexes and antennas.
// Values for colour and apparent widths are estimates, not photometry.
const json=path=>JSON.parse(readFileSync(new URL('../../public/'+path,import.meta.url)));
export function hanWater(){
  const {origin}=json('chunks/manifest.json');
  const {bridges,packed}=json('data/han-river.json');
  const key=bridges.findIndex(([name])=>name==='한강대교');
  const nodeul=packed[key]?.[2];
  assert.ok(Number.isFinite(nodeul) && packed.filter(q=>Math.abs(q[2]-nodeul)<1).length===1);
  const {landmarkDemY,heroLandmarks}=json('data/world-static.json');
  const {farShapes,meta}=json('data/landmarks-meta.json');
  const number=n=>n.toFixed(2);
  const cluster=[];
  function block(id,index,tint){
    const record=meta.find(m=>m.id===id);
    const site=record.inline?record:heroLandmarks.find(m=>m.id===id);
    const [kind,a,b,c,w,h,d]=farShapes[id][index];
    const x=(site.lon-origin.lon)*origin.kx+a,z=(origin.lat-site.lat)*origin.kz+c;
    const tall=kind==='f';
    const height=landmarkDemY[id]+(tall?(id==='63-building'?249.6:site.h):b+h)-3.55;
    assert.ok(height>150 && (tall||kind==='b'&&w>20&&d>20));
    const radius=tall?w*.94:Math.hypot(w,d)*.465;
    if(id==='parc1'||id==='ifc-parc1')cluster.push([x,z,radius]);
    return 'skyline(col,vec4('+[x,z,radius,height].map(number).join(',')+'),vec3('+tint+'),view,slope,wave,glass);';
  }
  const west=[
    block('63-building',0,'.96,.56,.18'),
    block('parc1',0,'.94,.37,.32'),block('parc1',7,'.78,.39,.38'),
    ...[0,1,2].map(i=>block('ifc-parc1',i,'.27,.45,.64'))
  ],east=block('lotte-tower',0,'.48,.59,.78');
  // A side-on ray cannot reach the five Yeouido towers outside their
  // projected disk. Include both the edge feather and maximum lateral wave.
  const centreOf=k=>cluster.reduce((sum,row)=>sum+row[k],0)/cluster.length;
  const cx=centreOf(0),cz=centreOf(1);
  const reach=Math.ceil(Math.max(...cluster.map(([x,z,r])=>Math.hypot(x-cx,z-cz)+r))
                         +44.2*(1+1.6*Math.SQRT2)+1);
  const city=`
  if(glass>.001){
    if(vW.x<1600.&&vW.x> -8200.){
      ${west[0]}
      vec2 offset=vec2(${number(cx)},${number(cz)})-vW.xz;
      if(abs(dot(offset,vec2(view.y,-view.x)))<${reach}.){
        ${west.slice(1).join('')}
      }
    }else if(vW.x>6200.&&vW.x<15300.){${east}}
  }
`;
  const island=heroLandmarks.find(m=>m.id==='sebit');
  const centre=[(island.lon-origin.lon)*origin.kx,(origin.lat-island.lat)*origin.kz].map(number);
  const lights=halls.map(([x,z,a,b,t,h])=>{
    const axis=[Math.cos(t),Math.sin(t)].map(n=>n.toFixed(5));
    return `    shine+=sevit(site-vec2(${number(x)},${number(z)}),view,slope,wave,vec2(${axis}),vec2(${number(a)},${number(b)}),${number(h+1.95)});`;
  }).join('\n');
  const sevit=`  vec2 site=vW.xz-vec2(${centre});
  if(uF.z>.01 && dot(site,site)<160000. && dm<1800.){
${lights}
    shine*=ea*(1.-S(180.,400.,length(site)))*(1.-S(1000.,1800.,dm));
  }`;
  const atPier=i=>'abs(o.x-('+number(packed[i][2])+'))<1.';
  // The bridge mesh offsets each pier from its chord at the pier station.
  const offsets=[5,8,9,23].map(i=>{
    const points=bends[i];
    const pieces=points.slice(1).map(([b,q],j)=>{
      const [a,p]=points[j];
      return '('+number(q-p)+')*C((centre-('+number(a)+'))/'+number(b-a)+')';
    });
    return 'if('+atPier(i)+')lateral-=('+number(points[0][1])+'+'+pieces.join('+')+');';
  });
  const spans=bridge.replace('PIER_OFFSETS',offsets.join('\n        ')).replace('SKIP_PIERS',[11,13,18].map(atPier).join('||'))
                    .replace('WEST_PIERS',[8,9].map(atPier).join('||'))
                    .replace('WIDE_PIERS',atPier(4));
  return {concrete, lattice, v:vertex, f:common+city+spans.replace('SEVIT',sevit).replace('NODEUL_X','('+number(nodeul)+')'), beam:[beamVertex,beamFragment]};
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const url=new URL('../../public/data/streamer-shaders.json',import.meta.url);
  const source=readFileSync(url,'utf8'), {hanWater:row,lake}=JSON.parse(source);
  const fragment=lakeRipples(lake[1]);
  const lakeVertex=lake[0].replace('void main(){vec4 w=', 'varying vec2 lakeBed;void main(){lakeBed=uv;vec4 w=');
  const fresh=hanWater();
  if (process.argv.includes('--write')) {
    const patched=source.replace(JSON.stringify(lake[0]),()=>JSON.stringify(lakeVertex)).replace(JSON.stringify(lake[1]),()=>JSON.stringify(fragment))
      .replace(JSON.stringify(row),()=>JSON.stringify({...row,...fresh}));
    assert.deepEqual(JSON.parse(patched).hanWater,{...row,...fresh});
    writeFileSync(url,patched);
  } else {
    assert.equal(lake[0],lakeVertex);
    assert.equal(lake[1],fragment);
    for (const key of Object.keys(fresh)) assert.deepEqual(row[key],fresh[key]);
  }
}
