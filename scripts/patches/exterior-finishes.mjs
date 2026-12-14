// Reapply the readable shader sections after changing this file. No runtime patching.
import { readFileSync, writeFileSync } from 'node:fs';
const path = new URL('../../public/data/streamer-shaders.json', import.meta.url);
const shader = JSON.parse(readFileSync(path, 'utf8'));
const { wall, shop, ui } = shader;
function section(pair, id, code) {
  const start = '/* ' + id + ' */', end = '/* /' + id + ' */';
  const part = start + '\n' + code.trim().replace(/^ +/gm, '') + '\n' + end;
  const old = pair[1], a = old.indexOf(start), b = old.indexOf(end);
  if (a < 0 && b < 0) pair[1] = old + '\n' + part;
  else if (a >= 0 && b > a) pair[1] = old.slice(0, a) + part + old.slice(b + end.length);
  else throw Error(id);
}

// Upgrade the previous single ground-level mask. The wall keeps seven custom samplers.
if (!ui.pbr.includes('exterior_finishes')) {
  if (!wall[1][1].includes('float stBase=') || !wall[0][1].includes('tStreetWear')) throw Error('Unexpected wall shader');
  ui.pbr.push('exterior_finishes');
  wall[0][1] = wall[0][1].split('uniform sampler2D tStreetWear;')[0].trimEnd();
  wall[1][1] = wall[1][1].split('float stBase=')[0].trimEnd();
  shop[6][1] = shop[6][1].split('totalEmissiveRadiance+=vec3(.052')[0].trimEnd();
}
section(wall[0], 'finishes', `
uniform sampler2D tExterior;
uniform float uExterior;
vec2 exteriorCell(float id,vec2 uv,vec2 dx,vec2 dy){
  vec2 cell=vec2(mod(id,4.),3.-floor(id*.25));
  vec2 coord=(cell*256.+4.+fract(uv)*248.)/1024.;
  return textureGrad(tExterior,coord,dx*.2421875,dy*.2421875).rg;
}`);

// Tile frequencies are multiples of 1/8192 so a change of local origin preserves phase.
// Material choice is constant per facade. Ground height comes from surfaceDetail,
// except for special tags which carry no reliable height above the building base.
section(wall[1], 'masonry', `
float stBase=max(0.,vR01D);
vec2 stAxis=abs(rN.x)>abs(rN.z)?vec2(0.,1.):vec2(1.,0.);
vec2 stFacade=vec2(dot(vR01L.xz,stAxis),vR01L.y);
vec2 stFX=dFdx(stFacade),stFY=dFdy(stFacade);
float stFoot=max(length(stFX),length(stFY));
float stMix=0.,stRough=.8,stRelief=0.;
if(wD>.5&&wWm<.99&&uExterior>.5&&stFoot<.065){
  float seed=trH(vec2(float(wCl.x),floor(vColor.r*83.)));
  float id;
  if(rPl>.5)id=seed<.52?4.:5.;
  else if(wQb>.5)id=seed<.64?0.:1.;
  else if(wQt>.5)id=seed<.48?2.:3.;
  else if(wA==0||wA==6)id=8.;
  else if(wA==2||wA==5)id=seed<.32?8.:(seed<.62?4.:7.);
  else id=seed<.33?9.:(seed<.66?6.:3.);
  float k=id==0.?.53125:id==1.?.71875:id==3.?1.09375:id==4.?.84375:id==5.?1.25:(id==6.||id==7.?.25:1.);
  stMix=(1.-S(.012,.052,stFoot*max(1.,k)))*(1.-wWm)*(1.-wS);
  if(stMix>.001){
    vec2 finish=exteriorCell(id,stFacade*k,stFX*k,stFY*k);
    float relief=finish.r-.502;
    stRelief=relief*stMix;
    stRough=finish.g;
    vec3 body=diffuseColor.rgb;
    if(rPl>.5)body=mix(body,mix(vec3(.20,.195,.19),vColor.rgb*.60,.35),.80);
    else if(wQb>.5)body=mix(body,vColor.rgb*vec3(.91,.79,.73),.84);
    else if(wQt>.5)body=mix(body,vColor.rgb,.74);
    vec3 finishColor=body*max(.38,1.+relief*(id<6.?2.75:1.85));
    if(id<2.)finishColor=mix(finishColor,vec3(.45,.414,.374),S(.17,.31,relief));
    if(id==8.)finishColor*=1.-.18*(1.-S(.008,.021,abs(fract(stFacade.x*.5)-.5)));
    diffuseColor.rgb=mix(diffuseColor.rgb,finishColor,stMix*(1.-.30*wSp));
  }
  if(stBase<3.6){
    vec2 q=vec2(stFacade.x*.25,stBase*.25);
    float patina=trH(vec2(mod(floor(q.x),2048.)*.703125,13.+stAxis.x*31.));
    float mark=10.+floor(patina*6.);
    float stretch=mix(1.,1.55,fract(patina*19.))*(mark==10.||mark==13.?1.75:1.);
    float span=mark==11.?1.65:1.;
    vec2 uv=vec2((fract(q.x)-.5)*span+.5,q.y*stretch*span);
    float edge=abs(uv.x-.5);
    float contact=.32*(1.-S(0.,.48,stBase));
    float fade=(1.-S(.38,.49,edge))*(1.-S(.74,.89,uv.y));
    vec2 scale=vec2(.25,.25*stretch)*span;
    float stain=exteriorCell(mark,uv,stFX*scale,stFY*scale).r*fade;
    vec3 aged=mark==11.?mix(diffuseColor.rgb,vec3(.55,.53,.48),stain*.19):
      diffuseColor.rgb*(1.-stain*(mark==14.?vec3(.87):vec3(.49,.42,.53)));
    diffuseColor.rgb=mix(diffuseColor.rgb,aged*(1.-contact),stMix);
  }
}
wQb*=1.-stMix;
wQt*=1.-stMix;`);
section(wall[2], 'finishRoughness', `
roughnessFactor=mix(roughnessFactor,clamp(stRough,.28,.94),.84*stMix*(1.-wSp));`);
section(wall[4], 'finishNormals', `
vec2 gradFinish=vec2(dFdx(stRelief),dFdy(stRelief));
normal=normalize(normal-vec3(clamp(gradFinish,vec2(-.21),vec2(.21)),0.)*stMix*(1.-.55*wSp));`);

// Give occupied panes a brighter ceiling and a soft falloff. Keep all original
// occupancy, shutter, sign and window masks. Do not add point lights per building.
section(shop[6], 'shopLights', `
#ifdef USE_MAP
if(shG*shOcc>.001&&uNight>.24){
  vec2 pane=fract(vMapUv);
  float ceiling=S(.46,.625,pane.y)*(1.-S(.64,.71,pane.y));
  float spots=1.-S(.025,.34,abs(fract(pane.x*3.+.05)-.5));
  float lamp=ceiling*(.12+.88*spots)+.32*spots*S(.18,.58,pane.y);
  vec3 tint=mix(vec3(1.,.62,.28),vec3(.78,.90,1.),S(.52,.87,shTemp));
  float amt=shG*shOcc*S(.24,.88,uNight);
  totalEmissiveRadiance+=tint*amt*(.04+lamp*.94+S(.15,.68,pane.y)*.08);
}
#endif`);
section(wall[5], 'windowLights', `
if(wWm>.5&&uNight>.32&&wLod<.95){
  float lamp=S(.35,.70,wFu.y)*(1.-S(.73,.88,wFu.y));
  float center=1.-S(.04,.32,abs(wFu.x-mix(.28,.72,w1)));
  totalEmissiveRadiance*=1.+(lamp*(.25+.72*center)-.27*(1.-S(.21,.52,wFu.y)))*S(.32,.84,uNight)*(1.-wLod);
}`);
writeFileSync(path, JSON.stringify(shader));
