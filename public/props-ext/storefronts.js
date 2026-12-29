// Individual shop fronts on well-known shopping streets: which bay has which front comes from public/data/storefronts/<area>.json,
//   the shapes from storefront-kit.js. So far: the streets round Seoul Nat'l Univ. station with Sharosu-gil, and Hongdae round the Red Road.
//   A front lies on the game's own shop wall. Room, glass, door and real sign stay, so every shop can still be entered.
//   shop-frames.js, shop-alley-dress.js (awnings) and shop-fronts.js (goods, bikes) leave a bay with a front of its own alone: owns().
//   Which front stands where is an estimate unless the data's note names a photograph (scripts/snu-station/FRONTS.md).
//   Drawing: one mesh for all areas (+1 draw call within RANGE of a front, no shadow pass), at most LIMIT triangles (LOW on low settings, without the
//   nearest level), nearest bays first, three levels of detail by distance. Built 1.2 ms a frame when the player has moved STEP metres. Out of the main bundle.
import { shopFronts, shopShut, shutterKey, stairOf, taken } from './shop-frames.js';
import { partsOff } from './box-set.js';
import { front, writer } from './storefront-kit.js';

// Districts with fronts: their data files, the box round them [x0, x1, z0, z1] in metres and the 500 m tiles they touch. Only the files of the district
//   the player is in are fetched. Another district is one more line here (at least 400 m from the others) and its areas in fronts.mjs.
export const DISTRICTS = [
  { files: ['sharosu', 'station-back', 'gwanak-west', 'north', 'nakseongdae'], box: [-2760, -1480, 9120, 9960], tiles: [-6, -3, 18, 19] },
  { files: ['hongdae-red-road', 'hongdae-station', 'hongdae-club'], box: [-5300, -4400, 850, 2250], tiles: [-11, -9, 1, 4] },
  { files: ['jongno-nakwon', 'jongno-insadong', 'jongno-donhwamun', 'jongno-avenue', 'jongno-samga', 'jongno-euljiro'], box: [380, 2060, -1250, 330], tiles: [0, 4, -3, 0] },
  { files: ['gangnam-east', 'gangnam-west', 'gangnam-south'], box: [4060, 4800, 6940, 8000], tiles: [8, 9, 13, 16] }, // round Gangnam Station: scripts/gangnam/README.md
  // Myeongdong lies inside the south west corner of the Jongno box, which has no fronts there: the last district that fits counts, up to pad metres outside its box.
  { files: ['myeongdong'], box: [345, 735, 180, 690], pad: 95, tiles: [0, 1, 0, 1] },
  { files: ['sinchon-yonsei', 'sinchon-myeongmul', 'sinchon-south'], box: [-3990, -3040, 720, 1480], tiles: [-8, -7, 1, 2] },
  { files: ['konkuk-food', 'konkuk-rodeo', 'konkuk-lamb'], box: [7690, 8340, 2440, 3200], tiles: [15, 16, 4, 6] }, // round Konkuk Univ. Station: scripts/konkuk/README.md
  { files: ['seongsu-station', 'seongsu-yeonmu', 'seongsu-east'], box: [6600, 7285, 2370, 2880], tiles: [13, 14, 4, 5] }, // round Seongsu Station: scripts/seongsu/README.md
  { files: ['itaewon-north', 'itaewon-west', 'itaewon-east'], box: [1040, 1780, 3410, 3850], tiles: [2, 3, 6, 7] }, // round Itaewon Station: scripts/itaewon/README.md
  { files: ['seomyeon-youth', 'seomyeon-first', 'seomyeon-jeonpo', 'seomyeon-north', 'seomyeon-market'], box: [183270, 184300, 266359, 268100], tiles: [366, 368, 532, 536] }, // Seomyeon, Busan: scripts/seomyeon/README.md
  { files: ['dongseongno-north', 'dongseongno-middle', 'dongseongno-south'], box: [142540, 143115, 187690, 188705], tiles: [285, 286, 375, 377] }, // Dongseongno, Daegu: scripts/dongseongno/README.md
  { files: ['biff-square', 'biff-market', 'biff-books', 'biff-fish', 'biff-fashion', 'biff-vintage', 'biff-print', 'biff-repair', 'biff-wharf', 'biff-bridge', 'biff-fishcakes', 'biff-coastal', 'biff-college'], box: [179987, 182542, 273040, 275005], tiles: [359, 365, 546, 550] }, // Nampo, Bumin, old town and northern Yeongdo, Busan
  { files: ['gunam-beach', 'gunam-rail'], box: [192230, 192775, 266232, 267120], tiles: [384, 385, 532, 534] }, // Gunam-ro and Haeridan-gil, Busan
  { files: ['gwangan-shore', 'gwangan-port', 'gwangan-bakeries'], box: [188201, 190285, 267280, 268799], tiles: [376, 380, 534, 537] }, // Gwangan, Millak and Namcheon, Busan
  { files: ['choryang-shanghai', 'choryang-ribs', 'choryang-hillside'], box: [180890, 182044, 271309, 272250], tiles: [361, 364, 542, 544] }, // Choryang, pork rib alley and Ibagu hillside, Busan
  { files: ['jangjeon-campus'], box: [185858, 186454, 258905, 259393], tiles: [371, 372, 517, 518] }, // Pusan National University shopping streets, Jangjeon, Busan
  { files: ['myeongnyun-dining', 'myeongnyun-market'], box: [185285, 186121, 261687, 262315], tiles: [370, 372, 523, 524] }, // Dongnae dining streets and market, Busan
  { files: ['gamcheon-ridge'], box: [179068, 179397, 273715, 274009], tiles: [358, 358, 547, 548] }, // Gamcheon Culture Village, Busan
  { files: ['huinnyeoul-coast'], box: [182115, 182695, 275742, 276395], tiles: [364, 365, 551, 552] }, // Huinnyeoul coastal lane, Yeongdo, Busan
  { files: ['songjeong-surf'], box: [195570, 196688, 264480, 265613], tiles: [391, 393, 528, 531] }, // Songjeong surf shops and beachfront, Busan
  { files: ['gijang-crab'], box: [197198, 197566, 257487, 257936], tiles: [394, 395, 514, 515] }, // Gijang Market crab restaurants, Busan
  { files: ['dalmaji-art', 'dalmaji-harbour', 'dalmaji-pier'], box: [193402, 195725, 266570, 267518], tiles: [386, 391, 533, 535] }, // Dalmaji-gil, Cheongsapo and Mipo, Busan
  { files: ['oncheon-spa'], box: [185480, 186185, 259875, 260595], tiles: [370, 372, 519, 521] }, // Oncheonjang hot spring streets, Busan
  { files: ['songdo-beach'], box: [179581, 180568, 275864, 276829], tiles: [359, 361, 551, 553] }, // Songdo beach and Amnam seafood restaurants, Busan
  { files: ['dadaepo-sunset'], box: [175040, 175910, 279161, 279843], tiles: [350, 351, 558, 559] }, // Dadaepo beach and the entrance to Molundae, Busan
  { files: ['sajik-ballpark'], box: [183490, 184234, 262767, 263140], tiles: [366, 368, 525, 526] }, // Sajik ballpark dining streets, Busan
  { files: ['beomil-gold', 'beomil-fabric'], box: [183323, 183899, 268649, 269922], tiles: [366, 367, 537, 539] }, // Beomil and Busanjin Market, Busan
  { files: ['daeyeon-college'], box: [187070, 187764, 269225, 269810], tiles: [374, 375, 538, 539] }, // Daeyeon university dining streets, Busan
  { files: ['yeonhwa-divers', 'yeonhwa-anchovy'], box: [198040, 199195, 259130, 260980], tiles: [396, 398, 518, 521] }, // Yeonhwa-ri and Daebyeon port, Busan
  { files: ['ilgwang-strand'], box: [198838, 199420, 254830, 255885], tiles: [397, 398, 509, 511] }, // Ilgwang beach and old village, Busan
  { files: ['chilam-conger'], box: [201077, 201455, 251220, 251981], tiles: [402, 402, 502, 503] }, // Chilam conger eel port, Busan
  { files: ['imrang-beach'], box: [201230, 202450, 248900, 249775], tiles: [402, 404, 497, 499] }, // Imrang beach, Busan
  { files: ['yonggung-approach'], box: [197824, 197996, 263610, 263774], tiles: [395, 395, 527, 527] }, // Haedong Yonggungsa approach shops, Busan
  { files: ['paldo-bazaar', 'paldo-books'], box: [187923, 188808, 265300, 266148], tiles: [375, 377, 530, 532] }, // Suyeong Paldo Market and Mangmi, Busan
  { files: ['igidae-trail'], box: [188300, 189293, 270742, 271194], tiles: [376, 378, 541, 542] }, // Yongho-dong approach to Igidae, Busan
  { files: ['yongho-alley'], box: [188174, 188469, 271600, 271990], tiles: [376, 376, 543, 543] }, // Yongho alley market, Busan
  { files: ['munhyeon-grills'], box: [184385, 184617, 269531, 269841], tiles: [368, 369, 539, 539] }, // Munhyeon gopchang alley, Busan
  { files: ['taejong-park'], box: [185072, 185784, 277380, 278156], tiles: [370, 371, 554, 556] }, // Taejongdae entrance and Gamji beach, Busan
  { files: ['gudeok-stadium'], box: [179597, 180138, 271667, 272210], tiles: [359, 360, 543, 544] }, // Gudeok Stadium and Dongdaesin streets, Busan
  { files: ['seunghak-campus', 'seunghak-crossing'], box: [174936, 175715, 272046, 273244], tiles: [349, 351, 544, 546] }, // Seunghak campus and Hadan junction, Busan
  { files: ['myeongji-estuary'], box: [172042, 172540, 272055, 272440], tiles: [344, 345, 544, 544] }, // Myeongji estuary seafood market, Busan
  { files: ['ocean-avenue'], box: [169708, 170074, 275325, 276058], tiles: [339, 340, 550, 552] }, // Myeongji Ocean City retail avenue, Busan
  { files: ['daehang-mullet'], box: [162835, 163927, 282938, 284382], tiles: [325, 327, 565, 568] }, // Gadeok Daehang and Saebaji harbours, Busan
  { files: ['cheonseong-road'], box: [161652, 162413, 280832, 282318], tiles: [323, 324, 561, 564] }, // Cheonseong harbour road, Busan
  { files: ['sasang-terminal', 'sasang-food'], box: [176536, 177444, 266404, 267092], tiles: [353, 354, 532, 534] }, // Sasang and Gwaebeop, Busan
  { files: ['gupo-noodle', 'gupo-youth', 'gupo-station'], box: [178003, 179342, 261289, 262170], tiles: [356, 358, 522, 524] }, // Gupo station, market and Deokcheon, Busan
  { files: ['hwamyeong-plaza'], box: [179090, 179617, 258447, 258958], tiles: [358, 359, 516, 517] }, // Hwamyeong station avenue, Busan
  { files: ['sanseong-village'], box: [182834, 183920, 256607, 257985], tiles: [365, 367, 513, 515] }, // Geumjeongsanseong village, Busan
  { files: ['beomeosa-cheongnyong'], box: [185965, 186655, 254089, 254700], tiles: [371, 373, 508, 509] }, // Beomeosa Station and Cheongnyong-dong, Busan
  { files: ['bufs-namsan'], box: [185848, 186279, 255155, 255684], tiles: [371, 372, 510, 511] }, // Busan University of Foreign Studies shopfronts, Busan
  { files: ['guseo-station'], box: [186235, 186521, 257096, 257465], tiles: [372, 373, 514, 514] }, // Guseo Station market shops, Busan
  { files: ['seodong-miro'], box: [187374, 187621, 260731, 260948], tiles: [374, 375, 521, 521] }, // Seodong Miro Market, Busan
  { files: ['anrak-cafes'], box: [187083, 187747, 263357, 263721], tiles: [374, 375, 526, 527] }, // Oncheoncheon Cafe Street, Busan
  { files: ['yeonsan-junction', 'yeonsan-obang'], box: [185466, 185986, 263813, 264354], tiles: [370, 371, 527, 528] }, // Yeonsan Junction and food alleys, Busan
  { files: ['busanhall-lunch'], box: [184611, 184895, 264741, 265088], tiles: [369, 369, 529, 530] }, // Lunch streets by Busan City Hall, Busan
  { files: ['yangjeong-shops'], box: [184414, 184878, 265507, 265887], tiles: [368, 369, 531, 531] }, // Yangjeong Station shops and flower market, Busan
];
export const FILES = DISTRICTS.flatMap(d => d.files);
export const RANGE = 95, NEAR = 34, MID = 62, STEP = 7, LIMIT = 19500, LOW = 9000;
const cell = (x, z) => Math.round(x / 4) + ',' + Math.round(z / 4);

/** Finds the entry of a wall by its middle (within 1.2 m) and the way it faces (degrees, 0 = north, 90 = east) */
export function wallIndex(files) {
  const M = new Map();
  for (const j of files) for (const w of j.walls) { const k = cell(...w.at); M.has(k) ? M.get(k).push(w) : M.set(k, [w]); }
  return (x, z, nx, nz) => {
    let best = null, bd = 1.2;
    for (const a of [-4, 0, 4]) for (const b of [-4, 0, 4]) for (const w of M.get(cell(x + a, z + b)) || []) {
      const d = Math.hypot(w.at[0] - x, w.at[1] - z), f = w.face * Math.PI / 180;
      if (d < bd && Math.sin(f) * nx - Math.cos(f) * nz > .8) { bd = d; best = w; }
    }
    return best;
  };
}

const HEAD = 'attribute vec2 aUv;attribute vec4 aSf;varying vec2 vQ;flat varying vec4 vF;\n';
const SURFACE = `
float sfC=floor(vF.x*255.+.5),sfS=vF.y*255.,sfGlow=0.,sfR=.8,sfM=0.;
vec2 q=vQ,fw=max(vec2(.0004),fwidth(q));float fa=max(fw.x,fw.y);
vec3 c=diffuseColor.rgb;
#define LN(d,r,w) ((1.-smoothstep(max(0.,(r)-(w)),(r)+(w),abs(d)))*min(1.,(r)/(w)))
float blot=sfN(q*1.7+sfS),fine=sfN(q*vec2(23.,17.));
if(sfC<.5){c*=.93+.1*blot+.04*fine*step(fa,.05);sfR=.62;}
else if(sfC<2.5){
 // wood: upright boards (1) or boards lying (2)
 vec2 p=sfC<1.5?q:q.yx;float b=sfC<1.5?.11:.13,i=floor(p.x/b),x=(fract(p.x/b)-.5)*b,g=sfH(i+sfS);
 float grain=sfN(vec2(p.x*90.,p.y*3.+g*50.));grain=mix(grain,.5,smoothstep(.004,.015,fa));
 c*=(.78+.36*g)*(.82+.34*grain);c*=1.-.7*LN(abs(x)-b*.5,.004,fa);sfR=.7;}
else if(sfC<3.5){
 float r=floor(q.y/.067),k=(q.x+mod(r,2.)*.1)/.2;vec2 e=vec2((fract(k)-.5)*.2,(fract(q.y/.067)-.5)*.067);float g=sfH(floor(k)+r*17.);
 float j=max(LN(abs(e.x)-.1,.005,fa),LN(abs(e.y)-.0335,.005,fa));c=mix(c*(.72+.5*g),vec3(.42,.39,.35),j*.8);c*=1.-.35*smoothstep(.7,0.,q.y)*blot;sfR=.9;}
else if(sfC<4.5){vec2 t=q/.1,e=(fract(t)-.5)*.1;float j=max(LN(abs(e.x)-.05,.003,fa),LN(abs(e.y)-.05,.003,fa));c*=.93+.12*sfH(floor(t.x)+floor(t.y)*31.);c=mix(c,vec3(.36,.35,.33),j*.75);c*=1.-.3*smoothstep(.6,0.,q.y)*blot;sfR=.22;}
else if(sfC<5.5){float s=sin(q.x*78.);c*=1.+.28*s*(1.-smoothstep(.012,.04,fw.x));c=mix(c,vec3(.23,.1,.05),.35*smoothstep(.62,.9,sfN(q*vec2(3.,1.2)+sfS)));sfR=.5;}
else if(sfC<6.5){sfR=.07;sfGlow=.55;}
else if(sfC<7.5){float s=smoothstep(-.5-fw.x*4.,.5+fw.x*4.,sin(q.x*13.)*2.);c=mix(c,vec3(.72,.69,.62),s);c*=.9+.14*blot;sfR=.9;sfGlow=.06;}
else if(sfC<8.5){
 // menu or poster: blocks of pictures and rows of lines, never letters
 vec2 u=q;float dark=step(dot(c,vec3(.33)),.16);vec3 ink=mix(vec3(.05),vec3(.8),dark),h=vec3(sfH(sfS),sfH(sfS+3.),sfH(sfS+5.));
 float v=fract(u.y*.999),row=floor(v*14.);float line=step(.35,fract(v*14.))*step(.12,u.x)*step(u.x,.35+.5*sfH(row+sfS));
 float pic=step(.52,v)*step(.1,u.x)*step(u.x,.9)*step(v,.92);vec2 d=fract(vec2(u.x*2.,v*4.6))-.5;
 vec3 food=mix(c*.8,mix(vec3(.5,.2,.07),h*.5,.3),1.-smoothstep(.3,.36,length(d)));
 c=mix(c,ink,line*(1.-pic)*.75);c=mix(c,food,pic*step(sfH(sfS+9.),.7));sfR=.6;sfGlow=.12;}
else if(sfC<9.5){sfGlow=1.;}
else if(sfC<10.5){c*=.85+.3*fine;sfR=.75;}
else if(sfC<11.5){c*=.86+.2*blot+.06*(fine-.5);c*=1.-.25*smoothstep(.35,0.,q.y)*blot;sfR=.95;}
else if(sfC<12.5){vec2 t=q/vec2(.6,.4),e=(fract(t)-.5)*vec2(.6,.4);c*=.88+.2*sfH(floor(t.x)+floor(t.y)*13.)+.1*(fine-.5);c*=1.-.5*max(LN(abs(e.x)-.3,.003,fa),LN(abs(e.y)-.2,.003,fa));sfR=.55;}
else if(sfC<13.5){float r=floor(q.y/.16),k=q.x/.2+mod(r,2.)*.5;c*=.7+.5*sfH(floor(k)+r*7.);float y=fract(q.y/.16);c*=1.-.55*smoothstep(.75,1.,y)*(1.-smoothstep(.03,.1,fa));c*=1.-.4*LN((fract(k)-.5)*.2,.004,fa);sfR=.85;}
else if(sfC<14.5){c*=.86+.2*blot;c*=1.-.12*LN((fract(q.x/.9)-.5)*.9,.008,fa);sfR=.92;sfGlow=.06;}
else{c*=.92+.1*sfN(q*vec2(2.,60.));sfR=.36;sfM=.6;}
c*=vF.z;diffuseColor.rgb=c;`;

export function material(THREE, night) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: 0, envMapIntensity: .7 });
  m.onBeforeCompile = s => {
    s.uniforms.uSfN = night;
    s.vertexShader = HEAD + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ=aUv*.01;vF=aSf;');
    s.fragmentShader = `uniform float uSfN;varying vec2 vQ;flat varying vec4 vF;
float sfH(float n){return fract(sin(mod(n,289.)*12.9898)*4375.5453);}
float sfN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);float n=i.x+i.y*57.;return mix(mix(sfH(n),sfH(n+1.),f.x),mix(sfH(n+57.),sfH(n+58.),f.x),f.y);}
` + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + SURFACE)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=sfR;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=sfM;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
// After dark: lamps shine, dark glass shows the warm room, the rest takes the light of the shop and of the street (estimates).
if(sfC>8.5&&sfC<9.5)totalEmissiveRadiance+=diffuseColor.rgb*(.25+uSfN*2.6);
else if(sfC>5.5&&sfC<6.5)totalEmissiveRadiance+=uSfN*vec3(.30,.17,.07)*(.35+.65*sfN(q*vec2(2.3,1.4)+sfS));
else totalEmissiveRadiance+=uSfN*diffuseColor.rgb*vec3(1.,.86,.68)*(.10+sfGlow);`);
  };
  m.customProgramCacheKey = () => 'storefronts-3';
  return m;
}

export function createStorefronts({ THREE }, scene) {
  const G = () => globalThis.__game, Q = new URLSearchParams(globalThis.location?.search), night = { value: 0 };
  let here = null, find = null, request = null, mesh = null, job = null, key = '', dead = false, raf = 0, wait = 0, rev = 0;
  const listeners = globalThis.__storefrontsChanged ||= new Set(); // whoever draws things a front replaces
  let known = new Map();
  const slot = (x, z) => Math.round(x / 2) + ',' + Math.round(z / 2);
  function changed() { rev++; for (const f of listeners) f(); }
  const stats = globalThis.__storefronts = {
    // The fronts of the bays of the wall whose middle is (x, z), as in the data. null until the files of this district have come.
    get ready() { return !!find; }, wallAt: (x, z, nx, nz) => find?.(x, z, nx, nz)?.bays || null,
    bays: 0, total: 0, triangles: 0, longest: 0, get rev() { return rev + (this.guest?.rev || 0); }, // guest: { rev, at(x, z) }, bays that another module fits out (motels.js)
    // Does the bay whose middle is near (x, z) have a front of its own?
    owns(x, z) { for (const a of [0, -1, 1]) for (const b of [0, -1, 1]) for (const p of known.get(Math.round(x / 2) + a + ',' + (Math.round(z / 2) + b)) || []) if (Math.hypot(p[0] - x, p[1] - z) < p[2] * .5) return true; return !!this.guest?.at(x, z); },
  };
  const tiles = () => { const t = G().streamer.relief?.tiles; return t && here ? [...t.values()].filter(e => e.tx >= here.tiles[0] && e.tx <= here.tiles[1] && e.tz >= here.tiles[2] && e.tz <= here.tiles[3]) : []; };
  // Every bay with a front: [x, z, width, the quad, index of the bay, its front]. Worked out once for each loaded wall geometry.
  let read = new WeakMap();
  function* baysOf(e) {
    const geo = (e.waiting ? e.back : e)?.group?.userData.shopGeo, a = geo?.attributes, rects = e.signMesh?.userData.rects;
    if (!a?.position?.array?.length || !a.normal?.array?.length || !a.uv?.array?.length) return [];
    const was = read.get(geo); if (was && was.signs === e.signMesh?.id) return was.list;
    const list = [], quads = shopFronts(a.position.array, a.normal.array, a.uv.array, 0, 0, Infinity);
    yield;
    let done = 0;
    for (const f of quads) {
      if (!(++done & 63)) yield;
      const [x, z, rx, rz, nx, nz, , height, width, first, dir, n, seed, , , start] = f, w = find(x + rx * width * n / 2, z + rz * width * n / 2, nx, nz);
      if (!w) continue;
      w.bays.forEach((o, i) => {
        if (!o || i >= n) return;
        const bay = first + i * dir, m = (i + .5) * width;
        // A stair to the floors above keeps its open doorway, unless a real shop's sign hangs there.
        if (stairOf(width, seed, bay, height)) {
          let real = false;
          for (let k = 0; rects && k < rects.length && !real; k += 7) { const dx = rects[k] - x, dz = rects[k + 1] - z, t = dx * rx + dz * rz - i * width; real = Math.abs(dx * nx + dz * nz) < 1.2 && rects[k + 5] * nx + rects[k + 6] * nz > .9 && taken(t, width, bay - start); }
          if (!real) return;
        }
        list.push([x + rx * m, z + rz * m, width, f, i, o, geo.userData]);
      });
    }
    read.set(geo, { signs: e.signMesh?.id, list });
    return list;
  }
  function* build(px, pz, dark, rate) {
    const all = [], g = G(), coll = g.streamer.collider;
    for (const e of tiles()) { for (const b of yield* baysOf(e)) all.push(b); yield; }
    // Only the bays that made it through the range and triangle limits
    // replace ordinary window frames. Never retain a tile in this index.
    const at = new Map();
    let moved = false;
    const near = all.map(b => [Math.hypot(b[0] - px, b[1] - pz), b]).filter(([d, b]) => d < RANGE && (px - b[0]) * b[3][4] + (pz - b[1]) * b[3][5] > -9).sort((p, q) => p[0] - q[0]);
    const W = writer(), low = partsOff(g, Q.get('relief')), limit = low ? LOW : LIMIT;
    let count = 0;
    for (const [d, [mx, mz, width, f, i, o, data]] of near) {
      const [x, z, rx, rz, nx, nz, y, height, , first, dir] = f, s = i * width, bay = first + i * dir, X = x + rx * s, Z = z + rz * s;
      const ground = (u, v) => { const h = g.surfaceAt?.(u, v, y + .5); return h > y - .8 && h < y + .8 ? h : y; };
      W.put({ x: X, y, z: Z, rx, rz, nx, nz, ky: height / 4.2, ground }, Math.abs(Math.round(mx * 7 + mz * 13)) % 251);
      const can = (a, e) => { const u = X + rx * a + nx * e, v = Z + rz * a + nz * e; return coll.kindAt?.(u, v) !== 1 && !(coll.roofAt?.(u, v, Infinity) > y + 2); };
      front(W, { s: Math.abs(Math.round(mx * 7 + mz * 13)) % 251, ...o }, width, bay, d < NEAR && !low ? 2 : d < MID ? 1 : 0, can, !shopShut(f, i, dark, rate, data?.open));
      const k = slot(mx, mz), owned = at.get(k);
      if (!moved && !known.get(k)?.some(p => p[0] === mx && p[1] === mz && p[2] === width)) moved = true;
      if (owned) owned.push([mx, mz, width]); else at.set(k, [[mx, mz, width]]);
      count++;
      if (W.triangles > limit) break;
      if (!(count & 1)) yield;
    }
    // Packed into small number types: 32 bytes a corner.
    const n = W.P.length / 3, ox = Math.round(px), oz = Math.round(pz), P = new Float32Array(n * 3), N = new Int8Array(n * 4), C = new Uint16Array(n * 4), U = new Int16Array(n * 2), F = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) {
      if (!(i % 1500)) yield;
      P[i * 3] = W.P[i * 3] - ox; P[i * 3 + 1] = W.P[i * 3 + 1]; P[i * 3 + 2] = W.P[i * 3 + 2] - oz;
      for (let k = 0; k < 3; k++) { N[i * 4 + k] = Math.round(W.N[i * 3 + k] * 127); C[i * 4 + k] = Math.round(Math.max(0, Math.min(1, W.C[i * 3 + k])) * 65535); }
      C[i * 4 + 3] = 65535; U[i * 2] = Math.round(W.U[i * 2] * 100); U[i * 2 + 1] = Math.round(W.U[i * 2 + 1] * 100);
      F[i * 4] = W.F[i * 3]; F[i * 4 + 1] = W.F[i * 3 + 1]; F[i * 4 + 2] = Math.round(W.F[i * 3 + 2] * 255);
    }
    yield;
    const I = n < 65536 ? new Uint16Array(W.I) : new Uint32Array(W.I);
    return { count, at, moved: moved || count !== stats.bays, total: all.length, triangles: W.triangles, P, N, C, U, F, I, ox, oz };
  }
  function show({ count, total, triangles, P, N, C, U, F, I, ox, oz }) {
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    stats.bays = count; stats.triangles = triangles; stats.total = total;
    if (!count) { mesh = null; return; }
    const geo = new THREE.BufferGeometry();
    for (const [k, a, s, norm] of [['position', P, 3], ['normal', N, 4, true], ['color', C, 4, true], ['aUv', U, 2], ['aSf', F, 4, true]]) geo.setAttribute(k, new THREE.BufferAttribute(a, s, !!norm));
    geo.setIndex(new THREE.BufferAttribute(I, 1)); geo.computeBoundingSphere();
    mesh = new THREE.Mesh(geo, show.m ||= material(THREE, night)); mesh.name = 'storefronts'; mesh.position.set(ox, 0, oz); mesh.receiveShadow = true; mesh.raycast = () => {};
    scene.add(mesh);
  }
  function drop() {
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh = null; }
    job = null; key = ''; wait = 0;
    stats.total = stats.bays = stats.triangles = 0;
    if (known.size) { known.clear(); changed(); }
  }
  function leave() {
    // A generator paused before the first mesh can still hold all the old
    // district's tiles. Also invalidate any pending wall index fetch.
    here = find = request = null;
    read = new WeakMap();
    drop();
  }
  function tick(budget = 1.2) {
    const g = G(), p = g?.camera?.position;
    if (dead || !p || !g.streamer?.relief?.tiles) return;
    const at = DISTRICTS.findLast(({ box: b, pad = 120 }) => p.x > b[0] - pad && p.x < b[1] + pad && p.z > b[2] - pad && p.z < b[3] + pad);
    if (!at || Q.get('relief') === '0') { if (here) leave(); return; }
    if (at !== here) { if (here) leave(); here = at; }
    if (!find) {
      if (!request) {
        const loading = request = Promise.all(here.files.map(f => fetch(new URL(`../data/storefronts/${f}.json`, import.meta.url)).then(r => r.ok ? r.json() : { walls: [] })));
        loading.then(j => {
          if (request === loading) { request = null; find = wallIndex(j); }
        }, () => { if (request === loading) request = null; });
      }
      return;
    }
    night.value = g.streamer.relief.night?.value ?? 0;
    if (!job && ++wait >= 12) {
      wait = 0;
      const dark = night.value, rate = g.streamer.windowRates?.[3] ?? 1;
      const k = [Math.round(p.x / STEP), Math.round(p.z / STEP), shutterKey(dark, rate), ...tiles().map(e => ((e.waiting ? e.back : e)?.group?.userData.shopGeo?.id || 0) + '.' + (e.signMesh?.id || 0))].join();
      if (k !== key) { key = k; job = { run: build(p.x, p.z, dark, rate) }; stats.longest = 0; }
    }
    if (!job) return;
    const t0 = performance.now();
    do {
      const r = job.run.next();
      if (r.done) {
        show(r.value); job = null;
        known = r.value.at;
        if (r.value.moved) changed();
        break;
      }
    } while (performance.now() - t0 < budget);
    stats.longest = Math.max(stats.longest, performance.now() - t0);
  }
  stats.tick = tick;
  const loop = () => { if (dead) return; raf = requestAnimationFrame(loop); tick(); };
  if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop);
  return { tick, get mesh() { return mesh; }, dispose() { dead = true; cancelAnimationFrame?.(raf); leave(); show.m?.dispose(); delete globalThis.__storefronts; } };
}
