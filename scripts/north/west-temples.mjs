// Kuwol, Anju and Anak. Geometry is site-local and in metres. Measured
// plans set the column grids. Unseen elevations and landscaping are
// estimates from courtyard, aerial and archive photographs.
import { PI, TAU, DEG, sin, cos, TEX, tint } from './model-kit.mjs';

const both=[-1,1], wine=0x843d30, cedar=0x674134, umber=0x46342c;
const cyan=0x306061, spruce=0x245047, ochre=0xc19251, chalk=0xf0e4cd;
const tile=0x5a6065, granite=0xc3bba8, ash=0x918e84;
const random=n=>{ const q=sin(11.548*n+.54)*669.952; return q-Math.floor(q); };
const raised=([x,y,z],v)=>[x,y+v,z];

// Reuse the hand-painted Hwanghae woodwork cell. Plaque characters
// and engraved lettering below are outlines, not another texture.
const ink=TEX.ryomyong;
function crop(x,y,w,h) {
  const p=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const lattice=crop(5,101,64,149), boards=crop(77,219,58,31);
const lotus=crop(142,101,109,35), rail=crop(142,142,109,22);
const ends=crop(142,171,109,22), rafters=crop(142,201,109,50);

function screen(m,x,z,w,y,t,uv,c=0xffffff) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,t,z],[x-w/2,t,z],c,ink,uv);
}

function deck(m,x,z,w,d,b,t,c,pattern) {
  m.box(x,z,w,d,b,t,c,pattern===boards?0:TEX.stone,1.02,.38);
  m.tread(x,z,w,d,t);
  if(!m.near || !pattern)return;
  if(pattern===boards){
    const n=Math.ceil(w/2.9),k=Math.ceil(d/1.33);
    for(let i=0;i<n;i++)for(let j=0;j<k;j++){
      const p=(a,b)=>[x+w*((i+a)/n-.5),t+.02,z+d*(.5-(j+b)/k)];
      m.face(p(0,0),p(1,0),p(1,1),p(0,1),tint(0xffebd9,.88+.12*random(i*4+j)),ink,pattern);
    }
  }else{
    const p=(a,b)=>[x+a*w/2,t+.02,z+b*d/2];
    m.wall(p(-1,1),p(1,1),p(-1,-1),p(1,-1),c,pattern,w/1.08,d/.84);
  }
}

function stairs(m,x,z,w,y,t,n,run=.38,wood=false) {
  const c=wood?0x9f4935:granite;
  for(let i=0;i<n;i++) {
    const h=t-i*(t-y)/n;
    deck(m,x,z+(i+.5)*run,w,run,wood?Math.max(y-.1,h-.28):y-.19,h,tint(c,i%2?.95:1),wood?boards:0);
  }
  if(wood)for(const s of both) {
    const u=x+s*w/2;
    m.beam([u,t-.18,z-.05],[u,y-.13,z+n*run],.26,cedar);
    if(m.near)for(let i=0;i<n;i+=2) {
      const p=(j,h,lift=0)=>[u+s*(.151+lift),t-(t-y)*j/n+h,z+run*j];
      m.face(p(i,-.12),p(i+2,-.12),p(i+2,.289),p(i,.289),0x9c472e);
      m.face(p(i+.12,-.061,.022),p(i+1.88,-.061,.022),p(i+1.88,.178,.022),p(i+.12,.178,.022),0xc8bbac,ink,rail);
    }
    m.beam([u,t+.8,z],[u,y+.89,z+n*run],.146,wine);
    const count=Math.ceil(n/2);
    for(let i=0;i<=count;i++){
      const k=i/count,b=t+(y-t)*k;
      m.box(u,z+run*n*k,.127,.134,b-.12,b+.87,0xa55a3e);
      if(m.near)m.box(u,z+run*n*k,.16,.17,b+.77,b+.89,chalk);
    }
    for(let i=0;i<n;i++)m.rect(u,z+(i+.5)*run,.15,run,t+.85-(t-y)*i/n);
  }
}

// Each pair of numbers is a point in a 16-unit calligraphic grid.
// The two rows on the main temple plaque are read down the right first.
const glyph={
  百:'1 3 8 2 15 2|8 2 6 6|4 5 3 15|4 6 12 5 13 6 12 15|4 10 11 9|3 14 12 13',
  祥:'4 1 5 3|1 5 6 4 4 8 1 11|4 8 4 15|5 8 7 10|8 1 10 4|14 1 12 4|7 5 15 4|8 8 14 7|6 11 15 10|11 5 11 15',
  樓:'1 5 6 4|4 1 3 15|3 5 1 11|3 7 6 9|6 5 15 4|7 3 14 2 13 5|8 6 7 9 14 8 14 6 8 6|10 1 10 8|6 11 15 10|10 8 8 12 14 15|13 10 11 13 6 15',
  月:'4 2 4 9 3 13 1 15|4 3 13 1 13 13 12 15 9 13|4 7 11 6|4 11 11 10',
  精:'1 2 3 5|7 2 5 5|1 7 7 6|4 1 4 15|4 7 1 13|4 8 7 11|8 3 14 2|8 5 14 4|7 7 15 6|11 1 11 6|8 9 8 15|8 9 14 8 14 15 12 14|8 11 13 10|8 13 13 12',
  寺:'4 4 12 3|8 1 8 7|1 7 15 6|2 10 15 9|11 7 11 15 8 14|4 11 6 13',
  極:'1 5 6 4|3 1 3 15|3 6 1 11|3 7 5 9|6 2 14 1|10 2 8 5 11 4 11 12 9 11|6 7 6 11 9 10 9 7 6 7|12 5 15 5 14 9 12 12|12 7 15 12|5 15 15 14',
  樂:'7 1 6 3 6 8 10 7 10 3 6 3|7 5 10 5|4 1 1 5 4 4 1 8 5 7|14 1 12 5 15 4 12 8 15 7|1 11 15 10|8 8 8 15|7 11 2 15|9 11 15 14',
  寶:'7 1 9 2|2 3 1 6|2 3 15 2 14 4|3 5 7 5|5 5 5 9|3 7 7 7|2 9 7 8|10 4 8 6 14 5|11 5 11 9|9 7 9 9 14 8 14 6|4 10 4 13 12 13 12 10 4 10|4 11 12 11|6 13 2 15|10 13 14 15',
  殿:'3 2 3 9 1 14|3 2 8 1 8 4 3 5|4 7 9 6|4 10 9 9|5 5 5 10|8 5 8 9|6 11 3 15|7 11 9 14|9 6 11 4 11 2 14 1 14 5 15 5|10 8 15 7 13 12 9 15|10 9 12 12 15 15',
  冥:'2 2 2 5|2 2 14 1 13 4|5 5 5 9 12 8 12 4 5 5|5 7 11 6|7 9 9 11|1 12 15 11|6 12 2 15|10 12 14 15',
  府:'7 1 9 3|3 4 15 3|3 4 3 10 1 15|8 5 4 10|6 8 6 15|8 8 15 7|12 5 12 15 10 14|8 10 10 12',
  水:'8 1 8 15 5 13|1 7 6 6 4 10 1 13|14 4 9 8|8 4 10 9 15 13',
  堂:'8 1 8 5|3 2 5 5|13 1 11 5|1 8 2 6 15 5 14 7|5 7 5 10 12 9 12 7 5 7|8 10 8 15|3 12 13 11|1 15 15 14',
  안:'3 2 7 2 9 5 7 8 3 8 1 5 3 2|12 1 12 11|12 5 15 5|4 10 4 15 13 15',
  악:'3 2 7 2 9 5 7 8 3 8 1 5 3 2|12 1 12 9|12 5 15 5|3 11 12 11 12 15',
  3:'3 4 5 2 10 2 12 4 12 6 9 8 6 8|9 8 12 10 12 13 9 15 5 15 2 13',
  호:'6 1 10 1|2 4 14 4|5 6 11 6 12 8 10 10 6 10 4 8 5 6|8 10 8 14|1 14 15 14',
  분:'3 1 3 7 13 7 13 1|3 4 13 4|1 10 15 10|8 10 8 13|3 12 3 15 13 15',
};

function lettering(m,txt,x,z,y,scale,c) {
  if(!m.near)return;
  for(let j=0;j<txt.length;j++)for(const path of glyph[txt[j]].split('|')) {
    const a=path.split(' ').map(Number);
    for(let i=0;i<a.length-2;i+=2) {
      const dx=a[i+2]-a[i],dy=a[i+3]-a[i+1],len=Math.hypot(dx,dy);
      const w=Math.max(.019,scale*(.039+.009*random(i+j+len)))/len;
      const p=(k,s)=>[x+((a[k]-8)/16+j-(txt.length-1)/2)*scale-dy*w*s,y+(8-a[k+1])*scale/16-dx*w*s,z];
      m.face(p(i,-1),p(i+2,-1),p(i+2,1),p(i,1),c);
    }
  }
}

function plaque(m,x,z,y,rows,size,pale=false) {
  const w=size*(rows[0].length+.34),h=size*(rows.length+.22);
  m.box(x,z,w+.14,.146,y-h/2-.07,y+h/2+.07,0x66371f);
  m.box(x,z+.071,w,.06,y-h/2,y+h/2,pale?0xe3cf9f:0x342720);
  if(m.near)for(let j=0;j<rows.length;j++)
    lettering(m,rows[j],x,z+.136,y+size*((rows.length-1)/2-j),size,pale?0x1f2121:0xf2ebdd);
}


// The Anju roofs meet on a common ridge. In the main wing the eastern
// end of every tile row advances across the other roof as it rises.
function canopy(m,w,d,eave,rise,{hip=false,join=0,cross=false,simple=false}={}) {
  const W=w/2,D=d/2,k=.47,run=hip?Math.min(D*.46,W*.43):0;
  const rows=m.near?[0,.205,k,.745,1]:[0,k,1], n=m.near?Math.ceil(w/2.03):5;
  const colour=hip?0xc8bd9e:0x555452;
  const profile=t=>eave+rise*(.42+.58*t)*t;
  const bow=t=>rise*(hip?.224:.162)*(1-.57*t);
  const edge=a=>cross?Math.max(0,(Math.abs(a)-.72)/.28)**2:a**4;
  const pitch=(a,t,s)=>{
    const r=run*Math.min(t/k,1),left=-W+r,right=W-(join?join*(1-t):r);
    return [left+(a+1)*(right-left)/2,profile(t)+bow(t)*(join&&a>0?0:edge(a)),s*D*(1-t)];
  };
  const end=(a,t)=>[a*D*(1-t),profile(t)+bow(t)*(edge(a)+(1-edge(a))*t/k),W-run*t/k];
  function section(fn,N,R) {
    for(let i=0;i<N;i++) {
      const a=2*i/N-1,b=2*(i+1)/N-1;
      for(let j=0;j<R;j++){
        const p=fn(a,rows[j]),q=fn(b,rows[j]),u=fn(a,rows[j+1]),v=fn(b,rows[j+1]);
        m.face(p,q,v,u,tint(tile,.93+.056*j),TEX.tile);
        if(m.near)m.face(raised(p,-.284),raised(q,-.284),raised(v,-.284),raised(u,-.284),simple?0xc8ac8d:0xf3d7ae,ink,rafters);
      }
      const p=fn(a,0),q=fn(b,0);
      const painted=m.near&&!simple;
      m.face(raised(p,-.34),raised(q,-.34),q,p,painted?0xe2dfce:0x453931,painted?ink:0,ends);
      if(m.near){
        m.beam(raised(p,.024),raised(q,.024),.096,0x777873);
        m.beam(raised(p,-.329),raised(q,-.329),.079,simple?umber:spruce);
      }
    }
  }
  const cap=(p,q,r)=>{
    m.beam(raised(p,.083),raised(q,.083),r,colour);
    if(m.near)m.beam(raised(p,.226),raised(q,.226),r*.56,tile);
  };
  for(const s of both){
    section((a,t)=>pitch(a,t,s),n,rows.length-1);
    for(const side of both)for(let j=1;j<rows.length;j++){
      const p=pitch(side,rows[j-1],s),q=pitch(side,rows[j],s);
      if(join&&side>0)m.beam(raised(p,.06),raised(q,.06),.206,tile);
      else cap(p,q,.235);
    }
  }
  for(let i=0;i<n;i++)cap(pitch(2*i/n-1,1,1),pitch(2*(i+1)/n-1,1,1),.326);
  for(const side of both)if(!join || side===1)m.frame(0,0,side*PI/2,()=>{
    if(hip)section(end,m.near?Math.ceil(d/2.04):4,rows.indexOf(k));
    const z=W-(hip?run:1.35),start=hip?rows.indexOf(k):0;
    const gable=(a,t)=>[a*D*(1-t),profile(t)+bow(t)*(hip?1:edge(z/W)),z];
    const b=hip?profile(k)+bow(k)-.226:eave-.45;
    const half=D*(1-rows[start]);
    for(const s of both)for(let j=start+1;j<rows.length;j++){
      const p=gable(s,rows[j-1]),q=gable(s,rows[j]);
      m.face([p[0],b,z],[q[0],b,z],q,p,hip?0x914938:0x574033);
      if(m.near)m.beam(raised(p,-.07),raised(q,-.07),.18,hip?0x5a331f:umber);
    }
    m.box(0,z,half*2+.23,.24,b-.11,b+.12,simple?umber:spruce);
    if(m.near){
      const N=Math.ceil(half/(hip?.45:.355));
      for(let j=1-N;j<N;j++) {
        const x=j*half/N,y=gable(1,1-Math.abs(x)/D)[1];
        m.box(x,z+.06,.088,.207,b,y-.10,tint(cedar,.81+random(j)*.31));
      }
    }
    if(hip){
      const top=profile(1)+bow(1);
      m.beam([0,top+.14,z-.22],[0,top+.52,z+.163],.284,tile);
      m.beam([0,top+.5,z+.16],[0,top+.733,z-.067],.161,0xa99c7c);
      if(m.near)m.disc(0,z-.067,.084,top+.678,top+.802,colour,8);
    }
  });
}

function balusters(m,x,z,length,angle,y,plain=false) {
  m.frame(x,z,angle,()=>{
    const c=plain?umber:wine;
    m.rect(0,0,length,.149,y+.86);
    m.box(0,0,length,.158,y+.06,y+.32,c);
    m.box(0,0,length,.144,y+.791,y+.884,plain?cedar:0xd2bda4);
    if(!m.near)return;
    const n=Math.ceil(length/2.2);
    for(let i=0;i<n;i++){
      const u=length*((i+.5)/n-.5);
      if(!plain)for(const s of both)m.frame(u,0,s===1?0:PI,()=>screen(m,0,.099,length/n-.055,y+.078,y+.309,rail,0xc7c4c6));
      for(let j=-1;j<=1;j++){
        const a=u+j*length/(3*n);
        m.beam([a,y+.299,0],[a,y+.686,.082],.116,c);
        m.box(a,.036,.184,.235,y+.66,y+.793,plain?cedar:0x853329);
        if(!plain)m.box(a,.054,.23,.245,y+.72,y+.821,chalk);
      }
    }
  });
}

function column(m,x,z,b,h,c,belly=false) {
  const r=belly?.22:.254,N=m.near?12:7;
  m.rect(x,z,r*2,r*2,b+h);
  if(belly&&m.near){
    m.ring(x,z,.22,.22,b,.245,.245,b+h*.39,c,N,null);
    m.ring(x,z,.245,.245,b+h*.39,.21,.21,b+h,c,N);
  }else m.ring(x,z,r,r,b,r*.91,r*.91,b+h,c,N);
}

// The broad temple bracket heads have layered transverse arms, small
// bearing blocks and flower-shaped ends. Back rows are less elaborate.
function bracket(m,x,z,y,tall=false) {
  m.box(x,z,.56,.53,y-.097,y+.114,0x753c2c);
  m.box(x,z,.37,1.31,y+.114,y+.338,spruce);
  if(!m.near)return;
  m.box(x,z+.09,1.026,.377,y+.305,y+.47,0x8d4b36);
  for(const s of both){
    m.beam([x+.16*s,y+.07,z+.1],[x+.325*s,y+.54,z+.86],.137,0xc48137);
    m.box(x+.325*s,z+.86,.175,.184,y+.458,y+.589,0xb5542f);
  }
  if(tall){
    m.box(x,z+.47,.258,1.355,y+.475,y+.678,cyan);
    m.box(x,z+.524,1.256,.328,y+.67,y+.794,0x935139);
    m.box(x,z+1.092,.24,.23,y+.519,y+.753,ochre);
    for(const s of both)m.box(x+s*.544,z+.554,.185,.234,y+.774,y+.925,spruce);
  }
}

function lintel(m,x,z,len,y,high=false,plain=false) {
  m.box(x,z,len,.35,y-.17,y+.173,plain?cedar:spruce);
  m.box(x,z+.12,len,.46,y+.425,y+.566,plain?umber:0x70432e);
  if(!plain&&m.near) {
    for(const s of both)m.frame(x,z,s===1?0:PI,()=>screen(m,0,.208,len-.195,y-.147,y+.151,lotus,0xdcd1c1));
    if(high) {
      m.box(x,z+.37,len,.46,y+.78,y+.946,cyan);
      screen(m,x,z+.626,len-.161,y+.787,y+.942,lotus);
    }
  }
}

// Low layered pine crowns keep the temple approach open at eye level.
function pine(m,x,z,y,h,angle=0) {
  const bend=Math.min(h*.092,.74),b=y+h*.46;
  m.beam([x,y,z],[x+cos(angle)*bend,b,z+sin(angle)*bend],.35,0x5d493a,7);
  const ox=x+cos(angle)*bend,oz=z+sin(angle)*bend;
  m.rect(x,z,.4,.4,b);
  m.beam([ox,b-.077,oz],[x,y+h*.89,z],.204,0x624936,6);
  const n=m.near?8:3;
  for(let j=0;j<n;j++){
    const a=angle+j*2.4,t=j/(n-1),r=h*(.175-.076*t);
    const u=x+(1-t)*(bend*cos(angle)+h*.182*cos(a)),v=z+(1-t)*(bend*sin(angle)+h*.182*sin(a));
    const e=y+h*(.49+.42*t),c=tint(0x335742,.87+.28*random(j+angle));
    if(m.near)m.beam([ox+(x-ox)*t,e-h*.123,oz+(z-oz)*t],[u,e+.14,v],.137,0x684d37);
    m.ring(u,v,r,r*.86,e,r*.445,r*.65,e+h*.085,c,7);
  }
}

function bush(m,x,z,y,r) {
  const c=tint(0x45603b,.78+.43*random(x+z));
  m.rect(x,z,r*1.53,r*1.5,y+r*1.35);
  m.ring(x,z,r*.74,r*.74,y,r,r,y+r*.69,c,8,null);
  m.ring(x,z,r,r,y+r*.69,r*.58,r*.61,y+r*1.33,tint(c,1.12),8);
}

function anjuFrame(m,xs,zs,wing) {
  const y=2.95,cap=6.18,nx=xs.length-1,nz=zs.length-1;
  for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
    const x=xs[i],z=zs[j];
    if(wing && i===0 && j>0 && j<nz)continue;
    m.box(x,z,.78,.78,.72,.85,granite);
    column(m,x,z,.85,1.9,0x654432);
    const outer=i===0 || i===nx || j===0 || j===nz;
    if(!outer)continue;
    column(m,x,z,y,cap-y,0x703b32);
    const a=j===0?PI:j===nz?0:i===0?PI/2:-PI/2;
    m.frame(x,z,a,()=>bracket(m,0,0,cap,true));
  }
  for(const s of both){
    for(let i=1;i<=nx;i++){
      const a=xs[i-1],b=xs[i],z=s===1?zs[nz]:zs[0];
      m.frame((a+b)/2,z,s===1?0:PI,()=>lintel(m,0,0,b-a,cap,true));
    }
    for(let j=1;j<=nz;j++) {
      if(wing && s<0 && j>1 && j<nz)continue;
      const a=zs[j-1],b=zs[j];
      m.frame(s===1?xs[nx]:xs[0],(a+b)/2,-s*PI/2,()=>lintel(m,0,0,b-a,cap,!wing || s>0));
    }
  }
  if(!m.near)return;
  // The transverse beams remain exposed above the open floor.
  for(const x of xs) {
    const z=(zs[0]+zs[nz])/2,d=zs[nz]-zs[0];
    m.box(x,z,.321,d+.61,cap+.24,cap+.65,0x673426);
    m.box(x,z,.362,d+.45,cap+.63,cap+.754,spruce);
    m.box(x,z,.37,d+.51,y-.44,y-.192,umber);
  }
  for(const z of zs){
    const x=(xs[0]+xs[nx])/2,w=xs[nx]-xs[0];
    m.box(x,z,w+.56,.35,cap+.12,cap+.37,0x694334);
    m.box(x,z,w+.54,.417,y-.337,y-.204,0x764535);
  }
}

// Five by four main bays, six by two eastern bays. The central flight
// is the only break in the upper balustrade in the 2010 view.
export function paeksang(m) {
  const ground=.06,base=.72,floor=2.95;
  deck(m,0,5,54,50,-.63,ground,0xc4b8a3);
  const slabs=[[-7.33,1.225,19.96,17.15],[9.195,1.18,13.09,24.24],[-6.6,12.075,6.62,4.55]];
  for(const [x,z,w,d] of slabs) {
    deck(m,x,z,w,d,-.114,base,0xd4ccb9,TEX.paving);
    if(m.near)m.box(x,z,w+.132,d+.132,base-.181,base-.072,0xaea69a);
  }
  stairs(m,-6.6,14.35,5.87,ground,base,4,.47);
  deck(m,-6.755,1.26,19.21,15.38,2.68,floor,0x734335,boards);
  deck(m,8.87,1.185,12.04,22.47,2.68,floor,0x734335,boards);
  stairs(m,-6.6,8.95,3.232,base,floor,12,.36,true);
  const middle=[-6.01,-2.57,1.14,4.89,8.44];
  anjuFrame(m,[-15.89,-12.24,-8.68,-4.52,-.971,3.28],middle,false);
  anjuFrame(m,[3.28,8.57,14.38],[-9.59,...middle,11.96],true);
  for(const [x,z,l,a] of [
    [-6.76,-6.339,19.14,0],[-12.228,8.874,8.04,0],[-1.109,8.874,7.75,0],
    [-16.275,1.261,15.32,PI/2],[14.81,1.19,22.42,PI/2],
    [2.92,-8.15,3.63,PI/2],[2.92,10.61,3.47,PI/2],
    [8.87,-9.976,12,0],[8.87,12.351,12,0]
  ])balusters(m,x,z,l,a,floor);
  plaque(m,-6.6,9.16,6.004,['樓祥百'],1.012,true);
  m.frame(-4.4,1.15,0,()=>canopy(m,26.9,18.68,7.1,3.19,{hip:true,join:6.933}));
  m.frame(9.05,1.15,PI/2,()=>canopy(m,26,13.866,7.1,3.19,{hip:true,cross:true}));
  // Trees sit outside the stone edge. Keep the front open to the stair.
  for(const [x,z,h] of [[-23,-13,7.73],[-13,-16.5,7.16],[18,-15,6.95],[23,6,7.4],[24,13,6.25]])
    pine(m,x,z,ground,h,x*z);
}


// A tied pair of wing feathers or a dragon's curved neck, projected
// in front of the two-arm bracket of Suwol Hall.
function carving(m,x,z,y,outer,right) {
  if(!m.near)return;
  const c=outer?(right?0x3c8e9a:0xcf9337):0x9d4435;
  m.frame(x,z,0,()=>{
    m.beam([0,y-.22,0],[0,y-.17,.64],.14,c);
    m.beam([0,y-.17,.64],[0,y+.14,.88],.131,c);
    m.beam([0,y+.12,.85],[0,y+.114,1.061],.141,ochre);
    for(const s of both) {
      m.beam([0,y-.064,.69],[s*.14,y+.231,.612],.06,ochre);
      m.disc(s*.073,.89,.037,y+.13,y+.18,umber,6);
      if(!outer)for(let i=0;i<3;i++)
        m.beam([0,y-.127,.313],[s*(.53-i*.073),y+.061+i*.069,.46-.14*i],.081,i%2?ochre:cyan);
    }
    if(outer)m.disc(0,1.135,.082,y+.028,y+.158,0xdfb964,8);
  });
}

// Three halls looking into the court. Their unequal spans follow the
// published plan. Suwol Hall also has a deep open bay at its south end.
function worship(m,name,grid,d,b,h,rise) {
  const high=name==='main',west=name==='west',first=west?1:0;
  const n=grid.length-1,w=grid[n]-grid[0],front=d/2,cap=b+h,eave=cap+(high?1.15:.82);
  const body=grid[n]-grid[first],mid=grid[n]-body/2;
  m.box(mid,0,body,d,b,cap-.11,0xdcc297);
  m.box(mid,0,body-.057,d-.07,cap-.12,eave+.339,0x483026);
  m.rect(mid,0,body+.09,d+.065,eave+rise);
  if(west) {
    const x=(grid[0]+grid[1])/2,side=grid[1]-grid[0];
    m.box(x,-front,side,.21,b,cap,0xdbc098);
    m.rect(x,-front,side,.22,cap);
  }
  const sideRows=high?2:3;
  for(const s of both) {
    const z=s*front;
    for(let i=0;i<=n;i++){
      const x=grid[i];
      column(m,x,z,b,h,high?0x794233:wine,true);
      m.frame(x,z,s===1?0:PI,()=>bracket(m,0,0,cap,high&&s===1));
      if(west&&s===1&&i>=1)carving(m,x,z,cap+.245,i===1||i===n,i===n);
    }
    for(let i=1;i<=n;i++){
      const a=grid[i-1],len=grid[i]-a;
      m.frame(a+len/2,z,s===1?0:PI,()=>lintel(m,0,0,len,cap,high));
      if(high&&s===1&&m.near) {
        const qty=i===2?4:3;
        for(let j=1;j<qty;j++)bracket(m,a+j*len/qty,z,cap,true);
      }
    }
    for(let i=1;i<sideRows;i++) {
      const u=d*(i/sideRows-.5);
      column(m,s*w/2,u,b,h,cedar,true);
      if(high)m.frame(s*w/2,u,-s*PI/2,()=>bracket(m,0,0,cap,true));
    }
    m.frame(s*w/2,0,-s*PI/2,()=>lintel(m,0,0,d,cap,high));
    m.box(mid,s*front,body,.213,b+.025,b+.19,cedar);
    m.box(s*w/2,0,.202,d,b+.03,b+.186,cedar);
    m.box(s*w/2,0,.17,d,cap-.778,cap-.638,cedar);
  }
  for(let i=first;i<n;i++) {
    const span=grid[i+1]-grid[i],len=span*(high?.915:.765);
    const x=grid[i]+span/2,y=b+(high?.14:.206),t=cap-(high?.47:.311);
    const leaves=high?4:(west?3:2);
    m.box(x,front+.066,len,.137,y,t,0x263f40);
    if(!m.near)continue;
    for(let j=0;j<leaves;j++){
      const u=x+len*((j+.5)/leaves-.5);
      screen(m,u,front+.17,len/leaves,y,t,lattice,high?0xc3d9cc:0xf3deb6);
      m.box(u-len/(2*leaves),front+.176,.054,.08,y,t,high?0x335249:wine);
    }
    m.box(x,front+.133,len+.169,.234,t-.052,t+.097,wine);
    if(high) {
      for(let j=-2;j<=2;j++){
        const u=x+j*len/5;
        screen(m,u,front+.181,len*.196,t+.1,cap-.136,lotus,0xa1cfc9);
      }
      if(i!==1)for(const s of both)for(const p of both)
        m.beam([x,(y+t)/2+s*.84,front+.25],[x+p*.74,(y+t)/2,front+.25],.078,0x395448);
    }
  }
  if(high)plaque(m,0,front+1.19,cap+.06,['寶極','殿樂'],.684);
  else plaque(m,mid,front+.67,cap-.127,[west?'堂月水':'殿府冥'],.465);
  canopy(m,w+(high?3.38:2.7),d+(high?3.77:3.18),eave,rise,{hip:high});
}

function manse(m,y,ground) {
  const w=11.72,d=6.02,t=y+1.5,cap=t+2.864;
  deck(m,0,0,13.71,8.3,-.32,y,0xa59a85,TEX.paving);
  deck(m,0,0,w+.97,d+.93,y+1.2,t,0x63503d,boards);
  stairs(m,0,3.475,1.946,ground,t,10,.313);
  for(const s of both){
    const z=s*d/2;
    for(let i=0;i<=5;i++) {
      const x=(i-2.5)*w/5;
      m.box(x,z,.526,.561,y,y+1.2,0xa6a396);
      m.rect(x,z,.55,.555,y+1.2);
      column(m,x,z,t,cap-t,cedar);
      m.frame(x,z,s===1?0:PI,()=>bracket(m,0,0,cap));
      if(i<5){
        const u=x+w/10;
        m.frame(u,z,s===1?0:PI,()=>lintel(m,0,0,w/5,cap));
        if(s<0) {
          const high=i===0||i===4;
          m.box(u,z,w/5,.17,t,high?cap:t+.73,0x674634);
          m.rect(u,z,w/5,.19,high?cap:t+.73);
          if(m.near&&high)for(let j=-3;j<=3;j++)
            m.box(u+j*.304,z-.105,.051,.078,t,cap,umber);
        }
      }
    }
    m.box(s*w/2,0,.173,d,t,cap,0x563c2c);
    m.rect(s*w/2,0,.179,d,cap);
    m.box(s*w/2,0,.55,.56,y,y+1.2,ash);
    column(m,s*w/2,0,t,cap-t,cedar);
    m.frame(s*w/2,0,-s*PI/2,()=>lintel(m,0,0,d,cap));
    balusters(m,s*3.62,3.209,5.204,0,t,true);
    if(m.near){
      m.box(s*w/2,0,.305,d,t+.791,t+.944,umber);
      m.box(s*w/2,0,.305,d,cap-.631,cap-.478,umber);
    }
  }
  for(let i=0;i<=5;i++) {
    const x=(i-2.5)*w/5;
    m.box(x,0,.254,d+.786,cap+.17,cap+.447,cedar);
    m.box(x,0,.315,d+.526,y+1.04,y+1.27,umber);
  }
  m.frame(0,0,PI,()=>plaque(m,0,d/2+.75,cap-.212,['寺精月'],.584,true));
  canopy(m,14.42,9.42,cap+.841,2.24);
}

// The retreat to the northwest and the small building beside the tomb
// have no surveyed facade here. Keep the timber and plaster restrained.
function house(m,w,d,nx,base,h,hip=false) {
  const W=w-2.7,D=d-3.124,t=base+h;
  m.box(0,0,W,D,base,t+.38,0xdaccaa);
  m.rect(0,0,W+.165,D+.17,t+1.95);
  for(const s of both) {
    for(let j=0;j<=nx;j++) {
      const x=W*(j/nx-.5);
      m.box(x,s*D/2,.198,.203,base,t,cedar);
      if(s>0 && j<nx){
        const u=x+W/(2*nx),b=base+(j===Math.floor(nx/2)?.07:.64),span=.66*W/nx;
        m.box(u,D/2+.059,span,.102,b,t-.63,0x34413d);
        if(m.near)for(const p of both)screen(m,u+p*span/4,D/2+.136,span/2,b,t-.673,lattice,0xe0c7b1);
      }
    }
    m.box(0,s*D/2,W+.384,.276,t-.542,t-.13,wine);
    m.box(s*W/2,0,.274,D+.17,t-.542,t-.13,cedar);
    m.box(s*W/2,0,.205,.227,base,t,cedar);
  }
  canopy(m,w,d,t,hip?1.938:1.84,{hip,simple:true});
}

function stupas(m,y) {
  // The remaining stone row has bell-shaped bodies and individual
  // changes in width, stone colour and cap profile.
  deck(m,0,0,10.8,3.21,y-.18,y+.361,0x9f9277);
  for(let i=0;i<4;i++) {
    const x=-3.875+i*2.51,h=[1.21,1.43,1.54,1.24][i],r=[.421,.473,.486,.453][i];
    const c=[0x767669,0x68685e,0x888379,0x80796a][i],b=y+.361;
    m.box(x,0,1.36,1.35,b,b+.138,ash);
    m.rect(x,0,1.2,1.25,b+h+.31);
    m.ring(x,0,r*1.316,r*1.316,b+.138,r,r,b+.311,c,12);
    m.ring(x,0,r,r,b+.311,r*.92,r*.92,b+h*.82,c,14);
    m.ring(x,0,r*.92,r*.92,b+h*.82,r*.69,r*.69,b+h,0x848273,14);
    m.ring(x,0,r*.69,r*.69,b+h,r*.18,r*.18,b+h+.116,c,14);
    if(m.near)for(let j=0;j<10;j++){
      const a=j*TAU/10;
      m.beam([x+r*1.155*cos(a),b+.197,r*1.155*sin(a)],[x+r*.994*cos(a),b+.357,r*.994*sin(a)],.089,0x8d8a7a);
    }
  }
  m.frame(-4.31,3.17,.25,()=>{
    m.box(0,0,1.534,1.041,y,y+.268,0xa19681);
    m.box(0,0,1,.44,y+.268,y+2.61,0xa79d85);
    m.box(0,0,1.38,.842,y+2.61,y+2.78,0x746f5e);
    m.rect(0,0,1.28,.734,y+2.78);
    for(let j=0;j<3;j++)lettering(m,'月精寺'[j],0,.255,y+2.118-j*.506,.452,0x795240);
  });
}

function rubble(m,x,z,w,d,y,h) {
  m.box(x,z,w,d,y-.13,y+h,0xa49b87,TEX.stone,.655,.291);
  m.rect(x,z,w,d,y+h);
  if(!m.near)return;
  const rows=Math.ceil(h/.39),n=Math.ceil(w/.717);
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){
    const t=i+5.61*j;
    const u=x+w*((i+.5+.22*(j%2))/n-.5),v=z+d*.5;
    m.ring(u,v,w/n*.65,.14,y+j*h/rows,w/n*.552,.21,y+(j+.934)*h/rows,
      tint(0xa8a08e,.77+.36*random(t)),5,0x9f9689,.17*random(t+4));
  }
}

// At Woljong the north and south halls are on a common court axis.
// The incense halls at right and left stand on separate stone platforms.
export function woljong(m) {
  const y=.081;
  deck(m,2.5,.5,53,49,-1.247,y,0xcabda2);
  m.frame(5.7,1.2,0,()=>{
    m.frame(0,-14.32,0,()=>{
      const t=y+1;
      deck(m,0,0,15.22,11.46,y-.16,t,granite,TEX.paving);
      stairs(m,0,5.73,1.81,y,t,6,.341);
      worship(m,'main',[-5.325,-2.13,2.13,5.325],6.4,t,3.26,3.018);
    });
    for(const s of both) {
      m.box(s*3.717,-7.106,5.122,2.32,y-.127,y+.173,0x8d8b62,TEX.stone,.574,.248);
      m.rect(s*3.717,-7.106,5.122,2.32,y+.594);
      for(let i=0;i<4;i++)bush(m,s*(1.954+i*1.107),-7.12,y+.173,.425+.116*random(i*5));
    }
    bush(m,3.06,-5.921,y,.986);
    m.frame(11.91,-4.12,PI/2,()=>{
      deck(m,0,0,11.36,10.11,y-.17,.701,0xb5a995,TEX.paving);
      stairs(m,0,5.055,1.977,y,.701,4,.338);
      worship(m,'east',[-4.705,-1.57,1.57,4.705],7.36,.701,2.896,2.198);
    });
    m.frame(-12.3,-1.77,-PI/2,()=>{
      deck(m,.34,0,15.512,9.113,y-.19,.553,0xa39883,TEX.paving);
      stairs(m,2.481,4.5565,8.516,y,.553,3,.379);
      worship(m,'west',[-6.905,-2.575,.585,3.745,6.905],6.25,.553,2.818,2.227);
    });
    m.frame(-11.86,-9.866,PI,()=>stairs(m,0,0,2.467,y,.553,3,.357));
    m.frame(-17.8,-18.06,0,()=>{
      deck(m,0,0,10.621,7.64,y-.19,.636,ash,TEX.paving);
      stairs(m,.863,3.82,1.74,y,.636,3,.374);
      house(m,10.38,7.244,3,.636,3.122);
    });
    // The outward-looking frontage of the raised Manse pavilion is
    // timber. The visitor steps and the open railing are on the court side.
    m.frame(.95,12.53,PI,()=>manse(m,.208,y));
    rubble(m,.95,16.721,13.87,.606,y,.526);
    rubble(m,-25.57,5.47,4.23,.671,y,.622);
    rubble(m,-17.67,5.47,7.011,.671,y,.622);
    m.frame(-27.36,-4.706,PI/2,()=>rubble(m,0,0,19.741,.59,y,.818));
    m.frame(-16.91,10.66,-.177,()=>stupas(m,y));

    // Small stone markers beside the documented central beds.
    for(const [x,z] of [[-5.92,-5.4],[4.737,-5.525],[-7.05,1.16]]) {
      m.box(x,z,.678,.554,y,y+.155,ash);
      m.ring(x,z,.246,.212,y+.153,.187,.148,y+.929,0x989489,5);
      m.rect(x,z,.428,.354,y+.93);
      if(m.near)m.box(x,z+.167,.144,.058,y+.272,y+.734,0x767264);
    }
    for(const [x,z,h] of [[-24,11,7.1],[-23,15,6.47],[-15.8,16.72,7.45],[-10,17,7.6],[16,13,7.451],[20,4,6.62],[-10,-20.47,7.16],[16.45,-17.2,8.6]])
      pine(m,x,z,y,h,x+z);
  });
}


// The excavated square barrow measured about 30 by 33 m. NAHF records
// that the restored mound is larger. The soft shoulders, turf colours,
// crest and estimated 7.5 m rise are based on the exterior views.
function barrow(m,y) {
  const n=m.near?72:24,rx=17.8,rz=19.42;
  const ring=(i,r,h)=>{
    const a=TAU*i/n,c=cos(a),s=sin(a),p=4.76-.93*(1-r);
    const q=r/(Math.abs(c)**p+Math.abs(s)**p)**(1/p);
    const j=(.043*sin(a*3)+.017*cos(a*7))*(1-r);
    return [rx*c*q+.24*(1-r),h+j,rz*s*q-.49*(1-r)];
  };
  const rows=m.near
    ? [[1.015,y-.061],[1,.179],[.943,.539],[.867,1.13],[.742,2.041],[.58,3.31],
      [.412,4.64],[.292,5.62],[.18,6.59],[.104,7.18],[.05,7.396]]
    : [[1.015,y-.061],[.867,1.13],[.58,3.31],[.18,6.59],[.05,7.396]];
  for(let i=0;i<n;i++) {
    for(let j=1;j<rows.length;j++){
      const c=tint(0x77954b,.927+.038*random(i*6.77+j)+.153*j/rows.length);
      m.face(ring(i,...rows[j-1]),ring(i+1,...rows[j-1]),ring(i+1,...rows[j]),ring(i,...rows[j]),c);
    }
    m.tri(ring(i,...rows.at(-1)),ring(i+1,...rows.at(-1)),[.24,7.5,-.49],0x8c9f4e);
  }
  m.block(Array.from({length:24},(_,j)=>{
    const [x,,z]=ring(j*n/24,.994,y);
    return [x,z];
  }),7.5);
  if(!m.near)return;
  for(let i=0;i<242;i++) {
    const a=TAU*random(i+27),p=ring(a*n/TAU,.989+.026*random(i),y+.077);
    const u=[p[0]-.136*sin(a),p[1]-.095,p[2]+.136*cos(a)];
    const v=[p[0]+.117*sin(a),p[1]-.094,p[2]-.117*cos(a)];
    m.tri(u,v,raised(p,.211*random(i+.77)),tint(0x6c8841,.79+.43*random(i*.485)));
  }
}

// Three separate monuments beside the south trail. Use only the
// undisputed site name, with the finer lines treated as incisions.
function tablets(m,y) {
  const marble=0xd1cfc0,light=0xe9e3d6,brass=0xba914d;
  m.box(0,0,2.66,1.14,y,y+.159,marble);
  m.box(0,-.088,2.44,.875,y+.159,y+.697,0xb8b9ae);
  m.box(0,-.088,2.644,.997,y+.697,y+.779,light);
  m.box(0,-.097,2.13,.398,y+.779,y+2.195,marble);
  m.rect(0,0,2.54,1.041,y+2.195);
  lettering(m,'안악3호분',0,.141,y+1.933,.294,0x443b3a);
  if(m.near)for(let j=0;j<9;j++){
    const w=1.74-.317*random(37+j),b=y+1.657-j*.088;
    m.box(-.866+w/2,.119,w,.037,b,b+.033,j<2?0x96594f:0x797573);
  }
  m.box(2.108,0,.486,.46,y,y+.071,light);
  m.box(2.108,0,.269,.255,y+.071,y+1.128,marble);
  m.ring(2.108,0,.188,.18,y+1.128,.133,.131,y+1.193,light,4,light,PI/4);
  m.rect(2.108,0,.34,.32,y+1.193);
  if(m.near)for(let i=0;i<7;i++)
    m.box(2.108,.139,.072,.034,y+.177+i*.119,y+.237+i*.119,brass);

  const x=3.879;
  m.box(x,0,1.27,.524,y,y+.156,0xc6bfae);
  m.box(x,0,1.099,.207,y+.156,y+1.574,light);
  m.rect(x,0,1.21,.47,y+1.574);
  if(!m.near)return;
  for(let i=0;i<16;i++) {
    const p=a=>[x+.217*cos(a),y+1.208+.215*sin(a),.133];
    m.beam(p(i*PI/8),p((i+1)*PI/8),.044,brass);
  }
  for(let j=0;j<6;j++) {
    const b=y+.821-j*.092;
    m.box(x,.122,.722+.105*random(j),.047,b,b+.036,brass);
  }
}

export function anak(m) {
  const y=.081;
  deck(m,0,11.5,50,71,-.68,y,0x759151);
  m.frame(0,-.87,0,()=>barrow(m,y));
  deck(m,0,24.907,49.96,4.17,y-.114,y+.061,0xbaa995,TEX.paving);
  deck(m,-11.61,30.096,4.072,6.215,y-.112,y+.061,0xbaa995,TEX.paving);
  for(const s of both)m.box(0,24.907+s*2.094,49.96,.142,y,y+.121,0xc4bfaa);
  m.frame(8.02,20.338,-.175,()=>tablets(m,y));
  // The small southwestern building faces the footpath. Its footprint
  // replaces w1097691095. The passage to the mural rooms is not open.
  m.frame(-11.45,39.78,PI-3.51*DEG,()=>{
    deck(m,0,0,14.55,11.64,y-.19,.454,0xb8b2a1,TEX.paving);
    stairs(m,0,5.82,3.097,y+.061,.454,2,.426);
    house(m,14.33,11.43,3,.454,2.874,true);
  });
  for(const [x,z,h] of [
    [-22,-18,6.731],[-14,-22.476,6.17],[-8,-22.58,6.24],[6,-22.197,6.72],[14,-22.702,6.13],
    [20,-17.547,7.187],[22.5,-13.19,6.34],[22,-6.94,6.71],[21.3,8.3,7.02],[22.5,16,6.65],
    [-22.8,-11,6.173],[-21.99,-4.27,6.742],[-22.31,6.12,7.176],[-23,14,6.95],[-22.47,39.11,6.89],
    [20.5,36.22,6.33],[13.433,42.1,6.72],[6,43.7,7.13]
  ])pine(m,x,z,y,h,x-z);
}
