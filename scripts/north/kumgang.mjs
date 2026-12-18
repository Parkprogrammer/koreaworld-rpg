// The Inner Kumgang hermitage and hillside monastery, and the restored
// outer complex. The Korean Academy articles give the measured stonework
// and the projecting copper support. Roof sections and grades are estimated.
import { PI, TAU, TEX, abs, cos, max, min, mix, round, sin, tint } from './model-kit.mjs';
import { templeCraft } from './temples.mjs';

const { at, roof, hall, stair, post, brackets, panel, plinth, gardenPine, quarters, altar } = templeCraft;
const pair=[-1,1], compass=[0,90,180,270];
const red=0x963d2d, lacquer=0x732e27, brown=0x674237, green=0x32574b, jade=0x537566, pine=0x618778;
const slate=0x414955, charcoal=0x373a3d, ivory=0xe5d9ba, granite=0xb5ab96, stone=0xc2b6a1, rim=0xd2c7b0;
const up=(p,h)=>[p[0],p[1]+h,p[2]];
const polygon=(n,r)=>Array.from({length:n},(_,i)=>[r*cos(i*TAU/n),r*sin(i*TAU/n)]);

function patch(x,y,w,h) {
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const lotus=patch(121,4,128,32), ends=patch(121,41,128,20);
const lattice=patch(61.5,4,53,129), transom=patch(66,10,44,75);
const plaques={
  podok:patch(171,95,48,18), yaksa:patch(171,115,48,18),
  taeung:patch(219,95,32,38), manse:patch(67,140,58,34)
};
function sign(m,id,z,y,w,h) {
  if(!m.near)return;
  m.box(0,z,w+.14,.16,y-.07,y+h+.07,0x803b29);
  const uv=plaques[id];
  if(uv)panel(m,0,z+.11,w,y,y+h,uv);
  else {
    // Use the three characters of the Panya plaque, read right to left.
    for(const [i,x,b] of [[-1,204,233],[0,222,233],[1,222,217]])
      panel(m,i*w/3,z+.11,w/3,y,y+h,patch(x,b,16,16));
  }
  for(const s of pair)m.box(s*(w/2+.035),z+.1,.058,.08,y-.04,y+h+.04,0xb17b42);
}

// A continuous lathed profile. Each pair of rings shares an edge, including
// the lips turned under a bell or the stone lantern's lotus seats.
function lathe(m,n,rows,angle=0) {
  const p=([h,r],i)=>[r*cos(i*TAU/n+angle),h,r*sin(i*TAU/n+angle)];
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++){
    const a=rows[j-1],b=rows[j];
    m.face(p(a,i+1),p(a,i),p(b,i),p(b,i+1),b[2]);
    if(j===rows.length-1)m.tri(p(b,i),p(b,i+1),[0,b[0],0],b[2]);
  }
}
function tray(m,w,d,y,t,c) { m.box(0,0,w,d,y,t,c); }
function crown(m,y,w,t,b,c,lift=0) {
  for(const a of compass)at(m,0,0,a,()=>{
    const p=(u,j)=>[u*(j?b:w)/2,j?t:y+lift*abs(u), (j?b:w)/2];
    for(const s of [-1,0])m.face(p(s,0),p(s+1,0),p(s+1,1),p(s,1),c);
  });
}

// Low surviving reliefs on the four sides of the Singye pedestal. The upper
// frieze has eight seated guardians. Their individual poses are interpretive.
function relief(m,x,y,z,i) {
  const sand=0xc4a780, shade=0xae916c, edge=0xd4b58c;
  function reliefDisk(u,v,w,h,c,l,lean=0){
    const n=9;
    const p=k=>[x+u+w*cos(k*TAU/n)+lean*sin(k*TAU/n),y+v+h*sin(k*TAU/n),z+l];
    for(let j=0;j<n;j++)m.tri(p(j),p(j+1),[x+u,y+v,z+l+.043],j<5?c:tint(c,.93));
  }
  const s=i%2?1:-1;
  reliefDisk(0,.39,.185,.27,shade,.024);
  reliefDisk(0,.34,.137,.154,sand,.066);
  for(const q of pair)reliefDisk(q*.076,.17,.107,.076,sand,.074,-q*.04);
  reliefDisk(s*.018,.524,.077,.084,edge,.098);
  reliefDisk(-.014,.257,.134,.044,edge,.112,-s*.073);
  reliefDisk(s*.023,.592,.088,.052,sand,.123,-s*.046);
  m.beam([x-.141*s,y+.234,z+.146],[x+.119*s,y+.4,z+.146],.038,edge);
}

// One storey of a Korean stone pagoda. A four-step corbel carries a thin
// stone slab. Only the upper edge of the eaves curls up at the four corners.
function stoneEave(m,y,t,w,c,jong) {
  const h=t-y,levels=m.near?4:1;
  for(let i=0;i<levels;i++){
    const d=w*(.63+.18*(i+1)/levels);
    tray(m,d,d,y+h*.45*i/levels,y+h*.45*(i+1)/levels,i%2?c:tint(c,.94));
  }
  const u=y+h*.45,v=y+h*.664, top=w*.59;
  tray(m,w,w,u,v,c);
  const lift=jong?.064:.026;
  crown(m,v,w,t,top,tint(c,1.08),lift);
  if(m.near)for(const dir of compass)at(m,0,0,dir,()=>{
    for(const s of pair){
      m.tri([0,v,w/2],[s*w/2,v,w/2],[s*w/2,v+lift,w/2],tint(c,.9));
      if(s>0)m.beam([w/2,v+lift,w/2],[top/2,t,top/2],.049,jong?0x697651:tint(c,.93));
    }
  });
  m.face([-top/2,t,top/2],[top/2,t,top/2],[top/2,t,-top/2],[-top/2,t,-top/2],c);
}
function pagoda(m,y,jong) {
  // AKS E0070861 and E0050557. The two bases differ in size and carving.
  const w=jong?2.32:2.27, c=jong?0xb2b0a2:0xc7b391, light=tint(c,1.09);
  const block=(d,b,t,color)=>tray(m,d,d,y+b,y+t,color);
  block(w,-.14,.13,c);
  block(w-.22,.13,.415,c);
  block(w-.067,.415,.56,light);
  block(1.39,.56,1.414,c);
  block(1.53,1.414,1.496,c);
  block(1.66,1.496,1.61,light);
  if(m.near)for(let k=0;k<4;k++)at(m,0,0,k*90,()=>{
    for(const s of [-1,0,1]){
      m.box(s*(w/2-.22),w/2-.094,.114,.064,y+.148,y+.413,tint(c,.952));
      m.box(s*.63,.712,s?.129:.094,.059,y+.57,y+1.409,light);
    }
    m.box(k%2?.37:-.22,w/2-.024,.032,.046,y+.42,y+.56,tint(c,.64));
    if(!jong)for(const s of pair)relief(m,s*.3,y+.59,.694,k*2+(s+1)/2);
  });
  const rows=jong?[[.779,1.68,2.318,2.683,1.356],[.635,2.683,2.935,3.248,1.156],
    [.536,3.248,3.432,3.71,.979]]:[[.79,1.61,2.32,2.715,1.337],[.644,2.715,3.013,3.352,1.16],
    [.539,3.352,3.589,3.93,.994]];
  if(jong)block(1.07,1.61,1.68,light);
  for(const [d,u,v,t,e] of rows){
    block(d,u,v,c);
    if(m.near)for(const dir of compass)at(m,0,0,dir,()=>{
      for(const s of pair)m.box(s*(d/2-.05),d/2+.014,.104,.056,y+u,y+v,light);
    });
    stoneEave(m,y+v,y+t,e,c,jong);
  }
  if(jong) {
    lathe(m,6,[[y+3.71,.246],[y+3.804,.225,c],[y+3.84,.138,light],[y+3.91,.162,c],[y+3.97,.062,light]]);
    if(m.near) {
      for(const s of pair){
        const p=i=>[s*.104+.053*cos(i*PI/4),y+2.014+.067*sin(i*PI/4),.45];
        for(let i=0;i<8;i++)m.beam(p(i),p(i+1),.036,light);
      }
      m.box(0,.416,.046,.056,y+1.87,y+2.091,c);
      m.box(0,.453,.169,.068,y+1.902,y+1.965,tint(c,.82));
    }
  } else {
    block(.463,3.93,4,c);
    if(m.near){
      m.box(0,.407,.271,.053,y+1.78,y+2.19,tint(c,.86));
      m.box(0,.431,.205,.036,y+1.812,y+2.151,c);
    }
  }
  m.rect(0,0,w,w,y+(jong?3.97:4));
}

function lantern(m,y) {
  const c=0x979488, moss=0x637050;
  lathe(m,8,[[y-.18,.467],[y+.171,.446,c],[y+.269,.308,stone],[y+.349,.291,c],
    [y+.417,.184,c],[y+.729,.178,c],[y+.807,.232,stone],[y+.927,.232,c],
    [y+1.021,.18,granite],[y+1.355,.172,c],[y+1.475,.41,c],[y+1.59,.493,moss],[y+1.65,.473,granite]]);
  for(let k=0;k<8;k++)at(m,0,0,k*45,()=>{
    const a=y+1.65,b=y+2.256;
    if(k%2)m.box(0,.293,.257,.12,a,b,c);
    else for(const s of pair) {
      m.box(0,.295,.275,.13,s<0?a:b-.081,s<0?a+.09:b,c);
      if(m.near)m.beam([s*.141,b-.174,.31],[s*.079,b-.079,.31],.083,c);
    }
    if(m.near){
      m.ring(0,.372,.164,.146,y+1.424,.083,.107,y+1.597,0x797b63,6,null);
      m.beam([0,y+2.29,.557],[0,y+2.617,.167],.064,moss);
    }
  });
  lathe(m,8,[[y+2.256,.418],[y+2.29,.544,c],[y+2.361,.511,moss],
    [y+2.621,.165,0x747758],[y+2.689,.179,c],[y+2.742,.08,c]]);
  m.rect(0,0,.771,.771,y+2.742);
}

// The Yaksa hall has a continuous radial frame. Above the six stepped
// lotus brackets the tiled slopes meet beneath a single turned finial.
function yaksaRoof(m,y) {
  const R=6.807, H=2.638, sides=m.near?10:4;
  const cuts=m.near?[0,.207,.485,.739,.946]:[0,.46,.946];
  const h=(s,t)=>y+H*(.53*t+.47*t*t)+.51*s**4*(1-t);
  const p=(s,t)=>[s*.5*R*(1-t),h(s,t),.8660254*R*(1-t)];
  for(let k=0;k<6;k++)at(m,0,0,k*60,()=>{
    for(let i=0;i<sides;i++){
      const a=i*2/sides-1,b=(i+1)*2/sides-1;
      for(let j=1;j<cuts.length;j++){
        const s=cuts[j-1],t=cuts[j];
        m.face(p(a,s),p(b,s),p(b,t),p(a,t),i%2?0x535954:0x4b5152,TEX.tile);
      }
      if(!m.near)continue;
      const u=p(a,0),v=p(b,0);
      const inner=t=>[1.66*t,y-.78,2.875];
      const U=up(u,-.337),V=up(v,-.337);
      m.face(U,V,v,u,0xebe0c7,TEX.arch,ends);
      m.face(inner(a),inner(b),V,U,jade);
      for(let j=0;j<4;j++){
        const s=j/4,t=s+.106;
        m.face(up(mix(inner(a),inner(b),s),-.04),up(mix(inner(a),inner(b),t),-.04),
          up(mix(U,V,t),-.053),up(mix(U,V,s),-.053),0x385247);
      }
      m.beam(up(u,.033),up(v,.033),.075,0x7a796a);
    }
    if(m.near){
      for(let j=1;j<cuts.length;j++){
        const a=p(1,cuts[j-1]),b=p(1,cuts[j]);
        m.beam(up(a,.074),up(b,.074),.235,charcoal);
        m.beam(up(a,.187),up(b,.187),.072,0x85856e);
      }
      m.beam(up(p(1,.035),.11),up(p(1,0),.4),.087,slate,6);
    }
  });
  const t=y+H;
  lathe(m,12,[[t-.261,.513],[t-.05,.428,charcoal],[t+.017,.543,slate],[t+.097,.571,0x5a5d53],
    [t+.243,.231,charcoal],[t+.368,.297,slate],[t+.474,.199,0x5f6255],[t+.676,.071,slate]]);
}

function yaksa(m) {
  const radius=3.45,depth=radius*.8660254,y=.36,head=3.118,eave=4.995;
  m.ring(0,0,5.143,5.143,-.39,5.143,5.143,y-.115,granite,6,null);
  m.ring(0,0,5.227,5.227,y-.115,5.227,5.227,y,0xa39679,6);
  // Approximate the hexagonal apron with narrow rectangles. The broad centre
  // and the short perpendicular runs at each side leave no holes at the joins.
  const apothem=5.227*.8660254;
  m.tread(0,0,5.24,apothem*2,y);
  for(const s of pair)for(let j=0;j<8;j++){
    const x=2.6135+.3267*j;
    m.tread(s*(x+.158),0,.344,(apothem-(x-2.6135+.117)*1.73205)*2,y);
  }
  stair(m,0,apothem,2.337,0,y,2,.42);
  m.ring(0,0,radius,radius,y,radius,radius,eave-.603,0x705341,6,null);
  m.ring(0,0,3.518,3.518,eave-.739,3.729,3.729,eave+.251,green,6);
  m.block(polygon(6,3.61),eave+2.7);
  for(let k=0;k<6;k++)at(m,0,0,k*60,()=>{
    const doors=k===0 || k===3;
    post(m,radius/2,depth,.157,y,head+.12,0x6f3a2e,false);
    m.box(0,depth,radius-.13,.16,y,y+.146,0x613627);
    m.box(0,depth,radius-.19,.123,y+.146,head,doors?0x413027:0x918470);
    if(m.near){
      if(doors){
        for(const s of pair){
          const x=s*.701;
          panel(m,x,depth+.116,1.333,y+.225,head-.11,lattice,0xc7a888);
          m.box(s*.073,depth+.169,.067,.061,y+1.27,y+1.51,0xc5a974);
        }
      } else {
        for(let i=-5;i<=5;i++){
          const x=i*.266;
          m.box(x,depth+.059,.247,.047,y+.196,head-.047,tint(0x827865,.961+.061*cos(i*9)));
        }
        m.box(0,depth+.13,3.08,.11,y+.486,y+.579,brown);
        m.box(0,depth+.12,3.08,.112,head-.379,head-.257,brown);
      }
      m.box(0,depth,radius-.264,.208,head-.113,head+.043,red);
      for(let j=-1;j<=1;j++){
        const x=j*1.041;
        const a=[x,head+.326,depth+.236],b=[x,eave-.697,depth+1.33];
        for(const s of pair) {
          const u=[x+s*.39,head+.71,depth+.76],v=[x+s*.21,head+.439,depth+.698];
          m.tri(a,u,b,j%2?0xa47d49:0xb77353);
          m.tri(a,v,u,green);
          m.beam(v,[x+s*.34,eave-.723,depth+1.114],.082,jade);
        }
      }
    }
    brackets(m,radius-.114,depth,1,head,eave-.569,m.near);
    if(k===0)sign(m,'yaksa',depth+1.136,head+.19,1.496,.594);
  });
  yaksaRoof(m,eave);
}

// Low, irregular granite and vegetation on the margins of the clearings.
function stoneHeap(m,x,z,y,w,d,h,color,seed) {
  const n=m.near?8:5,a=seed*1.641;
  function p(j,k) {
    const t=a+j*TAU/n,r=[.84,1,.638][k]*(1+.137*cos(5*t+seed));
    return [x+w*(r*cos(t)+.072*k),y+h*([-.34,.375,.88][k]+.142*sin(t*3-seed)),z+d*r*sin(t)];
  }
  for(let j=0;j<n;j++){
    const a=p(j,1),b=p(j+1,1),c=p(j+1,2),e=p(j,2);
    m.face(p(j,0),p(j+1,0),b,a,tint(color,.76));
    m.face(a,b,c,e,tint(color,.91+.103*sin(j)));
    m.tri(e,c,[x+.09*w,y+h,z-.06*d],tint(color,1.08));
  }
}
function hedge(m,x,z,n,spacing,y,seed,angle=0) {
  at(m,x,z,angle,()=>{
    const N=m.near?n:Math.ceil(n/3);
    for(let i=0;i<N;i++){
      const u=(i-(N-1)/2)*spacing*n/N;
      const h=.62+.17*cos(i*1.347+seed);
      stoneHeap(m,u,.122*sin(i*4),y,m.near?spacing*.911:spacing*2.259,.763,h,
        tint(0x556734,1+.141*sin(i+seed)),i+seed);
    }
  });
}
function flagstone(m,x,z,w,d,y,c) {
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c);
}

function bankPlants(m,x,z,n,angle,seed) {
  if(!m.near)return;
  at(m,x,z,angle,()=>{
    for(let i=0;i<n;i++){
      const a=i*2.36+seed,x=(i-(n-1)/2)*.203,z=.621*sin(a);
      const h=.19+.101*cos(a*1.22);
      for(let j=-2;j<=2;j++){
        const b=a+j*1.264,r=h*(.62+.33*sin(b));
        m.tri([x-.076,.018,z-.051],[x+.076,.018,z+.051],
          [x+r*sin(b),h*(1+.22*sin(j)),z+r*cos(b)],j%2?0x788445:0x59703e);
      }
    }
  });
}

function grove(m,x,z,n,seed,y=0,angle=0) {
  at(m,x,z,angle,()=>{
    for(let i=0;i<n;i+=m.near?1:2){
      const u=(i-(n-1)/2)*3.063,t=seed+i*5.169,v=1.3*cos(t),h=5.63+2.11*sin(t);
      const c=tint(i%4===1?0x7b7d3b:0x48653a,1+.096*cos(t));
      m.beam([u,y-.708,v],[u+.2,y+h*.761,v],.269,brown,5);
      m.rect(u,v,.329,.323,y+h*.74);
      if(!m.near){
        m.ring(u,v,3.35,2.7,y+h*.35,1.73,1.12,y+h,c,6);
        continue;
      }
      stoneHeap(m,u+.166,v,y+h*.483,2.423,2.035,h*.554,c,t);
      for(const s of pair){
        const a=t+s*1.478,w=u+1.717*cos(a),d=v+1.617*sin(a);
        m.beam([u+.141,y+h*.331,v],[w,y+h*.617,d],.158,brown);
        stoneHeap(m,w,d,y+h*.453,1.714,1.645,h*.368,tint(c,1+.096*s),a);
      }
    }
  });
}

export function jongyang(m) {
  // The missing Heolseong, Yeongsan and Nahan buildings are deliberately
  // absent. Two extant halls bracket an aisle leading to a pagoda and lamp.
  flagstone(m,-.53,14,24.47,43.32,.034,0x948968);
  hall(m,19.3,14.26,3,{width:11.13,steps:5,shaft:3.031,cap:1.96,rise:2.938,
    bays:3,principal:true,color:0x555752});
  sign(m,'panya',5.554,4.16,2.11,.81);
  at(m,-.98,19.996,.26,()=>yaksa(m));
  at(m,-.935,30.377,.16,()=>pagoda(m,0,true));
  at(m,-.921,33.27,.064,()=>lantern(m,0));
  if(m.near)for(let j=0;j<9;j++){
    const z=j<3?26.085+j*.598:34.082+(j-3)*.59;
    m.box(-.924+.09*cos(j),z,1.23+.2*sin(j),.521,-.08,.068,j%2?stone:granite);
  }
  for(const s of pair){
    hedge(m,s*11.59,16.67,21,1.508,0,s+7,90);
    hedge(m,s*7.724,35.81,6,1.289,0,4+s);
    bankPlants(m,s*10.91,16.87,151,90,s*4);
    bankPlants(m,s*7.96,35.136,37,0,s*24);
    grove(m,s*18.7,12.6,13,s*11,0,90);
    for(let i=0;i<4;i++){
      const x=s*(14.66+1.587*sin(i*2)),z=i*10.76-3.74+1.14*s;
      gardenPine(m,x,z,0,7.21+2.14*sin(i+s*5),i*41+s*74);
      stoneHeap(m,x-.95,z+2.41,0,2.099,1.628,1.378,0x8e8d77,i);
    }
  }
  hedge(m,0,-8.45,13,1.54,0,31);
  grove(m,-1.35,-10.687,11,7);
}


// Singye. The reconstructed hall has white paper doors with a jade
// kickboard. Only a shallow altar is needed behind the open pairs of leaves.
function taeung(m,y) {
  const w=13.63,d=8.17,z=d/2,floor=y+.9,head=floor+3.04,eave=head+2.206;
  const bay=w/3,rise=3.144;
  plinth(m,w+1.86,d+2.263,y,floor,5,4.04);
  tray(m,w+.518,d+.474,floor,floor+.143,brown);
  m.box(0,-1.105,w-.12,d-2.3,floor+.144,head+.187,ivory);
  m.box(0,0,w+.116,d+.078,head-.054,eave-.436,green);
  m.rect(0,0,w+.351,d+.423,eave+rise);
  for(const a of [0,180])at(m,0,0,a,()=>{
    for(let i=0;i<4;i++){
      const x=bay*(i-1.5);
      post(m,x,z,.267,floor+.131,head+.11,red,false);
      if(m.near)m.box(x,z,.376,.449,head-.172,head+.2,brown);
    }
    brackets(m,w,z,3,head,eave-.586,true);
    if(a===0)return;
    if(m.near)for(const t of [floor+.676,head-.658,head-.13])m.box(0,z,w,.18,t,t+.108,red);
  });
  for(const s of pair)at(m,0,0,s*90,()=>{
    m.box(0,w/2-.068,d,.173,floor+.124,head,ivory);
    for(const k of pair)post(m,k*d/6,w/2,.231,floor+.155,head+.123,red,false);
    for(const t of [floor+.578,head-.647,head-.171])m.box(0,w/2+.054,d,.113,t,t+.089,red);
    brackets(m,d,w/2,3,head,eave-.604,false);
  });
  for(const k of [-1,0,1]){
    const u=k*bay,aperture=bay-.565;
    m.box(u,z-.869,bay,2.038,head-.211,head+.117,lacquer);
    m.box(u,z,bay-.18,.399,floor+.139,floor+.217,red);
    const low=floor+.194,high=head-.224;
    if(!m.near){
      m.box(u,z-.075,aperture,.153,low,high,k?ivory:0x30211d);
      continue;
    }
    altar(m,u,z-.304,floor+.148,aperture+.23);
    for(const s of pair){
      m.box(u+s*(aperture/2+.027),z-1.063,.206,2.151,floor+.155,head-.147,brown);
      const leaf=aperture*.254;
      for(const j of [0,1]){
        // Two folded leaves on each jamb, with the red stile facing out.
        const x=u+s*(aperture/2-leaf*.51+j*.063);
        const v=z+.189+j*.173;
        m.box(x,v,leaf,.117,low,high,red);
        m.box(x,v+.066,leaf-.093,.046,low+.047,high-.046,0xefe6cc);
        m.box(x,v+.088,leaf-.093,.06,low+.062,low+.502,0x468673);
        m.box(x,v+.099,leaf-.074,.061,low+.502,low+.56,jade);
        if(j===1){
          m.box(x-s*(leaf*.386),v+.124,.043,.05,low+1.026,low+1.241,0x936434);
          m.box(x,v+.112,leaf-.058,.051,high-.36,high-.31,0xcdb692);
        }
      }
    }
    panel(m,u,z+.235,bay-.143,head+.33,eave-.594,lotus,0xae9376);
    m.box(u,z+.144,bay-.376,.162,head-.26,head-.099,red);
  }
  m.box(0,0,w+1.67,d+1.47,eave-.672,eave+.215,green);
  sign(m,'taeung',z+1.084,head+.179,1.62,1.551);
  if(m.near)for(const s of pair){
    const x=s*2.151,face=z+.86;
    m.box(x,face,.168,.352,head-.17,head+.68,lacquer);
    for(let i=0;i<3;i++){
      const y=head+.16+i*.132;
      m.beam([x,y,face+.161],[x+s*.17,y+.106,face+.321],.089,0xbc8443,6);
    }
    m.beam([x,head-.427,face+.201],[x,head-.153,face+.201],.032,0x372c1e);
    m.ring(x,face+.201,.093,.093,head-.504,.053,.053,head-.365,0xba8b52,7);
  }
  roof(m,19.39,12.875,eave,rise,{fine:true,color:0x3b4655});
}

// The bronze bell, shoulder bosses, flared skirt, crown and striking log
// sit under an open timber canopy east of the main stair.
function bellhouse(m,y) {
  const Y=y+.36,head=Y+2.884;
  plinth(m,4.37,4.28,y,Y,2,1.96);
  for(const s of pair)for(const q of pair)post(m,s*1.782,q*1.664,.173,Y,head+.062,red,true);
  for(const k of compass)at(m,0,0,k,()=>brackets(m,k%180?3.318:3.55,k%180?1.782:1.664,1,head,head+.673,false));
  tray(m,4.114,3.983,head+.593,head+.99,green);
  m.box(0,0,3.527,.247,head-.119,head+.54,brown);
  smallRoof(m,5.73,5.5,head+.98,1.693,slate);
  const base=Y+.384, bronze=0x666247,patina=0x3a5346,lip=0x94805e;
  lathe(m,m.near?20:8,[[base+.286,.637],[base+.056,.689,patina],[base,.783,bronze],
    [base+.086,.809,lip],[base+.203,.751,bronze],[base+.294,.749,lip],
    [base+.316,.721,patina],[base+1.19,.668,bronze],[base+1.609,.581,bronze],
    [base+1.718,.58,lip],[base+1.772,.492,bronze],[base+1.853,.271,bronze]]);
  m.rect(0,0,1.51,1.519,base+1.93);
  for(const s of pair)m.beam([s*.17,base+1.81,0],[0,head-.068,0],.143,bronze,7);
  if(!m.near)return;
  for(const k of compass)at(m,0,0,k,()=>{
    for(const a of pair){
      m.beam([a*.2,base+1.117,.648],[a*.2,base+1.575,.55],.048,lip);
      m.beam([-.22,base+1.347+a*.216,.584-a*.042],[.22,base+1.347+a*.216,.584-a*.042],.055,lip);
    }
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const a=[i*.128,base+1.346+j*.141,.616-j*.026];
      m.beam(a,[a[0],a[1]+.028,a[2]+.087],.071,lip,6);
    }
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      m.beam([0,base+.725,.704],[.157*cos(a),base+.725+.159*sin(a),.729],.051,lip);
    }
  });
  m.beam([.795,base+.713,0],[1.811,base+.713,0],.154,brown,9);
  for(const x of [.993,1.644])m.beam([x,base+.663,0],[x-.086,head+.112,0],.043,0x625339);
}

// The rafter ends on a small roof need wider spacing than those of a hall.
function smallRoof(m,w,d,y,h,color) {
  roof(m,w,d,y,h,{color});
  if(!m.near)return;
  for(const a of compass)at(m,0,0,a,()=>{
    const n=a%180?4:6;
    const u=a%180?d:w,v=(a%180?w:d)/2;
    const pt=t=>[t*u/2,y+h*.22*t**4,v+.032];
    const inner=t=>[t*u*.318,y-.706,v*.639];
    for(let j=0;j<n;j++){
      const q=2*j/n-1,r=q+2/n,p=pt(q),b=pt(r);
      m.face(up(p,-.213),up(b,-.213),b,p,ivory,TEX.arch,ends);
      for(let k=0;k<5;k++){
        const f=(k+.5)/5;
        m.beam(mix(inner(q),inner(r),f),up(mix(p,b,f),-.196),.071,green);
      }
      if(!j)m.disc(p[0],v,.104,p[1]-.107,p[1]+.206,0x555553,8);
    }
  });
}

function manse(m) {
  const w=15.81,d=8.31,y=3.21,head=y+2.619,eave=head+1.488;
  // Stone supports leave a real path under the upper storey. Only the
  // underpass is a floor so that the player cannot snap through the ceiling.
  for(const side of pair) {
    for(let i=0;i<=5;i++){
      const x=(i/5-.5)*w,z=d*.5*side;
      m.box(x,z,.676,.669,-.36,.326,granite);
      m.box(x,z,.497,.51,.326,y-.266,stone);
      m.rect(x,z,.584,.587,y-.21);
      post(m,x,z,.223,y,head+.064,red,false);
    }
    const x=side*5.061;
    m.box(x,0,5.829,d-.068,-.213,y-.181,0xc8b9a2);
    m.rect(x,0,5.833,d-.055,y-.17);
    m.box(side*2.161,0,.257,d,.111,2.662,brown);
    if(m.near)for(let i=-2;i<=2;i++){
      const x=side*2.047,z=1.647*i;
      m.box(x,z,.18,.21,.02,2.735,red);
    }
    for(const a of [0,180]){
      at(m,0,0,a,()=>{
        if(m.near)for(let j=1;j<=2;j++){
          const u=side*j*w/5;
          m.box(u,d/2,2.572,.162,.235,y-.498,brown);
          for(const s of pair)panel(m,u+s*.567,d/2+.102,1.092,.418,y-.611,lattice,0xd1b699);
        }
      });
    }
    at(m,0,0,side*90,()=>{
      for(const q of pair)post(m,q*d/6,w/2,.197,y,head+.156,red,false);
      brackets(m,d,w/2,3,head,eave-.54,false);
    });
  }
  tray(m,w+1,d+1.046,y-.397,y,red);
  m.rect(0,0,w+1,d+1.046,eave+2.536,y-.397);
  m.box(0,0,w-.109,d-.1,y,head+.216,0xd7c9a3);
  for(const a of [0,180])at(m,0,0,a,()=>{
    if(m.near){
      for(let i=-2;i<=2;i++){
        const x=i*w/5;
        m.box(x,d/2,2.616,.167,y+.318,head-.162,brown);
        for(let j=-1;j<=1;j++)panel(m,x+j*.791,d/2+.096,.729,y+.461,head-.239,lattice);
      }
      m.box(0,d/2+.164,w,.184,y+.297,y+.422,red);
      m.box(0,d/2,w,.181,head-.17,head,red);
    }
    brackets(m,w,d/2,5,head,eave-.517,false);
    if(!a)sign(m,'manse',d/2+1.159,head+.162,2.2,.747);
  });
  if(m.near){
    for(let j=-3;j<=3;j++)m.box(0,j*1.24,4.319,.231,y-.526,y-.352,green);
    for(let i=-1;i<=1;i++)m.box(1.507*i,0,.213,d+.931,y-.62,y-.495,brown);
    flagstone(m,0,0,3.087,10.403,.064,0xa49778);
  }
  tray(m,w+.811,d+.839,head+.247,eave+.23,green);
  roof(m,20.8,12.08,eave,2.861,{fine:true,color:0x464a55});
}


// Cloister to the west. The OSM relation includes an open inner courtyard.
function cloister(m) {
  const w=20.12,d=20.061,gate=3.241;
  quarters(m,0,-7.211,w,5.717,0);
  for(const s of pair){
    quarters(m,s*6.577,.092,11.671,6.412,s*90);
    const width=(w-gate)/2,x=s*(gate+width)/2;
    m.box(x,7.11,width-.347,4.409,-.431,.279,granite);
    m.box(x,7.11,width-.696,4.102,.279,3.465,ivory);
    m.rect(x,7.11,width-.401,4.325,4.321);
    for(const q of pair)post(m,s*gate/2,7.102+q*2.054,.171,0,3.42,red,true);
    if(m.near)for(const q of pair) {
      const u=x+q*1.751;
      m.box(u,9.192,2.783,.217,.238,2.785,brown);
      for(const b of pair)panel(m,u+b*.622,9.315,1.147,.41,2.618,lattice);
      post(m,x+q*3.515,9.188,.154,.272,3.49,red,false);
    }
  }
  m.box(0,7.11,w-.86,5.074,3.164,3.744,green);
  m.rect(0,7.11,w-.86,5.074,4.388,3.161);
  at(m,0,7.11,0,()=>roof(m,w,d-14.117,3.673,1.691,{gable:true}));
  flagstone(m,0,1.109,7.533,9.651,.037,0xa59174);
}

function singyeCourt(m,y) {
  // Seven risers from the level of the two gates to the upper shrines.
  const z=18.713;
  m.box(3,2.162,97.517,33.102,-.66,y-.157,0xaa9882,TEX.stone,1.524,.402);
  m.box(3,2.162,97.672,33.184,y-.157,y,stone,0,1,1,0xb4a289);
  m.tread(3,2.162,97.672,33.184,y);
  for(const [x,w] of [[0,5.295],[-19.27,3.656],[17.32,2.239],[33.616,3.123]]){
    stair(m,x,z+.041,w,0,y,7,.46);
    for(const s of pair){
      const u=x+s*(w/2+.213);
      m.box(u,z+1.698,.383,3.46,-.176,.276,granite);
      m.beam([u,y+.035,z+.173],[u,.254,z+3.298],.367,stone);
      m.rect(u,z+1.743,.41,3.463,y+.205);
    }
  }
  at(m,.079,11.776,0,()=>pagoda(m,y,false));
  for(const s of pair){
    hedge(m,s*8.673,17.92,6,1.046,y,s+3);
    bankPlants(m,s*8.721,17.424,31,0,s+4);
    gardenPine(m,s*10.635,11.738,y,6.584+s*.685,137*s);
  }
  for(const [x,z,h] of [[-40.525,6.873,7.334],[-25.456,13.556,8.064],[25.29,14.132,7.113],[37.922,11.674,8.776]])
    gardenPine(m,x,z,y,h,17*z);
  if(m.near){
    for(const s of pair)for(let j=0;j<6;j++) {
      const x=3.076*s,z=8.411+j*1.591;
      flagstone(m,x,z,2.22,1.523,y+.032,j%2?0xbfae93:0xc1b49d);
    }
    for(let j=0;j<9;j++)flagstone(m,.27+.042*j,22.95+2.109*j,3.611,2.06,.04,j%2?0xb8a384:0xbaab8b);
  }
}

export function singye(m) {
  const y=1.26;
  flagstone(m,1.246,37.841,79.113,64.721,.024,0xad9d81);
  singyeCourt(m,y);
  taeung(m,y);
  at(m,17.415,15.726,-4.31,()=>bellhouse(m,y));
  at(m,.836,46.722,2.63,()=>manse(m));
  at(m,-24.801,36.168,5.89,()=>cloister(m));
  for(const [x,z,w,d,a] of [[-18.739,-.341,11.771,6.431,.568],[-34.4,-.341,11.438,8.092,2.028],
    [13.998,.516,7.569,6.534,1.687],[27.068,5.27,12.086,7.015,-2.479],[43.11,5.128,11.993,8.604,-1.721]]){
    at(m,x,z,a,()=>hall(m,w,d,3,{base:y,steps:3,rise:w>9?2.128:1.706,shaft:w>9?2.908:2.403,
      cap:1.26,gable:x!==43.11,color:0x52545c}));
  }
  at(m,21.841,37.55,92.419,()=>hall(m,19.527,12.128,5,{steps:4,rise:2.414,shaft:2.977,
    cap:1.538,bays:3,gable:true,color:0x444955}));
  quarters(m,20.726,-8.612,5.151,4.114,7.271,y);
  quarters(m,-33.594,10.625,7.557,4.914,-.988,y);
  quarters(m,26.565,67.073,12.159,6.99,13.348);
  for(const s of pair){
    hedge(m,11.789*s,57.87,8,1.32,0,s+4);
    gardenPine(m,9.974*s,58.978,0,9.24+s*.77,s*131);
    gardenPine(m,12.01*s,32.92,0,8.749+s*.553,s*94);
    hedge(m,11.733*s,33.226,7,1.051,0,s+7,90);
    grove(m,s<0?-43.073:40.43,39.84,11,s*123,0,90);
  }
  grove(m,-4.911,-9.431,11,47,y);
}


// Podok Hermitage. The shrine stands halfway up a jointed rock wall. The
// granite slabs slope upward to the viewer's right, leaving air
// under the projecting front corner where the single copper post stands.
const upper=18.5, porch=14.1;
function bluff(m) {
  // x, toe, depth at the shoulder, lip of the upper shelf, shelf height.
  const stations=[
    [-24,2.57,.41,-6.84,15.17],[-20.37,3.38,1.63,-4.55,17.74],[-16.28,5.26,3.09,.74,17.44],
    [-13.55,5.44,4.51,1.33,17.17],[-11.84,4.51,3.97,.76,18.31],[-8.37,4.78,3.56,.86,20.77],
    [-6.23,4.14,2.44,1.67,18.98],[-4.98,4.28,2.56,1.23,16.26],[-3.42,4.48,2.9,1.76,15.66],
    [-2.23,4.91,3.579,1.98,15.84],[-1.48,5.19,3.077,1.69,13.58],
    [-.733,5.286,2.903,1.32,13.178],[1.24,5.12,3.124,1.4,13.82],
    [2.711,5.462,4.028,3.11,13.789],[3.274,5.609,4.589,4.012,13.98],
    [5.976,6.839,4.954,4.094,13.92],[6.672,7.5,5.421,3.046,17.65],
    [8.63,8.481,5.877,2.44,18.438],[12.354,8.88,6.984,1.64,17.819],
    [15.22,10.39,6.74,1.207,16.48],[16.942,10.14,5.74,-1.219,15.92]
  ];
  const beds=m.near?[-1,-.58,-.406,-.346,-.247,-.116,0,.047,.325,.571,.637,.792,1]:[-1,0,.571,1];
  function node(i,j){
    const [x,toe,shelf,edge,h]=stations[i],a=beds[j];
    const b=min(h*.53,6.727+.23*x+.319*sin(x*.7));
    const delta=a===0||abs(a)===1?0:1;
    const y=a<0?b+a*(b+1.72):b+(h-b)*a;
    const z=a<0?shelf+a*(shelf-toe):shelf+(edge-shelf)*a;
    return [x+delta*.239*sin(x+4*a),y+delta*.094*sin(x*1.388+a*5),
      z+delta*(.171*sin(j*2.6+i*.622)+.094*sin(i*4+j))];
  }
  for(let i=0;i<stations.length-1;i++){
    for(let j=1;j<beds.length;j++){
      const a=node(i,j-1),b=node(i+1,j-1),p=node(i,j),q=node(i+1,j);
      const c=tint(i<8?0xb2ac9e:i<15?0xc5b093:0xaaa289,.933+.105*sin(i*2.116+j*.652));
      m.tri(a,b,p,c);
      m.tri(b,q,p,tint(c,.974+.076*cos(i+2*j)));
      if(!m.near || j===beds.length-1)continue;
      if(cos(i*3+j)>-.651){
        const u=[a[0],a[1]+.053,a[2]+.039],v=[b[0],b[1]+.053,b[2]+.039];
        m.tri(u,v,[v[0],v[1]+.057+.077*sin(i+j)**2,v[2]+.026],0x796957);
        if(j===4 || j===9)m.beam(u,v,.106,0x635849,5);
      }
      if(sin(i+7*j)>.34){
        const u=mix(a,p,.52),v=mix(a,p,.75),w=mix(b,p,.36);
        m.tri([u[0],u[1],u[2]+.077],[v[0],v[1],v[2]+.074],[w[0],w[1],w[2]+.089],tint(c,.813));
      }
    }
    const a=stations[i],b=stations[i+1],j=beds.length-1;
    const p=node(i,j),q=node(i+1,j);
    const back=u=>[u[0],min(u[1],upper-.16),-5.358];
    m.face(back(p),back(q),q,p,0x847d67);
    m.block([[a[0],-3.661],[b[0],-3.661],[b[0],b[1]],[a[0],a[1]]],
      min(a[4],b[4])-.056);
  }
  // Layered covering stones at the two edges of the raised trail.
  for(const [x,z,y,w,d,h,seed] of [[-15.1,1.46,6.117,5.46,3.341,10.574,2],
    [-7.971,1.271,6.586,3.22,2.104,11.711,5],[-4.08,1.041,8.77,2.526,1.546,5.584,11],
    [-2.639,1.371,13.242,1.357,1.271,2.433,26],[6.677,3.113,4.512,3.27,1.711,8.251,7],
    [11.54,3.817,6.166,5.47,3.559,10.229,18],[14.648,4.19,7.113,3.132,4.812,9.543,12]])
    stoneHeap(m,x,z,y,w,d,h,0xb8ad95,seed);
}

function suspension(m,a,b,drop,width,color) {
  const p=s=>up(mix(a,b,s),-drop*s*(1-s)*4);
  const n=m.near?12:3;
  for(let j=0;j<n;j++)m.beam(p(j/n),p((j+1)/n),width,color,5);
}

// A projecting weather canopy above the bottom beam and a paljak above
// the door form the lower part of the silhouette. The intermediate gable
// faces forward and a complete hipped roof covers the rock at the back.
function hood(m,w,z,y) {
  const point=u=>[u*w/2,y+.202*u**4,z];
  for(let i=0;i<12;i++){
    const a=i/6-1,b=a+1/6,p=point(a),q=point(b);
    const u=[p[0],p[1]+.294,z-.709],v=[q[0],q[1]+.294,z-.709];
    m.face(p,q,v,u,0x797664,TEX.tile);
    m.face(up(p,-.137),up(q,-.137),q,p,brown);
    if(m.near){
      m.beam(up(p,.031),up(u,.035),.093,0xaba698,6);
      m.face(up(p,-.228),up(q,-.228),up(q,-.137),up(p,-.137),0x7d463a);
    }
  }
}

function pitched(m,w,d,y,h) {
  const n=m.near?12:6;
  for(const s of pair){
    const p=(i,z)=>[s*w*i/2,y+h*(1-i*(1.198-.198*i)),z];
    for(let j=0;j<n;j++){
      const a=j/n,b=(j+1)/n,r=p(a,d/2),t=p(b,d/2);
      m.face(r,t,p(b,-d/2),p(a,-d/2),0x615f5c,TEX.tile);
      const v=q=>[q[0],y-.487,q[2]-.103];
      m.face(v(r),v(t),t,r,tint(0x773f36,j%2?1:.924));
      if(m.near){
        m.beam(up(r,.043),up(t,.043),.122,0x827e70);
        m.beam(up(r,-.116),up(t,-.116),.103,0xd2cbb6);
        m.beam(v(t),up(t,-.098),.033,0x50352d);
      }
    }
    if(m.near)for(let i=0;i<5;i++){
      const z=d/2-i*.19-.096;
      m.beam(p(1,z),p(.753,z),.078,0xa9a08e,6);
    }
  }
  m.beam([0,y+h+.039,d/2],[0,y+h+.039,-d/2],.168,0x6d6559,6);
}
function hip(m,w,d,y,h) {
  const n=m.near?8:4,D=d/2,W=w/2;
  const p=(u,t)=>[u*(W-t*D),y+h*(.69*t+.31*t*t)+(.42-.192*t)*u**4,D*(1-t)];
  const end=(u,t)=>[u*D*(1-t),y+h*(.69*t+.31*t*t)+(.42-.192*t)*(u**4*(1-t)+t),W-t*D];
  function face(f,pointed){
    for(let i=0;i<n;i++){
      const a=i*2/n-1,b=(i+1)*2/n-1;
      for(const j of [0,1,2]){
        const u=f(a,j/3),v=f(b,j/3),p=f(a,(j+1)/3),q=f(b,(j+1)/3);
        if(j===2&&pointed)m.tri(u,v,p,0x595550,TEX.tile);
        else m.face(u,v,q,p,0x65635b,TEX.tile);
        if(i===0&&m.near&&!pointed){
          for(const s of pair)m.beam(up(f(s,j/3),.069),up(f(s,(j+1)/3),.069),.16,charcoal);
        }
      }
      const u=f(a,0),v=f(b,0);
      if(m.near){
        m.face(up(u,-.183),up(v,-.183),v,u,ivory,TEX.arch,ends);
        m.beam(up(u,.026),up(f(a,.199),.018),.082,0xb5ac96,6);
      }
    }
  }
  for(const k of [0,180])at(m,0,0,k,()=>{
    face(p,false);
    at(m,0,0,90,()=>face(end,true));
    if(!k&&m.near)for(let i=0;i<n;i++)m.beam(up(p(2*i/n-1,1),.108),up(p(2*(i+1)/n-1,1),.108),.221,charcoal);
  });
}


// AKS E0070871. The copper casing from its stone socket to the timber
// support is 7.30 m. The exposed strip of floor is 3.35 by 0.85 m.
function shrine(m) {
  const x=-1.744,z=3.467,foot=6.44,bearing=foot+7.3;
  stoneHeap(m,x,3.323,4.685,1.28,1.184,1.554,0xbfae8e,17);
  m.box(x,z,.559,.706,5.888,6.276,0xaca180);
  m.box(x,z,.598,.751,6.276,foot,0xd1c1a4);
  m.ring(x,z,.167,.167,foot,.146,.146,bearing,0x768079,12);
  m.rect(x,z,.348,.348,bearing);
  if(m.near){
    for(let i=0;i<=7;i++){
      const y=foot+i*1.023;
      m.ring(x,z,.178,.178,y,.176,.176,y+.069,i%3?0x8c8170:0x836b50,12,null);
    }
    for(let i=0;i<9;i++){
      const u=foot+.146+i*.768;
      m.face([x-.024,u,z+.171],[x+.024,u,z+.171],[x+.01,u+.54,z+.162],[x-.015,u+.64,z+.162],0x7b968b);
    }
  }
  m.box(0,2.101,4.624,3.051,bearing,porch-.155,0x563726);
  m.box(0,2.048,4.768,3.247,porch-.155,porch,0x96614b);
  m.box(0,2.117,3.35,.85,porch,porch+.064,0xaa7554);
  if(m.near) {
    for(let i=-4;i<=4;i++)m.box(i*.51,2.103,.391,2.979,bearing-.07,bearing+.033,i%2?0x74503d:0x674838);
    m.box(0,z,4.561,.286,bearing-.025,bearing+.145,brown);
    m.beam([x,foot+6.549,z],[x+.71,bearing-.046,z],.093,0x614838);
    for(const s of pair)m.beam([s*2.249,bearing-.049,1.076],[s*2.151,bearing-.037,3.419],.137,0x4f4031);
  }
  const front=2.54,head=porch+1.552;
  m.box(0,.049,3.356,4.944,porch+.041,head+.513,0x886555);
  m.box(-.687,-1.979,4.48,3.097,head+.407,18.348,0xb5a68e);
  m.rect(0,0,3.778,5.411,18.325);
  for(const s of pair)post(m,s*1.675,front,.112,porch,head+.219,red,false);
  m.box(0,front,3.121,.141,porch+.142,head-.187,0xb1b2a7);
  m.box(0,front+.051,3.392,.155,porch+.053,porch+.169,0x943f32);
  m.box(-.439,front+.11,.813,.123,porch+.17,head-.154,0x683d32);
  if(m.near) {
    panel(m,-.439,front+.182,.57,porch+.239,head-.281,transom,0xbfc4b7);
    for(let j=-4;j<=4;j++){
      const u=j*.307;
      if(abs(u+.42)<.433)continue;
      m.box(u,front+.081,.036,.038,porch+.182,head-.201,0x909082);
    }
    for(let i=0;i<2;i++){
      const a=[i?2.721:-2.546,porch+.883,2.93],b=[i?-1.721:1.612,porch+.125,3.567];
      suspension(m,a,b,.159,.033,0x69655a);
    }
    suspension(m,[-2.151,porch+.414,3.331],[2.878,porch+.747,2.73],.237,.032,0x5d614e);
    for(const s of pair){
      m.box(s*1.708,.173,.12,4.351,head-.172,head-.094,brown);
      m.box(s*1.709,.17,.131,4.372,porch+.098,porch+.196,brown);
    }
    m.box(1.7,1.301,.119,1.491,porch+.13,head-.166,lacquer);
    at(m,1.784,1.319,-90,()=>panel(m,0,0,1.36,porch+.181,head-.214,transom));
  }
  m.box(0,.727,3.466,4.042,head-.223,head+.393,green);
  brackets(m,3.39,front,1,head-.217,head+.457,false);
  at(m,-.439,0,0,()=>sign(m,'podok',front+.698,head-.341,.922,.366));
  hood(m,4.803,3.819,porch+.136);
  at(m,0,2.061,0,()=>smallRoof(m,6.071,4.586,16.496,.939,0x565557));
  m.box(0,-.111,4.191,4.731,16.363,17.737,0x724535);
  at(m,0,1.434,0,()=>pitched(m,4.264,3.463,16.943,1.004));
  at(m,0,.589,0,()=>pitched(m,5.335,3.728,17.579,1.251));
  at(m,-.638,-1.851,0,()=>hip(m,6.421,4.321,18.17,1.338));
}

function rockRail(m,x,z,w,y,angle) {
  at(m,x,z,angle,()=>{
    const n=m.near?max(1,round(w/1.572)):1;
    for(let i=0;i<=n;i++){
      const u=(i/n-.5)*w;
      m.disc(u,0,.054,y-.117,y+.923,0x5a5c53,6);
      if(m.near)m.disc(u,0,.083,y+.87,y+.96,0x948164,6);
      if(i===n)continue;
      m.beam([u,y+.857,0],[u+w/n,y+.857,0],.09,0x60523f,6);
      if(m.near)suspension(m,[u,y+.516,0],[u+w/n,y+.516,0],.114,.039,0x615746);
    }
    m.rect(0,0,w,.13,y+.929);
  });
}

// A narrow contour route links the lower viewpoint with the higher trail.
// The visible descent to the cave is separate from this interpretive path.
function flight(m,x,z,w,y,t,n,d) {
  const riser=(t-y)/n,run=d/n;
  if(m.near) {
    for(let i=0;i<n;i++){
      const h=t-i*riser,v=z+(i+.5)*run;
      m.box(x,v,w,run,h-riser-.199,h,tint(stone,.92+.067*cos(i*1.356)));
      m.tread(x,v,w,run,h);
      m.box(x,v+run*.508,w+.042,.038,h-.086,h,0xc6b79a);
    }
  } else {
    m.face([x-w/2,y,z+d],[x+w/2,y,z+d],[x+w/2,t,z],[x-w/2,t,z],stone);
  }
  for(const s of pair){
    const u=x+s*w/2;
    m.face([u,-.32,z],[u,-.32,z+d],[u,y-.062,z+d],[u,t-.057,z],0x988d73,TEX.stone);
    const k=m.near?max(2,round(n/5)):1;
    for(let i=0;i<=k;i++){
      const a=z+d*i/k,h=t-(t-y)*i/k;
      if(m.near)m.disc(u,a,.046,h-.162,h+.92,0x5e604f,6);
      if(i===k)continue;
      for(const off of m.near?[.877,.397]:[.877])
        m.beam([u,h+off,a],[u,h+off-(t-y)/k,a+d/k],.074,0x605340,6);
    }
    m.rect(u,z+d/2,.129,d,t+.89);
  }
}

function ascent(m) {
  const x=18.71,top=-4.421,w=2.17;
  // The upper ledge terminates at the surviving trail, 14 cm above grade.
  m.box(1.681,-10.74,37.501,12.638,12.273,upper-.093,0x9c927b,TEX.stone,2.314,.56);
  m.box(1.681,-10.74,37.553,12.639,upper-.093,upper,0xa79d83);
  m.tread(1.681,-10.74,37.553,12.639,upper);
  rockRail(m,-6.439,-4.584,20.412,upper,0);
  rockRail(m,11.469,-4.556,11.577,upper,0);
  rockRail(m,20.26,-10.687,12.115,upper,90);
  const n=103,run=.336,landing=1.589;
  let y=upper,z=top;
  for(const count of [34,34,35]){
    const h=y-count*upper/n;
    flight(m,x,z,w,h,y,count,count*run);
    y=h;z+=count*run;
    if(count===35)break;
    m.box(x,z+landing/2,w+.098,landing,-.3,y,granite,TEX.stone);
    m.tread(x,z+landing/2,w+.098,landing,y);
    for(const s of pair){
      m.beam([x+s*w/2,y+.877,z],[x+s*w/2,y+.877,z+landing],.088,brown);
      m.rect(x+s*w/2,z+landing/2,.147,landing,y+.901);
    }
    z+=landing;
  }
  // A notch on the shrine's right side takes the last, descending flight.
  flight(m,4.691,top,1.806,porch,upper,25,7.018);
  m.box(4.052,3.268,3.328,1.342,12.978,porch,0x8d8170);
  m.tread(4.052,3.268,3.328,1.342,porch);
  rockRail(m,4.198,3.857,2.81,porch,0);
  rockRail(m,5.62,3.185,1.144,porch,90);
  for(const s of pair){
    for(let i=0;i<8;i++){
      const h=17.089-i*2.121,x0=x+s*2.93,z=1.072+i*4.006;
      stoneHeap(m,x0,z,0,2.098,3.637,h,0xa8a183,i+s*10);
      m.rect(x0,z,3.526,4.411,h);
      if(m.near&&i<7)stoneHeap(m,x0+s*.931,z+.197,h*.628,1.703,2.716,h*.262,0x576339,i+6);
    }
  }
  if(m.near)for(let i=0;i<9;i++){
    const u=-12.338+i*3.38;
    m.box(u,-7.233,3.244,2.483,upper-.075,upper+.032,i%2?0xb2a58e:0xb6a891);
  }
}

function cliffGarden(m) {
  // Slabs and compact wind-swept trees on ledges to either side of the slot.
  for(const [x,z,y,w,d,h,i] of [[-20.09,-16.37,17.69,5.473,5.651,14.817,9],
    [-23.37,-10.56,16.643,6.072,4.584,11.714,17],[-18.033,-13.87,17.2,3.14,3.536,10.121,35]]){
    stoneHeap(m,x,z,y,w,d,h,0xb6ae98,i);
    m.rect(x,z,w*1.433,d*1.487,y+h);
  }
  for(const [x,z,y,s] of [[-14.674,2.973,13.123,2.571],[-10.213,3.457,14.69,2.066],
    [-9.097,3.438,10.57,2.743],[-6.123,3.515,8.725,1.751],[-4.674,2.222,13.542,1.667],
    [8.083,3.995,13.927,1.774],[9.48,5.245,10.288,2.173],[12.501,7.053,12.384,2.426],
    [12.729,7.621,7.847,2.459],[-16.656,-13.768,22.196,2.274],[-19.3,-7.373,20.244,2.719]]){
    stoneHeap(m,x,z,y,s*1.4,s,s*1.232,0x405637,x);
    if(!m.near)continue;
    for(let i=-2;i<=2;i++){
      const u=x+i*(x<0?.645:.435)*s,v=z+.44*s*sin(i+x),h=y+.397*s*cos(i*1.31);
      stoneHeap(m,u,v,h,s*.68,s*.779,s*.944,tint(i===2?0x657538:0x49663a,.9+.127*i),i+x);
      m.beam([x,y-.24,z-.84],[u,h+.35,v],.161,0x5a4430);
    }
    for(let i=0;i<4;i++){
      const a=[x+s*.47,y+.59*s,z+s*.43],b=[x+s*(.04+.27*i),y-.327*s,z+s*.741];
      m.beam(a,b,.082,0x526035);
      stoneHeap(m,b[0],b[2],b[1],s*.315,s*.225,s*.496,0x485c31,i);
    }
  }
  if(!m.near)return;
  // Weathered sheet rock on the approach, with a clear low-level path.
  for(let i=0;i<3;i++)for(let j=0;j<9;j++){
    const point=(u,v)=>[-6.34+u*3.06+.546*cos(v*1.8+u),.053+.018*sin(u*1.09+v*1.12),
      23.856+v*3.327+3.104*sin(u*.199)+.24*cos(v*9+u)];
    const a=point(j,i),b=point(j+1,i),c=point(j+1,i+1),d=point(j,i+1);
    m.face(a,b,c,d,tint(0xb5ac96,.919+.053*sin(j*5+i)));
    m.tri(up(a,.024),up(d,.024),up(mix(d,c,.026),.024),0x7d7059);
  }
  bankPlants(m,4.318,24.491,69,5.7,3.2);
  bankPlants(m,8.175,36.011,94,2.3,12.3);
  for(const [x,z,y,w,d,h,i] of [[-5.832,17.754,0,1.668,2.377,.739,19],
    [-8.257,21.46,0,2.149,2.218,.867,25],[6.82,22.419,0,2.71,2.264,.654,31],
    [10.751,37.73,0,3.68,2.693,.851,47]]){
    stoneHeap(m,x,z,y,w,d,h,0xa29f89,i);
    m.rect(x,z,w*1.5,d*1.348,y+h);
  }
}

export function podok(m) {
  bluff(m);
  cliffGarden(m);
  at(m,.858,0,0,()=>shrine(m));
  ascent(m);
  // Pines on the top shelf, granite at the toe and pockets of vegetation
  // keep the opening from the lookout to the post completely unobstructed.
  for(const [x,z,y,h] of [[-11.561,-3.797,17.342,6.568],[-8.26,-1.124,20.511,6.194],
    [8.18,-.835,18.117,6.838],[12.565,-2.751,17.14,7.411],[-16.87,7.54,0,9.58],
    [-11.785,12.475,0,11.736],[9.264,11.113,0,8.667],[12.014,22.011,0,7.655],
    [-13.618,26.716,0,7.173]])gardenPine(m,x,z,y,h,14*x);
  for(const s of pair){
    for(let i=0;i<6;i++){
      const x=s*(5.847+i*1.911),z=s<0?5.072:7.972;
      const h=2.057+1.313*sin(i+1);
      stoneHeap(m,x,z,0,1.677,1.861,h,0xa9a48f,3*i);
      if(m.near)stoneHeap(m,x+.462,z+.242,h*.664,1.734,1.404,1.139,0x516337,11-i);
      m.rect(x,z,2.519,2.556,h);
    }
    grove(m,s<0?-17.493:24.613,16.716,9,s*8,0,90);
    bankPlants(m,s*9.274,15.147,73,90,s+4);
  }
  grove(m,1.115,-21.067,3,27,18.36);
  for(let i=0;i<7;i++){
    const x=-9.367+i*.417,z=18.716+i*1.826;
    stoneHeap(m,x,z,0,.908,.849,.787,0x91917c,i);
  }
}
