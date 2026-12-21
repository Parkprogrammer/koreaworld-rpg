// Namhansanseong south gate. See audit/regional-landmarks/gwangju-jihwamun.md.
// Local +Z faces out of the fortress. All distances are metres above or
// relative to the DEM sample at the centre of the mapped gatehouse.
import fs from 'node:fs';
import {PNG} from 'pngjs';
import {addBox,addQuad,addStrut,addEntasisPillar,createHeritageBuilder} from './lib/heritage-park-kit.mjs';
import {templeRoof,writeTemple} from './lib/sansa-halls.mjs';
const id='gwangju-jihwamun', name='남한산성 남문 지화문', title='Jihwamun South Gate, Namhansanseong';
const angle=-.234,x=17978,z=10359.5;
const b=createHeritageBuilder({waterOpts:{rough:.86,metal:.01}}),uv=[],coll=[],plat=[];
const both=[-1,1],red=0x863626,green=0x20634f,gold=0xe5bb71,teal=0x327d79,slate=0x444951;
const box=(...args)=>addBox(b,...args);
const bar=(...args)=>addStrut(b,...args);
const quad=(...args)=>addQuad(b,...args);
const tile=(a,c,d,e,side)=>{
  if(quad(a,c,d,e,0xffffff,1))for(const [u,,v] of [a,c,d,e])uv.push(...(side?[v/2.2,u/2.2]:[u/2.2,v/2.2]));
};
let seed=1779;
function rand(){
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  return seed/4294967296;
}
const stone=[0x928b80,0xb0ab9e,0x9a9690,0xb2a695,0x928679,0x87827b,0x9d9788,0xa69b8a];
const granite=()=>stone[Math.floor(rand()*stone.length)];
const R=3.35/2,D=8.6/2,threshold=1.94,spring=threshold+4.75-R;
const F=threshold+6.26,L=16,outer=R+.55;
const wall=0x645f57;
// The open span is independent of the wall cheeks. Leave the entire
// passage free at eye height and give its vault a separate lower limit.
for(const s of both){
  box(s*(R+.034),s*L,-3,F,-D,D,wall);
  box(s*R,s*(R+.035),spring,F,-D,D,wall);
  coll.push([s<0?-L:R,s<0?-R:L,-D,D,F+.9]);
}
coll.push([-R,R,-D,D,F+.9,angle,spring]);

for(let i=0;i<17;i++){
  const point=(j,r,v)=>[r*Math.cos(j*Math.PI/17),spring+r*Math.sin(j*Math.PI/17),v];
  const a=point(i,R,-D),c=point(i+1,R,-D),d=point(i+1,R,D),e=point(i,R,D);
  quad(a,c,d,e,i%2?0x948976:0xa39a8b);
  for(const s of both){
    const v=s*D;
    const p=point(i,R,v),q=point(i+1,R,v);
    quad(p,q,[q[0],F,v],[p[0],F,v],wall);
    const out=s*(D+(i===8?.16:.104+rand()*.024));
    const A=point(i+.006,R,out),B=point(i+.994,R,out);
    const C=point(i+.994,outer,out),E=point(i+.006,outer,out);
    const color=i===8?0xe0cdb1:i%3?0xc3b6a0:0xb1a793;
    quad(A,B,C,E,color);
    for(const [l,r] of [[A,B],[C,E],[B,C],[E,A]])quad(l,r,[r[0],r[1],v],[l[0],l[1],v],color);
  }
}
// A staggered stone skin follows the round arch. Each stone has a tapered
// shoulder and a shallow projecting face with independent mineral grain.
for(const s of both)for(const k of both){
  for(let j=s>0?-2:-8;j<6;j++){
    const t=threshold+j*(spring-threshold)/6;
    box(k*R,k*(outer+.06*(5-Math.max(0,j))),t+.009,t+(spring-threshold)/6,s*D,s*(D+.14),j%2?0xb7ae9d:0xc4b8a6);
  }
  const edge=y=>y<spring?outer+.31*Math.min(1,(spring-y)/(spring-threshold)):
    Math.sqrt(Math.max(0,outer**2-(y-spring)**2));
  for(let j=s>0?-2:-10;j<14;j++){
    const y=threshold+(F-threshold)*j/14,h=(F-threshold)/14;
    // Individual bed joints wander while neighbours share corner heights.
    const bed=(t,u)=>t+(u>2.6&&t<F-.01?.063*Math.sin(1.25*u+t*3.7)+.029*Math.cos(2*u+t):0);
    for(let u=edge(y);u<L-.04;){
      const w=Math.min(L-u,.39+rand()*1.42),t=s*(D+.021+rand()*.123);
      const bevel=Math.min(w*.19,.028+rand()*.072),col=granite();
      const a=k*(u+.008),c=k*(u+w-.008),v=s*D;
      const face=[[a,bed(y,u)+.012,v],[c,bed(y,u+w)+.012,v],[c,bed(y+h,u+w),v],[a,bed(y+h,u),v]];
      const top=face.map(([x,y,z],i)=>[x+(i===0||i===3?k:-k)*bevel*(.5+rand()),y+(i<2?1:-1)*(.015+.052*rand()),t]);
      quad(...top,col);
      for(let i=0;i<4;i++){
        const n=(i+1)%4;
        quad(face[i],face[n],top[n],top[i],i===0?wall:col);
      }
      u+=w;
    }
  }
}
// Deep stone returns and the open timber gates folded against the jambs.
for(const s of both){
  for(let j=0;j<12;j++)for(let i=0;i<7;i++){
    const u=-D+i*(2*D/7),y=spring-(j+1)*.63;
    box(s*R,s*(R+.049),y+.013,y+.63,u+.012,u+2*D/7,granite());
  }
  for(let i=0;i<9;i++)box(s*1.554,s*1.65,-.18,spring-.12,.62+i*.176,.79+i*.176,0x5d3326);
  for(const y of [1.61,2.88,4.42]){
    box(s*1.51,s*1.56,y,y+.109,.59,2.23,0x332e29);
    for(let i=0;i<5;i++)box(s*1.493,s*1.517,y+.032,y+.078,.72+i*.33,.764+i*.33,0xbd9759);
  }
}
// Terrarium rises southward here. Bind the drawn treads to the same
// rotated platform corners used by platformAt, including the landing.
const round=v=>+v.toFixed(5);
function floor(a,d,y,i){
  box(-R,R,y-1.12,y,a,d,i%2?0xb3aa98:0xc5baa4);
  const pts=[[-R,a],[R,a],[R,d],[-R,d]].map(([u,v])=>[
    round(u*Math.cos(angle)+v*Math.sin(angle)),round(v*Math.cos(angle)-u*Math.sin(angle))]);
  plat.push({pts,slope:[round(y),0,0]});
  coll.push([-R,R,round(a),round(d),round(y)]);
}
floor(2.8,4.61,threshold,0);
for(let i=1;i<=32;i++){
  const v=2.8-i*.42,y=threshold-i*.19;
  floor(v,v+.42,y,i);
  for(const s of both)if(v<-D){
    box(s*R,s*1.96,y-1.18,y+.26,v,v+.42,granite());
    coll.push([s<0?-1.96:R,s<0?-R:1.96,round(v),round(v+.42),round(y+.26)]);
  }
}
// Low brick parapet with dark coping and staggered firing slits.
for(const s of both){
  box(-L,L,F-.02,F+.8,s*3.89,s*4.24,0x4d4844);
  for(let row=0;row<5;row++)for(let j=0;j<64;j++){
    const u=-L+j*.5+(row%2)*.25;
    const a=F+row*.16,v=s*4.259,r=Math.min(L,u+.487);
    quad([u,a,v],[r,a,v],[r,a+.143,v],[u,a+.143,v],j%3?0x82786a:0x766d62);
  }
  for(let i=-7;i<=7;i++)box(i*2.06-.113,i*2.06+.113,F+.29,F+.543,s*4.26,s*4.275,0x262729);
  box(-L,L,F+.8,F+.897,s*3.84,s*4.33,slate);
}
// Three bays on each axis, paired painted bracket arms and exposed beams.
const X=5.67,Z=3.03,H=F+2.72,E=H+1.02;
box(-X,X,F,F+.17,-Z,Z,0x64402b);
box(-X,X,H,H+.22,-Z,Z,0x523128,0,{bottom:true});
for(const side of [false,true])for(const s of both){
  const U=side?Z:X,V=side?X:Z;
  const p=(u,y,d)=>side?[s*(V+d),y,-s*u]:[s*u,y,s*(V+d)];
  function block(u,y,d,w,h,t,col){
    const [x,,z]=p(u,y,d),a=(side?t:w)/2,c=(side?w:t)/2;
    box(x-a,x+a,y,y+h,z-c,z+c,col,0,{bottom:true});
  }
  for(let i=0;i<=3;i++){
    const u=U*(i*2/3-1);
    if(!side||i===1||i===2){
      const [x,,z]=p(u,0,0);
      block(u,F+.15,0,.63,.2,.63,0xbdb4a6);
      addEntasisPillar(b,x,z,F+.35,H,.235,.244,.198,red,12);
      block(u,H-.33,0,.54,.34,.51,green);
    }
    for(let j=0;j<3;j++){
      const y=H-.21+j*.265,d=.21+.28*j;
      block(u,y,d,.22,.21,.55,green);
      block(u,y+.112,d,.64+j*.27,.119,.28,j===1?red:teal);
      block(u,y+.035,d+.285,.087,.075,.022,gold);
    }
    bar(p(u,H+.31,.17),p(u,E-.17,1.6),.113,green);
  }
  for(const [h,c] of [[-.27,green],[-.12,red],[.04,teal],[.18,green],[.32,red],[.45,green]])
    block(0,H+h,.136,2*U+.36,.147,.265,c);
  for(let i=0;i<18;i++){
    const u=U*((i+.5)/9-1);
    for(const k of both)bar(p(u+k*.127,H+.133,.282),p(u,H+.029,.282),.021,gold);
  }
}
const board=Z+.48;
box(-1.35,1.35,H-.67,H+.22,board-.19,board,0x302820);
for(const y of [H-.66,H+.17])box(-1.33,1.33,y,y+.04,board,board+.017,0xc09b58);
quad([-1.28,H-.61,board+.01],[1.28,H-.61,board+.01],[1.28,H+.16,board+.01],[-1.28,H+.16,board+.01],0xffffff,2);
templeRoof({b,bar,tile,small:false,X,Z,H,E,green,oak:red,rafters:40},false,7.91,5.06,E+2.58);
function finish(doc){
  const [body,roof,sign]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
  const mat=body.getMaterial();
  const ramp=new PNG({width:128,height:4});
  const tones=[[255,225,181],[253,104,48],[69,221,192],[158,181,201]];
  for(const [j,rgb] of tones.entries())for(let i=0;i<128;i++){
    ramp.data.set([...rgb.map(c=>Math.round(c*(i/127)**.455)),255],4*(j*128+i));
  }
  mat.getEmissiveTexture().setImage(PNG.sync.write(ramp));
  mat.setEmissiveFactor([.76,.72,.68]);
  const wash=body.getAttribute('TEXCOORD_0'),pos=body.getAttribute('POSITION'),color=body.getAttribute('COLOR_0');
  for(let i=0;i<pos.getCount();i++){
    const [u,y,v]=pos.getElement(i,[]),[r,g,b]=color.getElement(i,[]);
    const lamp=Math.cos((Math.abs(u)-2.84)*Math.PI/6)**4;
    const painted=y>F+.91;
    const band=painted?(r>g*2?1:g>r*1.5?2:y>E?3:0):0;
    const gain=painted?.68:y>F?.22:Math.abs(u)<1.68?.31:
      (.23+.43*lamp)*(.4+.6*Math.max(0,1-Math.abs(y-3.5)/7));
    wash.setElement(i,[Math.min(.99,Math.max(.009,gain*Math.max(r,g,b))),(band+.5)/4]);
  }
  roof.getMaterial().setEmissiveTexture(roof.getMaterial().getBaseColorTexture()).setEmissiveFactor([.16,.16,.19]);
  sign.getMaterial().setEmissiveFactor([.56,.47,.37]);
}
const stats=await writeTemple({id,b,uv,F,labels:['門和至'],finishGeometry:finish});
console.log(id,stats.triangles,stats.bytes,stats.maxY);
const read=key=>JSON.parse(fs.readFileSync('public/'+key+'.json'));
const world=read('data/world-static'),catalog=read('data/landmarks-meta'),trees=read('data/landmark-tree-clear');
const o=read('chunks/manifest').origin,lat=+(o.lat-z/o.kz).toFixed(7),lon=+(o.lon+x/o.kx).toFixed(7);
const upsert=(a,v)=>{const i=a.findIndex(t=>t.id===id);if(i<0)a.push(v);else a[i]=v;};
const glb='models/heroes/'+id+'.glb',h=+stats.maxY.toFixed(2);
upsert(world.heroLandmarks,{id,name,gu:'경기 광주시',lat,lon,h,exclusionRadius:13,kr:1,est:1});
world.landmarkDemY[id]=370.57;
upsert(catalog.meta,{id,r:22,far:false,near:620,pre:240,ev:370,approxDims:true,approxFacade:true,emissiveNight:1.18,glb,ry:angle,coll,plat,walkSlope:true,yOff:0});
const comment='지방 랜드마크 '+name;
trees.circles=trees.circles.filter(c=>c[3]!==comment);
trees.circles.push([lat,lon,18,comment]);
if(!read('i18n/en')[name]){
  const file='public/i18n/en.json';
  fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
}
for(const [key,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync('public/data/'+key+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
  license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,origin:[lon,lat],
  notes:'Original geometry and textures by scripts/gen-jihwamun.mjs. OSM contributors (ODbL) footprint, https://ko.wikipedia.org/wiki/남한산성 and Commons Namhansanseong_South.jpg for proportions. Arch 3.35 by 4.75 by 8.6 m. Estimated wall, roof, lights and DEM access steps.'},null,2)+'\n');
