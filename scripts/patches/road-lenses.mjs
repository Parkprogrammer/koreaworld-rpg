// Rebuild the distant-lamp shader in the existing metadata. Re-run safely after changing unrelated entries.
// Moving and parked slots share the same low mesh. Lens entries use original un-compacted aSig slots.
// xyz measured on the packed low meshes (median of outer lens vertices on each side, mirrored on X).
// City buses use buildSeoulBusGeometry anchors. w holds live slots and the narrower motorcycle footprint.
import fs from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const profile = {
  'traffic-blueBus': [0.9, 0.78, 5.62, 6, 1.04, 0.96, -5.66, 1],
  'traffic-greenBus': [0.9, 0.78, 5.62, 6, 1.04, 0.96, -5.66, 1],
  'traffic-taxi': [0.66, 0.664, 2.446, 12, 0.672, 0.716, -2.436, 1],
  'traffic-sedan': [0.686, 0.629, 2.354, 9, 0.583, 0.75, -2.367, 1],
  'traffic-hatch': [0.568, 0.619, 1.814, 6, 0.503, 0.692, -1.81, 1],
  'traffic-sedan_l': [0.574, 0.717, 2.538, 8, 0.674, 0.696, -2.501, 1],
  'traffic-suv': [0.629, 0.905, 2.39, 5, 0.616, 0.907, -2.361, 1],
  'traffic-suv_mid': [0.736, 0.923, 2.456, 6, 0.664, 0.94, -2.45, 1],
  'traffic-kcar_box': [0.632, 0.597, 1.842, 6, 0.587, 0.676, -1.827, 1],
  'traffic-ev': [0.736, 0.947, 2.456, 4, 0.664, 0.908, -2.45, 1],
  'traffic-truck': [0.623, 0.857, 2.585, 6, 0.64, 0.65, -2.542, 1],
  'traffic-police': [0.647, 0.797, 2.298, 4, 0.648, 0.897, -2.301, 1],
  'traffic-ambulance': [0.736, 0.947, 2.456, 2, 0.664, 0.908, -2.45, 1],
  'traffic-firetruck': [1.042, 0.9, 4.32, 1, 1.103, 1.0, -4.32, 1],
  'traffic-delivery': [0.08, 0.789, 0.816, 6, 0.149, 0.684, -0.838, 0.45],
  'traffic-garbage': [0.623, 0.857, 2.585, 3, 0.72, 1.14, -2.673, 1],
  'traffic-coach': [0.86, 0.95, 5.98, 6, 1.0, 1.05, -5.98, 1],
  'traffic-dump': [0, 0, 0, 0, 0, 0, 0, 0],
  'traffic-excav': [0, 0, 0, 0, 0, 0, 0, 0],
  'traffic-container': [0.92, 1.0, 8.28, 6, 1.0, 1.0, -8.23, 1],
  'traffic-mixer': [0.92, 1.0, 4.68, 3, 1.0, 1.05, -4.62, 1],
  'traffic-schoolvan': [0.736, 0.947, 2.456, 4, 0.664, 0.908, -2.45, 1],
  'traffic-sweeper': [0.623, 0.857, 2.585, 2, 0.72, 1.14, -2.673, 1],
  'traffic-moto': [0.08, 0.789, 0.816, 6, 0.149, 0.684, -0.838, 0.45],
  'traffic-meal': [0.08, 0.789, 0.816, 10, 0.149, 0.684, -0.838, 0.45],
  'traffic-tow': [0.92, 1.0, 3.58, 2, 1.0, 1.0, -3.29, 1],
  'traffic-enforce': [0.686, 0.629, 2.354, 2, 0.583, 0.75, -2.367, 1],
  'traffic-crane': [0, 0, 0, 0, 0, 0, 0, 0],
  'traffic-post': [0.08, 0.789, 0.816, 4, 0.149, 0.684, -0.838, 0.45],
};
const moving = `#ifndef TGLB
float px=min(length(dFdx(vViewPosition)),length(dFdy(vViewPosition)));
float distanceToEye=length(vViewPosition);
if(n>.02&&slot<uLens[0].w&&distanceToEye>58.){
  float f=smoothstep(58.,96.,distanceToEye)*smoothstep(.075,.23,px)*smoothstep(.25,.81,abs(vNose)/distanceToEye);
  vec3 lamp=vNose>0.?uLens[0].xyz:uLens[1].xyz;
  vec3 q=abs(vec3(abs(p.x),p.y,p.z)-lamp);
  float w=min(px,.64)*uLens[1].w;
  vec3 a=1.-smoothstep(vec3(.07,.035,.07),vec3(.23,.09,.17)+w*vec3(.82,1.03,.38),q);
  f*=a.x*a.y*a.z;
  float stop=mod(floor(vS*.25),2.);
  vec3 led=vNose>0.?vec3(.98,.98,1.)*3.15*n:vec3(1.,.008,.012)*(1.65*n+stop*2.3);
  totalEmissiveRadiance=max(totalEmissiveRadiance,led*f);
  diffuseColor.rgb*=1.-.48*f;
}
#endif
`;

// Only accept the previous deployed attenuation or the current one. Preserve
// custom bus, weather and paint chunks around this block verbatim.
// A packed aSig value of 24 belongs to a parked vehicle. The shared
// fragment shader already computes pkd for the close head and tail lights.
const parked = moving.replace('vec3 led=vNose', 'vec3 led=(vNose')
  .replace('stop*2.3);', 'stop*2.3))*pkd;');
const prior = moving.replace('float distanceToEye=length(vViewPosition);\n', '')
  .replace('/distanceToEye', '/length(vViewPosition)').replaceAll('distanceToEye', 'abs(vNose)')
  .replace('vec3(.98,.98,1.)*3.15*n', 'vec3(1.,.95,.84)*3.15*n');
export function updateRoadLenses(data) {
  const V = data.veh;
  const light = V[3].includes('pkd=1.-step(23.5,mod(vS,32.))') ? parked : moving;
  for (const [kind,,,count] of data.agentSpec) {
    if (profile['traffic-' + kind]?.[3] !== count) throw Error('check lamp profile ' + kind);
  }
  if (data.roadLens) {
    if (JSON.stringify(profile) !== JSON.stringify(data.roadLens)) throw Error('different lamp anchors in tree');
    if (V[3].includes(prior)) V[3] = V[3].replace(prior, light);
    if (V[3].split(light).length !== 2) throw Error('different lens revision in tree');
  } else {
    const turn = 'if((k>6.5&&k<7.5';
    if (V[3].split(turn).length !== 2 || V.some(x => /uLens|vNose/.test(x))) throw Error('vehicle shader changed');
    V[0] += '\n#ifndef TGLB\nflat varying float vNose;\n#endif';
    V[1] += '\n#ifndef TGLB\nvNose=dot(cameraPosition-instanceMatrix[3].xyz,instanceMatrix[2].xyz);\n#endif';
    V[2] += '\n#ifndef TGLB\nuniform vec4 uLens[2];flat varying float vNose;\n#endif';
    V[3] = V[3].replace(turn, light + turn);
    data.roadLens = profile;
  }
  V[3] = V[3].replace('vec3(.32,.52,.79),vec3(.82,.94,1.)','vec3(.43,.54,.67),vec3(.98,.98,1.)');
  return data;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const file = 'public/data/traffic-meta.json';
  const raw = fs.readFileSync(file, 'utf8'), data = JSON.parse(raw);
  if (JSON.stringify(data) !== raw) throw Error('unexpected traffic-meta formatting');
  const out = JSON.stringify(updateRoadLenses(data));
  if (raw !== out) {
    if (process.argv.includes('--check')) throw Error('rebuild traffic lens metadata');
    fs.writeFileSync(file, out);
  }
}
