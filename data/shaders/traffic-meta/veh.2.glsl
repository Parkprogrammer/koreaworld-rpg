varying vec4 vP;\
flat varying vec4 vC;\
flat varying float vS;\
uniform float uNight;\
varying vec3 vW;\
flat varying vec4 vB;\
varying float vLv;
uniform sampler2D uBusText;uniform vec2 uBusRows;
float busInk(vec2 uv,float slot){\
return textureLod(uBusText,vec2(uv.x,1.-(uBusRows.x+slot+1.-uv.y)*28./float(textureSize(uBusText,0).y)),0.).a;\
}
#ifndef TGLB
uniform vec4 uLens[2];flat varying float vNose;
#endif
/* clear coat */
#ifdef CAR_CABIN
uniform float uWet;
float ctH(vec3 v){v=fract(v*.1031);v+=dot(v,v.zyx+31.32);return fract((v.x+v.y)*v.z);}
float ctN(vec2 v){
vec2 a=floor(v),t=fract(v);t=t*t*(3.-2.*t);
return mix(mix(ctH(vec3(a,1.)),ctH(vec3(a+vec2(1.,0.),1.)),t.x),mix(ctH(vec3(a+vec2(0.,1.),1.)),ctH(vec3(a+1.,1.)),t.x),t.y);
}
vec2 ctDrop(vec2 v){
vec2 a=floor(v);float h=ctH(vec3(a,7.)),r=.13+.27*fract(h*17.);
vec2 d=(fract(v)-.5-.3*vec2(fract(h*31.)-.5,fract(h*57.)-.5))/r;
return h<.62?vec2(0.):d*(1.-smoothstep(.55,1.,dot(d,d)));
}
uniform float uA[5];uniform vec3 uW;
#endif
/* clear coat end */
/* cabin and street */
#ifdef CAR_CABIN
flat varying vec3 vStreet;flat varying vec4 vCabQ;uniform float uCab[6];
vec3 cabO(vec3 v){vec3 u=-vCabQ.xyz;return v+2.*cross(u,cross(u,v)+vCabQ.w*v);}
float cabH(vec2 v){return fract(sin(dot(v,vec2(12.9898,78.233)))*43758.5453);}
vec4 cabStreet(vec3 r,float blur){
float top=r.x>0.?vStreet.x:vStreet.y;
if(top<.03)return vec4(0.);
float a=max(abs(r.x),.03),e=r.y/a;
float s=vStreet.z+14.*r.z/a,side=r.x>0.?3.:7.;
float b=mod(floor(s/16.+side*.11),16.);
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
if(length((h-vec2(.38,.02))/vec2(.17,.055))<1.)r=2.74;
if(length((h-vec2(0.,-.52))/vec2(.24,.04))<1.)r=2.85;
}
}
return r;
}
const int cabLed[18]=int[18](254460,520224,266496,4176,266748,4492,253952,4128,1022,37886,1046528,32768,33016,33276,33028,1046532,33016,4);
float cabInk(vec2 uv){
vec2 q=uv*vec2(40.,9.);ivec2 c=ivec2(q);
if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>=1.)return 0.;
float b=float((cabLed[c.y*2+c.x/20]>>(19-c.x%20))&1);
return b*(1.-smoothstep(.34,.55,length(fract(q)-.5))*(1.-smoothstep(4.,12.,length(vViewPosition))));
}
#endif
/* cabin and street end */
/* street lamp reflection */
varying vec4 vPool;
