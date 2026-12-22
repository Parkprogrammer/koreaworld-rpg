{\
float oL=max(dot(gl_FragColor.rgb,vec3(.3,.59,.11)),smoothstep(-.08,.3,vSunDirection.y)*smoothstep(.3,.9,uOvc));\
gl_FragColor.rgb=mix(gl_FragColor.rgb,vec3(oL)*vec3(.97,1.,1.04),uOvc*.85);\
}
float hg=exp(-4.8*max(direction.y,0.));\
vec3 sc=gl_FragColor.rgb+uCitySkyglow*mix(mix(vec3(.010,.013,.022),vec3(.025,.046,.102),uOvc),vec3(.176,.208,.298),mix(hg*hg,hg,uOvc));
gl_FragColor.rgb=mix(sc,max(sc*.65,mix(vec3(.62,.77,.91),vec3(1.12,.479,.297),step(.15,uHa))),uHa*hg);
if(uHa>.15&&vSunDirection.y<.12&&uOvc<1.){
float late=(1.-smoothstep(.035,.12,vSunDirection.y))*(1.-uOvc);
float y=max(0.,direction.y),f=max(0.,cosTheta);
float high=smoothstep(.018,.24,y),west=f*f;
vec3 zen=mix(vec3(.24,.53,1.15),vec3(.049,.143,.408),smoothstep(.175,.75,y));
vec3 veil=mix(vec3(.204,.262,.367),zen,high);
veil+=vec3(.193,.128,.08)*hg+vec3(7.,5.,3.6)*west*west*f*hg*hg;
vec3 rays=gl_FragColor.rgb;
vec3 blue=veil+rays*mix(vec3(.98,1.12,1.27),vec3(.64,.73,.8),high);
gl_FragColor.rgb=mix(rays,blue,late*(1.-.93*smoothstep(.855,1.,f)));
}
#include <tonemapping_fragment>
