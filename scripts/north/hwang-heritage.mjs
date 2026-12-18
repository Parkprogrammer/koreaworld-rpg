// Puyong Pavilion and Songbul Temple. OSM eave plans and AKS bay counts
// set the footprints. Roof sections, paths and colours are photo estimates.
import { DEG, PI, TAU, cos, sin, tint, TEX } from './model-kit.mjs';

const sides=[-1,1], clay=0x933d2b, dark=0x512e25, jade=0x385953, gilt=0xd7a354;
const slate=0x525968, stone=0xbab3a3, shell=0xeee7d6, brown=0x71352b;
const ink=TEX.ryomyong;
const lift=([x,y,z],h)=>[x,y+h,z];
const noise=k=>{ const f=sin(74.852*k+7.13)*172.137; return f-Math.floor(f); };

// UV edges sit inside their own painted swatches on the Hwanghae atlas.
function swatch(x,y,w,h) {
  const pt=(a,b)=>[(a/256-.009)/.982,1-(b/256-.009)/.982];
  return [pt(x,y+h),pt(x+w,y+h),pt(x+w,y),pt(x,y)];
}
const lattice=swatch(5,101,64,149), mural=swatch(77,101,58,111);
const lotus=swatch(142,101,109,35), fret=swatch(142,142,109,22);
const rafters=swatch(142,171,109,22), joists=swatch(142,201,109,50);
const wood=swatch(77,219,58,31);

function paint(m,x,z,w,b,t,uv,c=0xffffff) {
  m.face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],c,ink,uv);
}

function plaque(m,index,z,y,w) {
  if(!m.near)return;
  const uv=swatch(5+(index%2)*128,5+Math.floor(index/2)*47,117,40);
  const h=w*.36;
  m.box(0,z,w+.12,.13,y-.06,y+h+.06,0x553424);
  // The photographed boards are tipped slightly towards the courtyard.
  m.face([-w/2,y,z+.08],[w/2,y,z+.08],[w/2,y+h,z+.19],[-w/2,y+h,z+.19],0xffffff,ink,uv);
}

function paving(m,x,z,w,d,b,y,c,planks=false) {
  m.box(x,z,w,d,b,y,c,planks?0:TEX.stone,1.29,.47);
  m.tread(x,z,w,d,y);
  if(!planks || !m.near)return;
  const nx=Math.ceil(w/3.4),nz=Math.ceil(d/1.3);
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
    const p=(u,v)=>[x-w*.5+(i+u)*w/nx,y+.02,z+d*.5-(j+v)*d/nz];
    m.face(p(0,0),p(1,0),p(1,1),p(0,1),tint(0xffffff,.91+.09*noise(i*9+j)),ink,wood);
  }
}

function steps(m,x,z,w,from,to,n,depth=.39) {
  for(let i=0;i<n;i++) {
    const t=to-(to-from)*i/n;
    paving(m,x,z+(i+.5)*depth,w,depth,from-.17,t,i%2===0?0xb3ae9c:0xbbb5a7);
  }
}

function flags(m,x,z,w,d,y,c) {
  if(!m.near)return;
  const p=(s,t)=>[x+s*w/2,y+.02,z+t*d/2];
  m.wall(p(-1,1),p(1,1),p(-1,-1),p(1,-1),c,TEX.paving,w/1.14,d/.93);
}

function lawn(m,x,z,w,d,y) {
  m.box(x,z,w,d,y-.08,y+.07,0xb9af98,0,1,1,0x718450);
  m.tread(x,z,w,d,y+.07);
  if(!m.near)return;
  for(const s of sides){
    m.box(x+s*(w-.14)/2,z,.14,d,y+.02,y+.105,0xb6b09c);
    m.box(x,z+s*(d-.14)/2,w,.14,y+.02,y+.105,0xb6b09c);
  }
}

// The park and the temple clearings replace inferred roadside scenery.
// Place only the trees within the graded yards, clear of the entrances.
function tree(m,x,z,y,h,narrow=false) {
  const leaf=0x455f38,r=h*(narrow?.141:.272), count=m.near?6:1;
  m.ring(x,z,.2,.2,y,.109,.109,y+h*.66,0x604c38,6);
  m.rect(x,z,.34,.34,y+h*.61);
  for(let i=0;i<count;i++){
    const a=i*TAU/5,k=i?r*.58:0, w=r*(i?.64:1);
    const u=x+k*cos(a),v=z+k*sin(a),f=noise(11*i+x*.42+z*.8);
    const c=tint(leaf,.77+f*.42), b=y+h*(i?.29+.13*f:.39), t=y+h*(i?.67+.23*f:1);
    if(i)m.beam([x,y+h*.18,z],[u,b+.7,v],.094,0x5b4934);
    m.ring(u,v,w*.73,w*.68,b,w,w,b+.39*(t-b),c,6,null);
    m.ring(u,v,w,w,b+.39*(t-b),w*.31,w*.37,t,tint(c,1.16),6);
  }
}

// Hip-and-gable roofs in Haeju, plain gables in Sariwon. The same edge
// functions draw the tiles, their upturned end courses and exposed soffits.
function roof(m,w,d,y,rise,hip=false) {
  const W=w/2,D=d/2, k=.46, run=hip?Math.min(W*.47,D*.46):0;
  const n=m.near?Math.ceil(w/2.15):4, ns=m.near?Math.ceil(d/2.15):4;
  const rows=m.near?[0,.21,k,.73,1]:[0,k,1], frost=hip?0xebe0c9:0x565a5b;
  const ridge=t=>y+rise*t*(.49+.51*t), corner=t=>rise*(hip?.218:.14)*(1-.52*t);
  const pitch=(a,t)=>[a*(W-run*Math.min(t/k,1)),ridge(t)+corner(t)*a**4,D*(1-t)];
  const end=(a,t)=>[a*D*(1-t),ridge(t)+corner(t)*(a**4+(1-a**4)*t/k),W-run*t/k];
  function slope(point,N,count) {
    for(let i=0;i<N;i++){
      const a=i*2/N-1,b=(i+1)*2/N-1;
      for(let j=1;j<=count;j++) {
        const p=point(a,rows[j-1]),q=point(b,rows[j-1]),r=point(b,rows[j]),s=point(a,rows[j]);
        m.face(p,q,r,s,slate,TEX.tile);
        if(m.near)m.face(lift(p,-.28),lift(q,-.28),lift(r,-.28),lift(s,-.28),0xe6dac6,ink,joists);
      }
      const p=point(a,0),q=point(b,0);
      const depth=m.near?.085:.32;
      m.face(lift(p,-depth),lift(q,-depth),q,p,hip?0x524337:0x36383b);
      if(m.near) {
        m.face(lift(p,-.4),lift(q,-.4),lift(q,-.085),lift(p,-.085),0xffffff,ink,rafters);
        m.beam(lift(p,.025),lift(q,.025),.077,0x64645b);
      }
    }
  }
  for(const a of [0,PI])m.frame(0,0,a,()=>{
    slope(pitch,n,rows.length-1);
    if(hip)m.frame(0,0,PI/2,()=>slope(end,ns,rows.indexOf(k)));
    for(let j=1;j<rows.length;j++)for(const s of sides){
      const u=pitch(s,rows[j-1]),v=pitch(s,rows[j]);
      m.beam(lift(u,.105),lift(v,.105),.224,frost);
      if(m.near)m.beam(lift(u,.237),lift(v,.237),.113,slate);
    }
  });
  for(let i=0;i<n;i++){
    const p=pitch(i*2/n-1,1),q=pitch((i+1)*2/n-1,1);
    m.beam(lift(p,.12),lift(q,.12),.31,frost);
    if(m.near)m.beam(lift(p,.31),lift(q,.31),.146,slate);
  }
  for(const s of sides)m.frame(0,0,s*PI/2,()=>{
    const z=W-(hip?run:1.37), start=hip?rows.indexOf(k):0;
    const b=hip?ridge(k)+corner(k)-.19:y-.42, base=hip?0x8b4435:0xc7bba4;
    const verge=(u,t)=>[D*u*(1-t),ridge(t)+corner(t)*(hip?1:(z/W)**4),z];
    for(let j=start+1;j<rows.length;j++)for(const u of sides) {
      const p=verge(u,rows[j-1]),q=verge(u,rows[j]);
      m.face([p[0],b,z],[q[0],b,z],q,p,base);
      if(m.near)m.beam(lift(p,-.17),lift(q,-.17),.17,hip?0x633928:dark);
    }
    const span=D*(1-rows[start]);
    m.box(0,z,span*2,.18,b-.1,b+.11,jade);
    if(m.near)for(let i=-4;i<=4;i++) {
      const x=i*span/5,t=1-Math.abs(x)/D;
      m.box(x,z+.079,.093,.14,b,ridge(t)+corner(t)-.12,hip?0x733a2d:brown);
    }
    if(hip) {
      const h=ridge(1)+corner(1);
      m.beam([0,h+.18,z-.22],[0,h+.49,z+.08],.24,slate);
      m.beam([0,h+.49,z+.08],[0,h+.73,z-.025],.163,0xa69883);
    }
  });
}

// Two projecting bracket arms carry a floral head below the tie-beam.
// On the open pavilion the columns are on the perimeter only.
function post(m,x,z,b,eave,open) {
  const red=open?clay:brown, y=eave-.86;
  m.ring(x,z,.235,.235,b,.18,.18,y,red,m.near?10:6);
  m.rect(x,z,.43,.43,y);
  m.box(x,z,.52,.52,y-.14,y+.1,0x733727);
  if(!m.near)return;
  m.box(x,z,.65,.56,y+.09,y+.26,jade);
  m.box(x,z,.46,1.15,y+.25,y+.44,0x744b2d);
  m.box(x,z,1.12,.38,y+.44,y+.6,jade);
  for(const s of sides) {
    m.beam([x,y+.11,z+s*.17],[x,y+.53,z+s*.83],.17,0xae7d3b);
    m.box(x,z+s*.83,.24,.21,y+.43,y+.59,0xa94b2d);
    if(open)m.box(x+s*.42,z,.15,.56,y+.4,y+.63,gilt);
  }
}

function tie(m,x,z,length,bays,y,open=true) {
  m.box(x,z,length+.53,.32,y-.84,y-.46,jade);
  m.box(x,z,length+.68,.47,y-.27,y-.13,open?0xb68344:0x714133);
  if(!m.near)return;
  for(let i=0;i<bays;i++)for(const s of sides)m.frame(x+((i+.5)/bays-.5)*length,z,s===1?0:PI,()=>{
    paint(m,0,.17,length/bays-.28,y-.83,y-.46,lotus,open?0xffedbd:0x94b2a9);
  });
}

function frame(m,w,d,nx,nz,y,eave,attached=false) {
  const x=i=>w*(i/nx-.5),z=i=>d*(i/nz-.5);
  for(const s of sides) {
    for(let i=0;i<=nx-(attached?1:0);i++)post(m,x(i),s*d/2,y,eave,true);
    if(s<0 || !attached)for(let i=1;i<nz;i++)post(m,s*w/2,z(i),y,eave,true);
    tie(m,0,s*d/2,w,nx,eave);
    m.frame(s*w/2,0,PI/2,()=>tie(m,0,0,d,nz,eave));
  }
  if(!m.near)return;
  // Cross ties and a ridge purlin can be seen from the open floor.
  const h=attached?.42:1.04;
  for(let i=0;i<=nx;i++) {
    m.box(x(i),0,.29,d+.54,eave-.45,eave-.17,dark);
    const peak=h*(i===0 || i===nx ? .43:1);
    for(const s of sides)m.beam([x(i),eave-.25,s*d*.47],[x(i),eave+peak,0],.145,brown);
  }
  m.box(0,0,w-2*w/nx+.34,.32,eave+h-.11,eave+h+.18,0x573321);
}

function balustrade(m,x,z,l,angle,y) {
  m.frame(x,z,angle,()=>{
    const n=Math.max(1,Math.round(l/2.04));
    m.box(0,0,l,.13,y+.04,y+.34,brown);
    m.box(0,0,l,.115,y+.85,y+.96,dark);
    m.rect(0,0,l,.14,y+.96);
    if(!m.near)return;
    for(let i=0;i<n;i++){
      const u=l*((i+.5)/n-.5);
      for(const s of sides)m.frame(u,0,s>0?0:PI,()=>paint(m,0,.083,l/n,y+.045,y+.33,fret));
      for(let j=-1;j<=2;j++){
        const a=u+l*(j-.5)/(4*n);
        m.beam([a,y+.33,0],[a,y+.89,-.048],.093,0x9b4832);
        m.box(a,-.036,.135,.13,y+.69,y+.82,jade);
      }
    }
  });
}

function pier(m,x,z) {
  const p=(a,b,r,h)=>[x+a*r,h,z+b*r];
  for(const s of sides){
    m.face(p(-1,s,.46,-.4),p(1,s,.46,-.4),p(1,s,.337,1.76),p(-1,s,.337,1.76),0xbab19e);
    m.face(p(s,-1,.46,-.4),p(s,1,.46,-.4),p(s,1,.337,1.76),p(s,-1,.337,1.76),0xa9a595);
  }
  m.rect(x,z,.83,.83,1.76);
  if(m.near)m.box(x,z,.84,.84,1.59,1.76,0xaca08e);
}

function lotusPond(m) {
  // OSM marks the whole site as a park. The four stone banks enclose a
  // separate static water surface below the hall, clear of the 10 m DEM.
  const bank=1.05;
  for(const [x,z,w,d] of [[0,-14.5,68,17],[0,22.5,68,11],[-26.5,5.5,15,23],[26.5,5.5,15,23]]) {
    paving(m,x,z,w,d,-2.28,bank,0xb9b198);
    flags(m,x,z,w,d,bank,0xc7c0b0);
  }
  // One low curb carries the apron over the shallow dip on the south.
  paving(m,7.5,28.31,23,.62,.52,.89,stone);
  for(const s of sides) {
    lawn(m,s*28.5,4,7.13,18.36,bank);
    lawn(m,s*23.8,-20.37,14.64,3.85,bank);
    tree(m,s*28.27,4.46,bank,7.2);
    tree(m,s*19.74,-20.6,bank,8.56,true);
    tree(m,s*25.53,-20.17,bank,6.3);
  }
  border(m,-28.43,10.15,5.6,1.59,bank+.07);
  for(const s of sides) {
    m.box(s*19.15,5.5,.42,23,.9,bank+.1,0xcdc8bb);
    m.rect(s*19.06,5.5,.24,23,bank+.66);
  }
  for(const z of [-6.15,17.15]) {
    m.box(0,z,38.58,.42,.9,bank+.1,0xcdc8bb);
    m.rect(0,z,38.58,.24,bank+.66);
  }
  const n=m.near?13:3, stride=38/n;
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
    const at=(a,b)=>[-19+a*stride,0,-6+b*23/n];
    const c=tint(0x3d5852,.92+.16*noise(i+j*17));
    m.face(at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),c);
  }
  if(!m.near)return;
  // Folded pads have a split along one radial vein. Leave open water
  // between clusters, especially in the shade of the stone columns.
  for(let i=0;i<415;i++){
    const x=-18.66+37.32*noise(i+3.2),z=-5.57+22.14*noise(i+17.63);
    if((x>-12 && x<12 && z<12.95) || sin(x*.72)+cos(z*.83)<-.86)continue;
    const t=i*2.4,r=.26+noise(i+22)*.385,h=.08+.33*noise(i+321),c=tint(0x477449,.76+.51*noise(i-33));
    const p=a=>[x+r*cos(a+t),h+r*(.12+.22*sin(a)),z+r*sin(a+t)];
    const bud=i%12===1;
    m.beam([x-.06,-.04,z],[x,bud?h+.35:h,z],.034,0x666832);
    for(let j=0;j<7;j++)m.tri([x,h,z],p(j*.82),p((j+1)*.82),tint(c,.9+.084*sin(j)));
    if(bud){
      for(let j=0;j<6;j++){
        const a=j*PI/3+t,tip=[x+.17*cos(a),h+.56,z+.17*sin(a)];
        const base=b=>[x+.11*cos(b),h+.33,z+.11*sin(b)];
        m.tri(base(a-1.45),tip,base(a+1.45),j%2?0xdf828a:0xf2b6a5);
      }
    }
  }
}

// The northern bank carries a five-by-three bay hall. Its wooden bridge
// opens onto the main four-by-four platform and the one-bay western wing.
export function puyong(m) {
  lotusPond(m);
  const y=2.04;
  paving(m,.95,-11.1,13.5,8.4,1.01,y-.26,stone);
  paving(m,.95,-11.1,13.5,8.4,y-.27,y,dark,true);
  m.frame(.95,-11.1,0,()=>{
    frame(m,12.1,7.14,5,3,y,5.97);
    roof(m,15.5,11.4,5.97,2.94,true);
  });
  for(const s of sides)m.frame(.95+s*6.75,-11.1,-s*PI/2,()=>steps(m,0,0,3.16,1.05,y,6,.42));
  paving(m,1.55,-4.62,3.94,4.62,1.68,y,brown,true);
  for(const x of [-.36,3.46])balustrade(m,x,-4.62,4.6,PI/2,y);

  // L-shaped over-water floor. Interior bays stay free of posts.
  paving(m,3.75,5.25,14.9,15.2,1.7,y,brown,true);
  paving(m,-7.85,.3,8.3,5.3,1.7,y,brown,true);
  m.frame(3.75,5.25,0,()=>{
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)pier(m,3.2*i,3.3*j);
    frame(m,12.8,13.2,4,4,y,6.08);
    // The main vertical gable faces the pond.
    m.frame(0,0,PI/2,()=>roof(m,20.48,18.32,6.08,3.5,true));
  });
  m.frame(-6.55,.3,0,()=>{
    for(let i=-2;i<2;i++)for(const s of sides)pier(m,i*1.95,s*1.65);
    frame(m,7.8,3.3,4,1,y,5.62,true);
    plaque(m,0,2.02,4.32,1.77);
  });
  m.frame(-7.81,.19,0,()=>roof(m,10.83,7.71,5.62,1.95,true));
  for(const [x,z,len,a] of [
    [3.75,12.78,14.84,0],[11.12,5.22,15.12,PI/2],[-3.65,7.81,9.94,PI/2],
    [-7.82,2.89,8.32,0],[-11.94,.29,5.24,PI/2],[-6.14,-2.27,11.6,0],[7.31,-2.27,7.72,0]
  ])balustrade(m,x,z,len,a,y);
}

// Songbul. The five-tier pagoda opposite Eungjin Hall stands 4.22 m
// above the little moss bed. Each course has three roof supports and a
// shallow rise towards the four corners, as in AKS E0029348.
function pagoda(m,base) {
  const grey=0x928974, ash=0xb4ab94, shadow=0x6b675e;
  const layer=(w,b,t,c)=>m.box(0,0,w,w,base+b,base+t,c);
  layer(3.25,-.05,.01,0xc7bdab);
  layer(3.08,.01,.03,0x788254);
  layer(1.94,.03,.13,0xb3aa94);
  layer(1.52,.13,.51,grey);
  layer(1.96,.51,.64,ash);
  layer(1.67,.64,.72,grey);
  layer(1.22,.72,1.02,ash);
  layer(1.58,1.02,1.15,grey);
  layer(1.26,1.15,1.24,shadow);
  m.rect(0,0,1.95,1.95,base+4.22);
  if(m.near)for(let side=0;side<4;side++)m.frame(0,0,side*PI/2,()=>{
    // Paired carved niches on each face of the two plinths. Small
    // radial petals are cut into the upper row only.
    for(const s of sides)for(const upper of [false,true]){
      const u=upper?.28:.35, z=upper?.634:.785, y=base+(upper?.86:.32);
      const p=(x,h,relief=0)=>[(s+x)*u,y+h,z+relief];
      const profile=[[-.91,-.12],[-.91,.008],[-.73,.035],[-.53,.077],[-.21,.07],[0,.113],[.21,.07],[.53,.077],[.73,.035],[.91,.008],[.91,-.12]];
      for(let j=1;j<profile.length;j++)m.tri(p(0,-.067),p(...profile[j-1]),p(...profile[j]),shadow);
      m.tri(p(0,-.067),p(...profile.at(-1)),p(...profile[0]),shadow);
      if(upper)for(let i=-2;i<=2;i++){
        const a=i*.56;
        m.tri(p(-.19,-.084,.024),p(.19,-.084,.024),p(.69*sin(a),.13*cos(a)-.051,.024),0xc3b694);
      }
    }
  });
  let y=1.24;
  for(let i=0;i<5;i++) {
    const r=.79-i*.082, h=[.39,.31,.266,.229,.205][i], w=r*1.08;
    const c=tint(ash,.87+.14*noise(i+.5));
    layer(w,y,y+h,c);
    if(m.near)for(const a of sides)for(const b of sides)
      m.box(a*(w-.065)/2,b*(w-.065)/2,.118,.118,base+y,base+y+h,0xab9e86);
    y+=h;
    if(m.near)for(let j=0;j<3;j++)layer(w+.128*(j+1),y+.043*j,y+.043*(j+1),j%2?grey:shadow);
    else layer(w+.23,y,y+.129,grey);
    for(let side=0;side<4;side++)m.frame(0,0,side*PI/2,()=>{
      const n=m.near?6:2;
      // Fan the upper surface inwards to the base of the next shaft.
      const eaves=(a,b)=>[r*a,base+y+.121+b+.073*a**4,r];
      const ridge=a=>[a*w*.414,base+y+.252,w*.414];
      for(let j=0;j<n;j++){
        const a=2*j/n-1,b=2*(j+1)/n-1;
        m.face(eaves(a,0),eaves(b,0),eaves(b,.066),eaves(a,.066),shadow);
        m.face(eaves(a,.066),eaves(b,.066),ridge(b),ridge(a),tint(grey,.91+.022*j));
        if(m.near)m.tri(eaves(a,0),eaves(b,0),[0,base+y+.12,0],0x786d58);
      }
    });
    y+=.252;
  }
  // The extant cap is a small stone bud in the courtyard photographs.
  layer(.43,y,4,grey);
  m.ring(0,0,.155,.155,base+4,.105,.105,base+4.15,ash,8);
  m.ring(0,0,.105,.105,base+4.15,.044,.044,base+4.22,grey,8);
}

// Seven bays on the long front of Eungjin Hall, five of them filled
// with dark blue lattice. The outer plaster panels carry painted figures.
function hall(m,w,d,nx,nz,b,eave,rise,board) {
  const W=w-2.74,D=d-3.4,bay=W/nx, front=D/2;
  const x=i=>bay*(i-nx/2),z=i=>D*(i/nz-.5);
  const painted=board===1, service=board===null;
  const body=service?0xe0d4bd:shell;
  m.box(0,0,W,D,b,eave-.85,body);
  m.box(0,0,W-.06,D-.06,eave-.86,eave+.41,dark);
  m.rect(0,0,W+.16,D+.17,eave+rise);
  for(const s of sides) {
    for(let i=0;i<=nx;i++)post(m,x(i),s*front,b,eave,false);
    tie(m,0,s*front,W,nx,eave,false);
    m.box(0,s*front,W,.26,b+.02,b+.24,dark);
    for(let i=1;i<nz;i++)post(m,s*W/2,z(i),b,eave,false);
    m.box(s*W/2,0,.29,D,eave-.91,eave-.66,brown);
    m.box(s*W/2,0,.26,D,b+.06,b+.19,dark);
    if(m.near){
      m.box(s*W/2,0,.16,D,eave-1.47,eave-1.35,brown);
      const mid=W/2+.045;
      m.box(s*mid,0,.12,.12,b+.16,eave-1.42,dark);
    }
  }
  for(let i=0;i<nx;i++) {
    const u=x(i+.5),end=i===0 || i===nx-1;
    const paintedBay=painted && end;
    const y0=b+.23, y1=eave-.97;
    if(m.near&&!service){
      // Intermediate bracket set between columns, in front of the lintel.
      m.box(u,front+.25,1.36,.24,eave-.66,eave-.51,jade);
      m.box(u,front+.43,.32,.85,eave-.51,eave-.25,brown);
      for(const s of sides)m.beam([u+s*.28,eave-.47,front+.26],[u+s*.41,eave-.15,front+.89],.14,0xa6774b);
    }
    if(paintedBay) {
      const flipped=[mural[1],mural[0],mural[3],mural[2]];
      if(m.near)paint(m,u,front+.05,bay-.3,y0,y1,i===0?mural:flipped);
    } else {
      const leaves=service?2:3;
      const width=service?bay*.66:bay-.38;
      m.box(u,front+.044,width,.09,y0,y1,0x24363b);
      if(m.near)for(let j=0;j<leaves;j++){
        const p=u+width*((j+.5)/leaves-.5);
        paint(m,p,front+.14,width/leaves-.018,y0+.04,y1-.08,lattice,service?0xd2c9ad:0xffffff);
        m.box(p-width/leaves/2,front+.14,.046,.066,y0,y1,dark);
      }
    }
    m.box(u,front+.1,bay,.16,y1-.06,y1+.15,brown);
    if(m.near)m.box(u,front+.13,bay,.2,y0-.04,y0+.04,brown);
  }
  if(board!=null)plaque(m,board,front+.66,eave-1.48,painted?2.42:2.12);
  roof(m,w,d,eave,rise);
}


// Beds along the east steps sit below the stone terrace, as seen from
// the courtyard. Low shrubs stay out of the path between the halls.
function border(m,x,z,w,d,y) {
  m.box(x,z,w,d,y-.09,y+.11,0xbcb69f);
  m.box(x,z,w-.2,d-.2,y+.11,y+.135,0x6e8051);
  m.rect(x,z,w-.18,d-.18,y+.85);
  const n=Math.floor(w/1.07);
  for(let i=0;i<n;i++) {
    const u=x+w*((i+.5)/n-.5),v=z+.23*sin(3*i),h=y+.52+.52*noise(i*9+x);
    const c=tint(0x3a6849,.86+.31*noise(12+i*.3));
    if(m.near){
      m.beam([u,y+.11,v],[u,h,v],.094,0x594736);
      for(let k=0;k<3;k++){
        const a=u+.31*cos(2.1*k),b=v+.26*sin(2.1*k),top=h+.037+.13*sin(i+k);
        m.ring(a,b,.45,.48,h-.28,.42,.43,top,c,6,null);
        m.ring(a,b,.42,.43,top,.19,.17,top+.23,tint(c,1.18),6);
      }
    } else m.ring(u,v,.65,.53,y+.14,.54,.48,h,c,6);
  }
}

function openPavilion(m) {
  const y=.38, eave=3.7;
  paving(m,0,0,15.92,8.49,-.32,y-.12,stone);
  paving(m,0,0,15.92,8.49,y-.12,y,dark,true);
  frame(m,14.86,6.6,5,2,y,eave);
  roof(m,17.6,10,eave,2.48);
  plaque(m,2,3.69,eave-1.32,2.16);
  for(const s of sides)m.frame(0,0,s>0?0:PI,()=>{
    steps(m,0,4.245,3.26,.04,y,2,.49);
    balustrade(m,7.56,0,7.46,PI/2,y);
    for(const u of sides)balustrade(m,u*4.59,3.74,5.94,0,y);
  });
}

// Centres and relative angles follow the five surviving mapped roofs.
// A single earthen courtyard links them. The changes in level are
// expressed as walkable stone terraces and stair flights.
export function songbul(m) {
  const court=.04;
  paving(m,-2.5,3,46,52,-.52,court,0xd5cab0);
  for(const [x,z,w,d] of [[-20,-15.5,8.5,10],[-20,17,8.5,13],[11.2,-17,15.2,9.3],[18.4,2,3.5,23]]) {
    lawn(m,x,z,w,d,court);
  }
  tree(m,-19.1,-16.7,court,7.3);
  tree(m,-21.9,20.4,court,6.94);
  tree(m,7.9,-15.94,court,7.28);
  tree(m,13,-18.3,court,8.72,true);
  tree(m,17.56,-15.51,court,6.58);
  tree(m,18.7,5.7,court,7.44,true);
  m.frame(-5.6,.3,0,()=>pagoda(m,court));
  m.box(-4.34,.07,.19,.42,court,court+1.26,0x8f9089);
  m.rect(-4.34,.07,.19,.42,court+1.26);

  m.frame(9.85,2.5,89.31*DEG,()=>{
    const t=1.48;
    paving(m,0,0,27.78,13.14,-.18,t,stone);
    flags(m,0,0,27.78,13.14,t,0xcfc4a9);
    steps(m,0,6.57,2.48,court,t,8,.36);
    hall(m,26.43,11.35,7,3,t,5.89,2.84,1);
    for(const s of sides)border(m,6.78*s,7.83,10.72,2.43,court);
  });
  m.frame(-5.6,-14.86,0,()=>{
    const t=.76;
    paving(m,0,0,16.26,11.72,-.18,t,stone);
    flags(m,0,0,16.26,11.72,t,0xcfc4a9);
    steps(m,0,5.86,3.02,court,t,4,.44);
    hall(m,15.46,10.9,3,3,t,5.29,2.91,3);
  });
  m.frame(-6.08,15.27,PI+2.71*DEG,()=>openPavilion(m));
  m.frame(-19.51,.22,-88.97*DEG,()=>{
    const t=.4;
    paving(m,0,0,16.83,10.75,-.18,t,stone);
    steps(m,0,5.375,2.58,court,t,2,.42);
    hall(m,16.35,10.04,4,2,t,4.04,2.25,null);
  });
  paving(m,11.36,16.7,9.29,2.6,-.18,1.44,stone);
  m.frame(12.4,22.13,82.21*DEG,()=>{
    const t=1.42;
    paving(m,0,0,10.94,12.14,-.18,t,stone);
    steps(m,0,6.07,2.28,court,t,8,.36);
    hall(m,10.54,11.3,3,2,t,5.46,2.38);
  });
}
