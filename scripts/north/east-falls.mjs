// Outer Kumgang valley and Anbyon. +X east, +Z south. The river bends
// follow OSM w35339888. Eave plans and the footbridge follow separate ways.
// Each set of absolute terrain pads is defined beside its origin in heritage.json.
import { TAU, sin, cos, max, min, abs, hypot, mix, tint, TEX } from './model-kit.mjs';
import { templeCraft } from './temples.mjs';

const { at, roof, hall, stair, post, brackets, gardenPine }=templeCraft;
const sides=[-1,1], granite=0xc1b8a5, stone=0x948c7b, ash=0xd3caba, cedar=0x5f4433;
const brick=0x99482f, teal=0x3f716a, grey=0x5b5e5c, foam=0xf4ffff;
const up=([x,y,z],h)=>[x,y+h,z];
const nudge=([x,y,z],dx,dz)=>[x+dx,y,z+dz];
const between=(x,y,t)=>x+(y-x)*t;
const noise=k=>sin(k*7.53+2.6*sin(k*3.34));
const table=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));

// Lower half of the regional waterfall cell. Insets keep the upper half
// and its separate scene out of the filtering footprint.
function uv(x,y,w,h) {
  const pt=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [pt(x,y+h),pt(x+w,y+h),pt(x+w,y),pt(x,y)];
}
const jet=[TEX.dorm,102,132,31,120];
const vein=uv(4,132,92,120), current=uv(...jet.slice(1)), ripples=uv(186,132,66,42);
const dragon=uv(186,180,66,18), pogwang=uv(185.5,203,67,23), kwanphokBoard=uv(185.5,230,67,23);
const rock=(m,p,c)=>m.face(...p,c,TEX.dorm,vein);
const lake=(m,p,c)=>m.face(...p,c,TEX.dorm,ripples);

function floor(m,x,z,w,d,b,y,c,cap=ash) {
  m.box(x,z,w,d,b,y,c,0,1,1,cap);
  m.tread(x,z,w,d,y);
}

function pave(m,x,z,w,d,y) {
  if(!m.near)return;
  const a=[x-w/2,y+.026,z+d/2],b=nudge(a,w,0);
  m.wall(a,b,nudge(a,0,-d),nudge(b,0,-d),0xd1c8b7,TEX.paving,w/.88,d/.92);
}

function plaque(m,z,y,w,patch) {
  if(!m.near)return;
  const h=.36*w;
  m.box(0,z,w+.17,.14,y-.06,y+h+.06,cedar);
  m.face([-w/2,y,z+.09],[w/2,y,z+.09],[w/2,y+h,z+.09],[-w/2,y+h,z+.09],
    0xffffff,TEX.dorm,patch);
}

// Split, tilted sheets of light granite. A single seed controls the irregular
// perimeter at each level so the seams never separate in the distant mesh.
function boulder(m,x,z,y,rx,rz,h,k,block=false) {
  const n=m.near?7:5;
  const c=tint(0xc2b39e,.98+.16*noise(k)),a=k*.81;
  const rim=(r,t,u,v)=>table(n,i=>{
    const q=a+TAU*i/n,w=r*(1+.14*noise(k+i));
    return [x+rx*(u+w*cos(q)),y+h*(t+.075*sin(q+a)),z+rz*(v+w*sin(q))];
  });
  const foot=rim(.94,-1.15,-.04,.05),lip=rim(.89,-.39,.08,-.02),cap=rim(.58,-.075,-.01,-.14);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    if(m.near)rock(m,[foot[i],foot[j],lip[j],lip[i]],tint(c,.72));
    const b=m.near?lip:foot;
    rock(m,[b[i],b[j],cap[j],cap[i]],tint(c,.86+.08*sin(i+a)));
    m.tri(cap[i],cap[j],[x,y,z],c,TEX.dorm,vein);
  }
  if(block)m.block(lip.map(([u,,v])=>[u,v]),y);
}

function thicket(m,x,z,y,h,k) {
  const leaf=[0x315336,0x415d33,0x5d733b,0x836539,0x486b3c,0x688344,0x584728][k%7];
  const root=[x,y-1.37,z],fork=[x+.13*h*noise(k),y+h*.47,z-.03*h];
  m.beam(root,fork,h*.054,cedar);
  const crown=([u,b,v],r,t,c,j)=>{
    const n=m.near?7:6;
    const ring=(radius,d,skew)=>table(n,i=>{
      const a=TAU*i/n+j,f=radius*r*(1+.23*noise(i+12*j));
      return [u+f*cos(a)+r*skew,b+t*(d+.12*noise(i+j*7)),v+f*sin(a)];
    });
    const edge=ring(1,0,0),cap=ring(.62,.61,.06);
    for(let i=0;i<n;i++){
      const l=(i+1)%n;
      if(m.near){
        m.tri(edge[i],edge[l],[u,b-.46*t,v],tint(c,.67));
        m.face(edge[i],edge[l],cap[l],cap[i],tint(c,.96+.12*noise(i+5*j)));
      }
      const row=m.near?cap:edge;
      m.tri(row[i],row[l],[u-.15*r,b+t,v+.13*r],tint(c,1.03+.13*sin(i)));
    }
  };
  crown(up(fork,.18*h),h*.46,h*.4,leaf,k);
  if(m.near)for(let j=0;j<3;j++){
    const a=k+TAU*j/3;
    const end=nudge(up(fork,.13*h*noise(k+j)),h*.36*cos(a),h*.38*sin(a));
    m.beam(up(fork,-h*.15),end,.038*h,cedar);
    crown(end,h*.35,h*(.28+.048*j),tint(leaf,.78+.14*j),k+j+1);
  }
}

function scrub(m,x,z,y,r,k) {
  if(!m.near)return;
  for(let i=0;i<4;i++){
    const a=i*2.51+k,h=(.44+.2*noise(k+i))*r;
    const u=x+.56*r*cos(a),v=z+.43*r*sin(a),c=tint(0x536438,.95+.32*sin(k+4*i));
    m.ring(u,v,.64*r,.54*r,y-.27*r,.34*r,.32*r,y+h,c,5,tint(c,1.17),a);
  }
}

function spray(m,x,y,z,r,h,k) {
  if(!m.near)return;
  for(let j=0;j<42;j++){
    const a=j*2.37+k,dx=r*cos(a),dz=r*sin(a),t=.16+.66*abs(noise(k+j));
    const p=[x+t*dx,y+.04,z+t*dz];
    const q=[x+(t+.16)*dx,y+h*(.13+.87*abs(sin(j*7.8)))*(1-.52*t),z+(t+.16)*dz];
    const c=j%4?foam:0xafd7e2;
    m.tri(nudge(p,-.09*r,.07*r),nudge(p,.1*r,-.095*r),q,c);
    const u=nudge(up(q,h*.15),.11*dx,.11*dz);
    m.tri(nudge(u,-.032*r,0),nudge(u,.023*r,-.043*r),up(u,.078*h),c);
  }
}

// Cross-sections of a channel. The vertical fall has a fixed transverse
// axis. On the valley floor the tangent follows the survey line instead.
function sections(path,vertical=false) {
  return path.map(([x,y,z,w],i)=>{
    const a=path[max(0,i-1)],b=path[min(path.length-1,i+1)];
    const dx=vertical?1:b[0]-a[0],dz=vertical?0:b[2]-a[2],l=hypot(dx,dz);
    return (s,h=0)=>[x-dz/l*s*w+(vertical?h:0),y+(vertical?0:h),z+dx/l*s*w];
  });
}

function stream(m,path,vertical=false) {
  m.jet=jet;
  const section=sections(path,vertical),n=m.near?8:3;
  const rows=section.map((pt,j)=>table(n+1,i=>{
    const u=2*i/n-1;
    return pt(u+.082*noise(j*6+i),(.082+.06*noise(i*5+j))*(1-u*u));
  }));
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
    const a=rows[j-1],b=rows[j],w=abs((i+.5)*2/n-1);
    const c=w>.72?0xb5dce2:w>.52?0xd3edf1:0xffffff;
    m.face(b[i],b[i+1],a[i+1],a[i],tint(c,.975+.044*sin(i*5.2+j)),TEX.dorm,current);
    if(!m.near)continue;
    const line=(r,t)=>vertical?nudge(mix(r[i],r[i+1],t),.106,0):up(mix(r[i],r[i+1],t),.09);
    const f=.23+.22*noise(i*5-j);
    m.tri(line(a,f),line(a,f+.28),line(b,.64),foam);
    if(vertical&&w>.72)for(let k=0;k<4;k++) {
      const p=nudge(mix(line(a,.4),line(b,.47),.27*k),.16+abs(noise(k+2*j))*.63,(i?1:-1)*.17*k);
      m.tri(p,nudge(p,.15,.12),up(nudge(p,.05,.11),-.18-.8*abs(sin(i-k+j))),0xd4ecf4);
    }
  }
}

// A deep green centre, pale shelves and broken rings around the impact.
function pool(m,x,z,y,rx,rz,k) {
  const n=m.near?28:13,shore=[];
  const point=(i,r)=>{
    const q=i*TAU/n,a=r*(1+.071*sin(5*q+k)+.063*cos(3*q+k));
    return [x+a*rx*cos(q),y,z+a*rz*sin(q)];
  };
  // Polished rock hugs the waterline, falling away where the pool
  // drains. Keep the outflow open so the stream and the pool overlap.
  const bank=j=>{
    const q=TAU*j/n,swell=max(0,min(1,3.3*(abs(sin(q))-.3)));
    const edge=point(j,1.03+.43*swell);
    const y1=(.86+.34*noise(j%n+8*k))*swell-.16;
    return [up(point(j,.94),-.13),up(point(j,1.08),y1*.39),up(edge,y1),
      up(point(j,1.3+.29*swell),-6.4)];
  };
  for(let i=0;i<n;i++){
    const a=point(i,1),b=point(i+1,1),c=point(i+1,.78),d=point(i,.78);
    shore.push([a[0],a[2]]);
    const inner=bank(i),outer=bank(i+1);
    for(let j=0;j<3;j++)rock(m,[inner[j],outer[j],outer[j+1],inner[j+1]],
      [0x83765e,0xb7a487,0xb5a891][j]);
    lake(m,[a,b,c,d],tint(0x539e86,.99+.09*sin(i)));
    lake(m,[d,c,point(i+1,.55),point(i,.55)],0x2d8780);
    m.tri(point(i,.55),point(i+1,.55),[x,y,z],0x18606a,TEX.dorm,ripples);
    lake(m,[up(a,-2.8),up(b,-2.8),b,a],0x315450);
    if(!m.near||i%4===0)continue;
    const d1=.24+.56*abs(noise(i+k)),f=(t,s)=>up(point(i+t,d1+s),.05);
    m.tri(f(0,0),f(.8,0),f(.42,.016),0x99ccbc);
  }
  m.block(shore,y+.24);
}

// The banks and wet bed continue underneath the ribbons of white water.
function gully(m,path) {
  const s=sections(path);
  const levels=[-1.6,-.88,-.35,0,.35,.88,1.6];
  const rows=s.map((pt,i)=>levels.map((q,j)=>{
    const edge=abs(q);
    const h=edge>1?-4:edge>.5?1.75+.96*noise(i+j):edge>.2?.23:-.6;
    return pt(q,h);
  }));
  for(let i=1;i<rows.length;i++)for(let j=0;j<levels.length-1;j++){
    const a=rows[i-1],b=rows[i],wet=j===2||j===3;
    rock(m,[a[j],b[j],b[j+1],a[j+1]],tint(wet?0x9a8d74:0xd6cbb8,.94+.09*noise(i+j)));
  }
  stream(m,path.map(([x,y,z,w])=>[x,y,z,w*.28]));
}

// Fissures branch from the offsets in each granite slab. Interpolate on
// the same two triangles as Model.face, keeping the streaks on the stone.
function fracture(m,a,b,c,d,k,col) {
  const spot=(u,v,h)=>{
    const p=u+v<=1?a.map((x,i)=>x+(b[i]-x)*u+(d[i]-x)*v):
      c.map((x,i)=>x+(b[i]-x)*(1-v)+(d[i]-x)*(1-u));
    return nudge(p,h,0);
  };
  const q=.37+.18*noise(k),r=.42+.21*noise(k+1);
  if(noise(3*k)>.42){
    const p=spot(q,r,.65+.44*noise(k+12)),lip=spot(q,.11,.21);
    const l=spot(.05,.21,.035),t=spot(q-.13,.98,.035),u=spot(.96,.71,.04),v=spot(.83,.09,.04);
    m.tri(l,t,p,tint(col,.86),TEX.dorm,vein);
    m.tri(t,u,p,tint(col,1.02),TEX.dorm,vein);
    m.tri(u,v,p,tint(col,.92),TEX.dorm,vein);
    m.tri(v,lip,p,tint(col,.81),TEX.dorm,vein);
    m.tri(lip,l,p,tint(col,.72),TEX.dorm,vein);
  }
  let x=q+.19;
  for(let i=0;i<6;i++){
    const v=i/6,end=(i+1)/6,u=x-.046+.074*noise(i+13*k);
    if(u<.05)break;
    const p=spot(x,v,.07),t=spot(u,end,.07);
    m.face(p,t,spot(u+.012,end,.08),spot(x+.019,v,.08),0x756454);
    if(i===3)m.tri(p,spot(x+.21,v+.13,.11),spot(x+.013,v+.023,.09),0x6d6351);
    x=u;
  }
}

// Kuryong. The dark south wall folds over the hollow under the falls.
// The north face rises past the lip to a pale, almost triangular summit.
function kuryongWall(m) {
  const water=[
    [-46,76,-23,3.8],[-27,75,-12,2.2],[-15,74,-4,1.88],
    [-11.9,71,-2.5,1.7],[-9.5,65,-.5,1.53],[-7.4,57,1,1.34],
    [-4.8,47,2.4,1.73],[-1.8,36,4.3,1.67],[1,25,5.9,1.92],
    [4.6,13,7.6,2.35],[9.2,.02,9.5,3.6]
  ];
  // z offset from channel, offset at foot and at lip, local summit height.
  const profile=[
    [-113,20,-8,52],[-92,23,2,73],[-77,19,6,88],[-64,23,6,104],[-53,19,18,116],
    [-47,25,8,109],[-44,23,7,104],[-38,18,11,103],[-32,15,4,99],[-26,11,4,94],
    [-19,7,1,89],[-8,-.2,-2,81],[-4,-2,-2,77],[-2,-1.8,-1.3,74],
    [0,-1.6,-.9,74],[3,-2,-1,74],[5,-2,.5,78],[8,3,3,82],[14,8,1,86],
    [19,6,-2,94],[23,12,2,93],[31,14,-1,96],[42,18,-5,100],
    [56,8,-13,109],[74,5,-21,103],[93,6,-23,88]
  ];
  const rows=[[10,-25,12],...water.slice(2).reverse()];
  const grid=rows.map(([x,y,z],j)=>profile.map(([q,l,r,h],i)=>{
    const t=max(0,y/74),f=abs(q)<6?0:1;
    const w=(t===1||!j)?0:f;
    return [x+between(l,r,t)+w*1.33*noise(i+j*7),
      y+(h-74)*t*t+w*1.39*noise(i+11*j),z+q+w*.91*noise(i+j*4)];
  }));
  for(let j=0;j<grid.length-1;j++)for(let i=0;i<profile.length-1;i++){
    const [q]=profile[i],a=grid[j][i+1],b=grid[j][i],c=grid[j+1][i],d=grid[j+1][i+1];
    const stoneTone=q>7?0x918473:q>2?0x716354:q>-8?0xa89881:q<-45?0xbdaa94:0xe1cfb4;
    if(i===10&&j>=2&&j<5) {
      // The three characters are incised into the wall, one per course.
      m.face(a,b,c,d,0xf6eddb,TEX.dorm,uv(138.5,132+(4-j)*40,42,40));
      continue;
    }
    rock(m,[a,b,c,d],tint(stoneTone,1+.055*noise(i*6+j)));
    if(!m.near||abs(q)<6||!j)continue;
    fracture(m,a,b,c,d,i*9+j,stoneTone);
    const v=nudge(a,.075,0),u=nudge(d,.075,0);
    if(noise(i+j*13)>.13) {
      m.tri(v,mix(v,u,.74),nudge(mix(a,b,.035),.11,0),0x584f47);
      m.tri(v,mix(v,u,.29),nudge(mix(a,b,.061),.125,0),0xc6b59b);
    }
    if(noise(i+j*9)>.6) {
      const f=mix(v,c,.34);
      m.tri(u,nudge(mix(d,c,.057),.22,0),nudge(f,.42,0),0x645a4e);
    }
  }
  const crest=grid.at(-1);
  for(let i=1;i<crest.length;i++){
    const a=crest[i-1],b=crest[i];
    const ridge=([x,y,z])=>[x-28,between(y,74,.47)-1,z-10];
    const back=([x,,z])=>[x-64,20,z-20];
    rock(m,[a,b,ridge(b),ridge(a)],0xb6a38b);
    rock(m,[ridge(a),ridge(b),back(b),back(a)],0x887967);
  }
  // Seal the rear and the two ends even on the far side of a terrain seam.
  for(const i of [0,profile.length-1])for(let j=1;j<grid.length;j++){
    const a=grid[j-1][i],b=grid[j][i],foot=([x,,z])=>[x-58,-24,z-15];
    rock(m,[a,b,foot(b),foot(a)],0x918275);
  }
  m.block([[-57,-103],[28,-96],[34,-44],[26,-23],[11,2],[6,14],[27,37],[22,83],[-56,83]],116);
  for(const [i,j,h] of [[2,5,6.8],[4,7,4.4],[5,3,4],[7,6,3.5],[8,2,5],[9,4,1.9],
    [17,3,2.9],[18,5,3.2],[19,8,4.2],[21,9,6.9],[22,5,8.3],[23,7,6.1],[24,3,7.5]]){
    const [x,y,z]=grid[j][i];
    thicket(m,x,z,y-1.5,h,i);
  }
  // Low granite sill carrying the last few metres of the stream to the lip.
  const rim=[[-53,76.2,-27,6.5],[-46,75.84,-23,6],[-27,74.75,-12,4.9],[-15.6,73.73,-4,3.4]];
  const upper=sections(rim);
  for(let i=1;i<upper.length;i++){
    const a=upper[i-1],b=upper[i];
    rock(m,[a(-1),a(1),b(1),b(-1)],0xbca88c);
    for(const side of sides)rock(m,[a(side),b(side),b(side,-9),a(side,-9)],0xbda991);
  }
  stream(m,water,true);
  if(m.near) {
    const trickle=s=>water.slice(3).map(([x,y,z,w],i)=>[x-.19,y,z+s*w*(1.24+.26*sin(i)),.17+.08*cos(i)]);
    for(const side of sides)stream(m,trickle(side),true);
    spray(m,9.8,.02,9.6,4.1,3.3,3);
    spray(m,10.6,.1,9.4,2.8,1.5,6);
  }
}

// The viewing deck projects over the slope, on stone columns outside the
// tiled pavilion. Leave the underside, bay openings and stairs unfilled.
function kwanphok(m) {
  const deck=5,front=10.6;
  floor(m,2,2.6,20.8,16,deck-.58,deck,stone,granite);
  pave(m,2,2.6,20.38,15.56,deck);
  m.box(-1.9,-.16,13,10,-7.9,deck-.57,stone,TEX.stone,1.2,.6);
  m.rect(-1.9,-.16,13,10,deck);
  for(const x of [-7.85,-3.05,1.75,6.55,11.85]){
    m.box(x,2.6,.72,15.96,deck-1.18,deck-.54,granite);
    for(const z of [9.92,...(x>5?[3.4,-4.71]:[])]){
      m.box(x,z,.87,.87,-14,deck-1.16,stone,TEX.stone,.95,.45);
      m.box(x,z,1.13,1.12,deck-1.56,deck-1.13,granite);
      m.rect(x,z,.87,.87,deck-1.15);
    }
  }
  const fence=(x,z,a,w,n)=>at(m,x,z,a,()=>{
    m.box(0,0,w,.22,deck+.12,deck+.29,stone);
    m.box(0,0,w,.26,deck+.87,deck+1.03,granite);
    m.rect(0,0,w,.26,deck+1.03);
    for(let i=0;i<=n;i++){
      const u=w*(i/n-.5);
      m.box(u,0,.31,.3,deck,deck+1.11,granite);
      if(m.near)m.box(u,0,.35,.36,deck+1.1,deck+1.18,ash);
    }
  });
  fence(2,front-.2,0,20.48,11);
  fence(2,-5.2,0,20.48,11);
  fence(12.22,2.6,90,15.6,9);
  fence(-8.22,5.74,90,9.32,5);
  fence(-8.22,-4.34,90,1.72,1);
  const head=8.14,eave=9.45;
  for(const side of sides) {
    for(const x of [-5.58,-1.86,1.86,5.58])post(m,x,2.86*side,.22,deck,head,brick,true);
    at(m,0,0,side>0?0:180,()=>brackets(m,11.16,2.86,3,head,eave,false));
    at(m,0,0,90*side,()=>brackets(m,5.72,5.58,2,head,eave,false));
  }
  roof(m,14.82,9.37,eave,2.54,{fine:true,color:grey});
  plaque(m,3.56,head+.23,2.28,kwanphokBoard);
  m.box(0,0,11.8,6.4,eave-.62,eave-.4,0xabb9ae);
  if(m.near) {
    for(let i=-5;i<=5;i++)m.box(i,0,.09,6.36,eave-.73,eave-.62,brick);
    for(const x of [-5.58,-1.86,1.86,5.58]){
      m.box(x,0,.31,6.66,head+.22,eave-.58,teal);
      for(const s of sides)at(m,x,0,s*90,()=>{
        m.face([-2.66,head+.24,.18],[2.66,head+.24,.18],[2.66,head+.67,.18],
          [-2.66,head+.67,.18],0xffffff,TEX.dorm,dragon);
      });
    }
    for(const z of [-2.13,-1.06,0,1.06,2.13])for(let j=-5;j<5;j++){
      const a=[j+.05,eave-.64,z-.39],b=nudge(a,.9,0);
      m.face(a,b,nudge(b,0,.78),nudge(a,0,.78),0xc7c7af,TEX.dorm,dragon);
    }
  }
  // The approach ends just west of the last vertex of the OSM mountain path.
  floor(m,-20.48,-5.19,8.36,2.92,-3.6,-.4,stone);
  at(m,-8.4,-1.2,90,()=>{
    stair(m,0,0,4.55,-.4,deck,30,.43);
    floor(m,0,14.58,5.1,3.36,-2,-.4,stone);
    for(const side of sides){
      const u=side*2.32;
      for(let i=0;i<6;i++){
        const z=2.15*i,y=deck-.9*i;
        m.box(u,z+1.075,.43,2.15,-5.2,y-.12,stone,TEX.stone,1,.42);
        m.rect(u,z+1.075,.43,2.15,y+.84);
      }
      for(let i=0;i<=10;i++){
        const z=1.29*i,y=deck-.54*i;
        m.box(u,z,.105,.12,y-.68,y+1,grey);
      }
      m.beam([u,deck+1,0],[u,.6,12.9],.1,grey,6);
    }
  });
}

export function kuryongFalls(m) {
  kuryongWall(m);
  pool(m,11.6,10.3,0,8.44,6.8,2);
  gully(m,[[16.4,.06,12.7,5.3],[21,-1.1,13.9,7.1],[28,-4.84,9,8.93],
    [34,-6.7,1,7.1],[41,-8.8,-3,9.8],[45,-10.8,-10,8.6],[49,-12.4,-23,8.3],
    [56,-15.2,-34,8.3],[67,-18.9,-48,6.82],[77,-24.2,-64,7.85]]);
  pool(m,45,-12.4,-10.98,6.1,10.3,5);
  spray(m,42,-10.84,-9.8,1.8,1.23,8);
  for(const [k,p] of [
    [12,24,8,14,12,27],[26,26,5.4,15,12,22],[30,17,1.3,8,6,13],
    [36,7,-2.3,5,5,13],[45,4,-4.75,7,5,10],[56,-4,-4.8,9,8,13],
    [18,-3,2.3,9,6,14],[29,-9,1.51,9,9,17],[29,-18,4.2,9,9,22],
    [31,-27,9.7,13,9,24],[35,-34,6.3,12,12,26],[39,-51,2.1,10,14,29],
    [64,-19,-6.6,11,18,19],[67,-37,-10.1,10,13,21],[63,4,-1,9,6,18],
    [43,25,10,12,12,22],[48,15,3.2,11,8,12],[66,18,6.2,10,9,15]
  ].entries())boulder(m,...p,k+1,true);
  for(const [k,p]of [[27,-17,2,8],[36,-32,5,7],[29,-24,4,6],[58,-22,-8,9],
    [60,-13,-7,6],[61,-7,-5,5],[42,17,3.8,7],[33,24,5.1,9],[55,13,.3,5],
    [50,27,7,11],[65,20,5,7],[47,-58,-3,9],[37,-44,1,10]].entries())thicket(m,...p,k);
  if(m.near){
    for(const [j,p] of [[79,20,-1.7,10],[88,12,-1,8],[98,5,2.4,9],[97,-4,-.7,9.4],
      [78,-19,-9,10],[80,-17,-6,9],[61,-35,-17,11],[38,22,6,6]].entries())thicket(m,...p,j+2);
    for(const [i,p] of [[13,19,4,2.7],[29,18,1,2.6],[24,-12,.8,2.6],[33,-16,1.3,3],
      [37,-31,5,4],[57,-18,-5,5],[86,13,-1,2.9],[96,-4,-.9,2.8]].entries())scrub(m,...p,i);
  }
  at(m,79.55,6.08,114.45,()=>kwanphok(m));
}

// Okryu. A broad shallow run over the pale rock fans out into the deep
// pool. The approach and the two ends of the deck follow OSM w245656549.
function okryuBridge(m) {
  const h=3.6;
  floor(m,0,0,3.8,30,h-.55,h,stone,ash);
  pave(m,0,0,3.43,29.96,h);
  for(const side of sides) {
    const z=side*17.2;
    m.box(0,side*14.49,5.2,1.2,-5,h-.53,stone,TEX.stone,1.2,.56);
    floor(m,0,z,5.24,4.4,-4,h,stone,granite);
    m.box(side*1.34,0,.48,29.43,h-1.1,h-.53,granite);
    const x=side*1.82;
    m.box(x,0,.25,30,h,h+.21,stone);
    m.box(x,0,.22,30,h+.85,h+1.02,granite);
    m.rect(x,0,.28,30,h+1.02);
    const bay=29.4/13;
    for(let i=0;i<=13;i++){
      const d=i*bay-14.7;
      m.box(x,d,.3,.27,h+.21,h+1.13,granite);
      if(!m.near)continue;
      m.box(x,d,.34,.34,h+1.13,h+1.19,ash);
      if(i===13)break;
      m.box(x,d+bay/2,.14,bay-.24,h+.46,h+.54,stone);
      for(const t of [.66,bay-.66])m.box(x,d+t,.14,.15,h+.21,h+.85,granite);
    }
    if(!m.near)continue;
    for(let i=0;i<=18;i++)m.box(side*1.57,i*1.65-14.85,.23,.05,h+.01,h+.033,granite);
  }
}

// Bare rock in midstream. Its level crown is joined to the bank by worn
// ledges. Limit the walkable region to the flat part, clear of the bevel.
function stageRock(m) {
  const w=12,d=8,y=1.44;
  const ring=(n,x,z,h)=>table(n,i=>{
    const a=TAU*i/n;
    return [19+x*cos(a)*(1+.08*noise(i)),h,-4+z*sin(a)*(1+.12*cos(7*a))];
  });
  const n=15,lower=ring(n,9,6.14,-6),upper=ring(n,7.86,5.46,y);
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    rock(m,[lower[i],lower[j],upper[j],upper[i]],tint(stone,1+.17*noise(i)));
    m.tri(upper[i],upper[j],[19,y,-4],granite,TEX.dorm,vein);
  }
  m.tread(19,-4,w,d,y);
  m.tread(19,.48,4,1.04,y);
}

export function okryuValley(m) {
  pool(m,-20,-3.2,0,17.55,11.13,1);
  const track=[[-94,10.24,-1,12.8],[-87,9.64,-2,13],[-79,8.25,-1.9,12],
    [-72,6.73,-3,11.5],[-63,5.4,-4,11.9],[-52,3.32,-3.2,11.5],
    [-43,1.7,-4.6,13.1],[-36,.25,-4,12.3],[-33,.035,-3.55,11.3]];
  gully(m,track);
  for(const side of sides) {
    const trickle=track.map(([x,y,z],i)=>[x,y+.22,z+side*(3.32+.58*sin(i)),.44+.24*sin(i)]);
    stream(m,trickle);
  }
  spray(m,-34.6,.13,-3.75,3.3,1.07,11);
  gully(m,[[-7,.02,-3.04,6.8],[-1,-.43,-3.8,7.94],[6,-.84,-5,9.13],
    [13,-1.7,-7.35,11.9],[24,-2.1,-8.5,11.8],[35,-2.6,-6,11.6],
    [49,-3.94,-6.1,9],[62,-5,-6,8.36],[76,-5.82,-9,6.65],[92,-7,-25,7.4]]);
  for(const [k,p]of [
    [-86,9,13,14,8,18],[-78,-16,13.7,16,12,22],[-69,12,11.5,11,10,15],
    [-61,-15,9.1,10,7.4,14],[-54,12,10,12,11,18],[-49,-13.7,6,11,7.4,16],
    [-38,7.2,5,10,8,16],[-35,-15,5.9,8.46,7.63,15],[-28,12,4.7,10,7,14],
    [-23,-17,4.4,8.9,7.45,12],[-17,12.9,3.85,9.7,7.2,13],
    [-13,-16.6,4.12,7.82,5.3,16],[-11,9.5,2.6,6.5,6.8,12],
    [-5,-13.7,2.1,6,4.5,10],[-6,4.7,1.5,4.1,3.3,8],
    [6,-13.7,2.64,5.1,5.2,9],[8,5.1,1.97,5.2,5.8,11],[16,-21,3.36,8,9,11],
    [25,-19.5,2.35,7.4,10,14],[34,-17.7,1.64,8,6.5,10],
    [34,6.3,2.46,10,9,12],[51,3.6,1.2,11,6.3,11],[52,-16,.85,10,8,13],
    [61,5,.14,9,7,12],[65,-14,-.23,10,7,13]
  ].entries())boulder(m,...p,k+21,true);
  for(const [k,p] of [[-71,13,10,8],[-57,15,9,10],[-49,-16,5,8],[-34,-18,5,7],[-33,11,3,10],
    [-22,14,3,8],[-16,-18,3,6],[-12,-19,4,9],[-9,15,3.3,6],[15,-24,3,10],
    [22,-19,2,6],[33,11,3,11],[42,-14,1,8],[48,7,2,7]].entries())thicket(m,...p,k);
  if(m.near) {
    for(const [j,p]of [[-59,19,11.7,8],[-55,-21,7,11],[-44,21,14,9],[-43,-20,3.2,7],
      [-36,21,13.5,9],[-20,-25,9.1,13],[-14,23,6,12],[11,25,3.34,8],
      [19,28,3.4,9],[28,21,3,8],[33,-22,-1,11]].entries())thicket(m,...p,2*j);
    for(const [i,p]of [[-16,10,3,2.8],[-21,11,3.1,3.3],[-41,10,6,3],[-32,-14,4.7,3.1],
      [-18,-15,3.8,2.65],[-9,-17,3.9,2],[9,10,1,3],[16,23,3.4,2]].entries())scrub(m,...p,i);
  }
  // Worn channel rock, waterline and the path along the south bank.
  at(m,0,0,12.15,()=>okryuBridge(m));
  stageRock(m);
  floor(m,7.57,17.27,18.2,3.6,-3,3.6,stone,granite);
  floor(m,19,16.52,4.95,5.1,-5,3.6,stone,granite);
  m.box(19,7.48,3.16,12.96,-4.5,1.34,stone,TEX.stone,1.16,.6);
  at(m,19,13.96,180,()=>stair(m,0,0,3.3,1.44,3.6,12,1.08));
  if(m.near){
    for(const side of sides) {
      const z=17.27+side*1.65;
      m.beam([-.92,4.53,z],[16.5,4.53,z],.092,grey,6);
      m.rect(7.79,z,17.42,.11,4.5);
      for(let j=0;j<=9;j++)m.box(-.92+j*1.92,z,.088,.088,3.58,4.57,grey);
    }
    for(let i=0;i<17;i++){
      const x=-32+24*abs(noise(i)),z=6.1+.82*sin(4*i);
      boulder(m,x,z,.53+.42*cos(i),.9,.76,1.7,i*2);
    }
  }
}

// Hwangnyong, Anbyon. Separate court levels preserve the slope from the
// track beside the lower gate up to the detached building in the northeast.
function terrace(m,x,z,w,d,base,y) {
  m.box(x,z,w,d,base,y-.18,stone,TEX.stone,1.1,.5);
  floor(m,x,z,w+.06,d+.06,y-.18,y,granite,0xc9b890);
  if(!m.near)return;
  for(const side of sides)m.box(x,z+side*(d-.48)/2,w,.42,y,y+.037,granite);
}

function stoneFlight(m,x,z,angle,w,n,run,from,to) {
  at(m,x,z,angle,()=>{
    if(from>0)m.box(0,n*run/2,w+.54,n*run,from-7.1,from-.1,stone,TEX.stone,1.4,.6);
    stair(m,0,0,w,from,to,n,run);
    if(!m.near)return;
    const dy=(to-from)/n;
    for(const side of sides) {
      const u=(w*.5+.145)*side;
      for(let i=0;i<n;i+=2) {
        const step=min(n-i,2),d=run*step,c=(i+step*.5)*run,y=to-dy*i;
        m.box(u,c,.29,d,from-.75,y+.16,stone);
        m.box(u,c,.34,d,y+.16,y+.27,granite);
      }
    }
  });
}

function gate(m,level) {
  const top=level+2.75;
  for(const s of sides){
    const x=s*1.78;
    m.ring(x,0,.56,.56,level,.49,.49,level+.38,granite,8);
    m.disc(x,0,.4,level+.37,level+.55,stone,8);
    post(m,x,0,.32,level+.55,top+.17,brick,true);
    m.box(x,0,.55,2.95,top+.13,top+.43,teal);
    if(m.near)for(const side of sides){
      m.beam([x,top-.77,0],[x,top+.07,side*1.24],.17,cedar);
      m.box(x,side*1.32,.48,.45,top+.01,top+.19,brick);
      m.box(x,side*1.4,.38,.4,top+.17,top+.28,teal);
    }
    at(m,0,0,s*90,()=>brackets(m,2.62,1.84,2,top+.24,top+1.19,false));
  }
  for(const a of [0,180])at(m,0,0,a,()=>brackets(m,3.6,.42,1,top,top+1.2,true));
  m.box(0,0,4.74,3.19,top+.64,top+.88,teal);
  roof(m,6.96,5.5,top+1.24,1.61,{gable:true,fine:true,color:0x625e52});
}

// Garden beds and the prominent dark conifers visible in the archival view.
function garden(m,x,z,w,d,y) {
  m.box(x,z,w,d,y,y+.23,0x756448);
  m.rect(x,z,w,d,y+.71);
  if(!m.near)return;
  for(const s of sides)m.box(x,z+s*d/2,w+.22,.16,y,y+.31,stone);
  for(let j=0;j<3;j++) {
    const v=z+(j-1)*d*.3;
    m.box(x,v,w-.1,d*.24,y+.19,y+.34,0x695033);
    for(let i=0;i<8;i++){
      const u=x+((i+.5)/8-.5)*w;
      const col=[0x64834a,0x637039,0x526a38][(i+j)%3];
      m.ring(u,v,.22,.25,y+.33,.36,.38,y+.61+.13*sin(i+j),col,5,tint(col,1.14));
    }
  }
}

function shrinePath(m) {
  // Three short flights joined by level landings, in one frame. A shared
  // endpoint on each flight avoids a crack or a jump at the switch in grade.
  at(m,30,-6.8,30,()=>{
    const run=.51,w=2.64,count=20,len=run*count;
    let z=-1.2;
    floor(m,0,z/2,w+.36,-z,-1.3,0,stone);
    for(let j=0;j<3;j++){
      const level=(j+1)*3.6;
      stoneFlight(m,0,z-len,0,w,count,run,level-3.6,level);
      for(const side of sides){
        const x=side*1.47;
        m.beam([x,level-2.74,z],[x,level+.86,z-len],.084,cedar,5);
        for(let k=0;k<5;k++){
          const v=z-(k+.5)*len/5,y=level-3.6+(k+.5)*.72;
          m.box(x,v,.125,.125,y-.31,y+.92,cedar);
          m.rect(x,v,.15,len/5,y+.86);
        }
      }
      z-=len;
      const landing=j===2?6.2:4.5;
      floor(m,0,z-landing/2,3.22,landing,level-5.8,level,stone);
      z-=landing;
    }
  });
}

// The encyclopaedia mentions a two-metre stone lion in front of Pogwang
// Hall. Its pose, height and exact position in this court are conjectural.
function stoneLion(m,y) {
  const c=0xb8aa90,shade=0x827964;
  m.box(0,0,1.17,2.2,y,y+.16,stone);
  m.box(0,0,1.08,2.11,y+.16,y+.23,granite);
  m.rect(0,0,1.17,2.2,y+1.28);
  if(!m.near){
    m.ring(0,0,.44,.93,y+.22,.35,.62,y+.84,c,7);
    m.box(0,.57,.58,.58,y+.71,y+1.22,c);
    return;
  }
  const round=(x,z,h,rx,rz,r,col,n=7)=>{
    const pt=(a,b)=>[x+rx*cos(a)*cos(b),y+h+r*sin(b),z+rz*sin(a)*cos(b)];
    for(let i=0;i<n;i++) {
      const a=i*TAU/n,b=(i+1)*TAU/n;
      const p=pt(a,-.47),q=pt(b,-.47),u=pt(b,.64),v=pt(a,.64);
      m.tri(q,p,[x,y+h-r,z],tint(col,.77));
      m.face(p,q,u,v,col);
      m.tri(v,u,[x,y+h+r,z],tint(col,1.08));
    }
  };
  round(0,-.21,.56,.38,.74,.32,c,10);
  round(0,.38,.75,.36,.39,.43,0xa49986,9);
  round(0,.59,.94,.334,.31,.31,c,9);
  round(0,.81,.87,.23,.17,.13,granite);
  round(0,.94,.917,.106,.064,.058,shade,6);
  m.beam([.22,y+.53,-.86],[.38,y+.69,-.67],.093,c,5);
  m.beam([.38,y+.69,-.67],[.18,y+.8,-.39],.098,c,5);
  round(.15,-.37,.806,.108,.14,.108,c);
  for(const s of sides){
    round(s*.29,.43,.51,.13,.16,.29,c);
    round(s*.29,.66,.34,.14,.35,.1,c);
    round(s*.237,-.53,.49,.19,.32,.247,c);
    round(s*.21,.49,1.154,.101,.089,.134,granite);
    round(s*.12,.841,1,.039,.04,.036,shade,5);
    m.beam([.04*s,y+1.04,.886],[.21*s,y+1.09,.767],.055,granite,5);
    for(let i=0;i<4;i++)round(s*(.258+.079*sin(i)),.378,.73+i*.13,.096,.111,.095,c,5);
    for(let i=-1;i<=1;i++)round(s*.288+.065*i,.9,.339,.043,.09,.067,ash,5);
  }
}

function templeGarden(m,y,upper) {
  // Short paths, upper retaining wall and the tree line behind the main roof.
  m.box(-20.5,-35.5,42.7,.81,y-.12,y+1.03,stone,TEX.stone,1.24,.43);
  m.box(-20.5,-35.5,42.92,.94,y+1.03,y+1.16,granite);
  m.rect(-20.5,-35.5,42.92,.94,y+1.16);
  at(m,-15.09,-10.78,9,()=>stoneLion(m,y));
  if(!m.near)return;
  for(const [k,p]of [[-39,-29,y,8.8],[-32,-34,y,9],[-26,-32.9,y,13],[-17,-33,y,10.6],
    [-9,-33,y,12],[-2,-33.8,y,7],[-39,-8,y,11],[8,-15,.45,7.5],[17,-12,-.4,9],
    [25,-13,-.42,7.3],[38,-2,0,9.1],[41.5,29,-7.93,7.1],[23,31,-8,10],[62,-39,3.6,8.7],
    [62,-64,upper,8.2]].entries())thicket(m,...p,k);
  for(const [k,p]of [[-38,-15,y,2.4],[-37,-10,y,1.7],[-35,-25,y,3.1],[-16,-32,y,2],
    [-10,-24,y,2.18],[-8,-22,y,2.3],[-4.3,2,y,1.7],[-28,3,y,1.91],[-25,4,y,1.64],
    [-11,4,y,1.5],[4,6,0,1.6],[9,5,0,1.6],[34,4,0,2],[37,5,0,1.87],
    [13,-8,0,2.36],[25,-12,-.37,2.37],[39,25,-8,2.3],[26,24,-8,2.5]].entries())scrub(m,...p,k);
  for(let j=0;j<9;j++) {
    const x=-19.68-.06*j,z=-.67-1.08*j;
    const p=[x-.92+.21*noise(j),y+.045,z+.44],q=[x+.91+.19*noise(j+6),y+.045,z+.53];
    rock(m,[p,q,nudge(q,-.07,-.96),nudge(p,.11,-.94)],tint(0xddcdae,.95+.048*sin(j)));
  }
}

export function anbyonPohyon(m) {
  const lower=-7.92,high=4.14,upper=10.8;
  terrace(m,6,5,66,26,-7.4,0);
  terrace(m,-20.5,-15,43,42,-2.3,high);
  terrace(m,54,-56,25,28,3.1,upper);
  at(m,36.86,47.69,-9.54,()=>{
    terrace(m,0,-.72,9.93,19.68,-12.2,lower);
    stoneFlight(m,0,-30.8,0,3.72,44,.46,lower,0);
    gate(m,lower);
    for(const s of sides)gardenPine(m,s*3.8,-5.62,lower,7.4+s*1.07,s*41);
  });
  stoneFlight(m,-19.1,6,0,4.18,23,.45,0,high);
  stoneFlight(m,1,-2,-90,3.4,23,.45,0,high);
  shrinePath(m);
  // Pogwang hall and the two lower wings frame the upper west court.
  at(m,-21,-23.27,-4.85,()=>{
    hall(m,15.08,12.72,3,{base:high,steps:5,rise:2.81,shaft:3.03,cap:1.61,
      principal:true,shrine:true,color:0x6a6252,bays:3});
    plaque(m,5.11,high+4.14,2.8,pogwang);
  });
  at(m,-31.5,-12.87,-95.16,()=>hall(m,15.8,7.38,4,{base:high,steps:3,rise:1.88,
    shaft:2.56,cap:1.19,gable:true,color:0x736a5c}));
  at(m,-5.54,-12.74,78.03,()=>hall(m,9.7,5.63,3,{base:high,steps:2,rise:1.64,
    shaft:2.48,cap:1.17,gable:true,color:0x796857}));
  at(m,25.47,4.05,15.67,()=>hall(m,14.13,9.03,3,{steps:4,shaft:2.68,cap:1.25,
    shrine:true,gable:true,rise:2.22,color:0x665f50}));
  at(m,57.08,-62.05,-26.85,()=>hall(m,11,4.98,3,{base:upper,steps:3,rise:1.51,
    shaft:2.4,cap:1.14,gable:true,color:0x666154}));
  for(const p of [[-37,-2.3,high,10,35],[-11.2,2.85,high,12.1,50],[-2,-29,high,7.7,81],
    [13.2,3.2,0,7.14,37],[36.1,9.3,0,8.41,61],[44.5,-60,upper,8.5,31],
    [61.5,-48,upper,6.6,26]])gardenPine(m,...p);
  templeGarden(m,high,upper);
  garden(m,-9,12,8.45,3.97,0);
  garden(m,3.2,11.32,8.3,4.6,0);
  garden(m,-34.8,.77,6.8,2.84,high);
  if(!m.near)return;
  for(const [x,z,w,y]of [[-19.1,1.8,2.52,high],[-21,-11.4,3.2,high],[32.5,14.82,3.48,0]]) {
    for(let j=0;j<4;j++)m.box(x,z+.77*j,w,.72,y,y+.042,granite);
  }
}
