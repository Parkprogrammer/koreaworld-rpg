// Rebuild with node scripts/patches/car-cabin.mjs --write (without --write it only checks that the baked shader is current).
// Vehicle glazing shows the cabin behind it, and bus glass mirrors the building fronts beside it (car glass and paint: car-coat.mjs).
// Both stay in the existing draw: no pass, no texture, two flat varyings. Data: public/traffic-ext/car-cabin.js
// (cabin box per model as uCab, roof line beside each car as the instanced attribute aStreet).
//
// Simplifications, all estimates: seats and sitters are flat rounded cut-outs on two crossed planes per row; one driver in every moving
// car, a front passenger in 30%, rear passengers in about 20%, 42% of bus seats taken; side and rear glass lets 32% of the light
// through, a windscreen 62%, bus glass 60%, the pane on the far side 28%; building fronts stand 14 m from the car, 16 m wide, with a floor every 3.3 m; their
// height is the measured roof line, their colour is not. Parked vehicles are empty. Low-spec devices skip all of it (no CAR_CABIN).
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { minifyGLSL } from '../vite-glsl-minify.mjs';

const BEGIN = '\n/* cabin and street */\n', END = '\n/* cabin and street end */', LAMP = '\n/* street lamp reflection */\n';
const glsl = s => minifyGLSL(s, false).trim();

export const cabinChunks = [
  // 0 vertex declarations
  glsl(`
#ifdef CAR_CABIN
attribute vec4 aStreet;flat varying vec3 vStreet;flat varying vec4 vCabQ;
#endif`),
  // 1 vertex main: the rotation from the car's axes to view space as a quaternion, the roof lines, and the distance driven along
  // the car's own heading (so the building fronts slide past in the mirror image)
  glsl(`
#ifdef CAR_CABIN
{
mat3 cq=mat3(modelViewMatrix)*mat3(instanceMatrix);
vCabQ=.5*sqrt(max(vec4(0.),1.+vec4(cq[0][0]-cq[1][1]-cq[2][2],cq[1][1]-cq[0][0]-cq[2][2],cq[2][2]-cq[0][0]-cq[1][1],cq[0][0]+cq[1][1]+cq[2][2])));
vCabQ.xyz*=vec3(cq[1][2]<cq[2][1]?-1.:1.,cq[2][0]<cq[0][2]?-1.:1.,cq[0][1]<cq[1][0]?-1.:1.);
vStreet=vec3(aStreet.xy*4.,mod(dot(instanceMatrix[3].xyz,instanceMatrix[2].xyz),256.));
}
#endif`),
  // 2 fragment declarations and helpers that need nothing from the lighting code
  glsl(`
#ifdef CAR_CABIN
flat varying vec3 vStreet;flat varying vec4 vCabQ;uniform float uCab[6];
// view space to the car's axes (x left, y up, z forward)
vec3 cabO(vec3 v){vec3 u=-vCabQ.xyz;return v+2.*cross(u,cross(u,v)+vCabQ.w*v);}
float cabH(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
// Building fronts beside the car for a direction r in the car's axes: rgb = reflectance, a = share of the lobe they fill.
vec4 cabStreet(vec3 r,float blur){
  float top=r.x>0.?vStreet.x:vStreet.y;
  if(top<.03)return vec4(0.);
  float a=max(abs(r.x),.03),e=r.y/a;
  float s=vStreet.z+14.*r.z/a,side=r.x>0.?3.:7.;
  float b=mod(floor(s/16.+side*.11),16.);
  // neighbouring houses differ in height, so the mirrored skyline has steps that slide past (the average is the measured roof line)
  top*=.72+.56*cabH(vec2(b,side+11.));
  float m=(1.-smoothstep(top-blur,top+blur,e))*smoothstep(-.12-blur,-.02,e);
  if(m<.004)return vec4(0.);
  float sharp=clamp(1.-3.*blur,0.,1.);
  float tone=.2+.3*cabH(vec2(b,side));
  float rows=smoothstep(.25,.45,abs(fract(e*14./3.3)-.5));
  float cols=smoothstep(.2,.4,abs(fract(s/3.2)-.5));
  vec3 c=mix(vec3(tone)*vec3(1.,.96,.9),vec3(.05,.07,.09),rows*cols*sharp*(.35+.5*cabH(vec2(side,b))));
  return vec4(c,m);
}
// A seat and its sitter from the side: q = (metres ahead of the seat back, metres above the belt line).
// 0 nothing, 1 seat, 2 clothes, 3 skin, 4 hair; up to .3 more or less says how much light the rounded shape catches there
float cabBar(vec2 q,vec2 a,vec2 b,float r){vec2 d=b-a;return length(q-a-d*clamp(dot(q-a,d)/dot(d,d),0.,1.))-r;}
float cabSide(vec2 q,float occ){
  float r=0.;
  if(min(cabBar(q,vec2(-.02,-.1),vec2(-.12,.17),.06),cabBar(q,vec2(-.155,.27),vec2(-.175,.34),.042))<0.)r=1.;
  if(occ>.5){
    float c=cabBar(q,vec2(.08,-.1),vec2(-.01,.12),.115);
    if(c<0.)r=2.-.3*smoothstep(-.09,0.,c);
    if(cabBar(q,vec2(.02,.13),vec2(.02,.24),.05)<0.)r=2.75;
    vec2 h=(q-vec2(.035,.335))/vec2(.095,.118);float g=dot(h,h);
    if(g<1.)r=(h.x>.05&&h.y<.35?3.:4.)+.25*h.y-.25*g;
  }
  return r;
}
// The same from the front or the back: q = (metres from the middle of the seat, metres above the belt line).
float cabFront(vec2 q,float occ){
  float r=0.;q.x=abs(q.x);
  if(min(cabBar(q,vec2(0.,-.1),vec2(.05,.06),.17),cabBar(q,vec2(0.,.31),vec2(.06,.31),.058))<0.)r=1.;
  if(occ>.5){
    float c=cabBar(q,vec2(0.,-.02),vec2(.12,.06),.1);
    if(c<0.)r=2.-.3*smoothstep(-.08,0.,c);
    if(cabBar(q,vec2(0.,.1),vec2(0.,.24),.052)<0.)r=2.7;
    vec2 h=(q-vec2(0.,.335))/vec2(.08,.118);float g=dot(h,h);
    if(g<1.){
      r=h.y<.42-.35*h.x*h.x?3.+.2*h.y-.25*g:4.+.2*h.y-.2*g;
      // eyes and mouth, seen from the front only (from behind all of it turns into hair)
      if(length((h-vec2(.38,.02))/vec2(.17,.055))<1.)r=2.74;
      if(length((h-vec2(0.,-.52))/vec2(.24,.04))<1.)r=2.85;
    }
  }
  return r;
}
// Route sign behind the top of a coach windscreen: 40 x 9 light points reading "우등고속" (premium express, a service class, no operator)
const int cabLed[18]=int[18](254460,520224,266496,4176,266748,4492,253952,4128,1022,37886,1046528,32768,33016,33276,33028,1046532,33016,4);
float cabInk(vec2 uv){
  vec2 q=uv*vec2(40.,9.);ivec2 c=ivec2(q);
  if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>=1.)return 0.;
  float b=float((cabLed[c.y*2+c.x/20]>>(19-c.x%20))&1);
  return b*(1.-smoothstep(.34,.55,length(fract(q)-.5))*(1.-smoothstep(4.,12.,length(vViewPosition))));
}
#endif`),
  // 3 fragment main, after the lamp and livery code and before the lighting
  glsl(`
#ifdef CAR_CABIN
{
float pane=0.;
#ifdef CAR_FINISH
if(vCoat==2.)pane=1.;
#endif
if(uCab[3]>1.5&&k>2.5&&k<3.5){
  bool w=abs(p.y-2.04)<.38&&(abs(p.x)>1.2?abs(p.z)<4.55&&fract(p.z*.58)>.15:abs(p.x)<1.08);
#ifdef TGLB
  w=w||route;
#endif
  pane=w?2.:0.;
}
if(uCab[3]<.5)pane=0.;
if(pane>0.){
  vec3 Vv=normalize(vViewPosition),Vo=cabO(Vv),No=cabO(normal);
  float rough=.105,day=1.-n;
  vec3 amb=vec3(0.),sunO=vec3(0.,1.,0.),sunC=vec3(0.);
#ifdef USE_ENVMAP
  amb=getIBLRadiance(viewMatrix[1].xyz,viewMatrix[1].xyz,1.);
#endif
#if NUM_DIR_LIGHTS>0
  sunO=cabO(directionalLights[0].direction);sunC=directionalLights[0].color*RECIPROCAL_PI;
#endif
  vec2 fab=texture2D(dfgLUT,vec2(rough,clamp(dot(normal,Vv),0.,1.))).rg;
  vec3 spec=vec3(.04*fab.x+fab.y);
  // bus glass: the building fronts take the place of the sky in the mirror image (car glass and paint: car-coat.mjs)
  vec3 Ro=reflect(-Vo,No);
  vec4 st=cabStreet(Ro,.04+1.1*rough);
  vec3 mirror=vec3(0.);
  if(pane>1.5&&st.a>0.&&day>.05){
    vec3 sky=vec3(0.);
#ifdef USE_ENVMAP
    sky=getIBLRadiance(Vv,normal,rough);
#endif
    mirror=spec*st.a*day*.9*(st.rgb*(1.2*amb+sunC*max(-sign(Ro.x)*sunO.x,0.))-sky);
  }
  if(pane>0.){
    vec3 d=-Vo,o=p;
    float hw=uCab[0],yb=uCab[1],yr=uCab[2],zr=uCab[4],zf=uCab[5];
    float seed=cabH(vec2(slot,hw*9.)),tb=1e3,kind=0.,who=0.;
    float lod=1.-smoothstep(30.,60.,length(vViewPosition));
    if(lod>0.&&uCab[3]<1.5){
      // car: front seats half way along the glass, a rear bench near its end
      float xs=clamp(.5*hw,.34,.41),zs=mix(zr,zf,.54),zb=mix(zr,zf,.14),rear=step(2.,zf-zr);
      float oL=pkd,oR=pkd*step(seed,.3),bL=pkd*rear*step(fract(seed*7.3),.18),bR=pkd*rear*step(fract(seed*13.7),.22);
      for(int i=0;i<2;i++){
        float t=abs(d.x)>.3*abs(d.z)?((i==0?xs:-xs)-o.x)/d.x:-1.; // edge on it would only draw a line
        if(t>0.&&t<tb){
          vec3 h=o+t*d;float y=h.y-yb;
          if(y>-.06&&h.y<yr&&h.z>zr&&h.z<zf){
            float a=cabSide(vec2(h.z-zs,y),i==0?oL:oR);
            if(a<.5&&rear>.5)a=cabSide(vec2(h.z-zb,y+.04),i==0?bL:bR);
            if(a>.5){tb=t;kind=a;who=float(i)+(h.z<zs-.3?2.:0.);}
          }
        }
      }
      for(int i=0;i<2;i++){
        float t=abs(d.z)>1e-4&&(i==0||rear>.5)?((i==0?zs:zb)-o.z)/d.z:-1.;
        if(t>0.&&t<tb){
          vec3 h=o+t*d;float y=h.y-yb+(i==0?0.:.04);
          if(y>-.06&&h.y<yr&&abs(h.x)<hw){
            float a=cabFront(vec2(abs(h.x)-xs,y),h.x>0.?(i==0?oL:bL):(i==0?oR:bR));
            if(i==1&&a<.5&&y<.14)a=1.;
            if(a>.5){tb=t;kind=a>2.5&&a<3.5&&d.z>0.?4.:a;who=(h.x>0.?0.:1.)+2.*float(i);}
          }
        }
      }
      // the driver's hands on the wheel, in front of the left seat
      if(pkd>.5&&abs(d.z)>1e-4){
        float t=(zs+.43-o.z)/d.z;
        if(t>0.&&t<tb){
          vec3 h=o+t*d;vec2 q=vec2(abs(h.x-xs),h.y-yb+.06);
          float a=length(q-vec2(.125,.12))-.036;
          if(h.y<yr&&(a<0.||abs(length(q)-.175)<.014)){tb=t;kind=a<0.?3.:1.;who=0.;}
        }
      }
    }else if(lod>0.){
      // city bus and coach: seats every 0.86 m on both sides of the aisle, people standing in it
      for(int i=0;i<3;i++){
        float t=abs(d.x)>1e-4?((i==0?.82:i==1?-.82:0.)-o.x)/d.x:-1.;
        if(t>0.&&t<tb){
          vec3 h=o+t*d;float a=0.;
          if(h.y>yb&&h.y<yr&&abs(h.z)<4.9){
            vec2 s=vec2((fract(h.z/.86)-.25)*.86,h.y-yb-.28);
            if(i<2&&uCab[3]>2.5&&min(cabBar(s,vec2(-.06,-.1),vec2(-.17,.22),.095),cabBar(s,vec2(-.18,.28),vec2(-.20,.36),.07))<0.)a=1.;
            if(i<2&&a<.5)a=cabSide(s,pkd*step(cabH(vec2(floor(h.z/.86),float(i)+slot)),.42));
            else if(pane>1.5&&pkd*cabH(vec2(floor(h.z/1.27),slot+5.))>.8){
              vec2 q=vec2((fract(h.z/1.27)-.5)*1.27,h.y-2.36);
              a=dot(q,q)<.011?4.:abs(q.x)<.16&&q.y<-.08?2.:0.;
            }
            if(a>.5){tb=t;kind=a;who=floor(h.z/.86)*3.+float(i);}
          }
        }
      }
    }
    vec3 inside;float glow=1.,led=0.;
    bool coach=uCab[3]>2.5;float far=1.;
    if(coach&&lod>0.){
      if(No.z>.45){
        // through the windscreen: the driver on the left, then rows of high-backed seats
        for(int i=0;i<3;i++){
          float t=((i==0?4.8:4.4-.86*float(i))-o.z)/d.z;
          if(t>0.&&t<tb){
            vec3 h=o+t*d;
            float a=h.y<yr&&abs(h.x)<hw?cabFront(vec2(i==0?h.x-.7:abs(abs(h.x)-.78)-.24,h.y-(i==0?1.78:1.86)),i==0?pkd:0.):0.;
            if(a>.5){tb=t;kind=a;who=float(i);far=i==0?a<1.5?.12:.75:.3;}
          }
        }
        // the printed border, the dark sun shade across the top with the route sign in it, and the top of the dashboard
        if(o.y>2.74||o.y<1.36||abs(o.x)>1.14){kind=9.;led=cabInk(vec2(o.x/.84+.5,(2.965-o.y)/.17));}
        else if(o.y+d.y/max(-d.z,.05)*.35<1.5)kind=8.;
      }else if(abs(No.x)>.6&&o.z<4.42){
        // the side glass is one band: pillars and border are printed on it, curtains hang gathered beside each pillar
        float w=(o.z+5.3)/1.3886,e=.5-abs(fract(w)-.5);
        if(e<.034||o.y<1.8||o.y>2.94)kind=9.;
        else{
          float z=o.z+d.z/max(abs(d.x),.2)*.08,c=floor(w),f=(z+5.3)/1.3886-c;
          float q=cabH(vec2(c+slot*3.,o.x>0.?5.:9.)),g=.1+.62*q*q*q;
          if(f<g||1.-f<.09+.1*fract(q*9.)){kind=5.+.45*sin(z*62.+3.*sin(z*17.));who=o.y;}
        }
      }
    }
    if(kind>8.5){inside=vec3(.002);glow=0.;}
    else if(kind>4.4&&kind<5.6){
      vec3 a=seed<.4?vec3(.36,.31,.24):seed<.75?vec3(.16,.2,.27):vec3(.27,.1,.1);
      inside=a*(.75+.55*(kind-5.))*(mix(amb,vec3(dot(amb,vec3(.3,.5,.2))),.5)*2.+.6*sunC*max(dot(No,sunO),0.)+pkd*n*vec3(.1,.08,.05));glow=.3;
    }else if(kind>7.5){inside=vec3(.02)*amb;glow=.2;}
    else if(kind>.5){
      vec3 a=kind<1.5?(fract(seed*3.1)<.7?vec3(.035):vec3(.2,.18,.15)):kind<2.5?mix(vec3(.04,.05,.08),vec3(.3,.26,.24),cabH(vec2(seed,who))):kind<3.5?vec3(.46,.33,.26):vec3(.03,.025,.02);
      // daylight falls in through the windscreen and the side windows: faces and shoulders catch it, the seats behind stay dim
      float shape=clamp(1.+2.4*(fract(kind+.5)-.5),.2,1.7);
      vec3 lit=mix(amb,vec3(dot(amb,vec3(.3,.5,.2))),.7); // the cloth and trim around them take the blue out of the sky light
      if(coach){
        // seat cloth in one colour for the whole coach, with a pale cover over each head rest; dim aisle lamps at night
        float y=o.y+tb*d.y;
        if(kind<1.5)a=mix(seed<.5?vec3(.16,.19,.32):vec3(.34,.13,.12),vec3(.4,.39,.36),smoothstep(2.02,2.06,y));
        lit=(lit*1.7+pkd*n*vec3(.13,.1,.06))*far;
      }
      inside=a*(lit*(.5+.7*clamp((o.y+tb*d.y-yb)/(yr-yb),0.,1.))*(kind>1.5?1.5:1.)+(kind>1.5?.3:.12)*sunC*clamp(sunO.y,0.,1.))*shape;glow=.3;
    }else{
      float tx=abs(d.x)>1e-4?((d.x>0.?hw:-hw)-o.x)/d.x:1e3,ty=abs(d.y)>1e-4?((d.y>0.?yr+.04:yb-.04)-o.y)/d.y:1e3,tz=abs(d.z)>1e-4?((d.z>0.?zf:zr)-o.z)/d.z:1e3;
      vec3 h=o+min(tx,tz)*d;
      bool wall=pane>1.5&&tx<tz&&!(abs(h.y-2.04)<.38&&abs(h.z)<4.55&&fract(h.z*.58)>.15)||tz<tx&&d.z<0.&&pane<1.5&&(uCab[3]>2.5||zf-zr<1.9); // a truck cab or a coach ends in a wall
      if(ty<min(tx,tz)||wall)inside=(d.y>0.||wall?vec3(.3,.29,.27)*.4:vec3(.04))*amb*.55;
      else{
        // out through the far glass: the sky and ground of the environment, or a building front
        vec3 sky=vec3(0.);
#ifdef USE_ENVMAP
        sky=getIBLRadiance(Vv,normalize(cross(Vv,vec3(.3,.9,.3))),.12);
#endif
        vec4 fs=cabStreet(d,.06);
        inside=mix(sky,fs.rgb*(1.2*amb+sunC*max(-sign(d.x)*sunO.x,0.)),fs.a*day)*.28;glow=.6;
      }
    }
    inside=mix(amb*.03,inside,lod);
    diffuseColor.rgb*=.2;
    if(pane>1.5){roughnessFactor=.14;metalnessFactor=0.;totalEmissiveRadiance*=mix(1.,glow,lod);}
    totalEmissiveRadiance+=inside*vec3(.86,.95,1.)*(pane>1.5?.6:No.z>.35?.62:coach?.5:.32)*(1.-max(spec.r,max(spec.g,spec.b)));
    totalEmissiveRadiance+=vec3(1.,.42,.06)*led*(.9+1.4*n);
  }
  totalEmissiveRadiance+=mirror;
}
}
#endif`),
];

// The lamp reflection of car-paint-light.mjs is rebuilt from its marker to the end of each part, so this block sits before it.
export function applyCabin(data) {
  const parts = data.veh;
  if (!parts[0].includes('float aSig;') || !parts[1].includes('vec3 p=position') || !parts[2].includes('uNight') || !parts[3].includes('vec3 p=vP.xyz') || !parts[3].includes('pkd=')) throw Error('Vehicle shader changed');
  for (let i = 0; i < 4; i++) {
    let s = parts[i];
    const a = s.indexOf(BEGIN);
    if (a >= 0) { const b = s.indexOf(END, a); if (b < 0) throw Error('Unclosed cabin block in part ' + i); s = s.slice(0, a) + s.slice(b + END.length); }
    // the clear coat of car-coat.mjs and the lamp block use the same define in their own text
    if (s.split(LAMP)[0].replace(/\n\/\* clear coat \*\/[^]*?\/\* clear coat end \*\//, '').includes('CAR_CABIN')) throw Error('Stray cabin code in part ' + i);
    const at = s.indexOf(LAMP), cut = at < 0 ? s.length : at;
    parts[i] = s.slice(0, cut) + BEGIN + cabinChunks[i] + END + s.slice(cut);
  }
  return data;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = new URL('../../public/data/traffic-meta.json', import.meta.url);
  const raw = readFileSync(file, 'utf8'), data = JSON.parse(raw);
  if (JSON.stringify(data) !== raw) throw Error('Unexpected traffic metadata encoding');
  const next = JSON.stringify(applyCabin(data));
  if (next !== raw) {
    if (!process.argv.includes('--write')) throw Error('Rebuild the cabin shader with --write');
    writeFileSync(file, next);
  }
}
