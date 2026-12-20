// Run with --write to install the vegetation layers, or without it to check them.
import { readFileSync, writeFileSync } from 'node:fs';
import { scans } from './surface-scans.mjs';
import assert from 'node:assert/strict';

const file = new URL('../../public/data/streamer-shaders.json', import.meta.url);
const original = readFileSync(file, 'utf8');
const data = JSON.parse(original);
const { terrain, ui, misc } = data;
if (!ui.pbr.includes('turf')) ui.pbr.push('turf');
if (!terrain[0].includes('tTurf')) terrain[0] += '\nuniform sampler2D tTurf;uniform float uTurf;\n';

for (const name of ['scan_tint', 'scan_relief']) if (!ui.pbr.includes(name)) ui.pbr.push(name);
const marker = '/* surface scans */';
terrain[0] = terrain[0].split(marker)[0].trimEnd() + '\n' + marker + scans;

// Both transforms repeat exactly across 8192 m origin changes. Evaluate
// derivatives outside the mask and rotate the second slope back to world XZ.
const start = terrain[1].indexOf('float gF2=');
const end = terrain[1].indexOf('vec3 tB=mix(', start);
assert.ok(start > 0 && end > start);
const layer = `float gF2=1.-S(.04,.16,length(fwidth(vTrL.xz)));
if(gF2>.001){
  float gm=trN(r03(vTrL.xz,8.,1024.)+trN(r03(vTrL.xz,1.9,1024.)+2.)*1.4)*.6+trN(r03(vTrL.xz,15.,1024.)+3.3)*.4;
  nG*=mix(1.,1.-.55*.5+.55*gm,gF2);
}}}
float groundRough=0.;
vec2 turfSlope=vec2(0.);
{
  vec2 coord=vTrL.xz*.5,dx=dFdx(coord),dy=dFdy(coord);
  float bank=tFm*S(.008,.075,1.-tN.y)*(1.-tW);
  float amount=(1.-S(.01,.055,length(abs(dx)+abs(dy))))*uTurf*tG*(1.-tW)*(1.-.38*tFm);
  if(amount>.001){
    mat2 rot=mat2(.75,.5,-.5,.75);
    vec3 a=textureGrad(tTurf,coord,dx,dy).rgb-.502;
    vec3 b=textureGrad(tTurf,rot*coord,rot*dx,rot*dy).rgb-.502;
    float weight=.18+.56*tMi;
    float blade=mix(a.g,b.g,weight)*amount;
    nG*=clamp(1.+blade*vec3(2.45,2.1,1.55),.42,1.98);
    turfSlope=mix(a.rb,b.rb*rot,weight)*amount;
    // Exposed earth below the canopy, broken up at turf and pebble scales.
    if(bank>.002){
      float humus=S(.32,.69,.47*tCn+.31*tMs+.22*tMi+blade*.7);
      float fleck=S(.12,.29,a.g-b.g);
      vec3 earth=mix(vec3(.057,.041,.024),vec3(.16,.113,.061),tMi);
      earth*=clamp(.91+2.4*blade+.66*fleck,.4,2.);
      nG=mix(nG*(.74+.46*tCn),earth,bank*amount*humus*.92);
      turfSlope*=1.+bank*(.52+fleck);
    }
  }
  // Keep both plant layers in metres. Use different orientations so leaf
  // clumps do not repeat in lockstep with the smaller grass features.
  float footprint=max(length(dx),length(dy));
  float area=sqrt(abs(dx.x*dy.y-dx.y*dy.x));
  float closeUp=uScans*tG*(1.-tW)*(1.-S(.012,.064,max(.39*footprint,area)));
  if(closeUp>.001){
    mat2 turn=mat2(.625,.625,-.625,.625);
    SurfaceSample lawn=readScan(vec2(0.,1.),coord,dx,dy);
    SurfaceSample fall=readScan(vec2(1.,1.),turn*coord,turn*dx,turn*dy);
    float canopy=clamp(.85*tFm+.46*bank,0.,1.);
    float debris=S(.41,.72,.5*tCn+.27*tMi+.23*tMs+.18*(fall.tint.r-lawn.tint.g));
    float cover=canopy*debris;
    vec3 green=mix(nG,vec3(.093,.145,.043),.43)*lawn.tint*lawn.tint;
    vec3 litter=vec3(.105,.062,.025)*fall.tint*mix(vec3(.76),fall.tint,.38);
    vec3 floorColor=mix(green,litter,cover);
    // Reintroduce the macro canopy shade in filtered mips.
    floorColor*=mix(1.,.7+.53*tMs,S(.009,.04,footprint));
    nG=mix(nG,floorColor*(.68+.52*tCn),closeUp*.94);
    turfSlope=mix(turfSlope,mix(lawn.slope,fall.slope*turn,cover),closeUp*.85);
    groundRough=closeUp*(mix(lawn.rough,fall.rough,cover)-.13);
  }
}
`;
terrain[1] = terrain[1].slice(0, start) + layer + terrain[1].slice(end);
terrain[2] = terrain[2].split(marker)[0].trimEnd() + '\n' + marker + `
roughnessFactor+=groundRough*(1.-trSn)*(1.-gM)*(1.-tRk)*(1.-wM)*(1.-uWet);
`;
const normal = 'pW=max(pW,f*.82);';
assert.ok(terrain[3].includes(normal));
if (!terrain[3].includes('turfSlope')) terrain[3] = terrain[3].replace(normal,
  normal + 'pN+=vec3(turfSlope.x,0.,turfSlope.y)*(1.-trSn)*(1.-gM)*(1.-tRk)*1.45;');

// Keep fine twigs in the filtered canopy. Use the existing sun for warm
// backlighting on green leaves only, excluding snow and bare branches.
const set = (name, code) => {
  const pair = misc.fol.find(([key]) => key === name);
  if (pair) pair[1] = code;
  else misc.fol.push([name, code]);
};
set('color_fragment', `
#ifdef USE_MAP
diffuseColor.a*=1.+.42*smoothstep(.002,.022,length(fwidth(vMapUv)));
#endif
`);
set('lights_fragment_end', `
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(.09,.13,.06)*(1.-uNight*.85);
#if NUM_DIR_LIGHTS > 0
float sunThrough=max(dot(-normalize(vViewPosition),directionalLights[0].direction),0.);
float leafLight=smoothstep(.002,.035,diffuseColor.g-diffuseColor.b)*(1.-uNight);
reflectedLight.indirectDiffuse+=diffuseColor.rgb*vec3(1.2,1.,.55)*min(directionalLights[0].color,vec3(2.))*
  leafLight*(.045+.32*sunThrough*sunThrough*sunThrough);
#endif
`);
const packed = JSON.stringify(data);
if (process.argv.includes('--write')) writeFileSync(file, packed);
else assert.ok(original === packed, 'run node scripts/patches/vegetation.mjs --write');
