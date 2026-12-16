import { SHOP_EDGES } from '../../src/shop-spill.js';

// The same world-space projection and falloff on paving and ground.
// The colour is indirect light in the game's linear colour space, not an
// estimate of measured lux. Never shade asphalt, paint, water or decks.
const common = `
uniform highp vec4 uShopEdge[${2*SHOP_EDGES}];
void shopContact(vec3 w,float weight,inout vec3 base,inout vec3 glow) {
  vec3 eye=w-cameraPosition;
  float r2=dot(eye,eye);
  if(weight<.002||uShopEdge[0].w<=0.||r2>=5776.)return;
  weight*=1.-smoothstep(3600.,5776.,r2);
  float ao=0.;
  vec3 spill=vec3(0.);
  for(int j=0;j<${SHOP_EDGES};j++){
    vec4 a=uShopEdge[j*2];
    if(a.w<=0.)break;
    vec2 q=w.xz-a.xy;
    float dy=abs(w.y-a.z);
    if(dot(q,q)>(a.w+3.)*(a.w+3.)||dy>1.45)continue;
    highp vec4 b=uShopEdge[j*2+1];
    float d=dot(q,b.xy),s=dot(q,vec2(-b.y,b.x));
    if(d<-.24||d>2.9||abs(s)>a.w+.8)continue;
    float f=b.z*(1.-smoothstep(.50,1.45,dy))*smoothstep(-.24,-.02,d);
    float e=max(0.,abs(s)-a.w);
    ao=max(ao,f*(1.-smoothstep(.015,.77,d+e)));
    if(uNight<=.24||abs(s)>=a.w)continue;
    highp int packedBay=int(b.w),n=packedBay&15;
    float bay=(s+a.w)*(.5*float(n)/a.w);
    int cell=clamp(int(bay),0,n-1);
    int tone=(packedBay>>(4+2*cell))&3;
    if(tone==0)continue;
    vec3 tint=tone==1?vec3(1.,.58,.27):tone==2?vec3(1.,.78,.54):vec3(.72,.84,1.);
    float lens=1.-smoothstep(.18,.50,abs(bay-float(cell)-.5));
    float beam=(1.-smoothstep(.07,2.85,d))*smoothstep(-.02,.24,d);
    spill=max(spill,tint*(f*lens*beam));
  }
  float shade=1.-.32*weight*ao;
  base*=shade;
  glow=glow*shade+spill*(weight*smoothstep(.24,.88,uNight))*(.028+min(base*.36,vec3(.135)));
}
`;

export function applyShopSpill(s) {
  const road = name => s.road.find(v=>v[0]===name);
  function inject(section, key, code) {
    const start = '\n/* shop spill */\n', end = '\n/* /shop spill */\n';
    const old = section[key], i = old.indexOf(start), j = old.indexOf(end);
    const part = start + code.trim().replace(/^ +/gm, '') + end;
    if (i < 0 && j < 0) section[key] = old + part;
    else if (i >= 0 && j > i) section[key] = old.slice(0, i) + part + old.slice(j + end.length);
    else throw Error('Incomplete shop spill shader');
  }
  inject(road('common'), 1, common);
  inject(s.terrain, 0, common);
  inject(road('emissivemap_fragment'), 1,
    'if(isWalk>.5)shopContact(vR01W,1.-rdSn*.6,diffuseColor.rgb,totalEmissiveRadiance);');
  inject(s.misc.gl, 1,
    'shopContact(vTrW,tU*(1.-wM)*(1.-gM)*smoothstep(.55,.91,tN.y)*(1.-trSn*.6),diffuseColor.rgb,totalEmissiveRadiance);');
  return s;
}
